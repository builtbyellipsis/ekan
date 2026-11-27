
import * as THREE from 'three';
import occtimportjs from 'occt-import-js';

// Initialize CAD processing engine.

let occtPromise = null;

function getOCCT() {

  if (!occtPromise) {

    occtPromise = occtimportjs({

      locateFile: (filename) => {

        return import.meta.env.BASE_URL +
          'wasm/' + filename;

      }

    });

  }

  return occtPromise;
}

// Load an electronic component from a STEP file.

export async function loadHardware(filename) {

  const occt = await getOCCT();

  const url =
    import.meta.env.BASE_URL +
    'components/' +
    filename;

  const response = await fetch(url);

  if (!response.ok) {

    throw new Error(
      'STEP file not found: ' + filename
    );

  }

  const buffer = await response.arrayBuffer();

  const bytes = new Uint8Array(buffer);

  // Convert precise CAD geometry into triangles.

  const result = occt.ReadStepFile(bytes, {

    linearUnit: 'millimeter',

    linearDeflectionType: 'bounding_box_ratio',

    linearDeflection: 0.001,

    angularDeflection: 0.3

  });

  if (!result.success || !result.meshes?.length) {

    throw new Error(
      'Unable to import STEP file: ' + filename
    );

  }

  // Each hardware component is a separate group.

  const component = new THREE.Group();

  component.name = filename;

  component.userData.stepMeshReport = [];

  let totalVertices = 0;
  let totalTriangles = 0;

  result.meshes.forEach((data, meshIndex) => {

    const positions = data.attributes?.position?.array;
    const indices = data.index?.array;

    if (!positions?.length || !indices?.length || positions.length % 3 !== 0 || indices.length % 3 !== 0) {
      throw new Error(`Invalid STEP mesh buffers in ${filename} at mesh ${meshIndex}`);
    }

    totalVertices += positions.length / 3;
    totalTriangles += indices.length / 3;

    const geometry = new THREE.BufferGeometry();

    geometry.setAttribute(

      'position',

      new THREE.Float32BufferAttribute(
        data.attributes.position.array,
        3
      )

    );

    geometry.setIndex(
      data.index.array
    );

    if (data.attributes.normal) {

      geometry.setAttribute(

        'normal',

        new THREE.Float32BufferAttribute(
          data.attributes.normal.array,
          3
        )

      );

    } else {

      geometry.computeVertexNormals();

    }

    // Preserve available CAD colours.

    const color = data.color

      ? new THREE.Color(
          data.color[0],
          data.color[1],
          data.color[2]
        )

      : new THREE.Color('#aab3bc');

    const material =
      new THREE.MeshStandardMaterial({

        color,

        metalness: 0.25,

        roughness: 0.5

      });

    const mesh = new THREE.Mesh(
      geometry,
      material
    );

    mesh.name = data.name || 'CAD mesh';

    mesh.userData.cadMeshIndex = meshIndex;
    mesh.userData.cadColor = data.color || null;

    component.userData.stepMeshReport.push({
      meshIndex,
      name: mesh.name,
      vertexCount: positions.length / 3,
      triangleCount: indices.length / 3,
      color: data.color || null
    });

    mesh.castShadow = true;

    mesh.receiveShadow = true;

    component.add(mesh);

  });

  // Convert millimetres into metres.

  component.scale.setScalar(0.001);

  component.updateMatrixWorld(true);

  const bounds = new THREE.Box3().setFromObject(component);
  const size = bounds.getSize(new THREE.Vector3());
  const colors = [...new Set(
    component.userData.stepMeshReport
      .filter(mesh => mesh.color)
      .map(mesh => mesh.color.join(','))
  )];

  component.userData.stepDiagnostics = {
    filename,
    success: true,
    meshCount: result.meshes.length,
    vertexCount: totalVertices,
    triangleCount: totalTriangles,
    dimensionsMeters: size.toArray(),
    dimensionsMillimeters: size.clone().multiplyScalar(1000).toArray(),
    appliedScale: component.scale.toArray(),
    materialColors: colors
  };

  console.table(component.userData.stepMeshReport);

  console.log(
    'STEP component loaded:',
    filename
  );

  console.log(
    'Individual meshes:',
    component.children.length
  );

  return component;

}
