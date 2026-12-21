/* ===== Data: layers, archetypes, steps ===== */
const LAYERS=[
  {id:'ref',name:'Datum grid & wheels',color:'#7C93B3'},
  {id:'shell',name:'Outer body shell',color:'#38BDF8'},
  {id:'biw',name:'Unibody / body-in-white',color:'#60A5FA'},
  {id:'sub',name:'Subframes & suspension mounts',color:'#22D3EE'},
  {id:'pt',name:'Powertrain & drivetrain bay',color:'#A5B4FC'},
  {id:'opt',name:'Options / aftermarket',color:'#F472B6'}
];
const LC={}; LAYERS.forEach(l=>{LC[l.id]=l.color;});
const AMBER='#F59E0B';

/* All lengths in mm. g = cabin fractions of length measured from the front bumper:
   [windshield base, roof front, roof rear, rear glass base]. h = heights as fractions of overall height. */
const ARCH={
  sedan:{label:'Sedan',L:4690,W:1820,H:1445,WB:2700,TW:1560,GC:140,fo:930,Rw:320,mass:1380,front:.59,cgk:.30,doors:4,drive:'FWD',
    g:[.215,.385,.640,.790],h:{nose:.44,hood:.61,belt:.68,deck:.66,tail:.62}},
  hatch:{label:'Hatchback',L:4050,W:1750,H:1460,WB:2550,TW:1520,GC:135,fo:850,Rw:300,mass:1180,front:.61,cgk:.30,doors:4,drive:'FWD',
    g:[.235,.40,.80,.985],h:{nose:.43,hood:.60,belt:.67,deck:.66,tail:.60}},
  suv:{label:'SUV',L:4650,W:1890,H:1690,WB:2750,TW:1620,GC:200,fo:900,Rw:365,mass:1750,front:.55,cgk:.33,doors:4,drive:'AWD',
    g:[.235,.36,.85,.975],h:{nose:.45,hood:.58,belt:.65,deck:.64,tail:.60}},
  coupe:{label:'Coupe',L:4500,W:1830,H:1340,WB:2650,TW:1560,GC:120,fo:900,Rw:325,mass:1330,front:.52,cgk:.29,doors:2,drive:'RWD',
    g:[.26,.46,.64,.82],h:{nose:.45,hood:.62,belt:.70,deck:.70,tail:.64}},
  pickup:{label:'Pickup',L:5300,W:1950,H:1810,WB:3200,TW:1650,GC:230,fo:960,Rw:390,mass:2050,front:.55,cgk:.33,doors:2,drive:'RWD',
    g:[.245,.335,.53,.555],h:{nose:.44,hood:.56,belt:.60,deck:.60,tail:.58}}
};
const DIMS=[
  {k:'L',name:'Length',min:a=>a.L*.85,max:a=>a.L*1.15,step:10},
  {k:'W',name:'Width',min:a=>a.W*.92,max:a=>a.W*1.1,step:5},
  {k:'H',name:'Height',min:a=>a.H*.9,max:a=>a.H*1.12,step:5},
  {k:'WB',name:'Wheelbase',min:(a,p)=>p.L*.52,max:(a,p)=>p.L*.68,step:10},
  {k:'TW',name:'Track width',min:(a,p)=>p.W*.78,max:(a,p)=>p.W*.88,step:5},
  {k:'GC',name:'Ground clearance',min:()=>90,max:()=>260,step:5}
];
const STEPS=[
  {n:1,name:'Define wheelbase & track grid',text:'Lay out the datum rectangle, axle lines, wheel envelopes and hub centres.'},
  {n:2,name:'Place floor pan & rocker sills',text:'Set the floor plane, two rocker sills and the underfloor cross-members.'},
  {n:3,name:'Add firewall, pillars & roof rails',text:'Erect the firewall, A, B and C pillars, then tie them together with roof rails.'},
  {n:4,name:'Attach crash structures & subframes',text:'Fit crush rails, bumper beams, side-impact beams, subframes, towers and powertrain mounts.'},
  {n:5,name:'Align outer panels & door cutouts',text:'Skin the structure: body shell, wheel arches, door cutouts, glass and hood and deck lids.'}
];

const GROUPS={
  datum:['Datum','Rectangle formed by wheelbase and track. Every other hardpoint is dimensioned from the front-axle centreline.'],
  axle:['Axle line','Wheel centre line for each axle. Sets ride height reference and suspension geometry.'],
  centerline:['Centreline','Vehicle longitudinal centre plane, used to check left and right symmetry.'],
  wheel:['Wheel envelope','Tyre outline at the static ride height, used to size arches and subframe clearance.'],
  floorpan:['Floor pan','Stamped steel floor. Carries seat and occupant loads and ties the sills and cross-members into one plane.'],
  sill:['Rocker sill','Closed-section side rail. Main side-impact and frontal load path between the front and rear structure.'],
  xm:['Cross-member','Underfloor beam that spreads side-impact loads across the floor and stiffens the structure in torsion.'],
  firewall:['Firewall','Bulkhead between engine bay and cabin. Stiffens the cowl and keeps intrusion out of the footwell.'],
  pillar:['Pillar','Roof-supporting column. Carries roof-crush loads and forms the door aperture.'],
  roofrail:['Roof rail','Longitudinal roof beam joining the pillar tops. Closes the side ring of the cabin.'],
  header:['Roof header','Cross beam at the top of the windshield or rear glass. Closes the roof ring.'],
  rail:['Crush rail','Longitudinal rail that folds progressively in a frontal or rear impact to absorb energy.'],
  bumper:['Bumper beam','Cross beam at the end of the crush rails. Spreads the impact across both rails.'],
  crumple:['Crumple zone','Sacrificial volume that deforms in a crash so the cabin stays intact.'],
  sib:['Side-impact beam','Door beam that carries a side hit into the sill and the B pillar.'],
  subframe:['Subframe','Bolt-on cradle that carries suspension and powertrain loads into the body through four mounts.'],
  strut:['Strut / shock tower','Reinforced turret that takes spring and damper loads into the inner fender and cowl.'],
  arm:['Suspension link','Control arm or link. Locates the wheel and carries cornering and braking loads.'],
  engine:['Engine bay volume','Package envelope for the engine. Sits ahead of the firewall and between the crush rails.'],
  trans:['Transmission','Gearbox envelope aft of the engine, partly inside the tunnel.'],
  tunnel:['Transmission tunnel','Raised central floor section. Houses the gearbox and driveline and adds floor stiffness.'],
  shaft:['Driveshaft','Transfers torque from the gearbox or differential to the wheel hubs.'],
  diff:['Rear differential','Splits drive torque between the rear wheels.'],
  shell:['Body shell','Outer skin that carries aero and cosmetic surfaces. Not primary structure.'],
  arch:['Wheel arch','Fender opening sized to the tyre plus suspension travel.'],
  door:['Door cutout','Door shut line on the body side.'],
  glass:['Glazing','Window opening outline. Bonded glass adds some stiffness.'],
  hood:['Hood panel','Front closure panel. Hinges at the cowl.'],
  trunk:['Deck lid','Rear closure panel.'],
  opt:['Option / aftermarket part','Not part of the base structure. Removed when Normalise to base trim is on.'],
  lp:['Load path overlay','Highlights the main route impact loads follow through the structure.']
};
const HPDESC={
  hub:'Wheel hub centre. The origin of every suspension load.',
  lca:'Inner pivot of the front lower control arm. Reacts cornering and braking loads into the subframe.',
  sfm:'Subframe mounting point. Four bolts per subframe carry the whole axle load into the body.',
  top:'Upper strut mount. Spring and damper loads enter the tower here.',
  rlk:'Rear link inner pivot. Locates the rear axle laterally or longitudinally.',
  eng:'Engine mount. Supports the engine and reacts drive torque.',
  tmount:'Transmission mount. Supports the gearbox at the tunnel.'
};
function descFor(p){
  if(p.hp) return {role:'Hardpoint',text:HPDESC[p.id.split('-')[1]]||'Load-bearing attachment point.'};
  const k=p.id.split('-')[0]; const g=GROUPS[k]||GROUPS[p.layer]||['Component',''];
  return {role:g[0],text:g[1]};
}

/* ===== Geometry generator. Internal frame: origin on the front-axle centreline at ground level,
   +x forward, +y up, +z to the car's right. Units mm. ===== */
function circlePts(cx,cy,z,r,n){const o=[];for(let i=0;i<=n;i++){const a=i/n*Math.PI*2;o.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r,z]);}return o;}
function dedupe(pts){return pts.filter((q,i)=>i===0||q[0]!==pts[i-1][0]||q[1]!==pts[i-1][1]);}

let OVR={};
function buildParts(key,p,trim){
  const A=Object.assign({},ARCH[key],OVR),{L,W,H,WB,TW,GC}=p,Rw=A.Rw,t=TW/2;
  const FO=Math.round(A.fo*L/A.L),RO=L-WB-FO,XT=-(WB+RO);
  const [ws0,rf,rr,rg]=A.g,Y=k=>Math.round(A.h[k]*H),xAt=f=>Math.round(FO-f*L);
  const xWs=xAt(ws0),xRf=xAt(rf),xRr=xAt(rr),xGd=xAt(rg),xFw=xWs+120;
  const xB=xAt(rf+(rr-rf)*.48),xDf=Math.min(-Rw*1.2,xWs-60);
  const xDr=A.doors===4?-WB+Rw*1.2:xB-300, xFdEnd=A.doors===4?xB+45:xDr, xRdStart=xB-45;
  const yRail=GC+250,zr=W*.22,zs=W/2-85,zRoof=W*.34,yTop=H-50,yBelt=Y('belt'),yDeck=Y('deck'),yHood=Y('hood');
  const parts=[];
  const add=o=>{parts.push(o);return o;};
  const S=[-1,1],side=s=>s<0?'L':'R',sn=s=>s<0?'left':'right';
  const hp=(id,name,layer,step,c,r)=>add({id:'hp-'+id,name,layer,step,type:'sphere',c,r:r||30,hp:true});

  /* Step 1: datum, axle lines, wheels, hubs */
  add({id:'datum',name:'Wheelbase & track grid',layer:'ref',step:1,type:'line',r:0,pts:[[0,0,-t],[0,0,t],[-WB,0,t],[-WB,0,-t],[0,0,-t]]});
  add({id:'axle-f',name:'Front axle line',layer:'ref',step:1,type:'line',r:0,pts:[[0,Rw,-t],[0,Rw,t]]});
  add({id:'axle-r',name:'Rear axle line',layer:'ref',step:1,type:'line',r:0,pts:[[-WB,Rw,-t],[-WB,Rw,t]]});
  add({id:'centerline',name:'Vehicle centreline',layer:'ref',step:1,type:'line',r:0,pts:[[FO+250,0,0],[XT-250,0,0]]});
  [['f',0],['r',-WB]].forEach(([e,x])=>S.forEach(s=>{
    add({id:'wheel-'+e+side(s),name:(e==='f'?'Front ':'Rear ')+sn(s)+' wheel',layer:'ref',step:1,type:'wheel',c:[x,Rw,s*t],r:Rw,w:215});
    hp('hub-'+e+side(s),(e==='f'?'Front ':'Rear ')+sn(s)+' hub','ref',1,[x,Rw,s*(t-60)],32);
  }));

  /* Step 2: floor pan, sills, cross-members */
  const xFloorEnd=XT+330;
  add({id:'floorpan',name:'Floor pan',layer:'biw',step:2,type:'box',c:[(xFw+xFloorEnd)/2,GC+110,0],s:[xFw-xFloorEnd,40,W*.74]});
  S.forEach(s=>add({id:'sill-'+side(s),name:'Rocker sill '+side(s),layer:'biw',step:2,type:'box',c:[(xFw-WB-100)/2,GC+100,s*(W/2-80)],s:[xFw+WB+100,150,110]}));
  [xFw-250,-WB*.5,-WB+80].forEach((x,i)=>add({id:'xm-'+(i+1),name:'Floor cross-member '+(i+1),layer:'biw',step:2,type:'box',c:[x,GC+70,0],s:[90,70,W*.70]}));

  /* Step 3: firewall, pillars, roof rails */
  add({id:'firewall',name:'Firewall',layer:'biw',step:3,type:'box',c:[xFw,GC+410,0],s:[40,600,W*.72]});
  S.forEach(s=>{
    add({id:'pillar-a-'+side(s),name:'A pillar '+side(s),layer:'biw',step:3,type:'cyl',a:[xWs-20,yHood-40,s*W*.41],b:[xRf,yTop,s*zRoof],r:30});
    add({id:'pillar-b-'+side(s),name:'B pillar '+side(s),layer:'biw',step:3,type:'cyl',a:[xB,GC+150,s*(W/2-110)],b:[xB,yTop,s*zRoof],r:30});
    add({id:'pillar-c-'+side(s),name:'C pillar '+side(s),layer:'biw',step:3,type:'cyl',a:[xGd,yDeck,s*W*.40],b:[xRr,yTop,s*zRoof],r:30});
    add({id:'roofrail-'+side(s),name:'Roof rail '+side(s),layer:'biw',step:3,type:'line',r:26,pts:[[xRf,yTop,s*zRoof],[xRr,yTop,s*zRoof]]});
  });
  add({id:'header-f',name:'Front roof header',layer:'biw',step:3,type:'line',r:26,pts:[[xRf,yTop,-zRoof],[xRf,yTop,zRoof]]});
  add({id:'header-r',name:'Rear roof header',layer:'biw',step:3,type:'line',r:26,pts:[[xRr,yTop,-zRoof],[xRr,yTop,zRoof]]});

  /* Step 4: crash structures, subframes, suspension mounts, powertrain */
  S.forEach(s=>{
    add({id:'rail-f-'+side(s),name:'Front crush rail '+side(s),layer:'biw',step:4,type:'line',r:48,pts:[[FO-110,yRail,s*zr],[xFw,yRail,s*zr]]});
    add({id:'rail-r-'+side(s),name:'Rear crush rail '+side(s),layer:'biw',step:4,type:'line',r:48,pts:[[XT+110,yRail,s*zr],[-WB-120,yRail,s*zr]]});
  });
  add({id:'bumper-f',name:'Front bumper beam',layer:'biw',step:4,type:'box',c:[FO-70,GC+300,0],s:[70,120,W*.84]});
  add({id:'bumper-r',name:'Rear bumper beam',layer:'biw',step:4,type:'box',c:[XT+70,GC+300,0],s:[70,120,W*.84]});
  const xcf0=xFw,xcf1=FO-150;
  add({id:'crumple-f',name:'Front crumple zone',layer:'biw',step:4,type:'box',zone:true,c:[(xcf0+xcf1)/2,GC+290,0],s:[xcf1-xcf0,330,W*.60]});
  const xcr0=-WB-120,xcr1=XT+150;
  add({id:'crumple-r',name:'Rear crumple zone',layer:'biw',step:4,type:'box',zone:true,c:[(xcr0+xcr1)/2,GC+290,0],s:[xcr0-xcr1,300,W*.60]});
  const yb=Math.round((GC+190+yBelt)/2),zd=W/2-95;
  S.forEach(s=>{
    add({id:'sib-f-'+side(s),name:'Front door impact beam '+side(s),layer:'biw',step:4,type:'line',r:24,pts:[[xDf+60,yb,s*zd],[xFdEnd-40,yb,s*zd]]});
    if(A.doors===4) add({id:'sib-r-'+side(s),name:'Rear door impact beam '+side(s),layer:'biw',step:4,type:'line',r:24,pts:[[xRdStart-40,yb,s*zd],[xDr-60,yb,s*zd]]});
  });
  /* subframes */
  const ySf=GC+50,zf=t-190,zrr=t-220;
  add({id:'subframe-f',name:'Front subframe',layer:'sub',step:4,type:'line',r:26,pts:[[380,ySf,-zf],[380,ySf,zf],[-320,ySf,zf],[-320,ySf,-zf],[380,ySf,-zf]]});
  add({id:'subframe-fx',name:'Front subframe cross bar',layer:'sub',step:4,type:'line',r:26,pts:[[30,ySf,-zf],[30,ySf,zf]]});
  add({id:'subframe-r',name:'Rear subframe',layer:'sub',step:4,type:'line',r:26,pts:[[-WB+330,ySf,-zrr],[-WB+330,ySf,zrr],[-WB-300,ySf,zrr],[-WB-300,ySf,-zrr],[-WB+330,ySf,-zrr]]});
  S.forEach(s=>{
    hp('sfm-f1'+side(s),'Front subframe mount fwd '+sn(s),'sub',4,[380,ySf,s*zf]);
    hp('sfm-f2'+side(s),'Front subframe mount aft '+sn(s),'sub',4,[-320,ySf,s*zf]);
    hp('sfm-r1'+side(s),'Rear subframe mount fwd '+sn(s),'sub',4,[-WB+330,ySf,s*zrr]);
    hp('sfm-r2'+side(s),'Rear subframe mount aft '+sn(s),'sub',4,[-WB-300,ySf,s*zrr]);
    /* towers */
    const yTf=Math.max(Rw*1.8,yHood-90);
    add({id:'strut-f-'+side(s),name:'Front strut tower '+side(s),layer:'sub',step:4,type:'cyl',a:[30,Rw*1.4,s*(t-150)],b:[30,yTf,s*(t-150)],r:85});
    hp('top-f'+side(s),'Front strut top mount '+sn(s),'sub',4,[30,yTf,s*(t-150)],34);
    const yTr=Math.max(Rw*1.8,yBelt-260);
    add({id:'strut-r-'+side(s),name:'Rear shock tower '+side(s),layer:'sub',step:4,type:'cyl',a:[-WB,Rw*1.4,s*(t-160)],b:[-WB,yTr,s*(t-160)],r:80});
    hp('top-r'+side(s),'Rear shock top mount '+sn(s),'sub',4,[-WB,yTr,s*(t-160)],34);
    /* links */
    const yA=GC+130,zi=t-400;
    add({id:'arm-f-'+side(s),name:'Front lower control arm '+side(s),layer:'sub',step:4,type:'line',r:20,pts:[[190,yA,s*zi],[0,Rw-40,s*(t-80)],[-170,yA,s*zi]]});
    hp('lca-f'+side(s),'Front LCA pivot fwd '+sn(s),'sub',4,[190,yA,s*zi],28);
    hp('lca-a'+side(s),'Front LCA pivot aft '+sn(s),'sub',4,[-170,yA,s*zi],28);
    add({id:'arm-rl-'+side(s),name:'Rear lateral link '+side(s),layer:'sub',step:4,type:'line',r:18,pts:[[-WB+60,GC+170,s*(t-420)],[-WB,Rw-30,s*(t-70)]]});
    add({id:'arm-rt-'+side(s),name:'Rear trailing arm '+side(s),layer:'sub',step:4,type:'line',r:18,pts:[[-WB+420,GC+200,s*(t-300)],[-WB,Rw-30,s*(t-70)]]});
    hp('rlk-l'+side(s),'Rear lateral link pivot '+sn(s),'sub',4,[-WB+60,GC+170,s*(t-420)],26);
    hp('rlk-t'+side(s),'Rear trailing arm pivot '+sn(s),'sub',4,[-WB+420,GC+200,s*(t-300)],26);
  });
  /* powertrain */
  const xe=xFw+330;
  add({id:'engine',name:'Engine bay volume',layer:'pt',step:4,type:'box',c:[xe,GC+330,0],s:[620,500,560]});
  add({id:'trans',name:'Transmission',layer:'pt',step:4,type:'box',c:[xFw-250,GC+300,0],s:[520,380,380]});
  const xTunEnd=-WB*.62;
  add({id:'tunnel',name:'Transmission tunnel',layer:'pt',step:4,type:'box',c:[(xFw-20+xTunEnd)/2,GC+250,0],s:[xFw-20-xTunEnd,260,340]});
  S.forEach(s=>hp('eng-'+side(s),'Engine mount '+sn(s),'pt',4,[xe,GC+190,s*330]));
  hp('eng-tq','Engine torque-rod mount','pt',4,[xFw+600,GC+300,0]);
  hp('tmount','Transmission mount','pt',4,[xFw-420,GC+130,0]);
  const rwd=A.drive!=='FWD',fwdAxle=A.drive!=='RWD';
  S.forEach(s=>{
    if(fwdAxle) add({id:'shaft-f-'+side(s),name:'Front half-shaft '+side(s),layer:'pt',step:4,type:'line',r:30,pts:[[-20,GC+190,s*140],[0,Rw,s*(t-70)]]});
    if(rwd) add({id:'shaft-r-'+side(s),name:'Rear half-shaft '+side(s),layer:'pt',step:4,type:'line',r:30,pts:[[-WB,GC+230,s*160],[-WB,Rw,s*(t-70)]]});
  });
  if(rwd){
    add({id:'shaft-prop',name:'Propeller shaft',layer:'pt',step:4,type:'line',r:40,pts:[[xFw-450,GC+290,0],[-WB+120,GC+230,0]]});
    add({id:'diff-r',name:'Rear differential',layer:'pt',step:4,type:'box',c:[-WB,GC+230,0],s:[320,250,320]});
  }

  /* Step 5: shell and details */
  const low=dedupe([[FO,GC+80],[FO,Y('nose')],[xWs,yHood],[xWs-150,yBelt],[xGd,yBelt],[xGd,yDeck],[XT,Y('tail')],[XT,GC+80],[XT+250,GC],[FO-250,GC]]);
  add({id:'shell-lower',name:'Lower body shell',layer:'shell',step:5,type:'profile',pts:low,zh:W/2-5});
  add({id:'shell-cabin',name:'Greenhouse shell',layer:'shell',step:5,type:'profile',pts:[[xWs-150,yBelt],[xRf,H],[xRr,H],[xGd,yBelt]],zh:W*.385});
  [['f',0],['r',-WB]].forEach(([e,x])=>S.forEach(s=>add({id:'arch-'+e+side(s),name:(e==='f'?'Front ':'Rear ')+sn(s)+' wheel arch',layer:'shell',step:5,type:'line',r:0,pts:circlePts(x,Rw,s*(W/2+2),Rw+55,28)})));
  S.forEach(s=>{
    const z=s*(W/2+2);
    add({id:'door-f-'+side(s),name:'Front door cutout '+side(s),layer:'shell',step:5,type:'line',r:0,pts:[[xDf,GC+190,z],[xFdEnd,GC+190,z],[xFdEnd,yBelt,z],[xDf,yBelt,z],[xDf,GC+190,z]]});
    if(A.doors===4) add({id:'door-r-'+side(s),name:'Rear door cutout '+side(s),layer:'shell',step:5,type:'line',r:0,pts:[[xRdStart,GC+190,z],[xDr,GC+190,z],[xDr,yBelt,z],[xRdStart,yBelt,z],[xRdStart,GC+190,z]]});
    const zg=s*(W*.385+3);
    add({id:'glass-side-'+side(s),name:'Side glass '+side(s),layer:'shell',step:5,type:'line',r:0,pts:[[xWs-90,yBelt+25,zg],[xRf-10,H-70,zg],[xRr+10,H-70,zg],[xGd+50,yBelt+25,zg],[xWs-90,yBelt+25,zg]]});
  });
  add({id:'glass-wind',name:'Windshield',layer:'shell',step:5,type:'line',r:0,pts:[[xWs-140,yBelt+10,-W*.37],[xWs-140,yBelt+10,W*.37],[xRf+30,H-70,W*.31],[xRf+30,H-70,-W*.31],[xWs-140,yBelt+10,-W*.37]]});
  add({id:'glass-rear',name:'Rear glass',layer:'shell',step:5,type:'line',r:0,pts:[[xGd+30,yDeck+15,-W*.36],[xGd+30,yDeck+15,W*.36],[xRr-30,H-70,W*.31],[xRr-30,H-70,-W*.31],[xGd+30,yDeck+15,-W*.36]]});
  const zh=W*.40;
  add({id:'hood-panel',name:'Hood panel',layer:'shell',step:5,type:'line',r:0,pts:[[FO-80,Y('nose')+8,-zh],[xWs,yHood+8,-zh],[xWs,yHood+8,zh],[FO-80,Y('nose')+8,zh],[FO-80,Y('nose')+8,-zh]]});
  add({id:'trunk-lid',name:'Deck lid',layer:'shell',step:5,type:'line',r:0,pts:[[xGd,yDeck+8,-zh],[XT+60,Y('tail')+8,-zh],[XT+60,Y('tail')+8,zh],[xGd,yDeck+8,zh],[xGd,yDeck+8,-zh]]});

  if(!trim){
    add({id:'opt-spoiler',name:'Rear spoiler (option)',layer:'opt',step:5,type:'box',c:[XT+130,Y('tail')+95,0],s:[230,28,W*.7]});
    add({id:'opt-splitter',name:'Front splitter (option)',layer:'opt',step:5,type:'box',c:[FO+45,GC+30,0],s:[130,26,W*.9]});
    S.forEach(s=>{
      add({id:'opt-skirt-'+side(s),name:'Side skirt '+side(s)+' (option)',layer:'opt',step:5,type:'box',c:[(-Rw*1.1+(-WB+Rw*1.1))/2,GC+30,s*(W/2+14)],s:[WB-Rw*2.2,60,40]});
      add({id:'opt-rack-'+side(s),name:'Roof rack rail '+side(s)+' (option)',layer:'opt',step:5,type:'line',r:18,pts:[[xRf-40,H+45,s*(W*.31)],[xRr+40,H+45,s*(W*.31)]]});
    });
    add({id:'opt-rack-x',name:'Roof rack cross bar (option)',layer:'opt',step:5,type:'line',r:18,pts:[[(xRf+xRr)/2,H+45,-W*.31],[(xRf+xRr)/2,H+45,W*.31]]});
  }

  /* load path overlays (display only, excluded from exports) */
  S.forEach(s=>{
    add({id:'lp-frontal-'+side(s),name:'Frontal load path '+side(s),layer:'biw',step:4,type:'line',r:16,overlay:true,
      pts:[[FO-90,yRail,s*zr],[xFw,yRail,s*zr],[xFw-250,GC+150,s*zs],[-WB-100,GC+150,s*zs],[-WB-250,yRail,s*zr],[XT+100,yRail,s*zr]]});
    add({id:'lp-roof-'+side(s),name:'Roof ring load path '+side(s),layer:'biw',step:3,type:'line',r:16,overlay:true,
      pts:[[xWs-20,yHood-40,s*W*.41],[xRf,yTop,s*zRoof],[xRr,yTop,s*zRoof],[xGd,yDeck,s*W*.40]]});
    add({id:'lp-side-'+side(s),name:'Side impact load path '+side(s),layer:'biw',step:4,type:'line',r:16,overlay:true,
      pts:[[xB,GC+150,s*(W/2-110)],[xB,yb,s*zd],[xB,yTop,s*zRoof]]});
  });
  parts.forEach(q=>{q.desc=descFor(q);});
  return {parts,geo:{FO,RO,XT,xWs,xFw,xRf,xRr,xGd,xB,Rw,yBelt,yHood}};
}

/* ===== Analysis ===== */
function analyze(key,p,geo){
  const A=Object.assign({},ARCH[key],OVR),{L,W,H,WB,TW,GC}=p,{FO,RO,xFw,xWs,xRf}=geo;
  const wf=Math.max(.4,Math.min(.7,A.front+30*(FO/L-A.fo/A.L)));
  const cgx=(1-wf)*WB, cgh=GC+A.cgk*(H-GC);
  const bay=FO-xFw, cabin=(A.g[3]*L)-(A.g[0]*L-120), rear=L-A.g[3]*L;
  const ssf=TW/(2*cgh);
  const aRake=Math.atan((H-50-geo.yHood)/(A.g[1]*L-A.g[0]*L))*180/Math.PI;
  const crumpleF=FO-150-xFw, crumpleR=-WB-120-(geo.XT+150);
  return {
    wbl:WB/L, trackRatio:TW/W, fo:FO, ro:RO, foPct:FO/L, roPct:RO/L,
    wf, cgxFront:cgx, cgh, front:A.mass*wf, rear:A.mass*(1-wf), ssf, rollG:ssf*0.9,
    bay,cabin,rear2:rear, bayPct:bay/L, cabinPct:cabin/L, rearPct:rear/L,
    aRake, crumpleF, crumpleR, drive:A.drive, mass:A.mass, doors:A.doors,
    hpCount:0
  };
}
