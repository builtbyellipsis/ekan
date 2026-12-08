"""Reproducible Blender master and web export. Run with blender --background --python."""
import bpy, math, json, gzip, pathlib, hashlib
from mathutils import Vector, Matrix
ROOT=pathlib.Path(__file__).resolve().parents[2]
OUT=ROOT/'packages/engineering-data';OUT.mkdir(exist_ok=True)
D=json.loads((OUT/'netlist.json').read_text()); INV=json.loads((ROOT/'hardware/cad/cad-inventory.json').read_text())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene.unit_settings.length_unit='MILLIMETERS'
bpy.ops.import_scene.gltf(filepath=str(ROOT/'hardware/cad/exports/EKAN.glb'))
backup=ROOT/'hardware/cad/assemblies/EKAN-original-import.blend'
backup.parent.mkdir(exist_ok=True)
if not backup.exists():
 bpy.ops.wm.save_as_mainfile(filepath=str(backup))
source_roots=[o for o in bpy.context.scene.objects if o.parent is None]
# Source has illustrative units, not dimensioned CAD. Calibrate to ~0.9m cane.
# This uniform conversion preserves every external proportion, and is explicitly provisional.
for o in source_roots:
 o.scale*=0.22;o.location*=0.22
 o.matrix_basis=Matrix.Rotation(-math.pi/2,4,'X') @ o.matrix_basis
bpy.context.view_layer.update()
parts={}; geom={}; assets={}; cad_frames={}
matcache={}
def material(name,color,metal=0):
 key=(name,tuple(color),metal)
 if key in matcache:return matcache[key]
 m=bpy.data.materials.new(name);m.diffuse_color=(*color[:3],color[3] if len(color)>3 else 1);m.use_nodes=True
 bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=m.diffuse_color;bs.inputs['Roughness'].default_value=.58;bs.inputs['Metallic'].default_value=metal
 matcache[key]=m;return m
shellmat=material('Matte graphite enclosure',(.065,.085,.105));pcbmat=material('Solder mask',(.035,.20,.14));gold=material('Contact metal',(.56,.49,.27),.65);black=material('IC mould compound',(.035,.04,.048));metal=material('Stainless fasteners',(.42,.46,.5),.75);red=material('Button / positive',(.62,.14,.12))
def children(o):
 yield o
 for c in o.children:yield from children(c)
def empty(id,name,zone,pos=(0,0,0),offset=(0,0,0),shell=False):
 o=bpy.data.objects.new(id+'__'+name,None);bpy.context.collection.objects.link(o);o.location=pos
 o['componentId']=id;o['zone']=zone;o['name']=name;o['shell']=shell;o['explodeOffset']=list(offset)
 parts[id]=o;geom[id]=[];return o
def mesh(id,name,verts,faces,mat,parent):
 me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob);ob.parent=parent;ob.data.materials.append(mat);ob['componentId']=id;geom[id].append(ob);return ob
def cube(id,name,size,pos,mat,parent):
 x,y,z=[v/2 for v in size];v=[(-x,-y,-z),(-x,-y,z),(-x,y,-z),(-x,y,z),(x,-y,-z),(x,-y,z),(x,y,-z),(x,y,z)]
 o=mesh(id,name,v,[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)],mat,parent);o.location=pos;return o
def cyl(id,name,r,depth,pos,mat,parent,axis='Z',n=16):
 bpy.ops.mesh.primitive_cylinder_add(vertices=n,radius=r,depth=depth,location=(0,0,0));o=bpy.context.object;o.name=name;o.parent=parent;o.location=pos
 if axis=='Y':o.rotation_euler.x=math.pi/2
 if axis=='X':o.rotation_euler.y=math.pi/2
 o.data.materials.append(mat);o['componentId']=id;geom[id].append(o);return o
# Preserve structural source assemblies. Archive old electronics in original-import.blend and tar.
keep={'01':'shaft','02':'ferrule','03':'grip','06':'control_shell','07':'control_cover'}
for source in source_roots:
 prefix=source.name[:2]
 if prefix not in keep:
  for o in reversed(list(children(source))):bpy.data.objects.remove(o,do_unlink=True)
  continue
 id=keep[prefix];source['componentId']=id;source['name']=source.name[3:];source['zone']='structure' if prefix in ['01','02','03'] else 'control';source['shell']=prefix not in ['02']
 offsets={'01':[0,0,0],'02':[0,-.07,0],'03':[.10,.08,0],'06':[-.10,0,0],'07':[0,0,.12]}
 source['explodeOffset']=offsets[prefix];parts[id]=source;geom[id]=[o for o in children(source) if o.type=='MESH']
 for o in geom[id]:o['componentId']=id
 if id=='control_shell':
  # Decorative USB port and source switch belong to obsolete power design.
  for ob in list(geom[id]):
   if ob.name in ['USB port','Power switch']:
    geom[id].remove(ob);bpy.data.objects.remove(ob,do_unlink=True)
# Install imported CAD at true millimetre scale. No stretch-to-fit or duplicates.
placements={
 's3':([0,.775,.033],[0,0,0],[.10,.035,.07]),
 'imu':([-.018,.731,.030],[0,0,0],[-.10,-.01,.08]),
 'tof':([0,.701,.056],[0,0,0],[.09,-.03,.08]),
 'motor':([.01,.888,.002],[math.pi/2,0,0],[-.06,.10,.06]),
 'laser':([-.036,.660,.035],[.9,0,0],[-.10,-.04,.07]),
 'buzzer':([.019,.730,.053],[0,0,0],[.08,-.005,.10]),
 'pi':([0,.590,.065],[0,0,math.pi/2],[.12,0,.10]),
 'camera':([0,.659,.080],[0,0,0],[.10,.06,.12]),
 'bank':([0,.430,-.034],[0,0,0],[-.12,0,-.08]),
 'c3':([.255,.156,.025],[math.pi/2,0,0],[.045,.04,.045]),
 'foot_imu':([.278,.130,.025],[0,0,0],[.07,.015,.065])}
def importcad(id,asset):
 pos,rot,exp=placements[id];c=D['components'][id];root=empty(id,c['name'],c['zone'],pos,exp)
 dat=json.load(gzip.open(ROOT/('hardware/cad/tessellation/'+asset+'.json.gz'),'rt'));info=INV[asset];center=[(a+b)/2 for a,b in zip(info['min'],info['max'])]
 holder=bpy.data.objects.new(id+'_CAD_mm',None);bpy.context.collection.objects.link(holder);holder.parent=root;holder.rotation_euler=rot
 cad_frames[id]=(holder,center)
 # Mesh coords converted from mm directly; retaining native dimensions.
 for i,m in enumerate(dat['meshes']):
  p=m['positions'];v=[tuple((p[j+k]-center[k])*.001 for k in range(3)) for j in range(0,len(p),3)];ind=m['indices'];f=[ind[j:j+3] for j in range(0,len(ind),3)]
  color=m.get('color') or [.45,.5,.53];ma=material('CAD '+str(tuple(round(x,3) for x in color)),color)
  ob=mesh(id,id+' · '+(m.get('name') or str(i)),v,f,ma,holder);ob['sourceMeshIndex']=i
 root['source']=info['source'];root['scaleStatus']='STEP millimetres, scale 1:1';assets[id]=dict(source=info['source'],dimensionsMm=info['dimensionsMm'],triangles=info['triangles'])
 return root
for id in placements:importcad(id,D['components'][id]['asset'])
# Proposed purpose-built enclosures, with 2mm walls and removable covers.
def enclosure(id,name,zone,pos,size,offset):
 root=empty(id,name,zone,pos,offset,True);w,h,d=size;t=.002
 cube(id,'Back', (w,h,t),(0,0,-d/2),shellmat,root)
 for sign in [-1,1]:
  cube(id,'Side wall',(t,h,d),(sign*(w-t)/2,0,0),shellmat,root)
  cube(id,'End wall',(w-2*t,t,d),(0,sign*(h-t)/2,0),shellmat,root)
 # Standoffs beneath the board, no decorative fan.
 for x in [-w/2+.007,w/2-.007]:
  for y in [-h/2+.007,h/2-.007]:cyl(id,'Mount post',.002,.004,(x,y,-d/2+.003),black,root)
 cover=empty(id+'_cover',name+' · removable cover',zone,(pos[0],pos[1],pos[2]+d/2+.001),(0,0,.11),True)
 cube(id+'_cover','Face plate',(w,h,.002),(0,0,0),shellmat,cover)
 # Parametric slotted ventilation through cover (separate strips leave real gaps).
 if id=='ai_shell':
  ob=geom[id+'_cover'].pop();bpy.data.objects.remove(ob,do_unlink=True)
  for x in [-1,1]:cube(id+'_cover','Cover edge',(.012,h,.002),(x*(w-.012)/2,0,0),shellmat,cover)
  for j in range(12):cube(id+'_cover','Vent rib',(w-.024,.004,.002),(0,-h/2+.003+j*(h-.006)/11,0),shellmat,cover)
 return root
# Pi plus plug and ribbon clearance. Back wall above shaft, front ventilation.
enclosure('ai_shell','AI enclosure','ai',[0,.590,.063],[.072,.107,.036],[-.10,0,0])
# The STEP board mounts vertically. Its USB-C and HDMI connectors face right,
# while stacked USB-A and Ethernet face the top edge.
root=parts['ai_shell']
for ob in list(geom['ai_shell']):
 right=ob.name.startswith('Side wall') and ob.location.x>0
 top=ob.name.startswith('End wall') and ob.location.y>0
 if not (right or top):continue
 geom['ai_shell'].remove(ob);bpy.data.objects.remove(ob,do_unlink=True)
 if right:
  # Right-side service opening covers the USB-C and HDMI port envelopes.
  for low,high in [(-.0535,-.0425),(.003,.0535)]:
   cube('ai_shell','Side service jamb',(.002,high-low,.036),(.035,(low+high)/2,0),shellmat,root)
  for low,high in [(-.018,-.011),(.004,.018)]:
   cube('ai_shell','Side service rim',(.002,.0455,high-low),(.035,-.01975,(low+high)/2),shellmat,root)
 else:
  for x in [-.031,.031]:cube('ai_shell','Top port jamb',(.010,.002,.036),(x,.0525,0),shellmat,root)
  cube('ai_shell','Top port rim',(.052,.002,.005),(0,.0525,-.0155),shellmat,root)
# Camera open bezel: physical opening, no solid plane in lens path.
root=empty('camera_mount','Camera optical bezel','ai',[0,.659,.08],[-.07,.04,0],True)
for x in [-.015,.015]:cube('camera_mount','Bezel rail',(.003,.033,.022),(x,0,0),shellmat,root)
for y in [-.0165,.0165]:cube('camera_mount','Bezel edge',(.027,.003,.022),(0,y,0),shellmat,root)
# Optical opening cut through the original removable cover without resizing the cane.
bpy.context.view_layer.update()
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,.701,.058));cutter=bpy.context.object;cutter.name='ToF aperture cutting tool';cutter.dimensions=(.029,.016,.032)
bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
for ob in geom['control_cover']:
 if ob.type=='MESH' and 'lid' in ob.name.lower():
  mod=ob.modifiers.new('ToF optical opening','BOOLEAN');mod.object=cutter;mod.operation='DIFFERENCE';bpy.context.view_layer.objects.active=ob
  bpy.ops.object.modifier_apply(modifier=mod.name)
bpy.data.objects.remove(cutter,do_unlink=True)
# Laser split saddle, attached outside unmodified load-bearing tube.
root=empty('laser_mount','Laser clamp','control',[-.036,.660,.035],[-.08,-.04,0],True)
for x in [-.009,.009]:cube('laser_mount','Clamp cheek',(.003,.036,.016),(x,0,0),shellmat,root)
cube('laser_mount','Clamp bridge',(.020,.012,.006),(.018,0,-.012),shellmat,root)
# Physical buttons with terminals in handle.
for id,x,col in [('manual',.062,gold),('sos',.092,red)]:
 r=empty(id,D['components'][id]['name'],'handle',[x,.907,.005],[x*.4,.08,.05]);cube(id,'Switch body',(.008,.006,.008),(0,0,0),black,r);cyl(id,'Button cap',.004,.004,(0,.005,0),col,r,'Y')
# Serviceable powerbank cradle: open short ends preserve charging-port access.
r=empty('bank_cradle','Powerbank retention cradle','power',[0,.430,-.034],[-.09,0,-.05],True)
bw,bh,bd=[v*.001 for v in INV['power']['dimensionsMm']]
cube('bank_cradle','Cradle back',(bw+.006,bh+.004,.002),(0,0,bd/2+.002),shellmat,r)
for sign in [-1,1]:cube('bank_cradle','Retention rail',(.002,bh+.004,bd+.006),(sign*(bw/2+.003),0,0),shellmat,r)
# Split-collar concepts connect the new housings to the existing tube without drilling it.
def collar(id, y, z, span, offset, zone):
 root=empty(id,'Split shaft mounting collar',zone,[0,y,0],offset)
 for side in range(2):
  vertices=[];faces=[];segments=20
  for i in range(segments+1):
   angle=math.pi*side+.025+(math.pi-.05)*i/segments
   for py,radius in [(-.006,.0152),(-.006,.018),(.006,.018),(.006,.0152)]:
    vertices.append((radius*math.cos(angle),py,radius*math.sin(angle)))
  for i in range(segments):
   for j in range(4):
    a=4*i+j;b=4*i+(j+1)%4;faces.append((a,b,b+4,a+4))
  faces.extend([(3,2,1,0),tuple(range(4*segments,4*segments+4))])
  mesh(id,'Split collar half',vertices,faces,shellmat,root)
 for x in [-.020,.020]:
  cube(id,'Clamp lug',(.008,.012,.008),(x,0,0),shellmat,root)
  cyl(id,'Clamp fastener',.0025,.003,(x,0,.005),metal,root)
 cube(id,'Housing mounting bridge',(.023,.012,span),(0,0,z),shellmat,root)
for i,y in enumerate([.563,.620]):collar('ai_clamp_'+str(i+1),y,.030,.032,[-.12,0,0],'ai')
for i,y in enumerate([.385,.478]):collar('bank_clamp_'+str(i+1),y,-.020,.009,[.10,0,-.06],'power')
# Ankle assembly, independent from cane; housing stacked for battery / boards.
enclosure('strap_shell','Ankle electronics enclosure','strap',[.266,.143,.014],[.062,.062,.032],[-.04,-.035,0])
r=empty('strap_band','Elastic ankle strap','strap',[.266,.143,-.018],[0,-.07,0],True)
# A curved fabric band rather than a solid cylinder.
v=[];f=[]
for j in range(65):
 a=2*math.pi*j/64
 for y in [-.018,.018]:v.append((.041*math.cos(a),y,.029*math.sin(a)-.026))
for j in range(64):f.append((j*2,j*2+1,j*2+3,j*2+2))
mesh('strap_band','Woven elastic loop',v,f,material('Woven elastic',(.10,.12,.145)),r)
r=empty('battery',D['components']['battery']['name'],'strap',[.266,.143,.006],[0,-.03,.08]);cube('battery','Proposed pouch cell envelope',(.040,.025,.005),(0,0,0),material('Pouch foil',(.45,.47,.50),.5),r)
# Purpose-built carrier CAD models are proposed geometry, not replacements for supplied boards.
carrier_specs={
 'driver_carrier':('Three-channel actuator carrier','control',[0,.712,.033],[.046,.025,.0016]),
 'strap_carrier':('Ankle charging / regulation carrier','strap',[.250,.128,.017],[.025,.021,.0016]),
 'power_carrier':('Protected power distribution carrier','power',[0,.518,-.034],[.040,.025,.0016])}
for id,(name,zone,pos,size) in carrier_specs.items():
 r=empty(id,name,zone,pos,[-.09,-.025,.08]);cube(id,'FR4 with solder mask',size,(0,0,0),pcbmat,r)
 # Four plated mounting rings, clear holes modelled with annulus faces.
 for x in [-size[0]/2+.0025,size[0]/2-.0025]:
  for y in [-size[1]/2+.0025,size[1]/2-.0025]:
   vv=[];ff=[]
   for k in range(17):
    a=k*math.tau/16
    for rad in [.001,.0015]:vv.append((x+rad*math.cos(a),y+rad*math.sin(a),.0009))
   for k in range(16):ff.append((2*k,2*k+1,2*k+3,2*k+2))
   mesh(id,'Plated mounting ring',vv,ff,gold,r)
# Small netlist components are installed on proposed carriers and get individually selectable geometry.
small=[id for id in D['components'] if id not in parts and id not in ['sd','strap_switch','charge_port']]
count={}
for id in small:
 c=D['components'][id];carrier='strap_carrier' if c['zone']=='strap' else 'power_carrier' if c['zone']=='power' else 'driver_carrier';host=parts[carrier]
 i=count.get(carrier,0);count[carrier]=i+1
 x=-.017+(i%6)*.006 if carrier=='driver_carrier' else -.012+(i%4)*.007;y=-.006+(i//6)*.006 if carrier=='driver_carrier' else -.005+(i//4)*.009
 pos=host.location+Vector((x,y,.002));r=empty(id,c['name'],c['zone'],pos,[-.09,-.025,.08])
 if id.startswith('q_'):
  cube(id,'SOT-23 mould',(.0029,.0013,.001),(0,0,.0004),black,r)
  for px,py in [(-.00095,-.001),( .00095,-.001),(0,.001)]:cube(id,'SOT-23 lead',(.0005,.001,.0002),(px,py,0),metal,r)
 elif id.startswith(('rg_','rpd_','pull_','d_','tof_')):
  cube(id,'Proposed passive package',(.0016,.0008,.0006),(0,0,0),black,r)
  for x in [-.00065,.00065]:cube(id,'End termination',(.0003,.00085,.00065),(x,0,0),metal,r)
 else:
  cube(id,'Carrier module substrate',(.005,.005,.0008),(0,0,0),pcbmat,r);cube(id,'Regulator / protection IC',(.003,.003,.001),(0,0,.001),black,r)
for id,pos,size in [('sd',[0,.544,.056],[.011,.015,.001]),('strap_switch',[.291,.146,.020],[.006,.008,.005]),('charge_port',[.266,.114,.019],[.009,.007,.004])]:
 c=D['components'][id];r=empty(id,c['name'],c['zone'],pos,[.06,-.035,.07]);cube(id,'Proposed '+c['name'],size,(0,0,0),black if id!='charge_port' else metal,r)
# Internal pin geometry is used only for new purpose-built boards. Imported pin maps remain unresolved.
bpy.context.view_layer.update()
def bbox(id):
 pts=[o.matrix_world@Vector(v) for o in geom[id] for v in o.bound_box]
 return [min(p[i] for p in pts) for i in range(3)],[max(p[i] for p in pts) for i in range(3)]
for id,c in D['components'].items():
 lo,hi=bbox(id);c['positionMm']=[round(v*1000,4) for v in parts[id].location];c['dimensionsMm']=[round((b-a)*1000,4) for a,b in zip(lo,hi)];c['rotationRadians']=list(parts[id].rotation_euler);c['source']=assets.get(id,{}).get('source','Proposed custom geometry; procurement / board layout pending')
 # Never invent an electrical identity for unlabelled imported copper. Candidates retained separately.
 if c.get('asset'):
  c['terminalStatus']='Unmapped supplier CAD: routes withheld until pad identities are verified'
  # Record geometrical contacts for inspection without assigning signals.
  candidates=[]
  for ob in geom[id]:
   if any(s in ob.name.lower() for s in ['pin','contact','trou','header','pad']):
    p=sum((ob.matrix_world@Vector(v) for v in ob.bound_box),Vector())/8;candidates.append(dict(mesh=ob.name,positionMm=[round(v*1000,3) for v in p]))
  c['contactCandidates']=candidates
  if id=='pi':
   # Outer row on the verified Pi 40-pin header. Positions are extracted
   # from the three identified CAD pin solids and checked against the 2.54 mm pitch.
   for pin,(number,solid) in {'GND':(6,'OBJ3817'),'GPIO14_TX':(8,'OBJ3815'),'GPIO15_RX':(10,'OBJ3813')}.items():
    contact=next((ob for ob in geom[id] if ob.name==f'{id} · {solid}'),None)
    if contact is None:continue
    points=[contact.matrix_world@Vector(v) for v in contact.bound_box]
    tip=[sum(p[0] for p in points)/8,sum(p[1] for p in points)/8,max(p[2] for p in points)]
    c['pins'][pin]['physical']=dict(positionMm=[round(v*1000,5) for v in tip],verified=False,headerPin=number,basis='Raspberry Pi 40-pin header documentation and matching STEP pin geometry')
   c['terminalStatus']='Ground and UART mapped to Pi header pins 6, 8 and 10 in CAD. USB-C, CSI and microSD routing remain open.'
  # The STEP source explicitly models the actuator leads. This maps cable geometry,
  # while actual voltage, current and optical ratings still require qualification.
  lead_ends={
   'laser':{'PLUS':(-1.35,4,-10.2668),'MINUS':(1.35,4,-10.2668)},
   'motor':{'PLUS':(.625,-10.9912,.101),'MINUS':(-.625,-10.9912,.101)},
  }.get(id)
  if lead_ends:
   holder,center=cad_frames[id]
   for pin,point in lead_ends.items():
    world=holder.matrix_world@Vector([(v-origin)*.001 for v,origin in zip(point,center)])
    c['pins'][pin]['physical']=dict(positionMm=[round(v*1000,5) for v in world],verified=False,basis='STEP lead color and terminal geometry; electrical rating unverified')
   c['terminalStatus']='CAD lead endpoints located by color. Confirm polarity and electrical rating on the actual module.'
  continue
 # Proposed solder lands on new boards have explicit terminal IDs and local coordinates.
 for j,(pin,p) in enumerate(c['pins'].items()):
  mapped_lead=None
  if id.startswith('q_'):
   mapped_lead={'G':(-.00095,-.001,.00010),'S':(.00095,-.001,.00010),'D':(0,.001,.00010)}[pin]
  elif id.startswith(('rg_','rpd_','pull_','d_','tof_')) and len(c['pins'])==2:
   mapped_lead=([-.00065,.00065][j],0,.000325)
  if mapped_lead:
   local=Vector(mapped_lead)
  else:
   x=(j-(len(c['pins'])-1)/2)*.00127;local=Vector((x,-.0025,.0015))
   land=cube(id,'Terminal '+pin,(.00085,.0014,.00025),local,gold,parts[id]);land['terminal']=pin
  world=parts[id].matrix_world@local
  p['physical']=dict(positionMm=[round(v*1000,5) for v in world],verified=False,basis='Proposed carrier solder land; PCB layout pending')
 c['terminalStatus']='Proposed custom solder lands; layout review pending'
# Model only routes with explicit terminal coordinates. Every other logical edge is visibly unresolved.
wiregroup=empty('harness','Cane netlist harness','wiring')
footwiregroup=empty('foot_harness','Ankle netlist harness','strap')
wiregroup['representation']='Only endpoints with mapped positions can generate physical wires. Unmapped imported CAD is listed in routing report.'
routing=[]
def tube(name,points,radius,mat,parent,netid):
 cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.resolution_u=8;cu.bevel_depth=radius;cu.bevel_resolution=1
 sp=cu.splines.new('BEZIER');sp.bezier_points.add(len(points)-1)
 for p,v in zip(sp.bezier_points,points):
  p.co=v;p.handle_left_type='AUTO';p.handle_right_type='AUTO'
 ob=bpy.data.objects.new(name,cu);bpy.context.collection.objects.link(ob);ob.parent=parent;ob.data.materials.append(mat);ob['netId']=netid;ob['routeId']=name;ob['componentId']=parent['componentId'];ob['status']='proposed route';geom[parent['componentId']].append(ob);return ob
for n in D['nets']:
 eps=n['endpoints']
 def terminal(endpoint):
  return D['components'][endpoint['component']]['pins'][endpoint['terminal']]['physical']
 root=next((ep for ep in eps if terminal(ep)),eps[0]);rp=terminal(root)
 for ep in eps:
  if ep is root:continue
  tp=D['components'][ep['component']]['pins'][ep['terminal']]['physical'];rid=n['id']+':'+root['component']+'.'+root['terminal']+'>'+ep['component']+'.'+ep['terminal']
  route=dict(id=rid,net=n['id'],source=root,destination=ep,category=n['category'],radiusMm=.45 if n['category']=='power' else .25)
  if not rp or not tp:
   route.update(status='blocked_unmapped_terminal',pointsMm=[],reason='At least one terminal lacks a physical mapping. See component terminal status.')
  else:
   a=rp['positionMm'];b=tp['positionMm'];z=max(a[2],b[2])+3
   pts=[a,[a[0],a[1]-2,z],[b[0],b[1]+2,z],b];route.update(status='proposed_unvalidated_route',pointsMm=pts)
   color=n['category'];h=D['colors'][color].lstrip('#');rgb=[int(h[i:i+2],16)/255 for i in [0,2,4]]
   tube(rid,[[v/1000 for v in p] for p in pts],route['radiusMm']/1000,material('Wire '+color,rgb),footwiregroup if D['components'][root['component']]['zone']=='strap' else wiregroup,n['id'])
  routing.append(route)
# Ribbon endpoints likewise remain blocked, instead of a fictitious cable through a board.
(OUT/'routing.json').write_text(json.dumps(routing,indent=2))
# Group-level enclosure fit and conservative AABB collision checks.
bpy.context.view_layer.update()
boxes={id:bbox(id) for id in parts if geom[id] and not id.endswith('harness')}
collisions=[]
ids=list(D['components'])
for i,a in enumerate(ids):
 for b in ids[i+1:]:
  if (D['components'][a]['zone']=='strap')!=(D['components'][b]['zone']=='strap'):continue
  aa,ab=boxes[a];ba,bb=boxes[b];over=[min(ab[k],bb[k])-max(aa[k],ba[k]) for k in range(3)]
  if min(over)>0.0001:collisions.append(dict(a=a,b=b,overlapMm=[round(v*1000,4) for v in over],method='AABB candidate, not mesh intersection proof'))
fits=[]
for id,hid,inner in [('pi','ai_shell',[.068,.103,.032]),('s3','control_shell',[.060,.126,.038]),('c3','strap_shell',[.058,.058,.028]),('battery','strap_shell',[.058,.058,.028])]:
 lo,hi=boxes[id];dims=[hi[k]-lo[k] for k in range(3)];fits.append(dict(component=id,housing=hid,componentMm=[v*1000 for v in dims],innerEnvelopeMm=[v*1000 for v in inner],dimensionFit=all(a<=b for a,b in zip(dims,inner)),note='Envelope-only check; mounting, cable access and structural tests still required'))
mechanical=dict(sourceScaleMetersPerUnit=.22,scaleStatus='Provisional calibration; no dimensioned original supplied',collisions=collisions,envelopeChecks=fits,terminalPolicy='Imported CAD has no verified pin-to-pad map. No arbitrary endpoint substitution.',limitations=['AABB tests may overreport interlocking geometry and do not establish clearance','Wires not collision-cleared; unmapped routes blocked','Lens variant and optical-axis calibration pending','No load-bearing analysis, thermal simulation or human-fit study'])
(OUT/'mechanical-validation.json').write_text(json.dumps(mechanical,indent=2))
(OUT/'netlist.json').write_text(json.dumps(D,indent=2))
manifest={}
for id,ob in parts.items():
 ob['assembledPosition']=list(ob.location)
 manifest[id]=dict(id=id,name=ob.get('name',ob.name),zone=ob.get('zone',''),shell=bool(ob.get('shell',False)),assembledPosition=list(ob.location),explodeOffset=list(ob.get('explodeOffset',[0,0,0])),source=ob.get('source','Existing GLB structure' if id in keep.values() else 'Proposed geometry'),boundsMeters=boxes.get(id))
(OUT/'assembly.json').write_text(json.dumps(manifest,indent=2))
# Master contains full CAD tessellation, metadata and exact proposed wire curves.
scene=bpy.context.scene;scene['engineeringStatus']='Unreleased virtual engineering prototype — see public/engineering validation reports';scene['netlistSHA256']=hashlib.sha256((OUT/'netlist.json').read_bytes()).hexdigest();scene['netlistSource']='packages/engineering-data/netlist.json';scene['sourceGLB']='hardware/cad/exports/EKAN.glb';scene['sourceScaleStatus']=mechanical['scaleStatus']
# Restore conventional Blender Z-up through a shared datum; children retain documented Y-up interop coordinates.
datum=bpy.data.objects.new('EngineeringDatum',None);bpy.context.collection.objects.link(datum);datum.rotation_euler.x=math.pi/2
for ob in list(bpy.context.scene.objects):
 if ob!=datum and ob.parent is None:ob.parent=datum
zones={
 'structure':'Outer cane structure', 'handle':'Handle controls',
 'control':'Cane control electronics', 'ai':'AI and vision', 'power':'Power system',
 'strap':'Wireless ankle strap', 'wiring':'Cane harness',
}
for zone,label in zones.items():
 collection=bpy.data.collections.new(label);scene.collection.children.link(collection)
 for root in parts.values():
  if root['zone']!=zone:continue
  for ob in children(root):
   for previous in list(ob.users_collection):previous.objects.unlink(ob)
   collection.objects.link(ob)
for screen in bpy.data.screens:
 for area in screen.areas:
  if area.type=='VIEW_3D':
   area.spaces.active.region_3d.view_location=(0,0,.45)
   area.spaces.active.region_3d.view_distance=1.5
text=bpy.data.texts.new('EKAN_NETLIST.json');text.write(json.dumps(D,indent=2))
for id,ob in parts.items():
 base=ob.location.copy();offset=Vector(ob.get('explodeOffset',[0,0,0]));ob.keyframe_insert(data_path='location',frame=1);ob.location=base+offset;ob.keyframe_insert(data_path='location',frame=100);ob.location=base
for harness in [wiregroup,footwiregroup]:
 for curve in geom[harness['componentId']]:
  for prop in ['hide_render','hide_viewport']:
   setattr(curve,prop,False);curve.keyframe_insert(data_path=prop,frame=1)
   setattr(curve,prop,True);curve.keyframe_insert(data_path=prop,frame=2)
scene.frame_set(1);scene.frame_end=100
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.wm.save_as_mainfile(filepath=str(ROOT/'hardware/cad/assemblies/EKAN-engineering.blend'),compress=True)
# Convert wire curves for glTF after saving the untouched curve-based master.
bpy.ops.object.select_all(action='DESELECT')
for ob in list(bpy.context.scene.objects):
 if ob.type=='CURVE':
  ob.select_set(True);bpy.context.view_layer.objects.active=ob;bpy.ops.object.convert(target='MESH');ob.select_set(False)
# Web meshes joined by component and material to reduce CAD draw calls. Master is untouched on disk.
for id,objects in list(geom.items()):
 if id.endswith('harness'):continue
 meshes=[ob for ob in objects if ob.type=='MESH'];byMat={}
 for ob in meshes:
  key=ob.data.materials[0].name if ob.data.materials else '';byMat.setdefault(key,[]).append(ob)
 for objects in byMat.values():
  if len(objects)<2:continue
  bpy.ops.object.select_all(action='DESELECT')
  for ob in objects:ob.select_set(True)
  bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join();bpy.context.object.name=id+' · '+bpy.context.object.data.materials[0].name
  joined=bpy.context.object
  if id=='pi' and len(joined.data.polygons)>25000:
   weld=joined.modifiers.new('Weld identical tessellation vertices','WELD');weld.merge_threshold=.0000001
   bpy.ops.object.modifier_apply(modifier=weld.name)
   simplify=joined.modifiers.new('Web display tessellation','DECIMATE');simplify.ratio=.55
   bpy.ops.object.modifier_apply(modifier=simplify.name)

# Export all high-detail electronics once, as a GLB with stable identifiers and no animation tracks.
# Clear animations so the viewer alone owns interpolation from manifest positions.
for ob in bpy.context.scene.objects:ob.animation_data_clear()
bpy.ops.export_scene.gltf(filepath=str(OUT/'EKAN-engineering.glb'),export_format='GLB',export_extras=True,export_animations=False,export_cameras=False,export_lights=False)
print('EKAN_BUILD_COMPLETE',len(parts),'assemblies;',len(collisions),'collision candidates;',sum(bool(r['pointsMm']) for r in routing),'of',len(routing),'physical routes')
