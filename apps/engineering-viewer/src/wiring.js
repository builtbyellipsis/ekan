import * as THREE from 'three';

// These are display routes for the harness modeled in EKAN.glb. They carry no
// pin assignments. Junctions remain on the shaft as the service parts move.
export function createHarness(parts) {
  const root = parts.get('16')?.object;
  const shaft = parts.get('01')?.object;
  if (!root || !shaft) return null;

  const routes = [];
  const sample = new THREE.Vector3();
  const triangle = new THREE.Triangle();
  const candidate = new THREE.Vector3();

  function anchor(object, position, local = false) {
    const point = new THREE.Object3D();
    point.position.copy(local
      ? new THREE.Vector3(...position)
      : object.worldToLocal(new THREE.Vector3(...position)));
    object.add(point);
    return point;
  }

  function surfaceAnchor(id, position, contactName) {
    const part = parts.get(id);
    if (!part) return anchor(shaft, position);
    const target = new THREE.Vector3(...position);
    const meshes = [];
    part.object.traverse(mesh => {
      if (mesh.isMesh) meshes.push(mesh);
    });
    const contacts = meshes.filter(mesh => contactName?.test(mesh.name));
    const closest = target.clone();
    let nearest = Infinity;
    for (const mesh of contacts.length ? contacts : meshes) {
      mesh.updateWorldMatrix(true, false);
      const geometry = mesh.geometry;
      const vertices = geometry.getAttribute('position');
      const index = geometry.getIndex();
      function vertex(out, i) {
        out.fromBufferAttribute(vertices, index ? index.getX(i) : i).applyMatrix4(mesh.matrixWorld);
      }

      for (let i = 0; i < (index?.count ?? vertices.count); i += 3) {
        vertex(triangle.a, i);
        vertex(triangle.b, i + 1);
        vertex(triangle.c, i + 2);
        triangle.closestPointToPoint(target, candidate);
        const distance = candidate.distanceToSquared(target);
        if (distance >= nearest) continue;
        nearest = distance;
        closest.copy(candidate);
      }
    }
    return anchor(part.object, closest.toArray());
  }

  function cable(name, anchors, radius) {
    const mesh = root.children.find(child => child.name.replace(/[^a-z0-9]/gi, '') === name);
    if (!mesh?.isMesh) return;
    routes.push({
      mesh, anchors, radius,
      points: anchors.map(() => new THREE.Vector3(Infinity, Infinity, Infinity))
    });
    // Keep the authored color, click target and original mesh transform.
  }

  for (const side of [-1, 1]) {
    const x = side * 0.016;
    const suffix = side === -1 ? '' : '001';
    const onShaft = (y, z = -0.045) => anchor(shaft, [x, y, z]);
    const top = onShaft(3.88);
    const control = onShaft(3.16);
    const laser = onShaft(3.05);
    const tof = onShaft(2.12);

    const motorPart = parts.get('05');
    const motor = motorPart?.cad
      ? anchor(motorPart.cad, [side * 0.625, -10.991, 0.1], true)
      : surfaceAnchor('05', [x, 3.95, -0.045], /motor.?leads/i);
    const imuPart = parts.get('14');
    const imu = imuPart?.cad
      ? anchor(imuPart.cad, [side * 1.27, -7.8, 0], true)
      : surfaceAnchor('14', [x, 0.91, -0.045], /gold.?contact/i);
    const laserPart = parts.get('15');
    const laserEnd = laserPart?.cad
      ? anchor(laserPart.cad, [side * 1.35, 4, -10.25], true)
      : surfaceAnchor('15', [-0.126, 2.986, x], /laser.?barrel/i);

    cable('Internalshaftharness' + suffix, [motor, top, control, laser, tof, onShaft(1.05), imu], 0.003);
    cable('Controlboxpigtail' + suffix, [
      control, onShaft(3.09, 0.055),
      surfaceAnchor(side < 0 ? '09' : '10', [x, 3.13, 0.14], /gold.?contact/i)
    ], 0.004);
    cable('Laserpigtail' + suffix, [
      laser, anchor(shaft, [-0.065, 3.035, x]), laserEnd
    ], 0.004);
    cable('ToFpigtail' + suffix, [
      tof, onShaft(2.12, 0.06), surfaceAnchor('13', [x, 2.12, 0.12])
    ], 0.003);
  }

  function update() {
    for (const route of routes) {
      let moved = false;
      for (const [index, anchor] of route.anchors.entries()) {
        route.mesh.worldToLocal(anchor.getWorldPosition(sample));
        const point = route.points[index];
        if (point.distanceToSquared(sample) > 1e-10) {
          point.copy(sample);
          moved = true;
        }
      }
      if (!moved) continue;
      const path = new THREE.CatmullRomCurve3(route.points);
      // Sample uniformly per span so the exact shared junction is a tube ring.
      path.getPointAt = (t, out) => path.getPoint(t, out);
      path.getTangentAt = (t, out) => path.getTangent(t, out);
      const geometry = new THREE.TubeGeometry(path, (route.points.length - 1) * 10, route.radius, 6);
      route.mesh.geometry.dispose();
      route.mesh.geometry = geometry;
    }
  }

  update();
  return { update };
}
