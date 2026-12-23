// ---------------------------------------------------------------------------
// TEAMS. Any team can play either side against any other, itself included.
// A team is only data, so adding one never needs new animations. Copy an entry,
// change colors, names and costume parts, and it appears in the start menu.
//   skin, cloth, trim, metal, glow   the colors every figure is built from
//   hats     per piece: cap, helmet, beanie, fedora, tricorn
//   extras   wings:'feather'|'bat', halo, horns, stripes, robot, bill, bones, alien, patch
// ---------------------------------------------------------------------------
const TEAMS = {
  birch:{name:'Birch',skin:'#f0cf9a',cloth:'#e2b878',trim:'#b5824a',metal:'#dfe5ee',glow:'#fff1a8'},
  mahogany:{name:'Mahogany',skin:'#8c2f2b',cloth:'#6b1f22',trim:'#3d1216',metal:'#dfe5ee',glow:'#ff8a5c'},
  angels:{name:'Angels',skin:'#f3cfae',cloth:'#ffffff',trim:'#f2c230',metal:'#f7e7a0',glow:'#fff6b0',wings:'feather',halo:true,
    names:{P:'Cherub',N:'Pegasus rider',B:'Choirmaster',R:'Gatekeeper',Q:'Seraph',K:'Archangel'}},
  demons:{name:'Demons',skin:'#a3182c',cloth:'#2b1030',trim:'#ff8b1f',metal:'#5a5566',glow:'#ff7a1a',wings:'bat',horns:true,
    names:{P:'Imp',N:'Nightmare rider',B:'Tempter',R:'Hellgate',Q:'Fury',K:'Prince of Darkness'}},
  cops:{name:'Cops',skin:'#e0b08c',cloth:'#2456c7',trim:'#14265c',metal:'#e8c84a',glow:'#7fc4ff',hats:{P:'cap',N:'helmet',B:'fedora',R:'helmet',Q:'cap',K:'cap'},
    names:{P:'Officer',N:'Motorcycle cop',B:'Detective',R:'Riot squad',Q:'Captain',K:'Commissioner'}},
  robbers:{name:'Robbers',skin:'#d9a27c',cloth:'#2a2a30',trim:'#e9e9ee',metal:'#b8bcc6',glow:'#8dff9a',hats:{P:'beanie',N:'helmet',B:'beanie',R:'beanie',Q:'fedora',K:'fedora'},stripes:true,
    names:{P:'Pickpocket',N:'Getaway driver',B:'Safecracker',R:'Bruiser',Q:'Mastermind',K:'Kingpin'}},
  humans:{name:'Military',skin:'#d9a47e',cloth:'#7d7a45',trim:'#3f3d22',metal:'#9aa0a8',glow:'#ffe08a',hats:{P:'helmet',N:'helmet',B:'beanie',R:'helmet',Q:'cap',K:'cap'},
    names:{P:'Conscript',N:'Scout rider',B:'Hacker',R:'Heavy gunner',Q:'General',K:'President'}},
  machines:{name:'Machines',skin:'#c3ccd4',cloth:'#59636e',trim:'#e8344e',metal:'#2b3138',glow:'#ff3b4f',robot:true,
    names:{P:'Drone',N:'Hopper',B:'Signal mast',R:'Walker',Q:'Overseer',K:'Core'}},
  ducks:{name:'Ducks',skin:'#ffd83a',cloth:'#fff3c4',trim:'#ff8a1f',metal:'#d9e2ea',glow:'#bdf0ff',bill:true,
    names:{P:'Duckling',N:'Teal',B:'Mallard',R:'Eider',Q:'Swan',K:'Drake'}},
  skeletons:{name:'Skeletons',skin:'#f1ecd9',cloth:'#3b3547',trim:'#8d8570',metal:'#8f9a8c',glow:'#7dffc0',bones:true,
    names:{P:'Bones',N:'Pale rider',B:'Necromancer',R:'Crypt guard',Q:'Banshee',K:'Lich'}},
  pirates:{name:'Pirates',skin:'#c98d62',cloth:'#a3252f',trim:'#2b1c1a',metal:'#e3c25a',glow:'#ffb54a',hats:{P:'beanie',N:'helmet',B:'tricorn',R:'beanie',Q:'tricorn',K:'tricorn'},patch:true,
    names:{P:'Deckhand',N:'Boarder',B:'Navigator',R:'Gunner',Q:'First mate',K:'Captain'}},
  aliens:{name:'Aliens',skin:'#8fdc5a',cloth:'#6a3fc0',trim:'#c9f24b',metal:'#d5dcf5',glow:'#ff6ff0',alien:true,
    names:{P:'Grunt',N:'Strider',B:'Telepath',R:'Hulk',Q:'Hive queen',K:'Emperor'}},
  halloween:{name:'Halloween',skin:'#ff8420',cloth:'#4a1d6e',trim:'#1c1322',metal:'#c9d4b8',glow:'#a6ff3d',pumpkin:true,
    names:{P:'Pumpkin',N:'Headless rider',B:'Witch',R:'Graveyard golem',Q:'Vampire',K:'Harvest king'}},
  christmas:{name:'Christmas',skin:'#f2c6a0',cloth:'#d0202e',trim:'#1f7a3d',metal:'#f3d36b',glow:'#fff3b8',xmas:true,
    names:{P:'Elf',N:'Reindeer',B:'Caroler',R:'Snowman',Q:'Mrs. Claus',K:'Santa Claus'}}
};
// ARENAS: the board and its surroundings, also just data.
const ARENAS = {
  studio:{name:'Blue studio',sky:'#2f62d9',floor:'#3f73ea',light:'#e9eefb',dark:'#24459c',frame:'#16307a',accent:'#ffd42e'},
  furnace:{name:'Furnace',sky:'#d5532f',floor:'#e2683f',light:'#fbe6cf',dark:'#8e2a2b',frame:'#4e1420',accent:'#fff04d'},
  alley:{name:'Night alley',sky:'#5b3fae',floor:'#6b4fc2',light:'#d9d2ee',dark:'#3a2678',frame:'#231450',accent:'#ffe14a'},
  lagoon:{name:'Lagoon',sky:'#0f8a86',floor:'#17a09b',light:'#d6efe9',dark:'#0b5b60',frame:'#073b42',accent:'#ff8d7a'},
  clouds:{name:'Clouds',sky:'#8ccbf2',floor:'#b4dff8',light:'#ffffff',dark:'#6f9fd0',frame:'#2f5688',accent:'#ffd42e'},
  crypt:{name:'Crypt',sky:'#2a2733',floor:'#383443',light:'#b9b3a6',dark:'#565064',frame:'#15131b',accent:'#7dffc0'},
  patch:{name:'Halloween night',sky:'#3a1a5c',floor:'#5a2b1c',light:'#ffb765',dark:'#5b2a7a',frame:'#1d0f2b',accent:'#a6ff3d',props:'pumpkins',air:'embers'},
  snow:{name:'Christmas snow',sky:'#1d4e89',floor:'#eef5fb',light:'#ffffff',dark:'#b3202e',frame:'#14532d',accent:'#ffd42e',props:'pines',air:'snow'}
};
// Same team on both sides: the dark side gets a contrasting recolor so they can be told apart.
const recolored={};
function recolor(k){if(recolored[k])return recolored[k];const A=TEAMS[k],flip=(c,t)=>{const h={};new T3.Color(c).getHSL(h);return'#'+new T3.Color().setHSL((h.h+t)%1,Math.min(1,h.s*.9+.12),h.l>.5?h.l*.38:Math.min(.8,h.l+.42)).getHexString();};
  return recolored[k]={...A,cloth:flip(A.cloth,.5),trim:flip(A.trim,.5),skin:'#'+new T3.Color(A.skin).multiplyScalar(.72).getHexString()};}
const S={teamW:'birch',teamB:'mahogany',arena:'studio',battles:'full',speed:1.5,pace2:true,strength:true,labels:false,rings:true,sound:true,level:1,skill5:true,mode:'cpu',side:'w',turnBoard:true};
const arena=()=>ARENAS[S.arena], mirror=()=>S.teamW===S.teamB;
const teamKey=c=>c==='w'?S.teamW:S.teamB+(mirror()?'*':'');
const army=c=>c==='b'&&mirror()?recolor(S.teamB):TEAMS[c==='w'?S.teamW:S.teamB];

const T3 = THREE, V3 = (x=0,y=0,z=0)=>new T3.Vector3(x,y,z), RAD = Math.PI/180;
const box=(w,h,d)=>new T3.BoxGeometry(w,h,d), cyl=(a,b,h,n=14)=>new T3.CylinderGeometry(a,b,h,n),
      ball=(r)=>new T3.SphereGeometry(r,16,12), cone=(r,h,n=14)=>new T3.ConeGeometry(r,h,n), torus=(r,t)=>new T3.TorusGeometry(r,t,8,22);

// Merge many small shapes into one vertex-colored mesh: one draw call per joint.
function mergeParts(parts){
  const P=[],N=[],C=[],m=new T3.Matrix4(),q=new T3.Quaternion(),c=new T3.Color();
  for(const p of parts){
    const g=p.g.index?p.g.toNonIndexed():p.g.clone();
    q.setFromEuler(new T3.Euler(...(p.r||[0,0,0]).map(v=>v*RAD)));
    m.compose(V3(...(p.p||[0,0,0])),q,V3(...(p.s||[1,1,1]))); g.applyMatrix4(m);
    c.set(p.c).convertSRGBToLinear();
    const a=g.attributes.position, n=g.attributes.normal;
    for(let i=0;i<a.count;i++){P.push(a.getX(i),a.getY(i),a.getZ(i));N.push(n.getX(i),n.getY(i),n.getZ(i));C.push(c.r,c.g,c.b);}
  }
  const g=new T3.BufferGeometry();
  g.setAttribute('position',new T3.Float32BufferAttribute(P,3));
  g.setAttribute('normal',new T3.Float32BufferAttribute(N,3));
  g.setAttribute('color',new T3.Float32BufferAttribute(C,3));
  return g;
}
const MAT = new T3.MeshStandardMaterial({vertexColors:true,roughness:.55,metalness:.05});

// Skeleton. Every joint is [name, parent, x, y, z].
const JOINTS=[['hips','body',0,0,0],['torso','hips',0,.05,0],['head','torso',0,.37,0],
  ['armR','torso',-.18,.3,0],['foreR','armR',0,-.19,0],['wep','foreR',0,-.19,0],['armL','torso',.18,.3,0],['foreL','armL',0,-.19,0],
  ['legR','hips',-.085,0,0],['shinR','legR',0,-.23,0],['legL','hips',.085,0,0],['shinL','legL',0,-.23,0]];
const HIP=.49;
const SIZE={P:[.82,.82],N:[.95,1],B:[.92,1.06],R:[1.28,1.02],Q:[.98,1.14],K:[1.12,1.2]}; // [width, height]

// ---- costume parts ---------------------------------------------------------
function costume(role,A){
  const J={}; JOINTS.forEach(j=>J[j[0]]=[]);
  const {skin,cloth,trim,metal,glow}=A, sq=A.robot;
  const limb=(r1,r2,h)=>sq?box(r1*2,h,r1*2):A.bones?cyl(r1*.55,r2*.6,h):cyl(r1,r2,h);
  const add=(j,g,c,p,r,s)=>J[j].push({g,c,p,r,s});
  // body
  add('hips',sq?box(.26,.12,.18):ball(.13),cloth,[0,0,0],0,sq?null:[1,.75,.8]);
  add('torso',sq?box(.34,.26,.2):cyl(.17,.12,.3),cloth,[0,.17,0],0,[1,1,.72]);
  add('torso',cyl(.045,.045,.08),skin,[0,.34,0]);
  if(A.stripes)[.1,.18,.26].forEach(y=>add('torso',cyl(.172-(.3-y)*.15,.165-(.3-y)*.15,.03),trim,[0,y,0],0,[1.02,1,.76]));
  else add('torso',cyl(.135,.13,.04),trim,[0,.05,0],0,[1.02,1,.76]);
  if(A.pumpkin){for(let i=0;i<8;i++){const a=i*45*RAD;add('head',ball(.085),skin,[Math.sin(a)*.065,.12,Math.cos(a)*.065],[0,i*45,0],[.8,1.35,.95]);}
    add('head',cyl(.018,.028,.09,6),'#3f7a2a',[.01,.26,0],[0,0,-14]);
    for(const s of[-1,1])add('head',cone(.034,.05,3),glow,[s*.055,.155,.137],[90,0,0],[1,.5,1]);for(const x of[-.05,-.017,.017,.05])add('head',box(.026,.026,.02),glow,[x,.075+Math.abs(x)*.35,.139]);}
  else add('head',sq?box(.24,.2,.2):ball(A.xmas&&role==='R'?.15:.125),A.xmas&&role==='R'?'#ffffff':skin,[0,.12,0],0,sq?null:[.92,1.08,.95]);
  if(sq)add('head',box(.18,.045,.02),glow,[0,.14,.105]);
  else if(A.pumpkin);
  else if(A.bones||A.alien)for(const s of[-1,1])add('head',ball(A.alien?.05:.036),'#120d18',[s*.05,.135,.09],[0,0,s*(A.alien?-25:0)],A.alien?[.75,1.25,.6]:[1,1,.8]);
  else for(const s of[-1,1])add('head',ball(.016),'#1b1420',[s*.045,.13,.112]);
  for(const[s,a,f]of[[-1,'armR','foreR'],[1,'armL','foreL']]){
    add(a,sq?box(.12,.12,.12):ball(.065),trim); add(a,limb(.045,.04,.17),cloth,[0,-.1,0]);
    add(f,ball(.045),trim); add(f,limb(.04,.033,.16),skin,[0,-.09,0]); add(f,ball(.052),skin,[0,-.19,0]);
  }
  for(const[l,s]of[['legR','shinR'],['legL','shinL']]){
    add(l,limb(.062,.052,.22),cloth,[0,-.11,0]);
    add(s,ball(.055),trim); add(s,limb(.05,.04,.2),skin,[0,-.11,0]); add(s,box(.085,.05,.15),trim,[0,-.225,.021]);
  }
  // weapon: the grip is at the hand, the weapon points along +z
  const along=(g,c,z,r=[90,0,0],s)=>add('wep',g,c,[0,0,z],r,s);
  if(role==='P'){along(cyl(.022,.022,.14),trim,0);along(cone(.035,.34,6),metal,.24);along(cyl(.06,.06,.025),trim,.07);}
  if(role==='N'){along(cyl(.022,.022,1.0),trim,.2);along(cone(.06,.2,8),metal,.8);along(cone(.1,.12,12),trim,.02,[-90,0,0]);}
  if(role==='B'){along(cyl(.02,.02,1.05),trim,.12);along(ball(.075),glow,.7);along(torus(.1,.017),metal,.7,[0,0,0]);}
  if(role==='R'){along(cyl(.03,.03,.6),trim,.2);along(box(.34,.2,.2),metal,.52,[0,0,0]);along(box(.36,.06,.22),trim,.52,[0,0,0]);}
  if(role==='Q'){along(cyl(.02,.02,.14),trim,0);along(box(.05,.62,.014),metal,.42);along(box(.2,.03,.035),trim,.09);along(ball(.03),glow,-.08);}
  if(role==='K'){along(cyl(.026,.026,.22),trim,0);along(box(.09,.74,.02),metal,.5);along(box(.3,.045,.05),trim,.12);along(ball(.042),glow,-.13);}
  // How far to lift and widen a crown or tower so it clears the head or hat below it.
  // Two surfaces at the same height flicker, so keep these a little apart.
  const H=A.hats&&A.hats[role],fit=A.alien?[.055,1.2]:A.xmas?[.035,1.12]:A.pumpkin?[.022,1.06]:H==='cap'?[.053,1.04]:H==='fedora'?[.095,1]:H==='tricorn'?[.05,1.05]:[0,1];
  const up=role==='K'&&H==='cap'?.062:fit[0],wide=fit[1];
  // role silhouette: these stay in every theme so the board is always readable
  if(role==='N'){ // horse head worn as a helm
    add('head',box(.17,.19,.222),cloth,[0,.2,0]);add('head',box(.13,.12,.24),cloth,[0,.2,.18],[18,0,0]);add('head',box(.135,.05,.05),trim,[0,.165,.29],[18,0,0]);
    for(const s of[-1,1]){add('head',cone(.035,.1,6),cloth,[s*.055,.34,-.03]);add('head',ball(.02),'#1b1420',[s*.075,.245,.11]);}
    [0,1,2,3].forEach(i=>add('head',box(.035,.11,.08),trim,[0,.31-i*.075,-.09-i*.025],[-25-i*8,0,0]));
  }
  if(role==='B'){add('head',cyl(.115,.13,.05),trim,[0,.2,0]);add('head',cone(.125,.32,16),cloth,[0,.37,0],0,[1,1,.7]);add('head',ball(.03),glow,[0,.54,0]);
    add('head',box(.022,.2,.02),trim,[0,.34,.082],[-14,0,0]);add('hips',cyl(.13,.23,.34,18),cloth,[0,-.15,0]);add('hips',cyl(.232,.235,.035,18),trim,[0,-.31,0]);}
  if(role==='R'){add('head',cyl(.17,.15,.13,16),trim,[0,.25+(A.alien?.05:0),0]);for(let i=0;i<6;i++){const a=i*60*RAD;add('head',box(.075,.075,.06),trim,[Math.sin(a)*.14,.345+(A.alien?.05:0),Math.cos(a)*.14],[0,i*60,0]);}
    for(const s of['armR','armL'])add(s,box(.17,.13,.17),trim,[0,.03,0]);add('torso',box(.3,.22,.06),trim,[0,.2,.12]);}
  if(role==='Q'){add('head',cyl(.13*wide,.115*wide,.05),metal,[0,.215+up,0]);for(let i=0;i<8;i++){const a=i*45*RAD;add('head',cone(.026,.14,6),metal,[Math.sin(a)*.12*wide,.3+up,Math.cos(a)*.12*wide]);}
    add('hips',cyl(.12,.21,.2,16),cloth,[0,-.09,0]);add('torso',box(.3,.46,.02),trim,[0,.06,-.15],[-10,0,0]);}
  if(role==='K'){add('head',cyl(.145*wide,.13*wide,.1),metal,[0,.235+up,0]);for(let i=0;i<5;i++){const a=i*72*RAD;add('head',box(.05,.09,.025),metal,[Math.sin(a)*.13*wide,.32+up,Math.cos(a)*.13*wide],[0,i*72,0]);}
    add('head',box(.035,.17,.035),glow,[0,.42+up,0]);add('head',box(.11,.035,.035),glow,[0,.431+up,0]);
    add('torso',box(.42,.62,.025),trim,[0,-.02,-.16],[-9,0,0]);add('torso',cyl(.2,.22,.07),'#f7f3ea',[0,.29,0],0,[1,1,.8]);}
  // team extras
  if(A.bill){add('head',box(.13,.035,.15),trim,[0,.085,.17],[6,0,0]);add('head',box(.11,.025,.11),trim,[0,.055,.15],[16,0,0]);add('hips',cone(.09,.2,8),skin,[0,.04,-.17],[-60,0,0]);
    for(const l of['shinR','shinL'])add(l,box(.15,.025,.19),trim,[0,-.24,.05]);for(const[a,s]of[['foreR',-1],['foreL',1]])add(a,ball(.09),skin,[s*.03,-.08,-.03],0,[.45,1.2,1]);}
  if(A.bones){add('head',box(.11,.05,.05),skin,[0,.025,.085]);for(const x of[-.03,0,.03])add('head',box(.008,.04,.01),'#120d18',[x,.035,.112]);if(role!=='R')[.12,.19,.26].forEach(y=>add('torso',torus(.13+(y-.12)*.22,.014),skin,[0,y,0],[90,0,0],[1.12,.82,1]));}
  if(A.alien){add('head',ball(.15),skin,[0,.19,-.03],0,[1,.85,1.05]);if(role==='P')for(const s of[-1,1]){add('head',cyl(.01,.01,.16,6),trim,[s*.07,.36,0],[0,0,-s*18]);add('head',ball(.03),glow,[s*.095,.45,0]);}}
  if(A.pumpkin&&role==='B')add('head',cyl(.24,.24,.018,20),cloth,[0,.225,0]);
  if(A.pumpkin&&role==='Q')for(const s of[-1,1])add('torso',box(.13,.2,.02),cloth,[s*.12,.4,-.09],[-14,s*-30,s*-16]);
  if(A.xmas){const fur='#ffffff';
    add('torso',cyl(.178,.176,.035),fur,[0,.045,0],0,[1.02,1,.78]);for(const f of['foreR','foreL'])add(f,cyl(.05,.05,.035),fur,[0,-.15,0]);
    if(role==='P'){add('head',cone(.125,.26,12),trim,[0,.31,-.02],[-12,0,0]);add('head',cyl(.13,.13,.045),fur,[0,.195,0]);add('head',ball(.034),fur,[0,.44,-.05]);for(const s of[-1,1])add('head',cone(.03,.11,6),skin,[s*.145,.13,0],[0,0,-s*80]);}
    if(role==='N'){add('head',ball(.045),'#ff2b2b',[0,.165,.33]);for(const s of[-1,1]){add('head',cyl(.012,.016,.26,6),'#8a5a33',[s*.11,.43,-.04],[0,0,-s*28]);add('head',cyl(.01,.012,.13,6),'#8a5a33',[s*.16,.47,.0],[45,0,s*20]);add('head',cyl(.01,.012,.12,6),'#8a5a33',[s*.1,.47,-.05],[-20,0,s*25]);}}
    if(role==='R'){add('torso',ball(.2),fur,[0,.17,0],0,[1.05,.95,.85]);add('hips',ball(.2),fur,[0,-.03,0],0,[1.05,.9,.95]);for(const y of[.1,.2])add('torso',ball(.02),'#17202a',[0,y,.18]);add('head',cone(.025,.16,8),'#ff8a1f',[0,.11,.2],[90,0,0]);}
    if(role==='K'){add('head',ball(.115),fur,[0,.035,.055],0,[1,1.05,.7]);add('head',box(.11,.022,.03),fur,[0,.1,.125]);add('head',cone(.11,.2,12),cloth,[0,.34,0]);add('hips',ball(.17),cloth,[0,.06,.045],0,[1.05,1,1]);}
    if(role==='Q')add('head',ball(.135),'#f4f4f8',[0,.135,-.035],0,[1,1.05,.95]);
  }
  if(A.patch&&(role==='R'||role==='K'||role==='P')){add('head',box(.055,.05,.012),'#17120f',[.045,.13,.118]);add('head',torus(.121,.007),'#17120f',[0,.15,0],[78,0,0]);}
  if(A.halo)add('head',torus(.13,.018),glow,[0,{P:.36,N:.47,B:.64,R:.5,Q:.48,K:.62}[role]+up,0],[82,0,0]);
  if(A.horns)for(const s of[-1,1]){add('head',cone(.035,.17,8),trim,[s*.11,.25,.03],[0,0,-s*28]);}
  if(A.wings)for(const s of[-1,1]){const f=A.wings==='feather';
    for(let i=0;i<4;i++)add('torso',box(f?.1:.075,f?.42-i*.06:.36-i*.05,.018),f?'#ffffff':i%2?trim:cloth,[s*(.13+i*.075),.3-(f?i*.02:-i*.03),-.17-i*.015],[-8,0,s*(18+i*(f?17:26))]);}
  const hat=A.hats&&A.hats[role], y={P:.17,N:.3,B:.17,R:.17,Q:.17,K:.17}[role];
  if(hat==='cap'){add('head',cyl(.14,.125,.08),cloth,[0,y+.03,0]);add('head',cyl(.15,.15,.015),trim,[0,y-.01,.06]);if(role==='P')add('head',ball(.025),metal,[0,y+.03,.13]);}
  if(hat==='beanie')add('head',ball(.135),role==='P'?cloth:trim,[0,y-.01,-.01],0,[1,.75,1]);
  if(hat==='helmet'&&role!=='N'){add('head',ball(.15),cloth,[0,y,-.005],0,[1,.8,1.05]);}
  if(hat==='tricorn'){add('head',cyl(.21,.17,.07,3),trim,[0,y+.03,0]);add('head',ball(.12),trim,[0,y+.03,0],0,[1,.8,1]);add('head',ball(.022),metal,[0,y+.05,.12]);}
  if(hat==='fedora'){add('head',cyl(.2,.2,.015),trim,[0,y+.01,0]);add('head',cyl(.105,.125,.1),trim,[0,y+.06,0]);}
  return J;
}
const geoCache={};
function figureGeo(color,role){
  const k=teamKey(color)+role; if(geoCache[k])return geoCache[k];
  const J=costume(role,army(color)), out={};
  for(const j in J)if(J[j].length)out[j]=mergeParts(J[j]);
  return geoCache[k]=out;
}

// ---------------------------------------------------------------------------
// CLIPS. Poses in degrees. Positive = forward for arms/legs/lean. Each clip is a
// list of [time, {pose values}]; missing values fall back to the rest pose.
// aR/aL shoulder, zR/zL arm out sideways, eR/eL elbow, lR/lL thigh, kR/kL knee,
// tip/roll/spin whole body, y height, z lunge, sx squash, wep weapon angle.
// ---------------------------------------------------------------------------
const REST={y:0,z:0,lean:0,twist:0,side:0,nod:0,look:0,aR:12,aL:4,zR:12,zL:12,eR:55,eL:14,lR:0,lL:0,kR:2,kL:2,tip:0,roll:0,spin:0,sx:1,wep:0};
const REST_BY={R:{aR:4,eR:30,wep:25,zR:20,zL:20},K:{aR:8,eR:40,wep:30},N:{aR:10,eR:62},B:{aR:18,eR:70}};
function walkClip(role){
  const p={P:[30,.42,2],N:[30,.44,2],B:[13,.5,1],R:[24,.62,6],Q:[34,.46,3],K:[20,.7,4]}[role],[a,d,r]=p,h=d/2;
  const s=k=>({lR:a*k,lL:-a*k,kR:k>0?6:a*.9,kL:k>0?a*.9:6,aL:a*k*.8,aR:12-a*k*.35,roll:r*k,twist:-a*k*.25,lean:5});
  return {dur:d,loop:true,keys:[[0,s(1)],[h/2,{y:.035,lR:0,lL:0,kR:4,kL:34}],[h,s(-1)],[h*1.5,{y:.035,lR:0,lL:0,kR:34,kL:4}],[d,s(1)]]};
}
const CLIPS={
  idle:{dur:2.6,loop:true,keys:[[0,{}],[1.3,{y:-.012,lean:3,aL:7,nod:3}],[2.6,{}]]},
  'ready':{dur:.9,loop:true,keys:[[0,{y:-.05,lean:12,lR:22,lL:-14,kR:28,kL:22,aR:35,eR:60,aL:38,eL:60}],[.45,{y:-.065,lean:14,lR:24,lL:-15,kR:32,kL:25,aR:40,eR:62,aL:42,eL:62}],[.9,{y:-.05,lean:12,lR:22,lL:-14,kR:28,kL:22,aR:35,eR:60,aL:38,eL:60}]]},
  'fidget.P':{dur:2,keys:[[0,{}],[.4,{look:55,twist:12}],[.9,{look:55,twist:12}],[1.3,{look:-55,twist:-12}],[1.7,{look:-55,twist:-12}],[2,{}]]},
  'fidget.N':{dur:1.6,keys:[[0,{}],[.25,{nod:-32}],[.5,{nod:22,lL:45,kL:70}],[.75,{nod:-28}],[.9,{nod:14,lL:0,kL:0}],[1.15,{lL:45,kL:70}],[1.3,{lL:0}],[1.6,{}]]},
  'fidget.B':{dur:2.4,keys:[[0,{}],[.5,{side:-14,lean:8,aR:45,eR:50,look:-15}],[1.9,{side:-14,lean:10,aR:45,eR:50,look:20}],[2.4,{}]]},
  'fidget.R':{dur:2,keys:[[0,{}],[.4,{side:14,zR:45,zL:12}],[.9,{side:-14,zR:12,zL:45}],[1.4,{lean:-10,zR:50,zL:50,nod:-14}],[2,{}]]},
  'fidget.Q':{dur:1.8,keys:[[0,{}],[.3,{aR:70,eR:20}],[1.3,{aR:70,eR:20,wep:-720}],[1.5,{aR:20,eR:55,wep:-720}],[1.8,{wep:-720}]]},
  'fidget.K':{dur:2.2,keys:[[0,{}],[.5,{aL:155,eL:70,nod:8}],[.9,{aL:155,eL:80,nod:-4,look:10}],[1.4,{aL:155,eL:70,look:-10}],[2.2,{}]]},
  'atk.P.close':{dur:.85,hit:.52,keys:[[0,{}],[.14,{aR:-35,eR:95,twist:-22,wep:20}],[.24,{aR:78,eR:6,twist:22,lean:14,z:.1,lR:26,wep:80}],[.4,{aR:-30,eR:100,twist:-26,wep:20,z:.02}],[.52,{aR:84,eR:0,twist:30,lean:22,z:.18,lR:36,lL:-24,wep:85}],[.62,{aR:84,eR:0,twist:30,lean:22,z:.18,lR:36,lL:-24,wep:85}],[.85,{}]]},
  'atk.N.air':{dur:.6,keys:[[0,{y:-.16,lR:55,lL:55,kR:95,kL:95,lean:25,aR:-30}],[.18,{y:0,lR:-15,lL:-25,kR:10,kL:20,lean:8,aR:150,eR:20}],[.4,{lR:60,lL:45,kR:95,kL:85,aR:185,eR:30,lean:-14}],[.6,{lR:50,lL:20,kR:70,kL:50,aR:180,eR:20}]]},
  'atk.N.leap':{dur:.8,hit:.12,keys:[[0,{y:-.05,aR:170,eR:20}],[.12,{y:-.17,aR:40,eR:5,wep:50,lean:38,lR:60,lL:20,kR:90,kL:90}],[.4,{y:-.17,aR:40,eR:5,wep:50,lean:38,lR:60,lL:20,kR:90,kL:90}],[.8,{}]]},
  'atk.B.close':{dur:.95,hit:.46,keys:[[0,{}],[.26,{twist:-75,aR:70,eR:25,zR:55,lean:6,wep:60}],[.46,{twist:55,aR:85,eR:5,zR:20,lean:14,wep:80,z:.08}],[.6,{twist:80,aR:85,eR:5,zR:5,lean:12,wep:80,z:.08}],[.95,{}]]},
  'atk.B.ranged':{dur:1.15,hit:.68,keys:[[0,{}],[.42,{y:.05,aR:165,eR:12,aL:120,eL:20,zL:45,lean:-14,nod:-18}],[.6,{y:.05,aR:170,eR:8,aL:125,eL:20,zL:50,lean:-16,nod:-18}],[.68,{aR:85,eR:0,wep:85,aL:-30,lean:18,z:.08,lR:24,lL:-20}],[.9,{aR:85,eR:0,wep:85,aL:-30,lean:16,z:.08,lR:24,lL:-20}],[1.15,{}]]},
  'atk.R.close':{dur:1.1,hit:.58,keys:[[0,{}],[.4,{aR:175,aL:172,eR:28,eL:28,zR:-6,zL:-6,lean:-22,y:.02,lR:15,lL:-15}],[.5,{aR:180,aL:178,eR:30,eL:30,zR:-6,zL:-6,lean:-24,y:.03}],[.58,{aR:42,aL:42,eR:4,eL:4,zR:-8,zL:-8,lean:42,y:-.12,lR:50,lL:12,kR:60,kL:55,wep:45,z:.06}],[.8,{aR:42,aL:42,eR:4,eL:4,zR:-8,zL:-8,lean:42,y:-.12,lR:50,lL:12,kR:60,kL:55,wep:45,z:.06}],[1.1,{}]]},
  'atk.R.ranged':{dur:1.25,hit:.74,keys:[[0,{}],[.28,{lean:48,aL:40,eL:20,aR:20,y:-.12,kR:50,kL:50,lR:45,lL:45}],[.55,{lean:-20,aL:178,eL:40,aR:-10,twist:35}],[.74,{lean:28,aL:70,eL:4,twist:-35,aR:-40,z:.1,lL:35,lR:-25}],[.95,{lean:28,aL:55,eL:4,twist:-40,aR:-40,z:.1,lL:35,lR:-25}],[1.25,{}]]},
  'atk.Q.close':{dur:.9,hit:.44,keys:[[0,{}],[.16,{twist:-50,aR:60,eR:40,zR:50,y:-.05}],[.44,{spin:360,twist:35,aR:88,eR:0,zR:45,wep:80,lean:8,z:.1}],[.58,{spin:380,twist:50,aR:88,eR:0,zR:20,wep:80,lean:10,z:.1}],[.9,{spin:360}]]},
  'atk.Q.crouch':{dur:.4,keys:[[0,{}],[.25,{y:-.14,lean:42,aR:-55,eR:20,twist:-30,lR:62,lL:-20,kR:85,kL:50,aL:40}],[.4,{y:-.14,lean:44,aR:-58,eR:20,twist:-30,lR:62,lL:-20,kR:85,kL:50,aL:40}]]},
  'atk.Q.ranged':{dur:.75,hit:.05,keys:[[0,{y:-.08,lean:36,aR:95,eR:0,zR:60,twist:50,lR:55,lL:-45,kR:40,kL:30,wep:75}],[.4,{y:-.08,lean:30,aR:95,eR:0,zR:70,twist:58,lR:50,lL:-40,kR:40,kL:30,wep:75}],[.75,{}]]},
  'atk.Q.throw':{dur:.7,hit:.32,keys:[[0,{}],[.18,{aL:-50,eL:60,twist:40}],[.32,{aL:85,eL:0,twist:-32,lean:14}],[.7,{}]]},
  'atk.K.close':{dur:1.35,hit:.82,keys:[[0,{}],[.55,{aR:178,eR:35,aL:165,eL:55,zL:-12,lean:-18,y:.02}],[.72,{aR:184,eR:40,aL:170,eL:58,zL:-12,lean:-22,y:.03}],[.82,{aR:35,eR:0,aL:40,eL:12,zL:-14,lean:34,y:-.1,wep:40,lR:48,lL:-18,kR:55,kL:35,z:.12}],[1.05,{aR:35,eR:0,aL:40,eL:12,zL:-14,lean:34,y:-.1,wep:40,lR:48,lL:-18,kR:55,kL:35,z:.12}],[1.35,{}]]},
  flinch:{dur:.7,keys:[[0,{}],[.15,{lean:-22,aL:95,eL:95,aR:80,eR:100,nod:18,z:-.05}],[.7,{lean:-18,aL:98,eL:98,aR:84,eR:100,nod:18,z:-.05,look:8}]]},
  dodge:{dur:.6,keys:[[0,{}],[.13,{z:-.22,lean:-38,y:.06,lR:35,lL:30,kR:20,aL:-40,zL:60,zR:60}],[.34,{z:-.2,lean:-26,zL:50,zR:50}],[.6,{}]]},
  brace:{dur:.6,keys:[[0,{}],[.09,{lean:12,aR:70,aL:78,eR:95,eL:95,zR:-10,zL:-10,y:-.08,lR:28,lL:-24,kR:35,kL:30,z:-.04}],[.4,{lean:10,aR:72,aL:80,eR:95,eL:95,zR:-10,zL:-10,y:-.08,lR:28,lL:-24,kR:35,kL:30,z:-.06}],[.6,{}]]},
  parry:{dur:.65,keys:[[0,{}],[.08,{aR:100,eR:45,twist:28,zR:0,lean:-8,wep:20}],[.22,{aR:120,eR:15,twist:-38,zR:50,lean:4}],[.65,{}]]},
  'death.crumple':{dur:1.0,hold:true,keys:[[0,{lean:-18,nod:-20}],[.25,{lean:22,y:-.1,lR:35,lL:30,kR:75,kL:70,aR:0,aL:0,eR:10}],[.55,{lean:55,y:-.27,lR:60,lL:55,kR:140,kL:135,nod:35,eR:0}],[1,{tip:72,lean:30,y:-.36,lR:40,lL:30,kR:90,kL:70,nod:20,eR:0,aR:60,aL:70}]]},
  'death.topple':{dur:1.0,hold:true,keys:[[0,{zR:20,zL:20,eR:0,aR:0}],[.3,{tip:-8,zR:40,zL:40,eR:0}],[.72,{tip:-88,y:-.4,zR:75,zL:75,eR:0,aR:10}],[.8,{tip:-82,y:-.36,zR:75,zL:75,eR:0}],[1,{tip:-89,y:-.4,zR:80,zL:80,eR:0}]]},
  'death.spinfall':{dur:1.15,hold:true,keys:[[0,{zR:60,zL:60}],[.6,{spin:720,zR:95,zL:95,eR:0,side:12,y:.02}],[1.0,{spin:860,tip:80,y:-.38,zR:80,zL:70,eR:0}],[1.15,{spin:860,tip:88,y:-.4,zR:85,zL:75,eR:0}]]},
  'death.launch':{dur:.4,loop:true,keys:[[0,{tip:0,zR:80,zL:80,lR:30,lL:-20,eR:10,aR:60}],[.4,{tip:-360,zR:80,zL:80,lR:-20,lL:30,eR:10,aR:60}]]},
  'death.squash':{dur:.5,hold:true,keys:[[0,{}],[.06,{sx:.1,zR:60,zL:60}],[.18,{sx:.22,zR:70,zL:70}],[.3,{sx:.08,zR:75,zL:75}],[.5,{sx:.09,zR:75,zL:75}]]},
  'win.P':{dur:1.0,keys:[[0,{}],[.18,{y:-.08,kR:35,kL:35,lR:18,lL:18}],[.36,{y:.2,aR:170,aL:165,eR:5}],[.54,{y:-.05,aR:165,aL:160,eR:5,kR:20,kL:20}],[.72,{y:.16,aR:172,aL:168,eR:5}],[1,{}]]},
  'win.N':{dur:1.0,keys:[[0,{}],[.3,{tip:-24,lR:75,kR:90,aR:150,eR:10,nod:-25,y:.02}],[.65,{tip:-24,lR:60,kR:60,aR:155,eR:10,nod:-25,y:.02}],[1,{}]]},
  'win.B':{dur:1.0,keys:[[0,{}],[.35,{aR:165,eR:10,aL:140,zL:40,nod:-22,y:.03}],[.7,{aR:165,eR:10,aL:140,zL:40,nod:-22,y:.03}],[1,{}]]},
  'win.R':{dur:1.1,keys:[[0,{}],[.2,{aL:62,eL:110,lean:-12,nod:-20,zR:40}],[.32,{aL:50,eL:135,lean:-10,nod:-20,zR:40}],[.46,{aL:66,eL:100,lean:-14,nod:-20,zR:40}],[.58,{aL:50,eL:135,lean:-10,nod:-20,zR:40}],[.75,{zR:85,zL:85,eR:0,eL:0,lean:-16,nod:-25}],[1.1,{}]]},
  'win.Q':{dur:1.1,keys:[[0,{}],[.3,{aR:120,eR:0,zR:50,twist:20}],[.65,{lean:38,aR:30,eR:0,zR:75,zL:60,lL:-28,kL:20,nod:10}],[.85,{lean:38,aR:30,eR:0,zR:75,zL:60,lL:-28,kL:20,nod:10}],[1.1,{}]]},
  'win.K':{dur:1.2,keys:[[0,{}],[.4,{aR:172,eR:0,wep:90,lean:-10,nod:-14,zL:35}],[.85,{aR:172,eR:0,wep:90,lean:-10,nod:-14,zL:35}],[1.2,{}]]},
  cheer:{dur:.8,loop:true,keys:[[0,{y:-.04,aR:150,aL:150,kR:22,kL:22,lR:11,lL:11,eR:20}],[.4,{y:.13,aR:178,aL:176,eR:4,zR:20,zL:20}],[.8,{y:-.04,aR:150,aL:150,kR:22,kL:22,lR:11,lL:11,eR:20}]]},
  kneel:{dur:.9,hold:true,keys:[[0,{}],[.45,{y:-.2,lR:75,kR:85,lL:-10,kL:80,lean:12}],[.9,{y:-.23,lR:80,kR:90,lL:-12,kL:92,lean:20,nod:32,aR:25,eR:5,wep:60,aL:30,eL:30}]]},
  nervous:{dur:.5,loop:true,keys:[[0,{side:4,look:25,aR:55,eR:80,aL:55,eL:85,y:-.03,kR:14,kL:14,lR:7,lL:7}],[.12,{side:-4,look:20,aR:58,eR:80,aL:58,eL:85,y:-.02}],[.25,{side:4,look:-25,aR:55,eR:80,aL:55,eL:85,y:-.03,kR:14,kL:14,lR:7,lL:7}],[.37,{side:-4,look:-22,aR:58,eR:80,aL:58,eL:85,y:-.02}],[.5,{side:4,look:25,aR:55,eR:80,aL:55,eL:85,y:-.03,kR:14,kL:14,lR:7,lL:7}]]},
  refuse:{dur:.7,keys:[[0,{}],[.12,{look:38,zL:35}],[.28,{look:-38,zL:35}],[.44,{look:34,zL:35}],[.7,{}]]},
  threat:{dur:1.0,keys:[[0,{}],[.2,{aR:88,eR:0,wep:85,lean:14,lR:28,lL:-22,z:.06}],[.75,{aR:92,eR:0,wep:85,lean:14,lR:28,lL:-22,z:.06}],[1,{}]]},
  trapped:{dur:2.2,keys:[[0,{}],[.35,{look:70,twist:20}],[.8,{look:-70,twist:-20}],[1.2,{aR:50,aL:50,eR:70,eL:70,zR:50,zL:50,lean:-6}],[1.7,{aR:50,aL:50,eR:70,eL:70,zR:50,zL:50,nod:22}],[2.2,{nod:30,lean:14}]]},
  lower:{dur:1.2,hold:true,keys:[[0,{}],[.4,{aR:60,eR:10}],[1.2,{aR:2,eR:2,wep:70,lean:14,nod:24}]]},
  leapUp:{dur:.24,hold:true,keys:[[0,{}],[.24,{y:-.17,lR:52,lL:52,kR:95,kL:95,lean:26,aR:-20,aL:-40}]]},
  leapAir:{dur:.6,keys:[[0,{lR:-10,lL:-25,kR:10,kL:15,aL:60}],[.3,{lR:62,lL:50,kR:95,kL:90,aR:70,aL:70}],[.6,{lR:20,lL:15,kR:15,kL:15}]]},
  land:{dur:.38,keys:[[0,{y:-.15,lR:48,lL:48,kR:90,kL:90,lean:22}],[.38,{}]]},
  arrive:{dur:.4,keys:[[0,{sx:.75,y:-.02,zR:40,zL:40}],[.16,{sx:1.08,zR:20}],[.4,{}]]}
};
['P','N','B','R','Q','K'].forEach(r=>CLIPS['walk.'+r]=walkClip(r));
const ease=t=>t*t*(3-2*t);
function samplePose(clip,t,rest,out){
  const K=clip.keys; let i=0; while(i<K.length-2&&t>K[i+1][0])i++;
  const a=K[i],b=K[i+1]||a,f=b[0]>a[0]?ease(Math.min(1,Math.max(0,(t-a[0])/(b[0]-a[0])))):1;
  for(const k in REST){const r=rest[k],x=k in a[1]?a[1][k]:r,y=k in b[1]?b[1][k]:r;out[k]=x+(y-x)*f;}
}

// ---------------------------------------------------------------------------
// UNIT: one figure on the board.
// ---------------------------------------------------------------------------
// The ring under every figure always shows its side, whatever it is wearing.
const RING=(()=>{const a=new T3.RingGeometry(.3,.37,40);a.rotateX(-Math.PI/2);return a;})();
const SIDE={w:new T3.MeshBasicMaterial({color:'#ffffff'}),b:new T3.MeshBasicMaterial({color:'#08070c'})};
class Unit{
  constructor(color,role){
    this.color=color;this.role=role;
    this.root=new T3.Group();this.root.userData.unit=this;
    this.body=new T3.Group();this.root.add(this.body);
    const g=figureGeo(color,role);this.j={body:this.body};
    for(const[n,p,x,y,z]of JOINTS){const o=g[n]?new T3.Mesh(g[n],MAT):new T3.Group();o.castShadow=true;o.position.set(x,y,z);this.j[p].add(o);this.j[n]=o;}
    this.ring=new T3.Mesh(RING,SIDE[color]);this.ring.visible=S.rings;this.root.add(this.ring);
    this.w=SIZE[role][0];this.h=SIZE[role][1];
    this.rest={...REST,...(REST_BY[role]||{})};this.pose={...this.rest};this.goal={};
    this.yaw=color==='w'?Math.PI:0;this.alive=true;this.next=6+Math.random()*30;
    this.loop('idle');this.t=Math.random()*2;this.apply(1);
  }
  get pos(){return this.root.position}
  loop(n){if(this.base!==n||this.clip!==CLIPS[n]){this.base=n;if(!this.done){this.clip=CLIPS[n];this.t=0;}}}
  // Play a clip once, then return to the looping base clip. Resolves when finished.
  play(n,speed=1){const c=CLIPS[n];if(this.done)this.done();this.clip=c;this.t=0;this.speed=speed;
    return new Promise(r=>this.done=()=>{this.done=null;r()});}
  update(dt){
    if(!this.alive)return;
    this.t+=dt*(this.done?this.speed:1);
    const c=this.clip;
    if(this.t>=c.dur){
      if(c.loop&&!this.done)this.t%=c.dur;
      else if(this.done){const spin=this.pose.spin;const d=this.done;this.t=c.dur;if(!c.hold){this.apply(1);this.pose.spin=this.pose.wep=0;this.clip=CLIPS[this.base];this.t=0;}d();}
    }
    this.apply(Math.min(1,dt*20));
  }
  apply(k){
    const P=this.pose,G=this.goal,J=this.j;samplePose(this.clip,Math.min(this.t,this.clip.dur),this.rest,G);
    for(const n in REST)P[n]+=(G[n]-P[n])*k;
    this.root.rotation.y=this.yaw;this.ring.position.y=.011-this.root.position.y;this.ring.visible=S.rings&&this.root.position.y<2&&!this.fallen;
    const b=this.body;b.position.set(0,(HIP+P.y)*this.h*(.25+.75*Math.min(1,P.sx)),P.z);
    if(P.sx<.5)b.position.y=HIP*P.sx+.02;
    const wide=1+Math.max(0,1-P.sx)*.75;b.scale.set(this.w*wide,this.h*P.sx,this.w*wide);
    b.rotation.set(P.tip*RAD,P.spin*RAD,P.roll*RAD);
    J.torso.rotation.set(P.lean*RAD,P.twist*RAD,P.side*RAD);J.head.rotation.set(P.nod*RAD,P.look*RAD,0);
    J.armR.rotation.set(-P.aR*RAD,0,-P.zR*RAD);J.armL.rotation.set(-P.aL*RAD,0,P.zL*RAD);
    J.foreR.rotation.x=-P.eR*RAD;J.foreL.rotation.x=-P.eL*RAD;J.wep.rotation.x=P.wep*RAD;
    J.legR.rotation.x=-P.lR*RAD;J.legL.rotation.x=-P.lL*RAD;J.shinR.rotation.x=P.kR*RAD;J.shinL.rotation.x=P.kL*RAD;
  }
  remove(){this.alive=false;if(this.done)this.done();if(this.root.parent)this.root.parent.remove(this.root);}
}
