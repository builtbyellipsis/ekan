"""Optional native OpenCascade conversion for the unusually large Pi STEP.
Install cadquery-ocp in an isolated venv; input remains unchanged.
"""
import pathlib,json,gzip,time
from OCP.STEPCAFControl import STEPCAFControl_Reader
from OCP.TDocStd import TDocStd_Document
from OCP.TCollection import TCollection_ExtendedString
from OCP.XCAFDoc import XCAFDoc_DocumentTool, XCAFDoc_ColorGen, XCAFDoc_ColorSurf
from OCP.TDF import TDF_Label
try:
 from OCP.TDF import TDF_LabelSequence
except ImportError:
 from OCP.OCP.collections import Sequence_TDF_Label as TDF_LabelSequence
from OCP.TDataStd import TDataStd_Name
from OCP.TopLoc import TopLoc_Location
from OCP.BRepMesh import BRepMesh_IncrementalMesh
from OCP.TopAbs import TopAbs_FACE,TopAbs_REVERSED
from OCP.TopoDS import TopoDS
from OCP.TopExp import TopExp_Explorer
from OCP.BRep import BRep_Tool
from OCP.Quantity import Quantity_Color
as_face = getattr(TopoDS, "Face_s", None) or TopoDS.Face
R=pathlib.Path(__file__).resolve().parents[2]
source='rpi-5b_with_graphics.step';started=time.time()
doc=TDocStd_Document(TCollection_ExtendedString('EKAN'))
reader=STEPCAFControl_Reader();reader.SetColorMode(True);reader.SetNameMode(True)
print('Native STEP read',flush=True);status=reader.ReadFile(str(R/'hardware/cad/components'/source));print('Read status',status,'elapsed',time.time()-started,flush=True)
assert reader.Transfer(doc),'STEP transfer failed'
st=XCAFDoc_DocumentTool.ShapeTool_s(doc.Main());ct=XCAFDoc_DocumentTool.ColorTool_s(doc.Main())
roots=TDF_LabelSequence();st.GetFreeShapes(roots)
meshes=[];lo=[float('inf')]*3;hi=[-float('inf')]*3

def name(label):
 n=TDataStd_Name()
 return n.Get().ToExtString() if label.FindAttribute(TDataStd_Name.GetID_s(),n) else 'Pi CAD solid'
def color(label,inherited):
 q=Quantity_Color()
 for t in [XCAFDoc_ColorSurf,XCAFDoc_ColorGen]:
  if ct.GetColor_s(label,t,q):return [q.Red(),q.Green(),q.Blue()]
 return inherited

def walk(label,loc,inherited):
 col=color(label,inherited)
 if st.IsReference_s(label):
  target=TDF_Label();st.GetReferredShape_s(label,target);walk(target,loc.Multiplied(st.GetLocation_s(label)),col);return
 if st.IsAssembly_s(label):
  seq=TDF_LabelSequence();st.GetComponents_s(label,seq)
  for i in range(1,seq.Length()+1):walk(seq.Value(i),loc,col)
  return
 shape=st.GetShape_s(label).Moved(loc)
 if shape.IsNull():return
 BRepMesh_IncrementalMesh(shape,.08,False,.35,True).Perform()
 exp=TopExp_Explorer(shape,TopAbs_FACE);p=[];indices=[]
 while exp.More():
  face=as_face(exp.Current());floc=TopLoc_Location();tri=BRep_Tool.Triangulation_s(face,floc)
  if tri:
   offset=len(p)//3;transform=floc.Transformation()
   for j in range(1,tri.NbNodes()+1):
    v=tri.Node(j).Transformed(transform);xyz=[v.X(),v.Y(),v.Z()];p.extend(xyz)
    for a in range(3):lo[a]=min(lo[a],xyz[a]);hi[a]=max(hi[a],xyz[a])
   reverse=face.Orientation()==TopAbs_REVERSED
   for j in range(1,tri.NbTriangles()+1):
    a,b,c=tri.Triangle(j).Get()
    if reverse:b,c=c,b
    indices.extend([offset+a-1,offset+b-1,offset+c-1])
  exp.Next()
 if indices:meshes.append(dict(name=name(label),color=col or [.55,.58,.6],positions=p,indices=indices))
 if len(meshes)%100==0:print('Solids',len(meshes),'elapsed',round(time.time()-started),flush=True)
for i in range(1,roots.Length()+1):walk(roots.Value(i),TopLoc_Location(),None)
assert meshes
path=R/'hardware/cad/tessellation/pi.json.gz'
with gzip.open(path,'wt') as f:json.dump(dict(source=source,meshes=meshes),f,separators=(',',':'))
inv=R/'hardware/cad/cad-inventory.json';report=json.loads(inv.read_text());report['pi']=dict(source=source,min=lo,max=hi,dimensionsMm=[b-a for a,b in zip(lo,hi)],triangles=sum(len(m['indices'])//3 for m in meshes),meshes=len(meshes),converter='Native OpenCascade STEPCAFControl; 0.08mm deflection, 0.35rad angle')
inv.write_text(json.dumps(report,indent=2));print('COMPLETE',report['pi'],'seconds',time.time()-started,flush=True)
