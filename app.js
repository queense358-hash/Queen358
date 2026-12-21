/* ===== React UI ===== */
const h=React.createElement,{useState,useMemo,useEffect,useRef,useCallback}=React;
const fmt=(n,d)=>Number(n).toLocaleString('en-US',{maximumFractionDigits:d||0,minimumFractionDigits:d||0});

function Section({title,aside,children}){
  return h('section',{className:'sec'},h('div',{className:'sec-h'},title,h('i'),aside?h('em',null,aside):null),children);
}
function Slider({id,label,value,min,max,step,unit,onChange}){
  return h('div',{className:'sl'},
    h('label',{htmlFor:id,className:'row'},h('span',{className:'lbl'},label),h('span',{className:'val'},fmt(value,step<1?2:0)+(unit||''))),
    h('input',{id,type:'range',min,max,step,value,onChange:e=>onChange(+e.target.value)}));
}
function Toggle({on,color,label,onClick,sw}){
  return h('button',{className:'tog','aria-pressed':on,onClick},
    h('span',{className:'sw'}),h('span',{className:'t'},label),color?h('span',{className:'dot',style:{background:color}}):null);
}
function KV({k,v,cls}){return h('div',{className:'kv'},h('span',{className:'lbl'},k),h('span',{className:'val '+(cls||'')},v));}

function ExportModal({ctx,onClose}){
  const [f,setF]=useState('json'),[msg,setMsg]=useState(''),[dl,setDl]=useState(undefined);
  useEffect(()=>{let ok=true;(window.claude&&window.claude.use?window.claude.use('downloads'):Promise.resolve(null)).then(d=>{if(ok)setDl(d||null);}).catch(()=>{if(ok)setDl(null);});return()=>{ok=false;};},[]);
  const out=useMemo(()=>{
    if(f==='json')return {text:makeJSON(ctx),ext:'json'};
    if(f==='csv')return {text:makeCSV(ctx),ext:'csv'};
    if(f==='svg')return {text:makeSVG(ctx),ext:'svg'};
    return {text:makeDXF(ctx),ext:'dxf'};
  },[f,ctx]);
  const base='autobase-'+ARCH[ctx.key].label.toLowerCase();
  const save=async()=>{
    if(!dl){
      const name=f==='dxf'?base+'.dxf':base+'.'+out.ext,type={json:'application/json',csv:'text/csv',svg:'image/svg+xml',dxf:'application/dxf'}[f];
      const url=URL.createObjectURL(new Blob([out.text],{type}));const el=document.createElement('a');el.href=url;el.download=name;document.body.appendChild(el);el.click();el.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);
      setMsg('Downloaded '+name+'.');return;
    }
    try{
      if(f==='dxf')await dl.save({filename:base+'-dxf.zip',data:makeZip([{name:base+'.dxf',data:out.text}])});
      else await dl.save({filename:base+'.'+out.ext,data:out.text});
      setMsg(f==='dxf'?'Saved a ZIP containing the .dxf file.':'Saved.');
    }catch(e){setMsg(e&&e.code==='declined'?'Save cancelled.':'Could not save: '+((e&&e.message)||'unknown error'));}
  };
  const copy=async()=>{
    try{await navigator.clipboard.writeText(out.text);setMsg('Copied to clipboard.');}
    catch(_){const ta=document.getElementById('exp-text');if(ta){const r=document.createRange();r.selectNodeContents(ta);const s=getSelection();s.removeAllRanges();s.addRange(r);}setMsg('Select and copy the text manually.');}
  };
  const stat=f==='json'?'Parts, dimensions, hardpoints and derived metrics':f==='csv'?'One row per part with bounding-box centre and size':f==='svg'?'Side, front and plan wireframe sheet, layered':'3D line entities on layers. Delivered in a ZIP';
  return h('div',{className:'modal',onClick:e=>{if(e.target===e.currentTarget)onClose();}},
    h('div',{className:'modal-b',role:'dialog','aria-label':'Export blueprint'},
      h('div',{className:'row'},h('div',{className:'sec-h',style:{margin:0,flex:1}},'Export blueprint',h('i')),h('button',{className:'btn sm',onClick:onClose},'Close')),
      h('div',{className:'fmt'},['json','csv','svg','dxf'].map(k=>h('button',{key:k,className:'btn','aria-pressed':f===k,onClick:()=>{setF(k);setMsg('');}},k.toUpperCase()))),
      h('div',{className:'hint'},stat+'. Millimetres, ISO 8855 axes (+X forward, +Y left, +Z up), origin at the front axle on the ground.'),
      f==='svg'?h('img',{className:'prev',alt:'SVG blueprint preview',src:'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(out.text)}):h('pre',{id:'exp-text'},out.text.slice(0,6000)+(out.text.length>6000?'\n… ('+fmt(out.text.length)+' characters in the full file)':'')),
      h('div',{className:'btns'},
        h('button',{className:'btn pri',onClick:save,disabled:dl===undefined},'Download '+(dl?(f==='dxf'?'DXF (zip)':f.toUpperCase()):f.toUpperCase())),
        h('button',{className:'btn',onClick:copy},'Copy'),
        h('span',{className:'hint',role:'status',style:{alignSelf:'center'}},msg))));
}

function App(){
  const [key,setKey]=useState('sedan');
  const [dims,setDims]=useState(()=>{const a=ARCH.sedan;return {L:a.L,W:a.W,H:a.H,WB:a.WB,TW:a.TW,GC:a.GC};});
  const [trim,setTrim]=useState(true);
  const [layers,setLayers]=useState({ref:true,shell:true,biw:true,sub:true,pt:true,opt:true});
  const [explode,setExplode]=useState(0),[xray,setXray]=useState(.35);
  const [wire,setWire]=useState(false),[gridOn,setGridOn]=useState(true),[rulers,setRulers]=useState(true),[loadHL,setLoadHL]=useState(true);
  const [build,setBuild]=useState(false),[step,setStep]=useState(1),[done,setDone]=useState([]);
  const [sel,setSel]=useState(null),[tab,setTab]=useState('model'),[exp,setExp]=useState(false);
  const [ref,setRef]=useState(null),[refOp,setRefOp]=useState(.4),[specTxt,setSpecTxt]=useState(''),[note,setNote]=useState('');
  const [over,setOver]=useState({}),[q,setQ]=useState(''),[lk,setLk]=useState({s:'idle'});
  OVR=over;
  const host=useRef(null),sc=useRef(null);

  const model=useMemo(()=>buildParts(key,dims,trim),[key,dims,trim,over]);
  const an=useMemo(()=>analyze(key,dims,model.geo),[key,dims,model,over]);
  const ctx=useMemo(()=>({key,p:dims,trim,parts:model.parts,an}),[key,dims,trim,model,an,over]);
  const hpN=model.parts.filter(p=>p.hp).length;

  useEffect(()=>{
    if(!window.THREE){setNote('3D engine did not load. The controls still work, but the viewport is unavailable.');return;}
    let s;try{s=createScene(host.current,id=>setSel(id));}catch(e){setNote('This browser cannot start WebGL, so the 3D viewport is unavailable.');return;}
    sc.current=s;return()=>{s.dispose();sc.current=null;};
  },[]);
  const first=useRef(true),lastKey=useRef(key);
  useEffect(()=>{
    const s=sc.current;if(!s)return;
    const refit=first.current||lastKey.current!==key;first.current=false;lastKey.current=key;
    s.setModel(model.parts,model.geo,dims,refit);
    s.setState({layers,explode,xray,wire,grid:gridOn,rulers,loadHL,build,step,selected:sel});
  },[model]);
  useEffect(()=>{const s=sc.current;if(s)s.setState({layers,explode,xray,wire,grid:gridOn,rulers,loadHL,build,step,selected:sel});},[layers,explode,xray,wire,gridOn,rulers,loadHL,build,step,sel]);

  const pickArch=k=>{
    const a=ARCH[k];setOver({});setLk({s:'idle'});setKey(k);setDims({L:a.L,W:a.W,H:a.H,WB:a.WB,TW:a.TW,GC:a.GC});setSel(null);setNote('');
  };
  const setDim=(k,v)=>setDims(d=>{
    const n={...d,[k]:v},a=ARCH[key];
    n.WB=Math.min(Math.max(n.WB,n.L*.52),n.L*.68);n.TW=Math.min(Math.max(n.TW,n.W*.78),n.W*.88);return n;
  });
  const lookup=async()=>{
    const name=q.trim();if(!name)return;
    setLk({s:'busy'});
    try{
      const sample=(window.claude&&window.claude.use)?await window.claude.use('sample'):null;
      if(!sample){setLk({s:'err',m:'Car lookup needs the Claude artifact runtime and is not available here. Pick an archetype or paste specs instead.'});return;}
      let web=false;try{const l=await sample.limits();web=!!(l&&l.webSearch);}catch(_){}
      const prompt='Find factory specifications for this vehicle: "'+name.replace(/"/g,"'")+'". Use the base trim and the most recent generation if no year is given. '
        +'Reply with ONLY one JSON object, no prose, with these keys: '
        +'{"name":"Make Model Generation/years","archetype":"sedan|hatch|suv|coupe|pickup","length_mm":number,"width_mm":number (body width without mirrors),"height_mm":number,"wheelbase_mm":number,"track_front_mm":number,"ground_clearance_mm":number,"curb_weight_kg":number,"drive":"FWD|RWD|AWD","doors":2|4,"front_weight_pct":number or null,"confidence":"high|medium|low","notes":"one short sentence on trim or assumptions","sources":["https://..."]}. '
        +'Use null for any value you cannot find. Never invent numbers. If this is not a real road vehicle, return {"error":"short reason"}.';
      const r=await sample.json(prompt,web?{webSearch:true}:{});
      if(!r||r.error){setLk({s:'err',m:(r&&r.error)||'No result. Try the make, model and year.'});return;}
      const base=ARCH[ARCH[r.archetype]?r.archetype:'sedan'],k=ARCH[r.archetype]?r.archetype:'sedan';
      const num=(v,lo,hi,d)=>(typeof v==='number'&&v>=lo&&v<=hi)?Math.round(v):d;
      const n={L:num(r.length_mm,2500,7500,base.L),W:num(r.width_mm,1300,2300,base.W),H:num(r.height_mm,1000,2500,base.H),
        WB:num(r.wheelbase_mm,1800,4200,base.WB),TW:num(r.track_front_mm,1100,2000,base.TW),GC:num(r.ground_clearance_mm,70,350,base.GC)};
      n.WB=Math.min(Math.max(n.WB,n.L*.45),n.L*.75);n.TW=Math.min(Math.max(n.TW,n.W*.7),n.W*.95);
      const missing=['length_mm','width_mm','height_mm','wheelbase_mm','track_front_mm','ground_clearance_mm'].filter(x=>typeof r[x]!=='number');
      const o={label:String(r.name||name).slice(0,60)};
      if(typeof r.curb_weight_kg==='number'&&r.curb_weight_kg>600&&r.curb_weight_kg<4500)o.mass=Math.round(r.curb_weight_kg);
      if(['FWD','RWD','AWD'].includes(r.drive))o.drive=r.drive;
      if(r.doors===2||r.doors===4)o.doors=r.doors;
      if(typeof r.front_weight_pct==='number'&&r.front_weight_pct>=38&&r.front_weight_pct<=72)o.front=r.front_weight_pct/100;
      setKey(k);setOver(o);setDims(n);setSel(null);setTrim(true);
      const src=(Array.isArray(r.sources)?r.sources:[]).filter(u=>typeof u==='string'&&/^https:\/\//.test(u)).slice(0,4);
      setLk({s:'ok',name:o.label,conf:r.confidence,notes:r.notes,missing,src,web});
    }catch(e){
      setLk({s:'err',m:e&&e.code==='not_granted'?'Lookup was not allowed. Allow it when prompted, or use the archetypes.':e&&e.code==='rate_limited'?'Too many lookups just now. Wait a moment and try again.':'Lookup failed. Check the name and try again.'});
    }
  };
  const applySpec=txt=>{
    const o=parseSpec(txt),ks=Object.keys(o);
    if(!ks.length){setNote('No dimensions found. Use lines like "wheelbase 2700".');return;}
    setDims(d=>{const n={...d,...o};n.WB=Math.min(Math.max(n.WB,n.L*.45),n.L*.75);n.TW=Math.min(Math.max(n.TW,n.W*.7),n.W*.95);return n;});
    setNote('Applied '+ks.map(k=>k+' '+o[k]).join(', ')+'.');
  };
  const onFile=e=>{
    const f=e.target.files&&e.target.files[0];if(!f)return;
    if(/^image\//.test(f.type)){
      const r=new FileReader();r.onload=()=>{setRef(r.result);setNote('Reference image placed behind the viewport. Fit dimensions manually from it.');};r.readAsDataURL(f);
    }else{
      const r=new FileReader();r.onload=()=>{const t=String(r.result).slice(0,20000);setSpecTxt(t);applySpec(t);};r.readAsText(f);
    }
    e.target.value='';
  };
  const selPart=model.parts.find(p=>p.id===sel);
  const selInfo=useMemo(()=>{
    if(!selPart)return null;const b=bbox(selPart),c=iso(b.c);
    return {c,s:[b.s[0],b.s[2],b.s[1]].map(Math.round)};
  },[selPart]);
  const goStep=n=>{setStep(n);setBuild(true);};
  const toggleDone=n=>setDone(d=>d.includes(n)?d.filter(x=>x!==n):[...d,n]);
  const nextStep=()=>{setDone(d=>d.includes(step)?d:[...d,step]);if(step<5)setStep(step+1);else setBuild(false);};

  const hpList=useMemo(()=>model.parts.filter(p=>p.hp&&p.layer!=='ref'),[model]);
  const visible=useMemo(()=>({count:model.parts.filter(p=>!p.overlay&&(!build||p.step<=step)).length}),[model,build,step]);
  const pill=(ok,a,b)=>h('span',{className:'pill '+(ok?'ok':'warn')},ok?a:b);

  /* ---- left pane ---- */
  const left=h('div',{className:'side left'},
    h('div',{className:'pane','data-on':tab==='model'?1:0},
      h(Section,{title:'Look up any car'},
        h('label',{className:'lbl',htmlFor:'car-q'},'Make, model and year'),
        h('form',{className:'btns',style:{flexWrap:'nowrap',marginTop:4},onSubmit:e=>{e.preventDefault();lookup();}},
          h('input',{id:'car-q',className:'file',type:'text',placeholder:'e.g. Toyota Corolla 2020',value:q,onChange:e=>setQ(e.target.value),style:{minWidth:0}}),
          h('button',{className:'btn pri',type:'submit',disabled:lk.s==='busy'||!q.trim()},lk.s==='busy'?'Searching…':'Analyze')),
        lk.s==='busy'?h('div',{className:'hint',role:'status',style:{marginTop:6}},'Searching for factory dimensions. This can take about half a minute.'):null,
        lk.s==='err'?h('div',{className:'hint am',role:'alert',style:{marginTop:6}},lk.m):null,
        lk.s==='ok'?h('div',{style:{marginTop:8}},
          h('div',{className:'row'},h('b',{style:{fontFamily:'var(--fd)',fontSize:13}},lk.name),pill(lk.conf==='high','high','check')),
          h('div',{className:'hint',style:{marginTop:4}},(lk.notes||'')+(lk.missing.length?' Not found, archetype default used for: '+lk.missing.map(x=>x.replace('_mm','').replace('_',' ')).join(', ')+'.':'')),
          h('div',{className:'hint',style:{marginTop:4}},(lk.web?'Values come from a web search':'Values come from Claude\'s general knowledge, not a live search')+' and can be wrong. Adjust the sliders to match the spec sheet. Structure is generated from an archetype, so internal layout is a model, not the real car.'),
          lk.src.length?h('div',{className:'hint',style:{marginTop:4,wordBreak:'break-all'}},lk.src.map((u,i)=>h('a',{key:i,href:u,target:'_blank',rel:'noopener noreferrer',style:{color:'var(--cyan)',display:'block'}},u.replace(/^https:\/\//,'').slice(0,48)))):null):null),
      h(Section,{title:'Base model'},
        h('div',{className:'seg',role:'group','aria-label':'Vehicle archetype'},Object.keys(ARCH).map(k=>h('button',{key:k,'aria-pressed':key===k,onClick:()=>pickArch(k),title:ARCH[k].label},ARCH[k].label))),
        h('div',{className:'row',style:{marginTop:8}},h('span',{className:'lbl'},(over.label||ARCH[key].label)+' · '+(over.doors||ARCH[key].doors)+'-door · '+(over.drive||ARCH[key].drive)),h('span',{className:'val'},fmt(over.mass||ARCH[key].mass)+' kg')),
        h('div',{style:{marginTop:6}},h(Toggle,{on:trim,label:'Normalise to base trim',onClick:()=>setTrim(!trim)})),
        h('div',{className:'hint'},trim?'Aftermarket aero, roof rack and optional packs are stripped. Only factory structure is shown.':'Option parts are shown on the Options layer so you can see what normalising removes.')),
      h(Section,{title:'Dimensions',aside:'mm'},DIMS.map(d=>{
        const mn=Math.round(d.min(ARCH[key],dims)),mx=Math.round(d.max(ARCH[key],dims));
        return h(Slider,{key:d.k,id:'dim-'+d.k,label:d.name,value:dims[d.k],min:Math.min(mn,dims[d.k]),max:Math.max(mx,mn+d.step,dims[d.k]),step:d.step,onChange:v=>setDim(d.k,v)});}),
        h('div',{className:'btns',style:{marginTop:8}},h('button',{className:'btn sm',onClick:()=>pickArch(key)},'Reset to base spec'))),
      h(Section,{title:'Reference input'},
        h('label',{className:'lbl',htmlFor:'spec-file'},'Upload a spec sheet (txt, csv, json) or a side-view image'),
        h('input',{id:'spec-file',className:'file',type:'file',accept:'image/*,.txt,.csv,.json,text/*',onChange:onFile,style:{marginTop:4}}),
        h('label',{className:'lbl',htmlFor:'spec-txt',style:{display:'block',marginTop:8}},'Or paste specs'),
        h('textarea',{id:'spec-txt',className:'file',rows:3,placeholder:'Length 4690\nWheelbase 2700\nTrack width 1560',value:specTxt,onChange:e=>setSpecTxt(e.target.value),style:{fontFamily:'var(--fm)',resize:'vertical'}}),
        h('div',{className:'btns',style:{marginTop:6}},h('button',{className:'btn sm',onClick:()=>applySpec(specTxt)},'Apply specs'),ref?h('button',{className:'btn sm',onClick:()=>setRef(null)},'Remove image'):null),
        ref?h('div',{className:'sl',style:{marginTop:8}},h('label',{htmlFor:'ref-op',className:'row'},h('span',{className:'lbl'},'Image opacity'),h('span',{className:'val'},Math.round(refOp*100)+'%')),h('input',{id:'ref-op',type:'range',min:.1,max:1,step:.05,value:refOp,onChange:e=>setRefOp(+e.target.value)})):null,
        note?h('div',{className:'hint am',role:'status',style:{marginTop:6}},note):null)),
    h('div',{className:'pane','data-on':tab==='view'?1:0},
      h(Section,{title:'Layers'},LAYERS.filter(l=>l.id!=='opt'||!trim).map(l=>
        h(Toggle,{key:l.id,on:layers[l.id],label:l.name,color:l.color,onClick:()=>setLayers(s=>({...s,[l.id]:!s[l.id]}))})),
        h('div',{className:'btns',style:{marginTop:6}},
          h('button',{className:'btn sm',onClick:()=>setLayers({ref:true,shell:true,biw:true,sub:true,pt:true,opt:true})},'All'),
          h('button',{className:'btn sm',onClick:()=>setLayers({ref:true,shell:false,biw:true,sub:true,pt:true,opt:true})},'Hide shell'),
          h('button',{className:'btn sm',onClick:()=>setLayers({ref:false,shell:false,biw:true,sub:false,pt:false,opt:false})},'Body only'))),
      h(Section,{title:'View'},
        h(Toggle,{on:wire,label:'Wireframe only (no fills)',onClick:()=>setWire(!wire)}),
        h(Toggle,{on:loadHL,label:'Highlight load paths & crumple zones',onClick:()=>setLoadHL(!loadHL)}),
        h(Toggle,{on:gridOn,label:'Grid overlay',onClick:()=>setGridOn(!gridOn)}),
        h(Toggle,{on:rulers,label:'Measurement rulers',onClick:()=>setRulers(!rulers)}))));

  /* ---- right pane ---- */
  const right=h('div',{className:'side right'},
    h('div',{className:'pane','data-on':tab==='analysis'?1:0},
      h(Section,{title:'Structural analysis',aside:'live'},
        h(KV,{k:'Wheelbase / length',v:fmt(an.wbl,3)+'  ('+fmt(an.wbl*100,1)+'%)'}),
        h(KV,{k:'Front overhang',v:fmt(an.fo)+' mm · '+fmt(an.foPct*100,1)+'%'}),
        h(KV,{k:'Rear overhang',v:fmt(an.ro)+' mm · '+fmt(an.roPct*100,1)+'%'}),
        h(KV,{k:'Track / width',v:fmt(an.trackRatio,3)}),
        h(KV,{k:'Est. front weight share',v:fmt(an.wf*100,1)+' %'}),
        h(KV,{k:'CG behind front axle',v:fmt(an.cgxFront)+' mm'}),
        h(KV,{k:'CG height',v:fmt(an.cgh)+' mm'}),
        h(KV,{k:'Static stability factor',v:fmt(an.ssf,2)+'  (~'+fmt(an.rollG,2)+' g roll)'}),
        h(KV,{k:'A-pillar rake',v:fmt(an.aRake)+'°'}),
        h('div',{className:'hint',style:{marginTop:6}},'CG uses the archetype\'s typical weight split, shifted by overhang changes. Geometric estimates for study, not crash simulation.')),
      h(Section,{title:'Package proportions',aside:'of length'},
        h('div',{className:'bar','aria-label':'Engine bay, cabin, rear proportions'},
          h('div',{style:{width:an.bayPct*100+'%',background:'#A5B4FC'}},fmt(an.bayPct*100)+'%'),
          h('div',{style:{width:an.cabinPct*100+'%',background:'#38BDF8'}},fmt(an.cabinPct*100)+'%'),
          h('div',{style:{width:an.rearPct*100+'%',background:'#60A5FA'}},fmt(an.rearPct*100)+'%')),
        h('div',{className:'row hint',style:{marginTop:4}},h('span',null,'Engine bay'),h('span',null,'Cabin'),h('span',null,'Rear')),
        h(KV,{k:'Cabin : engine bay',v:fmt(an.cabin/Math.max(an.bay,1),2)+' : 1'})),
      h(Section,{title:'Safety structure',aside:'load-bearing'},
        h(KV,{k:'Front crumple space',v:h('span',null,fmt(an.crumpleF)+' mm ',pill(an.crumpleF>=520,'good','short'))}),
        h(KV,{k:'Rear crumple space',v:h('span',null,fmt(an.crumpleR)+' mm ',pill(an.crumpleR>=420,'good','short'))}),
        h(KV,{k:'Side-impact beams',v:an.doors===4?'4 (2 per side)':'2 (1 per side)'}),
        h(KV,{k:'Pillars (A / B / C)',v:'6 · '+(an.doors===2?'B set aft of door':'B between doors')}),
        h(KV,{k:'Hardpoints placed',v:fmt(hpN)+' amber nodes',cls:'am'}),
        h('div',{className:'hint',style:{marginTop:6}},'Amber items are hardpoints and crumple zones. Pulsing amber lines are the frontal, roof-ring and side-impact load paths. Click any item in the viewport.')),
      h(Section,{title:'Key hardpoints',aside:'mm, ISO'},
        h('div',{className:'scroll-x',style:{maxHeight:210,overflowY:'auto'}},
          h('table',{className:'tbl'},h('thead',null,h('tr',null,['Point','X','Y','Z'].map(x=>h('th',{key:x},x)))),
            h('tbody',null,hpList.map(p=>{const c=iso(p.c);return h('tr',{key:p.id,style:{cursor:'pointer',color:sel===p.id?'var(--amber)':undefined},onClick:()=>setSel(p.id)},
              h('td',null,p.name),h('td',null,c[0]),h('td',null,c[1]),h('td',null,c[2]));}))))),
      h(Section,{title:'Selected component'},
        selPart?h('div',null,
          h('div',{className:'row'},h('b',{style:{fontFamily:'var(--fd)',fontSize:14,color:selPart.hp?'var(--amber)':'var(--fg)'}},selPart.name),h('button',{className:'btn sm',onClick:()=>setSel(null)},'Clear')),
          h('div',{className:'hint',style:{margin:'4px 0 8px'}},selPart.desc.role+' · layer: '+LAYERS.find(l=>l.id===selPart.layer).name+' · build step '+selPart.step),
          h('div',{style:{fontSize:12,color:'var(--fg)',marginBottom:8}},selPart.desc.text),
          h(KV,{k:'Centre (X, Y, Z)',v:selInfo.c.join(', ')}),
          h(KV,{k:'Extent (X, Y, Z)',v:selInfo.s.join(' × ')})):
        h('div',{className:'hint'},'Click a part in the viewport or a hardpoint in the table to see its role, position and size.'))),
    h('div',{className:'pane','data-on':tab==='build'?1:0},
      h(Section,{title:'Build mode',aside:done.length+'/5 done'},
        h(Toggle,{on:build,label:'Show only parts up to the current step',onClick:()=>setBuild(!build)}),
        h('ol',{className:'steps',style:{marginTop:8}},STEPS.map(s=>
          h('li',{key:s.n},h('button',{className:'step','data-done':done.includes(s.n)?1:0,'aria-current':build&&step===s.n?'step':undefined,onClick:()=>goStep(s.n)},
            h('span',{className:'n'},done.includes(s.n)?'✓':s.n),h('div',null,h('b',null,s.name),h('span',null,s.text)))))),
        h('div',{className:'btns',style:{marginTop:10}},
          h('button',{className:'btn',disabled:step<=1,onClick:()=>{setStep(step-1);setBuild(true);}},'Back'),
          h('button',{className:'btn pri',onClick:()=>{setBuild(true);nextStep();}},step<5?'Mark done & next':'Mark done & finish'),
          h('button',{className:'btn',onClick:()=>toggleDone(step)},done.includes(step)?'Undo done':'Tick')),
        h('div',{className:'hint',style:{marginTop:8}},build?'Step '+step+' of 5: '+STEPS[step-1].name+'. Parts added in this step are drawn in white. '+visible.count+' parts placed.':'Pick a step to rebuild the structure one stage at a time.')),
      h(Section,{title:'Export'},
        h('div',{className:'hint',style:{marginBottom:8}},'Structural specs and blueprint coordinates for '+fmt(model.parts.filter(p=>!p.overlay).length)+' parts.'),
        h('button',{className:'btn amb',onClick:()=>setExp(true),style:{width:'100%',padding:'10px'}},'Export JSON · CSV · SVG · DXF'))));

  /* ---- centre ---- */
  const sideSel=selPart?h('div',{className:'vp-sel'},selPart.name):null;
  const center=h('div',{className:'vp','aria-label':'3D structural viewport'},
    ref?h('img',{className:'refimg',src:ref,alt:'Reference image',style:{opacity:refOp}}):null,
    h('div',{ref:host,style:{position:'absolute',inset:0}}),
    h('div',{className:'vp-top'},['iso','side','front','top'].map(n=>h('button',{key:n,onClick:()=>sc.current&&sc.current.preset(n)},n==='iso'?'ISO':n.toUpperCase())),
      h('button',{onClick:()=>{if(sc.current)sc.current.refit(dims,model.geo);}},'FIT'),
      h('button',{onClick:()=>setExp(true)},'EXPORT')),
    h('div',{className:'vp-tag'},(over.label||ARCH[key].label).toUpperCase()+' · '+(trim?'BASE TRIM':'WITH OPTIONS'),h('br'),'drag orbit · shift/right-drag pan · wheel zoom'),
    sideSel,
    h('div',{className:'vp-bot'},
      h(Slider,{id:'ex',label:'Exploded view',value:explode,min:0,max:1,step:.01,onChange:setExplode}),
      h(Slider,{id:'xr',label:'X-ray (shell fade)',value:xray,min:0,max:1,step:.01,onChange:setXray})),
    note&&!sc.current?h('div',{className:'boot',style:{position:'absolute',inset:0,padding:20,textAlign:'center'}},note):null);

  return h('div',{className:'app'},
    h('header',{className:'top'},
      h('div',{className:'brand'},h('span',null,'Auto',h('b',null,'Base'),' 3D'),h('small',null,'Chassis structure lab')),
      h('div',{className:'grow'}),
      h('span',{className:'val',style:{color:'var(--mut)'}},(over.label?over.label+'  ·  ':'')+fmt(dims.L)+' × '+fmt(dims.W)+' × '+fmt(dims.H)+' mm  ·  WB '+fmt(dims.WB)),
      h('button',{className:'btn pri',onClick:()=>setExp(true)},'Export')),
    h('div',{className:'main'},
      left,center,right,
      h('div',{className:'tabs',role:'tablist'},[['model','Model'],['view','Layers'],['analysis','Analysis'],['build','Build']].map(([k,t])=>
        h('button',{key:k,className:'tab',role:'tab','aria-selected':tab===k,onClick:()=>setTab(k)},t)))),
    exp?h(ExportModal,{ctx,onClose:()=>setExp(false)}):null);
}
