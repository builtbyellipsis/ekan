"""Create the proposed system interconnect. No supplier pin mapping is inferred as verified."""
import json,pathlib
out=pathlib.Path(__file__).resolve().parents[2]/'packages/engineering-data';out.mkdir(exist_ok=True)
C={};N=[]
def component(id,name,zone,purpose,pins,asset=None,**kw):
 C[id]=dict(id=id,name=name,zone=zone,purpose=purpose,asset=asset,pins={p:dict(voltage=v,kind=k,physical=None) for p,v,k in pins},**kw)
def pins(names,v=3.3,kind='signal'):return [(n,v,kind) for n in names.split()]
component('s3','ESP32-S3 N16R8','control','Immediate sensor processing, BLE reception and local cue control.',pins('GPIO4 GPIO5 GPIO6 GPIO7 GPIO8 GPIO9 GPIO10 GPIO11 GPIO12 GPIO16 GPIO17')+pins('5V',5,'power_in')+pins('GND',0,'ground'),'s3',identity='GOOUUU file says N16R8, but its geometry names ESP32-S3-WROOM-2 and uses 21-pin header rows. Check the actual module and header map.',interfaces=['I2C','UART 3.3V','BLE','GPIO'])
component('pi','Raspberry Pi 5 · 4GB target','ai','Onboard vision, experimental gait inference, local analytics and Wi-Fi alert requests.',pins('GPIO14_TX GPIO15_RX')+pins('GND',0,'ground')+pins('USB_C_5V',5,'power_in')+pins('CAM0',None,'ribbon')+pins('SD',None,'storage'),'pi',identity='Pi 5 CAD; RAM capacity not identifiable from geometry',interfaces=['UART 3.3V','CSI-2','Wi-Fi','microSD'])
component('camera','Camera Module 3 · Wide target','ai','Forward scene context for experimental doorway and obstacle recognition.',pins('CSI',None,'ribbon'),'camera',identity='Camera Module 3 source; Wide lens variant not verified from CAD',interfaces=['CSI-2 22-to-15-pin ribbon'])
component('sd','64GB microSD','ai','Operating system, models, calibration and event history.',pins('CONTACTS',None,'storage'),interfaces=['microSD'],identity='Proposed removable storage')
for id,zone in [('imu','control'),('foot_imu','strap')]:
 component(id,'GY-521 / MPU6050'+(' · ankle' if zone=='strap' else ' · cane'),zone,'Rigidly mounted 6-axis acceleration and angular-rate sensing.',pins('SDA SCL INT')+pins('VCC',3.3,'power_in')+pins('GND AD0',0,'ground'),'imu',identity='Breakout regulator and pull-ups need board inspection',interfaces=['I2C 0x68','interrupt'])
component('tof','VL53L5CX breakout','control','Coarse 8×8 multizone time-of-flight distance sensing.',pins('SDA SCL INT LPn I2C_RST')+pins('VCC',3.3,'power_in')+pins('GND',0,'ground'),'tof',identity='Aliexpress breakout; 3.3V host compatibility is a release blocker',interfaces=['I2C 0x29','interrupt'])
for id,name,asset in [('laser','Line laser · qualification pending','laser'),('buzzer','Active buzzer · rating pending','buzzer'),('motor','10mm coin vibration motor','motor')]:
 component(id,name,'handle' if id=='motor' else 'control','Visual floor cue.' if id=='laser' else 'Auditory rhythmic / local alarm cue.' if id=='buzzer' else 'Tactile grip cue.',pins('PLUS',3.0 if id=='motor' else 5,'power_in')+pins('MINUS',None,'load_return'),asset,identity='Supply/current and optical class unverified; not released for energizing',interfaces=['Switched supply'])
for id,name,gpio in [('manual','Manual cue button','GPIO11'),('sos','SOS / cancel button','GPIO12')]:
 component(id,name,'handle','Momentary active-low input; debounce in firmware.',pins('SIGNAL')+pins('GND',0,'ground'),interfaces=['GPIO with external 10k pull-up'])
component('c3','ESP32-C3 SuperMini','strap','Reads ankle IMU and transmits gait samples over BLE. No wired link to cane.',pins('GPIO4 GPIO5 GPIO6')+pins('3V3',3.3,'power_in')+pins('GND',0,'ground'),'c3',identity='SuperMini variant and pin-label orientation require continuity verification',interfaces=['I2C','BLE'])
component('bank','Protected dual-output power bank · selection pending','power','Independent Pi and auxiliary regulated outputs; simultaneous load rating must be verified.',pins('PI_5V AUX_5V',5,'power_out')+pins('GND',0,'ground'),'power',identity='Existing powerbank CAD retained; electrical rating unknown',interfaces=['USB-C PD 5V/5A target','auxiliary 5V/1A target'])
component('battery','Protected 1S LiPo · 500mAh target','strap','Independent ankle battery. Cell protection and charging limits require supplier verification.',pins('PLUS',4.2,'power_out')+pins('MINUS',0,'ground'),interfaces=['Protected 1S LiPo'],identity='Proposed 40×25×5 mm maximum envelope; no supplier CAD')
component('charger','MCP73831 charger carrier','strap','100mA charging target; wear power switched OFF during charging, no load sharing.',pins('USB5',5,'power_in')+pins('BAT',4.2,'power_out')+pins('GND',0,'ground'),interfaces=['5V USB input','1S 4.2V charge'],identity='Proposed carrier; RPROG 10k, capacitors per datasheet, charge interlock required')
component('strap_reg','TPS63031 3.3V buck-boost carrier','strap','Regulates battery across discharge; C3 radio transient capacity requires bench testing.',pins('VIN',4.2,'power_in')+pins('OUT',3.3,'power_out')+pins('GND',0,'ground'),interfaces=['1S input','3.3V target 300mA budget'],identity='Proposed reference-design carrier, not PCB release')
for id,name,zone,ps in [('pi_fuse','Pi branch eFuse / switch','power',[('IN',5,'power_in'),('OUT',5,'power_out'),('GND',0,'ground')]),('aux_fuse','Auxiliary 1A fuse / switch','power',[('IN',5,'power_in'),('OUT',5,'power_out'),('GND',0,'ground')]),('sensor_reg','3.3V sensor regulator carrier','control',[('IN',5,'power_in'),('OUT',3.3,'power_out'),('GND',0,'ground')]),('motor_reg','3.0V actuator regulator carrier','control',[('IN',5,'power_in'),('OUT',3,'power_out'),('GND',0,'ground')]),('strap_switch','Foot power switch','strap',[('IN',4.2,'power_in'),('OUT',4.2,'power_out')])]:
 component(id,name,zone,'Power distribution and protection; ratings require validation.',ps,interfaces=['power'],identity='Proposed carrier / component; exact procurement pending')

def net(id,category,voltage,ends,notes='',**kw):
 N.append(dict(id=id,category=category,voltage=voltage,endpoints=[dict(component=a,terminal=b) for a,b in ends],notes=notes,status='proposed',**kw))
net('MAIN_PI_INPUT','power',5,[('bank','PI_5V'),('pi_fuse','IN')],wireAwg=20)
net('PI_REGULATED_5V','power',5,[('pi_fuse','OUT'),('pi','USB_C_5V')],'Use rated USB-C cable preserving required PD/CC negotiation; never splice or assume 5A negotiation.',wireAwg=20)
net('AUX_INPUT','power',5,[('bank','AUX_5V'),('aux_fuse','IN')],wireAwg=24)
net('CANE_5V','power',5,[('aux_fuse','OUT'),('s3','5V'),('sensor_reg','IN'),('motor_reg','IN'),('laser','PLUS'),('buzzer','PLUS')],'Laser and buzzer supply CONDITIONAL on module qualification.',wireAwg=24)
net('SENSOR_3V3','power',3.3,[('sensor_reg','OUT'),('imu','VCC'),('tof','VCC'),('tof','LPn')],'ToF breakout compatibility pending; LPn held high. Regulator design pending.',wireAwg=28)
net('MOTOR_3V0','power',3,[('motor_reg','OUT'),('motor','PLUS')],'Verify motor 310-103 operating rating before energizing.',wireAwg=28)
for id,ctrl,dev,term,cat in [('CANE_SDA','GPIO8','imu','SDA','i2c_sda'),('CANE_SCL','GPIO9','imu','SCL','i2c_scl')]:net(id,cat,3.3,[('s3',ctrl),(dev,term),('tof',term)])
net('TOF_IRQ','interrupt',3.3,[('tof','INT'),('s3','GPIO4')],'Configure input and confirm breakout pull-up voltage.')
net('CANE_IMU_IRQ','interrupt',3.3,[('imu','INT'),('s3','GPIO5')])
component('tof_reset_pull','47k ToF reset pull-down','control','Active-high I2C reset held low per ST datasheet; check existing breakout resistors.',pins('A B'),valueOhm=47000,interfaces=['passive'])
net('TOF_RESET_LOW','gpio',3.3,[('tof','I2C_RST'),('tof_reset_pull','A')],'47k pull-down to common ground; verify breakout exposes pin.')
for rid,terminal in [('tof_lpn_pull','LPn'),('tof_irq_pull','INT')]:
 component(rid,'47k ToF '+terminal+' pull-up','control','Populate only if not present on selected breakout.',pins('A B'),valueOhm=47000,interfaces=['passive'])
 if terminal=='LPn':
  rail=next(n for n in N if n['id']=='SENSOR_3V3');rail['endpoints']=[e for e in rail['endpoints'] if not (e['component']=='tof' and e['terminal']=='LPn')]
  net('TOF_LPN_ENABLE','gpio',3.3,[('tof','LPn'),(rid,'A')])
 else:next(n for n in N if n['id']=='TOF_IRQ')['endpoints'].append(dict(component=rid,terminal='A'))
 next(n for n in N if n['id']=='SENSOR_3V3')['endpoints'].append(dict(component=rid,terminal='B'))
net('PI_TX_TO_S3_RX','uart',3.3,[('pi','GPIO14_TX'),('s3','GPIO17')],'Pi header physical pin 8 → proposed S3 GPIO17. Configure UART GPIO matrix explicitly.')
net('S3_TX_TO_PI_RX','uart',3.3,[('s3','GPIO16'),('pi','GPIO15_RX')],'S3 GPIO16 → Pi physical pin 10. Enable Pi5 header UART overlay and disable console.')
for id,gpio in [('manual','GPIO11'),('sos','GPIO12')]:net(id.upper()+'_INPUT','gpio',3.3,[('s3',gpio),(id,'SIGNAL')])
for target,gpio in [('laser','GPIO6'),('buzzer','GPIO7'),('motor','GPIO10')]:
 q='q_'+target;r='rg_'+target;pd='rpd_'+target
 component(q,'AO3400A · '+target+' low-side MOSFET','control','3.3V gate-compatible low-side load switch; never drive load directly from MCU.',[('G',3.3,'signal'),('D',None,'load_return'),('S',0,'ground')],interfaces=['SOT-23: G1 S2 D3'],identity='Proposed AO3400A, dissipation and stall current pending')
 for rid,rname,value in [(r,'Gate resistor',100),(pd,'Gate pull-down',100000)]:component(rid,rname+' · '+target,'control','Gate conditioning; '+str(value)+' ohm.',pins('A B'),valueOhm=value,interfaces=['passive'])
 net(target.upper()+'_CONTROL','gpio',3.3,[('s3',gpio),(r,'A')])
 net(target.upper()+'_GATE','driver',3.3,[(r,'B'),(q,'G'),(pd,'A')])
 ends=[(q,'D'),(target,'MINUS')]
 if target!='laser':
  d='d_'+target;component(d,'1N5819 flyback diode · '+target,'control','Cathode to positive rail; anode to switched load return.',[('A',None,'load_return'),('K',None,'passive')],interfaces=['diode'],identity='Proposed diode; confirm actuator inductance/current')
  ends.append((d,'A'));rail=next(n for n in N if n['id']==('MOTOR_3V0' if target=='motor' else 'CANE_5V'));rail['endpoints'].append(dict(component=d,terminal='K'))
 net(target.upper()+'_SWITCHED_RETURN','driver',None,ends)
# External pull-ups. Actual breakout parallel pull-ups must be measured and adjusted.
for sig in ['CANE_SDA','CANE_SCL','FOOT_SDA','FOOT_SCL','MANUAL_INPUT','SOS_INPUT']:
 zone='strap' if sig.startswith('FOOT') else 'control';rid='pull_'+sig.lower()
 component(rid,(('2.2k cane I2C pull-up' if sig.startswith('CANE') else '4.7k ankle I2C pull-up') if 'INPUT' not in sig else '10k button pull-up')+' · '+sig,zone,'Populate only after checking existing parallel board pull-ups.',pins('A B'),valueOhm=10000 if 'INPUT' in sig else 2200 if sig.startswith('CANE') else 4700,interfaces=['passive'])
 if not sig.startswith('FOOT'):
  next(n for n in N if n['id']==sig)['endpoints'].append(dict(component=rid,terminal='A'))
  next(n for n in N if n['id']=='SENSOR_3V3')['endpoints'].append(dict(component=rid,terminal='B'))
net('FOOT_BATTERY','power',4.2,[('battery','PLUS'),('charger','BAT'),('strap_switch','IN')],'Protected cell only. Switch OFF during charging.',wireAwg=28)
net('FOOT_SWITCHED_BATTERY','power',4.2,[('strap_switch','OUT'),('strap_reg','VIN')],wireAwg=28)
net('FOOT_3V3','power',3.3,[('strap_reg','OUT'),('c3','3V3'),('foot_imu','VCC'),('pull_foot_sda','B'),('pull_foot_scl','B')],'Never connect USB and external 3V3 until SuperMini backfeed paths are verified.')
net('FOOT_SDA','i2c_sda',3.3,[('c3','GPIO4'),('foot_imu','SDA'),('pull_foot_sda','A')])
net('FOOT_SCL','i2c_scl',3.3,[('c3','GPIO5'),('foot_imu','SCL'),('pull_foot_scl','A')])
net('FOOT_IMU_IRQ','interrupt',3.3,[('c3','GPIO6'),('foot_imu','INT')])
component('charge_port','Foot USB charging port','strap','5V charge-only input; switch wearable electronics off during charge.',pins('5V',5,'power_out')+pins('GND',0,'ground'),interfaces=['USB 5V'])
net('FOOT_CHARGE_5V','power',5,[('charge_port','5V'),('charger','USB5')])
for zone,nid in [('cane','CANE_GND'),('strap','FOOT_GND')]:
 ends=[]
 for id,c in C.items():
  if (c['zone']=='strap')!=(zone=='strap'):continue
  for p in ['GND','MINUS' if id=='battery' else 'S' if id.startswith('q_') else '', 'B' if id.startswith('rpd_') or id=='tof_reset_pull' else '', 'AD0' if id in ['imu','foot_imu'] else '']:
   if p and p in c['pins']:
    c['pins'][p]['voltage']=0;c['pins'][p]['kind']='ground';ends.append((id,p))
 net(nid,'ground',0,ends,wireAwg=26)
net('CAMERA_CSI','ribbon',None,[('pi','CAM0'),('camera','CSI')],'22-pin 0.5mm Pi5 to 15-pin 1mm camera ribbon, correct contact orientation; not GPIO wires.')
net('LOCAL_STORAGE','storage',None,[('pi','SD'),('sd','CONTACTS')],'Board slot contact group; not external wire.')
features=[
 ('Adaptive multimodal cues',['imu','foot_imu','s3','pi','laser','buzzer','motor'],'Configured preferences and experimentally measured responses guide visual, auditory and tactile cue selection. Local S3 cueing remains available without the Pi.'),
 ('Foot + cane sensor fusion',['foot_imu','c3','s3','imu','pi'],'Ankle IMU → C3 → wireless BLE → S3; cane IMU joins the stream. Timestamp alignment and packet-loss handling require firmware validation.'),
 ('Fall detection & caregiver alerts',['foot_imu','imu','s3','pi','buzzer','sos'],'Suspected fall → local alarm → confirmation / cancel interval → Wi-Fi notification request. Offline: retain local alarm and queue event. Delivery is not guaranteed.'),
 ('Gait analytics',['foot_imu','c3','imu','s3','pi','sd'],'Step timing, variability and event history are intended analytics. The animation illustrates data flow; no live patient data or analytics engine is connected.'),
 ('Experimental freezing prediction',['foot_imu','c3','imu','s3','pi','laser','motor','buzzer'],'Movement features → experimental model inference → configured cue. No trained model or clinical validation is supplied; prediction performance is unestablished.'),
 ('Context-aware assistance',['camera','tof','pi','s3','buzzer','motor'],'Camera scene interpretation plus coarse ToF distance sensing informs experimental assistance. FOV follows cane tilt; this is not validated safe navigation.')]
d=dict(schemaVersion=1,units='millimeter',status='engineering proposal; not manufacturing release',components=C,nets=N,wireless=[dict(id='ANKLE_BLE',source='c3',destination='s3',protocol='BLE',physicalWire=False)],features=[dict(id=i+1,name=n,components=c,description=d) for i,(n,c,d) in enumerate(features)],colors=dict(power='#ed655e',ground='#20232a',i2c_sda='#e3c75d',i2c_scl='#659eea',gpio='#79bd9c',uart='#e39a58',interrupt='#e39a58',driver='#79bd9c',ribbon='#bcab96',storage='#9da7b3'),releaseBlockers=['The GOOUUU S3 module identity conflicts with its filename. Confirm both controller variants and header maps.','ToF breakout supply and pull-up compatibility unverified','Powerbank output, protection and simultaneous PD rating unknown','Laser optical class and module supply unknown; keep disabled','Camera Wide lens identity unverified','All new carrier PCBs require schematic/layout review and procurement','Illustrative cane source requires dimensioned mechanical reference','Thermal, load-bearing, clinical and firmware performance not validated'])
(out/'netlist.json').write_text(json.dumps(d,indent=2)+'\n')
print(len(C),'components',len(N),'nets')
