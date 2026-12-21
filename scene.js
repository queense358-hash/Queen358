/* ===== Three.js viewport with a small orbit/pan/zoom controller ===== */
function createScene(host,onPick){
  const T=THREE,M=.001;
  const renderer=new T.WebGLRenderer({antialias:true,alpha:true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
  renderer.setClearColor(0x000000,0);
  host.appendChild(renderer.domElement);
  const el=renderer.domElement,scene=new T.Scene(),camera=new T.PerspectiveCamera(35,1,.1,200);
  const root=new T.Group();scene.add(root);
  const view={yaw:38*Math.PI/180,pitch:20*Math.PI/180,dist:9,target:new T.Vector3(0,.6,0)};
  let st={},entries=[],groups={},extras=null,grid=null,rulers=null,pCur=null,pickables=[],alive=true;
  const OFF={ref:0,sub:0,pt:.35,biw:.75,shell:1.25,opt:1.7};

  function place(){
    const {yaw,pitch,dist,target}=view;
    camera.position.set(target.x+dist*Math.cos(pitch)*Math.sin(yaw),target.y+dist*Math.sin(pitch),target.z+dist*Math.cos(pitch)*Math.cos(yaw));
    camera.lookAt(target);camera.updateMatrixWorld();
  }
  function disposeTree(o){
    o.traverse(c=>{if(c.geometry)c.geometry.dispose();const ms=c.material?(Array.isArray(c.material)?c.material:[c.material]):[];
      ms.forEach(m=>{if(m.map)m.map.dispose();m.dispose();});});
  }
  function label(text,color){
    const c=document.createElement('canvas');c.width=256;c.height=64;const x=c.getContext('2d');
    x.font='500 30px "JetBrains Mono",monospace';x.textAlign='center';x.textBaseline='middle';x.fillStyle=color;x.fillText(text,128,34);
    const sp=new T.Sprite(new T.SpriteMaterial({map:new T.CanvasTexture(c),transparent:true,depthTest:false}));sp.scale.set(1,.25,1);return sp;
  }
  function seg3(a,b,col){
    const g=new T.BufferGeometry().setFromPoints([new T.Vector3(...a),new T.Vector3(...b)]);
    return new T.Line(g,new T.LineBasicMaterial({color:col,transparent:true,opacity:.9}));
  }

  function makeEntry(p){
    const g=new T.Group(),e={part:p,group:g,fills:[],lines:[],solids:[],picks:[],fillMeshes:[],pulse:false,vis:true};
    const fillM=op=>{const mt=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:op,depthWrite:false,side:T.DoubleSide});e.fills.push({mt,base:op});return mt;};
    const lineM=()=>{const mt=new T.LineBasicMaterial({color:0xffffff,transparent:true});e.lines.push({mt});return mt;};
    const solidM=()=>{const mt=new T.MeshBasicMaterial({color:0xffffff,transparent:true,opacity:.9});e.solids.push({mt});return mt;};
    const fillMesh=(geo,op)=>{const m=new T.Mesh(geo,fillM(op));m.userData={id:p.id,fill:true};g.add(m);e.picks.push(m);e.fillMeshes.push(m);return m;};
    const edges=(geo,ang)=>{const l=new T.LineSegments(new T.EdgesGeometry(geo,ang),lineM());g.add(l);return l;};
    const V=a=>new T.Vector3(a[0]*M,a[1]*M,a[2]*M);
    if(p.type==='box'){
      const geo=new T.BoxGeometry(p.s[0]*M,p.s[1]*M,p.s[2]*M);
      const m=fillMesh(geo,p.zone?.16:p.layer==='biw'?.10:.08);m.position.copy(V(p.c));
      const l=edges(geo);l.position.copy(V(p.c));
    }else if(p.type==='cyl'||(p.type==='line'&&p.r>0)){
      const pts=p.type==='cyl'?[p.a,p.b]:p.pts,big=p.type==='cyl'&&p.r>50,sm=solidM();
      for(let i=1;i<pts.length;i++){
        const a=V(pts[i-1]),b=V(pts[i]),d=b.clone().sub(a),len=d.length();if(len<1e-6)continue;
        const geo=new T.CylinderGeometry(p.r*M,p.r*M,len,big?22:10);
        const mesh=big?fillMesh(geo,.12):new T.Mesh(geo,sm);
        if(!big){mesh.userData={id:p.id};g.add(mesh);e.picks.push(mesh);}
        mesh.position.copy(a.clone().add(b).multiplyScalar(.5));mesh.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),d.normalize());
        if(big){const l=edges(geo,20);l.position.copy(mesh.position);l.quaternion.copy(mesh.quaternion);}
      }
    }else if(p.type==='line'){
      const geo=new T.BufferGeometry().setFromPoints(p.pts.map(V));g.add(new T.Line(geo,lineM()));
    }else if(p.type==='sphere'){
      const mesh=new T.Mesh(new T.SphereGeometry(p.r*M,14,10),solidM());mesh.position.copy(V(p.c));mesh.userData={id:p.id};g.add(mesh);e.picks.push(mesh);
    }else if(p.type==='wheel'){
      const mk=r=>{const geo=new T.CylinderGeometry(r*M,r*M,p.w*M,32);geo.rotateX(Math.PI/2);return geo;};
      const geo=mk(p.r),m=fillMesh(geo,.07);m.position.copy(V(p.c));
      const l=edges(geo);l.position.copy(V(p.c));
      const l2=edges(mk(p.r*.62));l2.position.copy(V(p.c));
    }else if(p.type==='profile'){
      const sh=new T.Shape();p.pts.forEach((q,i)=>{if(i===0)sh.moveTo(q[0]*M,q[1]*M);else sh.lineTo(q[0]*M,q[1]*M);});sh.closePath();
      const geo=new T.ExtrudeGeometry(sh,{depth:p.zh*2*M,bevelEnabled:false});geo.translate(0,0,-p.zh*M);
      fillMesh(geo,.16);edges(geo,28);
    }
    return e;
  }

  function buildExtras(parts,geo,p){
    const G=new T.Group(),m=M,zR=p.W/2*m+.55,col=0x7DD3FC;
    const L=p.L*m,H=p.H*m;
    const addDim=(a,b,text,pos)=>{
      G.add(seg3(a,b,col));
      const d=new T.Vector3(...b).sub(new T.Vector3(...a)).normalize(),n=new T.Vector3(-d.z,0,d.x).multiplyScalar(.08);
      [a,b].forEach(q=>{const v=new T.Vector3(...q);G.add(seg3([v.x-n.x,v.y-n.y+(d.y?0:.06),v.z-n.z],[v.x+n.x,v.y+n.y-(d.y?0:.06),v.z+n.z],col));});
      const s=label(text,'#BAE6FD');s.position.set(...pos);G.add(s);
    };
    const xF=geo.FO*m,xT=geo.XT*m;
    addDim([xT,0,zR],[xF,0,zR],'L '+Math.round(p.L),[(xF+xT)/2,.16,zR]);
    addDim([xF+.55,0,-p.W/2*m],[xF+.55,0,p.W/2*m],'W '+Math.round(p.W),[xF+.55,.16,0]);
    addDim([xF+.55,0,zR],[xF+.55,H,zR],'H '+Math.round(p.H),[xF+.55,H+.14,zR]);
    addDim([-p.WB*m,0,zR+.5],[0,0,zR+.5],'WB '+Math.round(p.WB),[-p.WB*m/2,.16,zR+.5]);
    return G;
  }

  function setModel(parts,geo,p,refit){
    pCur=p;
    if(extras){root.remove(extras);disposeTree(extras);}
    Object.values(groups).forEach(g=>{root.remove(g);disposeTree(g);});
    if(grid){root.remove(grid);grid.geometry.dispose();}
    groups={};entries=[];
    LAYERS.forEach(l=>{const g=new T.Group();groups[l.id]=g;root.add(g);});
    parts.forEach(pt=>{const e=makeEntry(pt);groups[pt.layer].add(e.group);entries.push(e);});
    extras=buildExtras(parts,geo,p);root.add(extras);
    const cx=(geo.FO+geo.XT)/2*M;
    grid=new T.GridHelper(16,64,0x2A4A7F,0x162B4D);grid.position.set(cx,0,0);root.add(grid);
    if(refit){view.target.set(cx,p.H*M*.38,0);view.dist=Math.max(5,p.L*M*2.6);}
    apply();
  }

  function apply(){
    if(!pCur)return;
    const s=st,H=pCur.H*M,ex=s.explode||0;
    Object.keys(groups).forEach(k=>{groups[k].position.y=(OFF[k]||0)*ex*H;groups[k].visible=s.layers?!!s.layers[k]:true;});
    if(grid)grid.visible=!!s.grid;
    if(extras)extras.visible=!!s.rulers;
    pickables=[];
    entries.forEach(e=>{
      const p=e.part;let vis=s.layers?!!s.layers[p.layer]:true;
      if(p.overlay)vis=vis&&!!s.loadHL&&(!s.build||p.step<=s.step);else if(s.build&&p.step>s.step)vis=false;
      e.vis=vis;e.group.visible=vis;
      const cur=!!s.build&&p.step===s.step,sel=s.selected===p.id,zoneHot=!!p.zone&&!!s.loadHL;
      let col=LC[p.layer];if(p.hp||p.overlay||zoneHot)col=AMBER;if(cur&&!p.hp&&!p.overlay&&!zoneHot)col='#F1F5F9';if(sel)col='#FFD479';
      const dim=s.build&&!cur&&!sel?.72:1,xr=(p.layer==='shell'||p.layer==='opt')?(s.xray||0):0;
      e.pulse=(p.overlay||zoneHot||cur)&&!sel;
      const setO=(mt,o)=>{mt.userData.o=o;mt.opacity=o;};
      e.fills.forEach(f=>{f.mt.color.set(col);setO(f.mt,Math.min(.5,f.base*(1-xr)*(sel?2.4:1)*(zoneHot?1.9:1)));});
      e.fillMeshes.forEach(m=>{m.visible=!s.wire&&m.material.opacity>.012;});
      e.lines.forEach(l=>{l.mt.color.set(col);setO(l.mt,(p.layer==='shell'?1-.62*xr:1)*dim);});
      e.solids.forEach(l=>{l.mt.color.set(col);setO(l.mt,(p.hp?1:.9)*dim);});
      e.group.scale.setScalar(sel&&p.hp?1.5:1);
      if(vis&&groups[p.layer].visible)e.picks.forEach(m=>{if(m.visible!==false)pickables.push(m);});
    });
  }

  function pick(ev){
    const r=el.getBoundingClientRect(),ndc=new T.Vector2((ev.clientX-r.left)/r.width*2-1,-((ev.clientY-r.top)/r.height)*2+1);
    const ray=new T.Raycaster();ray.setFromCamera(ndc,camera);scene.updateMatrixWorld(true);
    const hits=ray.intersectObjects(pickables,false);
    if(!hits.length)return null;
    let h=hits[0];
    if(h.object.userData.fill){const n=hits.find(x=>!x.object.userData.fill&&x.distance<=h.distance+.25);if(n)h=n;}
    return h.object.userData.id;
  }

  /* controller */
  const ptrs=new Map();let moved=0,down=null,lastMid=null,lastSpan=0;
  const mid=()=>{const a=[...ptrs.values()];return {x:(a[0].x+a[1].x)/2,y:(a[0].y+a[1].y)/2,d:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)};};
  function pan(dx,dy){
    const k=view.dist*2*Math.tan(camera.fov*Math.PI/360)/(el.clientHeight||600);
    const right=new T.Vector3().setFromMatrixColumn(camera.matrix,0),up=new T.Vector3().setFromMatrixColumn(camera.matrix,1);
    view.target.addScaledVector(right,-dx*k).addScaledVector(up,dy*k);
  }
  el.addEventListener('pointerdown',ev=>{
    try{el.setPointerCapture(ev.pointerId);}catch(_){}
    ptrs.set(ev.pointerId,{x:ev.clientX,y:ev.clientY});moved=0;
    if(ptrs.size===1)down={x:ev.clientX,y:ev.clientY,b:ev.button};
    if(ptrs.size===2){const m=mid();lastMid=m;lastSpan=m.d;moved=99;}
  });
  el.addEventListener('pointermove',ev=>{
    const q=ptrs.get(ev.pointerId);if(!q)return;
    const dx=ev.clientX-q.x,dy=ev.clientY-q.y;q.x=ev.clientX;q.y=ev.clientY;moved+=Math.abs(dx)+Math.abs(dy);
    if(ptrs.size===1){
      if(ev.shiftKey||(ev.buttons&2))pan(dx,dy);
      else{view.yaw-=dx*.006;view.pitch=Math.max(-.08,Math.min(1.553,view.pitch+dy*.006));}
    }else if(ptrs.size===2){
      const m=mid();pan(m.x-lastMid.x,m.y-lastMid.y);
      if(lastSpan>0)view.dist=Math.max(1.5,Math.min(30,view.dist*lastSpan/Math.max(m.d,1)));
      lastMid=m;lastSpan=m.d;
    }
    place();
  });
  const up=ev=>{
    if(ptrs.size===1&&moved<5&&down&&down.b===0&&ev.type==='pointerup'){onPick(pick(ev));}
    ptrs.delete(ev.pointerId);
  };
  el.addEventListener('pointerup',up);el.addEventListener('pointercancel',up);
  el.addEventListener('wheel',ev=>{ev.preventDefault();view.dist=Math.max(1.5,Math.min(30,view.dist*Math.exp(ev.deltaY*.0012)));place();},{passive:false});
  el.addEventListener('contextmenu',ev=>ev.preventDefault());

  function resize(){
    const w=host.clientWidth||300,h=host.clientHeight||300;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  }
  const ro=new ResizeObserver(resize);ro.observe(host);resize();

  const clock=new T.Clock();
  function loop(){
    if(!alive)return;requestAnimationFrame(loop);
    const t=clock.getElapsedTime(),k=.62+.38*(.5+.5*Math.sin(t*3.2));
    entries.forEach(e=>{if(!e.pulse||!e.vis)return;
      e.lines.forEach(l=>{l.mt.opacity=(l.mt.userData.o??1)*k;});
      e.solids.forEach(l=>{l.mt.opacity=(l.mt.userData.o??1)*k;});
      e.fills.forEach(l=>{l.mt.opacity=(l.mt.userData.o??.1)*(.6+.8*k);});});
    place();renderer.render(scene,camera);
  }
  loop();

  const PRE={iso:[38,20],side:[0,0],front:[90,0],top:[0,89]};
  return {
    setModel,setState(s){st=s;apply();},
    preset(n){const v=PRE[n];if(!v)return;view.yaw=v[0]*Math.PI/180;view.pitch=v[1]*Math.PI/180;
      if(pCur){view.target.set(((entries.length?0:0)+(view.target.x)),pCur.H*M*.38,0);}place();},
    refit(p,geo){const cx=(geo.FO+geo.XT)/2*M;view.target.set(cx,p.H*M*.38,0);view.dist=Math.max(5,p.L*M*2.6);},
    dispose(){alive=false;ro.disconnect();disposeTree(root);renderer.dispose();if(el.parentNode)el.parentNode.removeChild(el);}
  };
}
