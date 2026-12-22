// ---------------------------------------------------------------------------
// STAGE: scene, camera, clock, effects, sound
// ---------------------------------------------------------------------------
// Register finished animations here, by id from the animation list. Example:
//   CUSTOM['cap.Q.N.ranged'] = async (attacker, victim) => { ... }
// Or only for one team: CUSTOM['ducks:cap.Q.N.ranged'].
// A registered scene must leave the attacker standing next to or on the victim's square.
const CUSTOM = {};
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches; if(calm)S.battles='quick';
const scene=new T3.Scene();
let renderer;
try{renderer=new T3.WebGLRenderer({antialias:true,canvas:document.getElementById('view')});}
catch(e){document.getElementById('say').textContent='This browser has 3D graphics (WebGL) turned off, and the game needs it. Turn on hardware acceleration in the browser settings, or try another browser.';throw e;}
renderer.outputEncoding=T3.sRGBEncoding;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T3.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(2,devicePixelRatio||1));
const camera=new T3.PerspectiveCamera(34,1,.5,120);
scene.add(new T3.HemisphereLight('#ffffff','#8899bb',.6));
const sun=new T3.DirectionalLight('#fff4e0',.85);sun.position.set(5,11,4);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
Object.assign(sun.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:2,far:26});sun.shadow.bias=-.0006;sun.shadow.normalBias=.02;scene.add(sun);
const world=new T3.Group(),gameGroup=new T3.Group(),stageGroup=new T3.Group(),fxGroup=new T3.Group(),markGroup=new T3.Group();
scene.add(world,gameGroup,stageGroup,fxGroup,markGroup);stageGroup.visible=false;
let group=gameGroup;               // whichever set of figures is on show
const sqPos=s=>V3((s&7)-3.5,0,(s>>3)-3.5);
const flat=c=>new T3.MeshBasicMaterial({color:new T3.Color(c).convertSRGBToLinear()});
let boardMesh,props=null,air=null;
function drift(dt){if(!air)return;const a=air.geometry.attributes.position,v=air.userData.v;for(let i=0;i<a.count;i++){let y=a.getY(i)+v*dt*(.6+(i%5)*.2);if(y<-.3)y=8;if(y>8)y=-.3;a.setY(i,y);a.setX(i,a.getX(i)+Math.sin(y*1.7+i)*dt*.18);}a.needsUpdate=true;}
function buildWorld(){
  const T=arena();world.clear();
  scene.background=new T3.Color(T.sky);
  const disc=new T3.Mesh(new T3.CircleGeometry(8.6,72),flat(T.floor));disc.rotation.x=-Math.PI/2;disc.position.y=-.36;world.add(disc);
  const sh=new T3.Mesh(new T3.PlaneGeometry(60,60),new T3.ShadowMaterial({opacity:.28}));sh.rotation.x=-Math.PI/2;sh.position.y=-.35;sh.receiveShadow=true;world.add(sh);
  const parts=[{g:box(9,.34,9),c:T.frame,p:[0,-.18,0]}];
  for(let s=0;s<64;s++){const p=sqPos(s);parts.push({g:box(1,.05,1),c:((s&7)+(s>>3))%2?T.dark:T.light,p:[p.x,-.025,p.z]});}
  boardMesh=new T3.Mesh(mergeParts(parts),new T3.MeshStandardMaterial({vertexColors:true,roughness:.8}));boardMesh.receiveShadow=true;world.add(boardMesh);
  const c=document.createElement('canvas');c.width=c.height=1152;const x=c.getContext('2d');x.fillStyle=T.light;x.font='600 38px Figtree,system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
  for(let i=0;i<8;i++){const q=128+i*128;for(const e of[33,1119]){x.fillText('abcdefgh'[i],q,e);x.fillText(8-i,e,q);}}
  const tx=new T3.CanvasTexture(c);tx.anisotropy=8;const pl=new T3.Mesh(new T3.PlaneGeometry(9,9),new T3.MeshBasicMaterial({map:tx,transparent:true,depthWrite:false}));pl.rotation.x=-Math.PI/2;pl.position.y=-.005;world.add(pl);
  // scenery round the board; hidden during fights so it can never block the camera
  props=null;if(T.props){const q=[];for(let i=0;i<14;i++){const a=(i+.5)*25.7*RAD,rr=6.9+(i%3)*.55,x=Math.sin(a)*rr,z=Math.cos(a)*rr,k=.75+(i*7%5)*.14,y=-.35;
      if(T.props==='pines'){q.push({g:cyl(.08,.1,.3,8),c:'#6b4327',p:[x,y+.15,z]});for(let j=0;j<3;j++){q.push({g:cone(.62-j*.15,.7,10),c:'#1f6b3a',p:[x,y+.6*k+j*.42*k,z],s:[k,k,k]});q.push({g:cone(.4-j*.1,.3,10),c:'#ffffff',p:[x,y+.83*k+j*.42*k,z],s:[k,k,k]});}q.push({g:ball(.09),c:'#ffd42e',p:[x,y+1.85*k,z]});}
      else{for(let j=0;j<8;j++){const b=j*45*RAD;q.push({g:ball(.26),c:'#f0761a',p:[x+Math.sin(b)*.19*k,y+.26*k,z+Math.cos(b)*.19*k],r:[0,j*45,0],s:[k*.8,k,k*.95]});}q.push({g:cyl(.04,.06,.2,6),c:'#3f7a2a',p:[x,y+.6*k,z]});
        const f=(u,v,g,c)=>q.push({g,c,p:[x-Math.sin(a)*.43*k+Math.cos(a)*u*k,y+v*k,z-Math.cos(a)*.43*k-Math.sin(a)*u*k],r:[0,a/RAD,0]});f(-.12,.34,box(.1,.09,.08),'#ffe14a');f(.12,.34,box(.1,.09,.08),'#ffe14a');f(0,.17,box(.28,.07,.08),'#ffe14a');}}
    props=new T3.Mesh(mergeParts(q),MAT);props.castShadow=true;world.add(props);}
  air=null;if(T.air&&!calm){const n=220,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=Math.random()*18-9;p[i*3+1]=Math.random()*8;p[i*3+2]=Math.random()*18-9;}const ag=new T3.BufferGeometry();ag.setAttribute('position',new T3.BufferAttribute(p,3));
    air=new T3.Points(ag,new T3.PointsMaterial({color:T.air==='snow'?'#ffffff':'#ffb23d',size:T.air==='snow'?.07:.05,transparent:true,opacity:.85,depthWrite:false}));air.userData.v=T.air==='snow'?-.7:.45;world.add(air);}
  document.documentElement.style.setProperty('--sky',T.sky);document.documentElement.style.setProperty('--deep',T.frame);document.documentElement.style.setProperty('--pop',T.accent);
}

// ---- clock: tweens and waits all run on game time, so speed and skip just work
const tasks=[];let turbo=false;
const tween=(d,fn)=>new Promise(r=>tasks.push({t:0,d:Math.max(d,.0001),fn,r}));
const wait=d=>tween(d,()=>{});
function runTasks(dt){for(let i=tasks.length-1;i>=0;i--){const k=tasks[i];k.t+=dt;const u=Math.min(1,k.t/k.d);k.fn(u);if(u>=1){tasks.splice(tasks.indexOf(k),1);k.r();}}}

// ---- camera: orbit view, with a temporary fight view on top
const orbit={yaw:0,pitch:52,dist:15,x:0,z:0},now={yaw:0,pitch:52,dist:14.2,x:0,y:.2,z:0};let shot=null,shake=0;
function updateCamera(dt){
  const g=shot||{...orbit,y:.2},k=1-Math.exp(-dt*(shot?7:5));
  let dy=((g.yaw-now.yaw+540)%360+360)%360-180;now.yaw+=dy*k;
  for(const n of['pitch','x','y','z'])now[n]+=(g[n]-now[n])*k;
  const fit=g.dist*Math.max(1,(shot?(shot.wide?1.55:1.05):1.12)/camera.aspect);now.dist+=(fit-now.dist)*k;
  const a=now.yaw*RAD,p=now.pitch*RAD;shake*=Math.exp(-dt*7);
  const sx=calm?0:(Math.random()-.5)*shake,sy=calm?0:(Math.random()-.5)*shake;
  camera.position.set(now.x+Math.sin(a)*Math.cos(p)*now.dist+sx,now.y+Math.sin(p)*now.dist+sy,now.z+Math.cos(a)*Math.cos(p)*now.dist);
  camera.lookAt(now.x+sx,now.y+sy,now.z);
  // Keep the near limit as far out as is safe. Depth is measured much more finely that way,
  // which stops thin layers such as crowns, belts and hats from flickering.
  const near=Math.min(4,Math.max(.4,now.dist*.12));if(Math.abs(near-camera.near)>.02){camera.near=near;camera.far=now.dist+60;camera.updateProjectionMatrix();}
}
let cast=[];                        // fighters; anyone blocking the view of them is hidden
function fightCam(a,b,wide){
  const m=a.clone().add(b).multiplyScalar(.5),d=a.distanceTo(b),ax=Math.atan2(b.x-a.x,b.z-a.z)/RAD;
  const o=[ax+90,ax-90].sort((p,q)=>Math.abs(((p-now.yaw+540)%360+360)%360-180)-Math.abs(((q-now.yaw+540)%360+360)%360-180))[0];
  shot={yaw:o,pitch:wide?24:17,dist:wide?d*1.35+3.1:4.3,wide,x:m.x,y:.5,z:m.z};
}
function clearView(){
  const c=camera.position,t=V3(now.x,.5,now.z),l=t.clone().sub(c),len=l.length();l.normalize();
  for(const o of group.children){const u=o.userData.unit;if(!u)continue;
    let hide=false;
    if(shot&&!cast.includes(u))for(const f of cast){const p=u.pos.clone().setY(.5).sub(c),q=f.pos.clone().setY(.5).sub(c),L=q.length();q.normalize();
      const along=p.dot(q);if(along<L-.2&&p.sub(q.multiplyScalar(along)).length()<.85)hide=true;}
    if(shot&&!cast.includes(u)&&u.pos.distanceTo(c)<2)hide=true;
    o.visible=!hide;}
}

// ---- effects
const bits=[],bitGeo=box(1,1,1);const matCache={};const fmat=c=>matCache[c]||(matCache[c]=flat(c));
function burst(p,color,n=14,speed=3,size=.06,grav=8){
  for(let i=0;i<n&&bits.length<260;i++){const m=new T3.Mesh(bitGeo,fmat(color));m.position.copy(p);const s=size*(.5+Math.random());m.scale.setScalar(s);
    const a=Math.random()*6.28,e=Math.random()*1.4-.2;bits.push({m,s,t:0,d:.35+Math.random()*.4,g:grav,v:V3(Math.cos(a)*Math.cos(e),Math.sin(e)+.3,Math.sin(a)*Math.cos(e)).multiplyScalar(speed*(.4+Math.random()*.8))});fxGroup.add(m);}
}
const sparks=(p,c)=>{burst(p,c||arena().accent,14,3.4,.055);burst(p,'#ffffff',6,2,.08);};
const dust=(p,n=12)=>burst(V3(p.x,.05,p.z),arena().light,n,1.6,.12,1.2);
function shock(p,color,r=1.3){const m=new T3.Mesh(new T3.RingGeometry(.82,1,40),new T3.MeshBasicMaterial({color:new T3.Color(color||arena().accent).convertSRGBToLinear(),transparent:true,side:2,depthWrite:false}));
  m.rotation.x=-Math.PI/2;m.position.set(p.x,.03,p.z);fxGroup.add(m);tween(.45,u=>{m.scale.setScalar(.1+r*(1-(1-u)**2));m.material.opacity=1-u;if(u>=1)fxGroup.remove(m);});}
function glow(p,color){const m=new T3.Mesh(new T3.CylinderGeometry(.45,.45,3,28,1,true),new T3.MeshBasicMaterial({color:new T3.Color(color).convertSRGBToLinear(),transparent:true,opacity:0,side:2,depthWrite:false}));
  m.position.set(p.x,1.5,p.z);fxGroup.add(m);return tween(.8,u=>{m.material.opacity=Math.sin(u*Math.PI)*.75;m.scale.set(1-u*.6,1,1-u*.6);if(u>=1)fxGroup.remove(m);});}
function updateBits(dt){for(let i=bits.length-1;i>=0;i--){const b=bits[i];b.t+=dt;b.v.y-=b.g*dt;b.m.position.addScaledVector(b.v,dt);
  if(b.m.position.y<.02&&!b.fall&&Math.abs(b.m.position.x)<4.5&&Math.abs(b.m.position.z)<4.5){b.m.position.y=.02;b.v.y*=-.35;b.v.x*=.6;b.v.z*=.6;if(b.w)b.w.multiplyScalar(.6);}
  if(b.w){b.m.rotation.x+=b.w.x*dt;b.m.rotation.y+=b.w.y*dt;b.m.rotation.z+=b.w.z*dt;const f=Math.min(1,(b.d-b.t)*2.5);b.m.scale.copy(b.sc).multiplyScalar(Math.max(.001,f));}
  else b.m.scale.setScalar(Math.max(.001,b.s*(1-b.t/b.d)));
  if(b.t>=b.d){fxGroup.remove(b.m);bits.splice(i,1);}}}
function projectile(kind,from,to,color,arc){
  const g=kind==='bolt'?ball(.1):kind==='block'?box(.3,.3,.3):box(.42,.05,.02),m=new T3.Mesh(g,kind==='block'?new T3.MeshStandardMaterial({color:new T3.Color(color).convertSRGBToLinear(),roughness:.8}):fmat(color));
  m.castShadow=true;fxGroup.add(m);const d=from.distanceTo(to);let n=0;
  return tween(.12+d*(kind==='block'?.085:.06),u=>{m.position.lerpVectors(from,to,u);m.position.y+=Math.sin(u*Math.PI)*arc*d;m.rotation.x+=.3;m.rotation.y+=kind==='blade'?.7:.2;
    if(++n%2&&kind!=='block')burst(m.position,color,1,.3,.09,0);if(u>=1)fxGroup.remove(m);});
}

// ---- sound: tiny synthesized effects, no files
let AC=null;
function sfx(k){if(!S.sound||turbo)return;try{AC=AC||new(window.AudioContext||webkitAudioContext)();if(AC.state!=='running')return;const t=AC.currentTime,g=AC.createGain();g.connect(AC.destination);
  const tone=(type,a,b,d,v)=>{const o=AC.createOscillator();o.type=type;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);g.gain.setValueAtTime(v,t);g.gain.exponentialRampToValueAtTime(.001,t+d);o.connect(g);o.start(t);o.stop(t+d);};
  const noise=(f,d,v)=>{const b=AC.createBuffer(1,AC.sampleRate*d,AC.sampleRate),q=b.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=(Math.random()*2-1)*(1-i/q.length)**2;const s=AC.createBufferSource(),l=AC.createBiquadFilter();s.buffer=b;l.type='lowpass';l.frequency.value=f;g.gain.value=v;s.connect(l);l.connect(g);s.start(t);};
  ({step:()=>noise(420,.06,.12),hit:()=>noise(1500,.18,.4),thud:()=>tone('sine',130,38,.3,.5),clang:()=>tone('square',1250,620,.13,.06),swish:()=>noise(3600,.13,.1),cast:()=>tone('sawtooth',240,900,.28,.06),promo:()=>tone('triangle',420,1300,.6,.16),check:()=>tone('triangle',620,410,.28,.14),crack:()=>noise(2600,.3,.45)})[k]();}catch(e){}}

// ---------------------------------------------------------------------------
// DIRECTOR: turns chess events into scenes built from clips
// ---------------------------------------------------------------------------
const chest=u=>V3(u.pos.x,.72*u.h,u.pos.z);
const hand=(u,n='wep',l=0)=>{u.root.updateMatrixWorld(true);return u.j[n].localToWorld(V3(0,0,l));};
const awayFrom=(a,b)=>{const d=b.clone().sub(a).setY(0);return d.lengthSq()<1e-6?V3(0,0,1):d.normalize();};
function face(u,p,d=.16){const t=Math.atan2(p.x-u.pos.x,p.z-u.pos.z),s=u.yaw;let q=((t-s+Math.PI*3)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
  if(Math.abs(q)<.02)return Promise.resolve();return tween(d+Math.abs(q)*.05,x=>u.yaw=s+q*ease(x));}
const home=u=>face(u,V3(u.pos.x,0,u.pos.z+(u.color==='w'?-1:1)));
const PACE={P:2.6,N:3,B:3.6,R:2.7,Q:4,K:1.9};
async function walk(u,to,k=1){const from=u.pos.clone(),d=from.distanceTo(to);if(d<.01)return;await face(u,to);u.loop('walk.'+u.role);
  const heavy=u.role==='R'||u.role==='K';let n=0,T=d/(PACE[u.role]*k*(d>3?1.35:1));
  await tween(T,x=>{u.pos.lerpVectors(from,to,x);const s=Math.floor(x*T/(CLIPS['walk.'+u.role].dur/2));if(s>n){n=s;sfx('step');if(heavy)burst(V3(u.pos.x,.03,u.pos.z),arena().light,2,.8,.07,1);}});u.loop('idle');}
async function leap(u,to,opt={}){const from=u.pos.clone();await face(u,to);await u.play('leapUp');sfx('swish');dust(from,8);u.play(opt.air||'leapAir');
  await tween(.6,x=>{u.pos.lerpVectors(from,to,x);u.pos.y=Math.sin(x*Math.PI)*1.35;});u.pos.y=0;if(!opt.quiet){sfx('thud');dust(to,8);await u.play('land');}}

async function defeat(v,style,dir){
  const c=army(v.color);
  v.fallen=true;
  if(style==='shatter'){sfx('crack');v.root.updateMatrixWorld(true);
    for(const n in v.j){const o=v.j[n];if(!o.isMesh)continue;const m=new T3.Mesh(o.geometry,MAT);m.castShadow=true;o.matrixWorld.decompose(m.position,m.quaternion,m.scale);fxGroup.add(m);
      bits.push({m,sc:m.scale.clone(),t:0,d:1.5+Math.random()*.4,g:9,w:V3(Math.random()*14-7,Math.random()*14-7,Math.random()*14-7),v:dir.clone().multiplyScalar(1.2+Math.random()*1.8).add(V3(Math.random()*2-1,2+Math.random()*2.4,Math.random()*2-1))});}
    burst(chest(v),c.trim,12,3,.07);v.remove();await wait(.75);return;}
  if(style==='launch'){sfx('hit');v.loop('death.launch');v.play('death.launch',1);const f=v.pos.clone();shake=Math.max(shake,.12);
    await tween(1.05,x=>{v.pos.set(f.x+dir.x*x*9,Math.sin(x*2.3)*3.1-x*x*1.6,f.z+dir.z*x*9);if(Math.random()<.4)burst(v.pos,c.trim,1,.4,.08,1);});v.remove();return;}
  if(style==='squash'){sfx('thud');shake=.2;shock(v.pos);dust(v.pos,16);}
  const p=v.play('death.'+style);
  if(style!=='squash')wait({crumple:.75,topple:.7,spinfall:1}[style]).then(()=>{sfx('thud');dust(v.pos,8);});
  await p;await wait(.12);
  // the fallen figure sinks away so the winner can take the square
  tween(.35,x=>{v.pos.y=-x*.35;if(x>=1){dust(v.pos,8);v.remove();}});await wait(.12);
}

// One attack. lethal=false is the opening blow that gets dodged, blocked or parried.
async function strike(a,v,kind,lethal,style,sp=1){
  const A=army(a.color),dir=awayFrom(a.pos,v.pos);
  const land=async()=>{if(lethal){sparks(chest(v),A.glow);sfx('hit');shake=Math.max(shake,a.role==='R'||a.role==='K'?.2:.08);await defeat(v,style,dir);}
    else{const o=OPENING[v.role];if(o!=='dodge'){sparks(chest(v));sfx('clang');}else sfx('swish');await v.play(o);}};
  if(kind==='leap'){
    const d=a.pos.distanceTo(v.pos),to=v.pos.clone().addScaledVector(dir,-Math.min(.55,d*.5));
    await leap(a,to,{air:'atk.N.air',quiet:true});const p=a.play('atk.N.leap',sp);await wait(.1/sp);shock(v.pos);sfx('thud');await Promise.all([p,land()]);return;}
  if(kind==='ranged'&&a.role==='Q'){
    if(!lethal){const p=a.play('atk.Q.throw',sp);await wait(.32/sp);sfx('swish');await projectile('blade',hand(a,'foreL'),chest(v),A.metal,.02);await Promise.all([p,land()]);return;}
    await a.play('atk.Q.crouch',sp);sfx('swish');const f=a.pos.clone(),to=v.pos.clone().addScaledVector(dir,-.5);let n=0;const p=a.play('atk.Q.ranged',1.2*sp);
    await tween(.1+f.distanceTo(to)*.022,x=>{a.pos.lerpVectors(f,to,x);for(let i=0;i<3;i++)burst(V3(a.pos.x,.25+i*.3,a.pos.z),A.glow,1,.25,.15,0);});
    await Promise.all([p,land()]);return;}
  if(kind==='ranged'){
    const c=CLIPS[`atk.${a.role}.ranged`],p=a.play(`atk.${a.role}.ranged`,sp);if(a.role==='B')sfx('cast');await wait(c.hit/sp);
    if(a.role==='B')await projectile('bolt',hand(a,'wep',.7),chest(v),A.glow,.03);
    else{sfx('swish');await projectile('block',hand(a,'foreL'),chest(v),A.trim,.13);burst(chest(v),A.trim,10,2.6,.1);}
    await Promise.all([p,land()]);return;}
  const n=`atk.${a.role}.close`,c=CLIPS[n],p=a.play(n,sp);wait(Math.max(0,c.hit-.12)/sp).then(()=>sfx('swish'));await wait(c.hit/sp);
  if(a.role==='R')shock(v.pos);await Promise.all([p,land()]);
}

// A whole capture scene. kind: close | ranged | leap | passant
async function fight(a,v,kind,opt={}){
  const id=`${opt.mate?'mate':'cap'}.${a.role}.${opt.mate?'':v.role+'.'}${kind}`,full=opt.full??S.battles==='full',sp=full?1:1.5;
  cast=[a,v];if(full){fightCam(a.pos,v.pos,kind==='ranged'||kind==='leap');}
  const own=CUSTOM[(a.color==='w'?S.teamW:S.teamB)+':'+id]||CUSTOM[id];
  if(own)await own(a,v);
  else{
    if(kind==='passant'){await walk(a,opt.dest);if(full)fightCam(a.pos,v.pos);await face(a,v.pos);await strike(a,v,'close',true,DEATH.P.P,sp);}
    else{
      await Promise.all([face(a,v.pos),full?face(v,a.pos).then(()=>wait(.25)):0]);
      const dir=awayFrom(a.pos,v.pos),style=DEATH[a.role][v.role];
      if(kind==='close'){const gap={P:.68,B:.8,R:.72,Q:.72,K:.78}[a.role],to=v.pos.clone().addScaledVector(dir,-gap);await tween(.12,((f)=>x=>a.pos.lerpVectors(f,to,x))(a.pos.clone()));}
      const open=OPENING[v.role];
      if(full){if(open==='flinch'||kind==='leap')v.play('flinch');else await strike(a,v,kind,false,'',1.15);}
      await strike(a,v,kind,true,style,sp);
    }
  }
}
async function victory(u){if(S.battles==='full'||!stageHidden())await u.play('win.'+u.role);}
const stageHidden=()=>!stageGroup.visible;
function endShot(){shot=null;cast=[];}

async function captureScene(a,v,kind,dest,full){
  await fight(a,v,kind,{dest,full});await walk(a,dest,1.3);if(full??S.battles==='full')await a.play('win.'+a.role);await home(a);endShot();}
async function mateScene(a,k,kind,full){const back=a.pos.clone();await fight(a,k,kind,{mate:true,full});await a.play('win.'+a.role);if(kind==='leap')await leap(a,back);else await walk(a,back,1.3);endShot();await home(a);}
async function promoteScene(u,make){sfx('promo');const c=army(u.color).glow,y=u.yaw;glow(u.pos,c);await tween(.4,x=>{u.yaw=y+x*x*12;u.pos.y=x*.35;});
  const p=u.pos.clone().setY(0);burst(chest(u),c,22,3.2,.08);u.remove();const n=make(p);await dropIn(n,1.2);return n;}
async function dropIn(u,h=2.4,delay=0){u.root.visible=false;u.pos.y=60;if(delay)await wait(delay);u.pos.y=h;u.root.visible=true;await tween(.28,x=>u.pos.y=h*(1-x*x));u.pos.y=0;sfx('step');burst(V3(u.pos.x,.04,u.pos.z),arena().light,4,1.2,.09,1.4);await u.play('arrive');}
async function castleScene(k,r,kTo,rTo){const f=r.pos.clone(),inner=k.color==='w'?-.62:.62;cast=[k,r];
  await Promise.all([walk(k,kTo),(async()=>{await wait(.25);await walk(r,V3(f.x+(rTo.x-f.x)*.25,0,f.z+inner),1.3);await walk(r,V3(rTo.x,0,f.z+inner),1.3);await walk(r,rTo,1.3);})()]);await Promise.all([home(k),home(r)]);cast=[];}
async function moveScene(u,to){if(u.role==='N')await leap(u,to);else await walk(u,to);await home(u);}
