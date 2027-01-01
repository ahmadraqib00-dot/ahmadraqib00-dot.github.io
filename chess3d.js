import * as THREE from 'three';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/controls/OrbitControls.js';

export function initRoyalChess3D(container,onSquareClick){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x101821);
 const camera=new THREE.PerspectiveCamera(29,1,.1,100);camera.position.set(7.4,9.6,10.6);
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',precision:'highp'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,2));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 container.innerHTML='';container.style.display='block';container.style.position='relative';container.style.overflow='hidden';container.style.touchAction='none';renderer.domElement.style.cssText='display:block;width:100%;height:100%;min-height:280px;touch-action:none;';renderer.domElement.setAttribute('aria-label','Interactive 3D chessboard');container.appendChild(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.3,0);controls.enableDamping=true;controls.dampingFactor=.08;controls.enablePan=false;controls.enableRotate=false;controls.enableZoom=false;controls.minDistance=9;controls.maxDistance=17;controls.minPolarAngle=.45;controls.maxPolarAngle=1.25;
 scene.add(new THREE.HemisphereLight(0xffe8c8,0x27313b,2));
 const sun=new THREE.DirectionalLight(0xffe2b5,3);sun.position.set(-5,12,7);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-7;sun.shadow.camera.right=7;sun.shadow.camera.top=7;sun.shadow.camera.bottom=-7;scene.add(sun);
 const fill=new THREE.PointLight(0x9bbde0,38,24);fill.position.set(7,7,-6);scene.add(fill);
 function texture(base,grain){const c=document.createElement('canvas');c.width=c.height=2048;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,2048,2048);for(let i=0;i<1400;i++){const y=Math.random()*2048;x.strokeStyle=grain+(0.018+Math.random()*.065)+')';x.lineWidth=.5+Math.random()*2.2;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(480,y+Math.random()*24-12,1440,y+Math.random()*28-14,2048,y+Math.random()*24-12);x.stroke()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t}
 const walnutMap=texture('#684126','rgba(25,10,3,'),ivoryMap=texture('#dfc18d','rgba(255,240,205,'),darkMap=texture('#30241d','rgba(255,220,170,');
 const walnut=new THREE.MeshPhysicalMaterial({map:walnutMap,bumpMap:walnutMap,bumpScale:.075,roughness:.3,clearcoat:.48,clearcoatRoughness:.22});
 const ivoryTile=new THREE.MeshPhysicalMaterial({map:ivoryMap,bumpMap:ivoryMap,bumpScale:.035,roughness:.38,clearcoat:.22});
 const darkTile=new THREE.MeshPhysicalMaterial({map:darkMap,bumpMap:darkMap,bumpScale:.045,roughness:.3,clearcoat:.42,clearcoatRoughness:.24});
 const gold=new THREE.MeshStandardMaterial({color:0xc69b55,metalness:.82,roughness:.23});
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x101821,roughness:.95}));floor.rotation.x=-Math.PI/2;floor.position.y=-.52;floor.receiveShadow=true;scene.add(floor);
 const base=new THREE.Mesh(new THREE.BoxGeometry(8.8,.42,8.8),walnut);base.position.y=-.27;base.castShadow=true;base.receiveShadow=true;scene.add(base);
 const trim=new THREE.Mesh(new THREE.BoxGeometry(8.86,.07,8.86),gold);trim.position.y=-.045;scene.add(trim);
 const surface=new THREE.Mesh(new THREE.BoxGeometry(8.55,.1,8.55),walnut);surface.position.y=.015;scene.add(surface);
 const frameWood=new THREE.MeshPhysicalMaterial({map:texture('#3b2416','rgba(230,175,100,'),roughness:.24,clearcoat:.72,clearcoatRoughness:.18});
 const frameGold=new THREE.MeshStandardMaterial({color:0xe0bd78,metalness:.88,roughness:.2});
 const boardFrame=new THREE.Group();
 for(const z of [-4.16,4.16]){const rail=new THREE.Mesh(new THREE.BoxGeometry(8.36,.095,.16),frameWood);rail.position.set(0,.135,z);boardFrame.add(rail);const inlay=new THREE.Mesh(new THREE.BoxGeometry(8.28,.018,.018),frameGold);inlay.position.set(0,.188,z);boardFrame.add(inlay)}
 for(const x of [-4.16,4.16]){const rail=new THREE.Mesh(new THREE.BoxGeometry(.16,.095,8.36),frameWood);rail.position.set(x,.135,0);boardFrame.add(rail);const inlay=new THREE.Mesh(new THREE.BoxGeometry(.018,.018,8.28),frameGold);inlay.position.set(x,.188,0);boardFrame.add(inlay)}
 for(const x of [-4.16,4.16])for(const z of [-4.16,4.16]){const stud=new THREE.Mesh(new THREE.SphereGeometry(.055,18,14),frameGold);stud.position.set(x,.205,z);boardFrame.add(stud)}
 scene.add(boardFrame);
 const tiles=[],tileGeo=new THREE.BoxGeometry(1.06,.075,1.06);
 for(let rank=1;rank<=8;rank++)for(let file=0;file<8;file++){const tile=new THREE.Mesh(tileGeo,(file+rank)%2===0?ivoryTile:darkTile);tile.position.set(file-3.5,.105,4.5-rank);tile.receiveShadow=true;tile.userData.square=String.fromCharCode(97+file)+rank;scene.add(tile);tiles.push(tile)}
 const ivory=new THREE.MeshPhysicalMaterial({color:0xf1dfb6,metalness:.12,roughness:.22,clearcoat:.9});
 const ivoryGold=new THREE.MeshStandardMaterial({color:0xb18b52,metalness:.7,roughness:.24});
 const onyx=new THREE.MeshPhysicalMaterial({color:0x151c23,metalness:.7,roughness:.18,clearcoat:1});
 const onyxGold=new THREE.MeshStandardMaterial({color:0xb99a66,metalness:.85,roughness:.2});
 const profiles={
 p:[[.22,.1],[.29,.15],[.28,.21],[.19,.28],[.14,.43],[.13,.62],[.19,.7]],
 r:[[.25,.1],[.31,.15],[.29,.23],[.2,.29],[.2,.42],[.25,.55],[.27,.82]],
 n:[[.24,.1],[.31,.15],[.29,.23],[.2,.29],[.17,.42],[.24,.54],[.24,.75]],
 b:[[.24,.1],[.31,.15],[.29,.23],[.2,.29],[.14,.43],[.13,.61],[.2,.77]],
 q:[[.25,.1],[.33,.15],[.3,.23],[.2,.29],[.17,.43],[.24,.57],[.28,.78]],
 k:[[.25,.1],[.34,.15],[.31,.23],[.2,.29],[.17,.43],[.24,.58],[.29,.84]]
 };
 const pieces=new Map(),highlights=new Map(),sphere=new THREE.SphereGeometry(1,64,48);
 function lathe(g,pts,mat){const m=new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),128),mat);m.castShadow=true;m.receiveShadow=true;g.add(m)}
 function ring(g,y,r,mat){const m=new THREE.Mesh(new THREE.TorusGeometry(r,.022,16,80),mat);m.rotation.x=Math.PI/2;m.position.y=y;g.add(m)}
 function makePiece(type,color){
  const g=new THREE.Group(),main=color==='w'?ivory:onyx,accent=color==='w'?ivoryGold:onyxGold;
  lathe(g,[[0,.035],[.25,.035],[.31,.055],[.345,.09],[.345,.135],[.325,.165],[.29,.18],[.275,.205],[.25,.225],[.22,.245],[0,.245]],main);ring(g,.105,.34,accent);ring(g,.19,.28,accent);const footInlay=new THREE.Mesh(new THREE.TorusGeometry(.235,.012,10,64),accent);footInlay.rotation.x=Math.PI/2;footInlay.position.y=.225;g.add(footInlay);lathe(g,profiles[type]||profiles.p,main);ring(g,.29,.2,accent);
  if(type==='p'){const h=new THREE.Mesh(sphere,main);h.scale.setScalar(.19);h.position.y=.83;g.add(h)}
  if(type==='r'){const cap=new THREE.Mesh(new THREE.CylinderGeometry(.28,.25,.12,40),main);cap.position.y=.88;g.add(cap);for(let i=0;i<8;i++){const a=i*Math.PI/4,m=new THREE.Mesh(new THREE.BoxGeometry(.105,.16,.11),main);m.position.set(Math.cos(a)*.22,.99,Math.sin(a)*.22);g.add(m)}}
  if(type==='n'){const s=new THREE.Shape();s.moveTo(-.22,.02);s.quadraticCurveTo(-.08,.22,0,.39);s.quadraticCurveTo(-.08,.55,-.02,.76);s.quadraticCurveTo(.02,.93,.2,.96);s.lineTo(.13,.8);s.quadraticCurveTo(.36,.72,.31,.53);s.quadraticCurveTo(.28,.34,.08,.26);s.lineTo(.22,.06);s.closePath();const neck=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.16,bevelEnabled:true,bevelSegments:3,bevelSize:.03,bevelThickness:.03}),main);neck.position.set(0,.43,-.08);g.add(neck);const eye=new THREE.Mesh(new THREE.SphereGeometry(.027,12,12),accent);eye.position.set(.13,1.17,.01);g.add(eye)}
  if(type==='b'){const h=new THREE.Mesh(new THREE.SphereGeometry(.15,24,24),main);h.scale.y=1.2;h.position.y=.82;g.add(h);const tip=new THREE.Mesh(new THREE.ConeGeometry(.105,.27,32),main);tip.position.y=1;g.add(tip);const slit=new THREE.Mesh(new THREE.BoxGeometry(.025,.19,.025),accent);slit.position.set(.04,.82,.115);slit.rotation.z=-.38;g.add(slit)}
  if(type==='q'){const cap=new THREE.Mesh(new THREE.CylinderGeometry(.27,.19,.1,48),main);cap.position.y=.84;g.add(cap);ring(g,.9,.255,accent);for(let i=0;i<8;i++){const a=i*Math.PI/4,spike=new THREE.Mesh(new THREE.ConeGeometry(.055,.17,20),accent);spike.position.set(Math.cos(a)*.22,1.015,Math.sin(a)*.22);g.add(spike);const jewel=new THREE.Mesh(new THREE.SphereGeometry(.035,16,12),main);jewel.position.set(Math.cos(a)*.22,1.105,Math.sin(a)*.22);g.add(jewel)}}
  if(type==='k'){const collar=new THREE.Mesh(new THREE.CylinderGeometry(.16,.2,.07,40),accent);collar.position.y=.91;g.add(collar);const stem=new THREE.Mesh(new THREE.BoxGeometry(.075,.31,.075),accent);stem.position.y=1.105;g.add(stem);const arms=new THREE.Mesh(new THREE.BoxGeometry(.26,.075,.075),accent);arms.position.y=1.22;g.add(arms);const orb=new THREE.Mesh(new THREE.SphereGeometry(.055,24,20),main);orb.position.y=1.28;g.add(orb)}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});g.userData={type,color};return g
 }
 function pos(sq,flip){let x=sq.charCodeAt(0)-97-3.5,z=4.5-Number(sq[1]);if(flip){x=-x;z=-z}return new THREE.Vector3(x,.16,z)}
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let flipped=false,cameraFlipped=false,lastKey='',audio=null,down=null,previousBoard=null;
 renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};try{const C=window.AudioContext||window.webkitAudioContext;if(C&&!audio)audio=new C();}catch(err){}});
 renderer.domElement.addEventListener('pointerup',e=>{if(!down)return;const delta=Math.hypot(e.clientX-down.x,e.clientY-down.y);down=null;if(delta>8)return;const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(tiles,false)[0];if(hit?.object?.userData?.square)onSquareClick(hit.object.userData.square)});
 function sound(capture){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio ||=new C();if(audio.state==='suspended')audio.resume();const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter();o.type='triangle';o.frequency.setValueAtTime(capture?110:160,now);o.frequency.exponentialRampToValueAtTime(65,now+.13);f.type='lowpass';f.frequency.value=430;g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(capture?.18:.12,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+.19);o.connect(f);f.connect(g);g.connect(audio.destination);o.start(now);o.stop(now+.2);const n=Math.floor(audio.sampleRate*.045),buf=audio.createBuffer(1,n,audio.sampleRate),data=buf.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);const noise=audio.createBufferSource(),ng=audio.createGain(),nf=audio.createBiquadFilter();noise.buffer=buf;nf.type='lowpass';nf.frequency.value=760;ng.gain.setValueAtTime(.0001,now);ng.gain.exponentialRampToValueAtTime(.1,now+.004);ng.gain.exponentialRampToValueAtTime(.0001,now+.05);noise.connect(nf);nf.connect(ng);ng.connect(audio.destination);noise.start(now)}catch(e){}}
 function moveAnim(mesh,target){const from=mesh.position.clone(),start=performance.now(),duration=360,rotation=mesh.rotation.y;function tick(now){const t=Math.min(1,(now-start)/duration),ease=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;mesh.position.x=THREE.MathUtils.lerp(from.x,target.x,ease);mesh.position.z=THREE.MathUtils.lerp(from.z,target.z,ease);mesh.position.y=.16+Math.sin(Math.PI*t)*.58;mesh.rotation.y=rotation+Math.sin(Math.PI*t)*.12;if(t<1)requestAnimationFrame(tick);else{mesh.position.copy(target);mesh.rotation.y=rotation}}requestAnimationFrame(tick)}
 function captureAnim(mesh){const start=performance.now(),duration=190;function tick(now){const t=Math.min(1,(now-start)/duration);mesh.scale.setScalar(Math.max(.001,1-t));mesh.position.y=.16+Math.sin(Math.PI*t)*.28;if(t<1)requestAnimationFrame(tick);else scene.remove(mesh)}requestAnimationFrame(tick)}
 function update(board,selected,legal,last,flip){
  flipped=!!flip;
  if(!last&&previousBoard){
   const froms=[],tos=[];let changes=0;
   for(let r=0;r<8;r++)for(let c=0;c<8;c++){
    const before=previousBoard[r][c],after=board[r][c];
    if((before?.type!==after?.type)||(before?.color!==after?.color)){changes++;const sq=String.fromCharCode(97+c)+(8-r);if(before)froms.push({sq,p:before});if(after)tos.push({sq,p:after});}
   }
   if(changes>=2&&changes<=4){outer:for(const f of froms)for(const t of tos)if(f.sq!==t.sq&&f.p.color===t.p.color){last={from:f.sq,to:t.sq};break outer;}}
  }
  previousBoard=board.map(row=>row.map(p=>p?{type:p.type,color:p.color}:null));
  const key=last?last.from+'-'+last.to:'';
  const justMoved=!!(key&&key!==lastKey);
  if(justMoved){const moving=pieces.get(last.from),captured=pieces.get(last.to);if(captured){pieces.delete(last.to);captureAnim(captured)}if(moving){pieces.delete(last.from);pieces.set(last.to,moving);moveAnim(moving,pos(last.to,flipped))}sound(!!captured)}
  lastKey=key;const present=new Set();
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=board[r][c];if(!p)continue;const sq=String.fromCharCode(97+c)+(8-r);present.add(sq);let m=pieces.get(sq);if(m&&(m.userData.type!==p.type||m.userData.color!==p.color)){scene.remove(m);pieces.delete(sq);m=null}if(!m){m=makePiece(p.type,p.color);m.position.copy(pos(sq,flipped));scene.add(m);pieces.set(sq,m)}else if(!(justMoved&&last&&sq===last.to))m.position.copy(pos(sq,flipped))}
  for(const [sq,m] of [...pieces])if(!present.has(sq)){scene.remove(m);pieces.delete(sq)}
  for(const [sq,m] of highlights){scene.remove(m);highlights.delete(sq)}
  const marks=new Set([...(legal||[]),...(selected?[selected]:[]),...(last?[last.from,last.to]:[])]);
  for(const sq of marks){const r=8-Number(sq[1]),c=sq.charCodeAt(0)-97;let mat=sq===selected?new THREE.MeshBasicMaterial({color:0xf0c66f,transparent:true,opacity:.34,depthWrite:false}):(legal.includes(sq)?new THREE.MeshBasicMaterial({color:board[r][c]?0xe29a54:0x9ee0a9,transparent:true,opacity:.32,depthWrite:false}):new THREE.MeshBasicMaterial({color:0xf0c66f,transparent:true,opacity:.14,depthWrite:false}));const h=new THREE.Mesh(new THREE.PlaneGeometry(.94,.94),mat);h.rotation.x=-Math.PI/2;const p=pos(sq,flipped);h.position.set(p.x,.17,p.z);scene.add(h);highlights.set(sq,h)}
  if(flipped!==cameraFlipped){camera.position.set(flipped?-7.4:7.4,9.6,flipped?-10.6:10.6);cameraFlipped=flipped;controls.target.set(0,.3,0);controls.update()}
 }
 let frame;function render(){frame=requestAnimationFrame(render);controls.update();renderer.render(scene,camera)}render();
 const resize=()=>{const w=Math.max(1,container.clientWidth||320),h=Math.max(1,container.clientHeight||w);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.setPixelRatio(Math.min(devicePixelRatio||1,2))};const observer=new ResizeObserver(resize);observer.observe(container);resize();
 return{update,dispose(){cancelAnimationFrame(frame);observer.disconnect();controls.dispose();renderer.dispose()}}
}