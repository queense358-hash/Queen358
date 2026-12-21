/* ===== Export helpers. Output frame is ISO 8855: +X forward, +Y left, +Z up, origin at the front-axle centreline on the ground. ===== */
const iso=q=>[Math.round(q[0]),Math.round(-q[2]),Math.round(q[1])];
const r1=n=>Math.round(n*10)/10;

function basisFor(a,b){
  const d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],l=Math.hypot(...d)||1,n=d.map(v=>v/l);
  const ref=Math.abs(n[1])<.9?[0,1,0]:[1,0,0];
  const cr=(u,v)=>[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  let u=cr(n,ref);const ul=Math.hypot(...u)||1;u=u.map(v=>v/ul);const w=cr(n,u);
  return [u,w];
}
/* Line segments of a part in the internal frame (before ISO conversion). */
function segments(p){
  const out=[],seg=(a,b)=>out.push([a,b]);
  if(p.type==='box'){
    const [cx,cy,cz]=p.c,[sx,sy,sz]=p.s.map(v=>v/2);
    const v=[];for(const x of[-1,1])for(const y of[-1,1])for(const z of[-1,1])v.push([cx+x*sx,cy+y*sy,cz+z*sz]);
    [[0,1],[2,3],[4,5],[6,7],[0,2],[1,3],[4,6],[5,7],[0,4],[1,5],[2,6],[3,7]].forEach(([i,j])=>seg(v[i],v[j]));
  }else if(p.type==='line'){
    for(let i=1;i<p.pts.length;i++)seg(p.pts[i-1],p.pts[i]);
  }else if(p.type==='cyl'){
    seg(p.a,p.b);const [u,w]=basisFor(p.a,p.b);
    [p.a,p.b].forEach(e=>{let prev=null;for(let i=0;i<=12;i++){const t=i/12*Math.PI*2,c=Math.cos(t)*p.r,s=Math.sin(t)*p.r;
      const q=[e[0]+u[0]*c+w[0]*s,e[1]+u[1]*c+w[1]*s,e[2]+u[2]*c+w[2]*s];if(prev)seg(prev,q);prev=q;}});
  }else if(p.type==='sphere'){
    const [x,y,z]=p.c,r=p.r;seg([x-r,y,z],[x+r,y,z]);seg([x,y-r,z],[x,y+r,z]);seg([x,y,z-r],[x,y,z+r]);
  }else if(p.type==='wheel'){
    [-1,1].forEach(k=>{const c=circlePts(p.c[0],p.c[1],p.c[2]+k*p.w/2,p.r,32);for(let i=1;i<c.length;i++)seg(c[i-1],c[i]);});
    for(let i=0;i<4;i++){const a=i/4*Math.PI*2;seg([p.c[0]+Math.cos(a)*p.r,p.c[1]+Math.sin(a)*p.r,p.c[2]-p.w/2],[p.c[0]+Math.cos(a)*p.r,p.c[1]+Math.sin(a)*p.r,p.c[2]+p.w/2]);}
  }else if(p.type==='profile'){
    p.pts.forEach((q,i)=>{const n=p.pts[(i+1)%p.pts.length];
      seg([q[0],q[1],-p.zh],[n[0],n[1],-p.zh]);seg([q[0],q[1],p.zh],[n[0],n[1],p.zh]);seg([q[0],q[1],-p.zh],[q[0],q[1],p.zh]);});
  }
  return out;
}
function bbox(p){
  const s=segments(p);let mn=[1e9,1e9,1e9],mx=[-1e9,-1e9,-1e9];
  s.forEach(([a,b])=>[a,b].forEach(q=>{for(let i=0;i<3;i++){mn[i]=Math.min(mn[i],q[i]);mx[i]=Math.max(mx[i],q[i]);}}));
  return {c:[(mn[0]+mx[0])/2,(mn[1]+mx[1])/2,(mn[2]+mx[2])/2],s:[mx[0]-mn[0],mx[1]-mn[1],mx[2]-mn[2]]};
}
const exportable=parts=>parts.filter(p=>!p.overlay);
function geomOf(p){
  const I=q=>iso(q);
  if(p.type==='box')return {center:I(p.c),size:[p.s[0],p.s[2],p.s[1]].map(Math.round)};
  if(p.type==='line')return {radius:p.r,points:p.pts.map(I)};
  if(p.type==='cyl')return {a:I(p.a),b:I(p.b),radius:p.r};
  if(p.type==='sphere')return {center:I(p.c),radius:p.r};
  if(p.type==='wheel')return {center:I(p.c),radius:p.r,width:p.w};
  if(p.type==='profile')return {outline_xz:p.pts.map(q=>[Math.round(q[0]),Math.round(q[1])]),half_width_y:Math.round(p.zh)};
  return {};
}

function makeJSON(ctx){
  const {key,p,trim,parts,an}=ctx,A=Object.assign({},ARCH[key],OVR),ex=exportable(parts);
  return JSON.stringify({
    app:'AutoBase 3D',vehicle:A.label,archetype:ARCH[key].label,base_trim_normalised:trim,
    coordinate_system:'ISO 8855, millimetres. Origin on the front-axle centreline at ground level. +X forward, +Y left, +Z up.',
    dimensions_mm:{length:Math.round(p.L),width:Math.round(p.W),height:Math.round(p.H),wheelbase:Math.round(p.WB),track:Math.round(p.TW),ground_clearance:Math.round(p.GC),
      front_overhang:an.fo,rear_overhang:an.ro},
    derived:{wheelbase_to_length:r1(an.wbl*1000)/1000,track_to_width:r1(an.trackRatio*1000)/1000,
      static_front_weight_share:r1(an.wf*1000)/1000,cg_behind_front_axle_mm:Math.round(an.cgxFront),cg_height_mm:Math.round(an.cgh),
      static_stability_factor:Math.round(an.ssf*100)/100,front_crush_space_mm:Math.round(an.crumpleF),rear_crush_space_mm:Math.round(an.crumpleR),
      a_pillar_rake_deg:Math.round(an.aRake),note:'Geometric estimates for study use. Not a crash or FEA result.'},
    build_steps:STEPS.map(s=>({step:s.n,name:s.name,parts:ex.filter(q=>q.step===s.n).map(q=>q.id)})),
    parts:ex.map(q=>({id:q.id,name:q.name,layer:q.layer,step:q.step,type:q.type,hardpoint:!!q.hp,load_bearing_zone:!!q.zone,...geomOf(q)}))
  },null,2);
}
function makeCSV(ctx){
  const ex=exportable(ctx.parts),rows=[['id','name','layer','step','type','hardpoint','center_x_mm','center_y_mm','center_z_mm','size_x_mm','size_y_mm','size_z_mm']];
  ex.forEach(q=>{const b=bbox(q),c=iso(b.c),s=[b.s[0],b.s[2],b.s[1]].map(Math.round);
    rows.push([q.id,q.name,q.layer,q.step,q.type,q.hp?1:0,c[0],c[1],c[2],s[0],s[1],s[2]]);});
  return rows.map(r=>r.map(v=>/[",\n]/.test(String(v))?'"'+String(v).replace(/"/g,'""')+'"':v).join(',')).join('\n');
}
function makeDXF(ctx){
  const ex=exportable(ctx.parts),cols={ref:8,shell:4,biw:5,sub:3,pt:6,opt:1,HARDPOINTS:30};
  const names=Object.keys(cols);let s='0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n0\nENDSEC\n0\nSECTION\n2\nTABLES\n0\nTABLE\n2\nLAYER\n70\n'+names.length+'\n';
  names.forEach(n=>{s+='0\nLAYER\n2\n'+n.toUpperCase()+'\n70\n0\n62\n'+cols[n]+'\n6\nCONTINUOUS\n';});
  s+='0\nENDTAB\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n';
  ex.forEach(q=>{const layer=(q.hp?'HARDPOINTS':q.layer).toUpperCase();
    segments(q).forEach(([a,b])=>{const A=iso(a),B=iso(b);
      s+='0\nLINE\n8\n'+layer+'\n10\n'+A[0]+'\n20\n'+A[1]+'\n30\n'+A[2]+'\n11\n'+B[0]+'\n21\n'+B[1]+'\n31\n'+B[2]+'\n';});});
  return s+'0\nENDSEC\n0\nEOF\n';
}
function makeSVG(ctx){
  const {key,p,parts,an}=ctx,A=Object.assign({},ARCH[key],OVR),ex=exportable(parts),sc=.17,m=70;
  const xs=ex.flatMap(q=>segments(q).flatMap(([a,b])=>[a[0],b[0]]));const xMin=Math.min(...xs),xMax=Math.max(...xs);
  const wL=(xMax-xMin)*sc,wW=(p.W+240)*sc,hH=(p.H+60)*sc;
  const W=m+wL+90+wW+m,Hh=m+22+hH+80+wW+120;
  /* side: front faces left. top: front faces left. front elevation: right side of car on the right. */
  const side=q=>[m+(xMax-q[0])*sc,m+22+(p.H+30-q[1])*sc];
  const top=q=>[m+(xMax-q[0])*sc,m+22+hH+80+(q[2]+p.W/2+120)*sc];
  const front=q=>[m+wL+90+(q[2]+p.W/2+120)*sc,m+22+(p.H+30-q[1])*sc];
  const colour=l=>LC[l];
  let g='';
  LAYERS.forEach(l=>{
    const items=ex.filter(q=>q.layer===l.id&&!q.hp);if(!items.length)return;let d='';
    items.forEach(q=>segments(q).forEach(([a,b])=>{[side,top,front].forEach(f=>{const A1=f(a),B1=f(b);d+='M'+A1[0].toFixed(1)+' '+A1[1].toFixed(1)+'L'+B1[0].toFixed(1)+' '+B1[1].toFixed(1);});}));
    g+='<g id="'+l.id+'" stroke="'+colour(l.id)+'" fill="none" stroke-width="1" vector-effect="non-scaling-stroke"><path d="'+d+'" vector-effect="non-scaling-stroke"/></g>';
  });
  let hpS='';
  ex.filter(q=>q.hp).forEach(q=>[side,top,front].forEach(f=>{const c=f(q.c);hpS+='<circle cx="'+c[0].toFixed(1)+'" cy="'+c[1].toFixed(1)+'" r="2.6" fill="'+AMBER+'"/>';}));
  const lab=(x,y,t)=>'<text x="'+x+'" y="'+y+'" fill="#8DA2C0" font-family="monospace" font-size="11" letter-spacing="1">'+t+'</text>';
  const tb=W-300,ty=Hh-110;
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+Math.round(W)+' '+Math.round(Hh)+'" width="'+Math.round(W)+'" height="'+Math.round(Hh)+'">'
    +'<rect width="100%" height="100%" fill="#0F172A"/>'+g+'<g id="hardpoints">'+hpS+'</g>'
    +lab(m,m+10,'SIDE ELEVATION')+lab(m+wL+90,m+10,'FRONT ELEVATION')+lab(m,m+22+hH+70,'PLAN VIEW')
    +'<g stroke="#2C4373" fill="none"><rect x="'+tb+'" y="'+ty+'" width="270" height="92"/></g>'
    +'<text x="'+(tb+12)+'" y="'+(ty+24)+'" fill="#38BDF8" font-family="monospace" font-size="14">AUTOBASE 3D / '+A.label.toUpperCase()+'</text>'
    +lab(tb+12,ty+44,'L '+Math.round(p.L)+'  W '+Math.round(p.W)+'  H '+Math.round(p.H)+' MM')
    +lab(tb+12,ty+60,'WHEELBASE '+Math.round(p.WB)+'  TRACK '+Math.round(p.TW))
    +lab(tb+12,ty+76,'ISO 8855 FRAME  UNITS MM')+'</svg>';
}

/* Minimal ZIP writer (stored, no compression) so a DXF can be saved with an allowed file extension. */
function crc32(buf){let crc=0xFFFFFFFF;for(let i=0;i<buf.length;i++){let c=(crc^buf[i])&0xFF;for(let k=0;k<8;k++)c=c&1?0xEDB88320^(c>>>1):c>>>1;crc=(crc>>>8)^c;}return (crc^0xFFFFFFFF)>>>0;}
function makeZip(files){
  const enc=new TextEncoder(),chunks=[],cds=[];let off=0;
  files.forEach(f=>{
    const name=enc.encode(f.name),data=typeof f.data==='string'?enc.encode(f.data):f.data,crc=crc32(data);
    const lh=new DataView(new ArrayBuffer(30));
    lh.setUint32(0,0x04034b50,true);lh.setUint16(4,20,true);lh.setUint16(6,0x0800,true);lh.setUint16(12,0x21,true);
    lh.setUint32(14,crc,true);lh.setUint32(18,data.length,true);lh.setUint32(22,data.length,true);lh.setUint16(26,name.length,true);
    chunks.push(new Uint8Array(lh.buffer),name,data);
    const ch=new DataView(new ArrayBuffer(46));
    ch.setUint32(0,0x02014b50,true);ch.setUint16(4,20,true);ch.setUint16(6,20,true);ch.setUint16(8,0x0800,true);ch.setUint16(14,0x21,true);
    ch.setUint32(16,crc,true);ch.setUint32(20,data.length,true);ch.setUint32(24,data.length,true);ch.setUint16(28,name.length,true);ch.setUint32(42,off,true);
    cds.push(new Uint8Array(ch.buffer),name);
    off+=30+name.length+data.length;
  });
  const cdSize=cds.reduce((a,b)=>a+b.length,0),end=new DataView(new ArrayBuffer(22));
  end.setUint32(0,0x06054b50,true);end.setUint16(8,files.length,true);end.setUint16(10,files.length,true);end.setUint32(12,cdSize,true);end.setUint32(16,off,true);
  return new Blob([...chunks,...cds,new Uint8Array(end.buffer)],{type:'application/zip'});
}

/* Pull dimensions out of a pasted or uploaded spec sheet (JSON, CSV or plain text). */
function parseSpec(text){
  const map={length:'L',width:'W',height:'H',wheelbase:'WB',track:'TW','track width':'TW','ground clearance':'GC',clearance:'GC'};
  const out={},re=/(ground clearance|track width|wheelbase|length|width|height|track|clearance)\D{0,14}?(\d+(?:\.\d+)?)/gi;let m;
  while((m=re.exec(text))){let v=parseFloat(m[2]);const k=map[m[1].toLowerCase()];if(v<10)v*=1000;if(v>=80&&v<=9000&&!(k in out))out[k]=Math.round(v);}
  return out;
}
