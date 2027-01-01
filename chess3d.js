import * as THREE from 'three';
import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.188.0/examples/jsm/controls/OrbitControls.js';

export function initRoyalChess3D(container,onSquareClick){
 const scene=new THREE.Scene();scene.background=new THREE.Color(0x29262a);
 const isMobile=/Android|iPhone|iPad|iPod/i.test(navigator.userAgent)||Math.min(innerWidth,innerHeight)<700;
 const camera=new THREE.PerspectiveCamera(isMobile?39:32,1,.1,120);camera.position.set(isMobile?8.1:8.2,isMobile?10.5:11,isMobile?13:13.2);
 const qualityCaps={high:isMobile?2.25:2.75,balanced:isMobile?1.75:2,low:isMobile?1.2:1.5};let pixelRatioCap=qualityCaps.high;
 const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance',precision:'highp'});
 renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelRatioCap));renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 container.innerHTML='';container.style.display='block';container.style.position='relative';container.style.overflow='hidden';container.style.touchAction='none';renderer.domElement.style.cssText='display:block;width:100%;height:100%;min-height:280px;touch-action:none;';renderer.domElement.setAttribute('aria-label','Interactive 3D chessboard');container.appendChild(renderer.domElement);
 const controls=new OrbitControls(camera,renderer.domElement);controls.target.set(0,.3,0);controls.enableDamping=false;controls.enablePan=false;controls.enableRotate=true;controls.rotateSpeed=.8;controls.enableZoom=false;controls.minDistance=7.5;controls.maxDistance=20;
 scene.add(new THREE.HemisphereLight(0xffe8c8,0x27313b,2));
 const sun=new THREE.DirectionalLight(0xffe2b5,3);sun.position.set(-5,12,7);sun.castShadow=true;sun.shadow.mapSize.set(isMobile?2048:3072,isMobile?2048:3072);sun.shadow.camera.left=-7;sun.shadow.camera.right=7;sun.shadow.camera.top=7;sun.shadow.camera.bottom=-7;scene.add(sun);
 const fill=new THREE.PointLight(0x9bbde0,38,24);fill.position.set(7,7,-6);scene.add(fill);
 function texture(base,grain){const c=document.createElement('canvas');c.width=c.height=2048;const x=c.getContext('2d');x.fillStyle=base;x.fillRect(0,0,2048,2048);for(let i=0;i<1400;i++){const y=Math.random()*2048;x.strokeStyle=grain+(0.018+Math.random()*.065)+')';x.lineWidth=.5+Math.random()*2.2;x.beginPath();x.moveTo(0,y);x.bezierCurveTo(480,y+Math.random()*24-12,1440,y+Math.random()*28-14,2048,y+Math.random()*24-12);x.stroke()}for(let i=0;i<7;i++){const kx=180+Math.random()*1680,ky=140+Math.random()*1760;x.save();x.translate(kx,ky);x.rotate((Math.random()-.5)*.18);for(let j=0;j<5;j++){x.beginPath();x.ellipse(0,0,18+j*11,5+j*3,0,0,Math.PI*2);x.strokeStyle='rgba(20,8,2,'+(.055-j*.006)+')';x.lineWidth=2;x.stroke()}x.restore()}const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=renderer.capabilities.getMaxAnisotropy();return t}
 const walnutMap=texture('#684126','rgba(25,10,3,'),ivoryMap=texture('#eee0bf','rgba(255,248,226,'),darkMap=texture('#20242b','rgba(150,160,175,');
 const walnut=new THREE.MeshPhysicalMaterial({map:walnutMap,bumpMap:walnutMap,bumpScale:.075,roughness:.3,clearcoat:.48,clearcoatRoughness:.22});
 const ivoryTile=new THREE.MeshPhysicalMaterial({map:ivoryMap,bumpMap:ivoryMap,bumpScale:.035,roughness:.48,clearcoat:.12});
 const darkTile=new THREE.MeshPhysicalMaterial({map:darkMap,bumpMap:darkMap,bumpScale:.045,roughness:.43,clearcoat:.18,clearcoatRoughness:.3});
 const gold=new THREE.MeshStandardMaterial({color:0xc69b55,metalness:.82,roughness:.23});
 const floor=new THREE.Mesh(new THREE.PlaneGeometry(200,200),new THREE.MeshStandardMaterial({color:0x373238,roughness:.94}));floor.rotation.x=-Math.PI/2;floor.position.y=-3.52;floor.receiveShadow=true;scene.add(floor);
 // Large, clearly visible stone floor slabs with dark grout: the room now reads as a spacious hall.
 const grout=new THREE.Mesh(new THREE.PlaneGeometry(32,32),new THREE.MeshStandardMaterial({color:0x17191b,roughness:.98}));grout.rotation.x=-Math.PI/2;grout.position.set(0,-3.505,-1);grout.receiveShadow=true;scene.add(grout);
 const stoneMats=[0x625b55,0x71685f,0x554f4b,0x68615a].map(color=>new THREE.MeshStandardMaterial({color,roughness:.82,metalness:.025}));
 const slabGeo=new THREE.BoxGeometry(2.92,.055,2.92);
 for(let ix=0;ix<10;ix++)for(let iz=0;iz<10;iz++){const slab=new THREE.Mesh(slabGeo,stoneMats[(ix+iz*3)%stoneMats.length]);slab.position.set(-13.5+ix*3,-3.475,-14.5+iz*3);slab.receiveShadow=true;slab.castShadow=false;scene.add(slab)}
 // Open-front royal interior: the chess table sits naturally inside a room.
 const wallMat=new THREE.MeshStandardMaterial({color:0x514a43,roughness:.92});
 const panelMat=new THREE.MeshStandardMaterial({color:0x302a28,roughness:.78});
 const roomTrim=new THREE.MeshStandardMaterial({color:0x806344,metalness:.28,roughness:.42});
 const backWall=new THREE.Mesh(new THREE.PlaneGeometry(25,17),wallMat);backWall.position.set(0,4.98,-12.8);backWall.receiveShadow=true;scene.add(backWall);
 const leftWall=new THREE.Mesh(new THREE.PlaneGeometry(22,17),wallMat);leftWall.rotation.y=Math.PI/2;leftWall.position.set(-12.3,4.98,-1.8);leftWall.receiveShadow=true;scene.add(leftWall);
 const rightWall=new THREE.Mesh(new THREE.PlaneGeometry(22,17),wallMat);rightWall.rotation.y=-Math.PI/2;rightWall.position.set(12.3,4.98,-1.8);rightWall.receiveShadow=true;scene.add(rightWall);
 const backPanel=new THREE.Mesh(new THREE.PlaneGeometry(24.2,4.2),panelMat);backPanel.position.set(0,-1.35,-12.73);scene.add(backPanel);
 const leftPanel=new THREE.Mesh(new THREE.PlaneGeometry(22,4.2),panelMat);leftPanel.rotation.y=Math.PI/2;leftPanel.position.set(-12.23,-1.35,-1.8);scene.add(leftPanel);
 const rightPanel=new THREE.Mesh(new THREE.PlaneGeometry(22,4.2),panelMat);rightPanel.rotation.y=-Math.PI/2;rightPanel.position.set(12.23,-1.35,-1.8);scene.add(rightPanel);
 const backRail=new THREE.Mesh(new THREE.BoxGeometry(24.2,.12,.12),roomTrim);backRail.position.set(0,-2.62,-12.68);scene.add(backRail);
 for(const x of [-12.18,12.18]){const sideRail=new THREE.Mesh(new THREE.BoxGeometry(.12,.12,22),roomTrim);sideRail.position.set(x,-2.62,-1.8);scene.add(sideRail)}
 const sconceMat=new THREE.MeshStandardMaterial({color:0xd2a76c,emissive:0x9c5f24,emissiveIntensity:.65,roughness:.35});
 for(const x of [-10.7,10.7]){const sconce=new THREE.Mesh(new THREE.SphereGeometry(.19,24,18),sconceMat);sconce.position.set(x,3.75,-12.5);scene.add(sconce);const glow=new THREE.PointLight(0xffc987,22,10);glow.position.set(x,3.75,-11.75);scene.add(glow)}

 // A solid, premium table beneath the existing chessboard; fullscreen framing is handled by the native mobile layout.
 const tableTopMat=new THREE.MeshPhysicalMaterial({map:walnutMap,bumpMap:walnutMap,bumpScale:.055,roughness:.28,clearcoat:.5,clearcoatRoughness:.2});
 const tableTrimMat=new THREE.MeshStandardMaterial({color:0x9a7542,metalness:.78,roughness:.26});
 const tableTop=new THREE.Mesh(new THREE.BoxGeometry(10.7,.18,10.7),tableTopMat);
 tableTop.position.set(0,-.59,0);tableTop.castShadow=true;tableTop.receiveShadow=true;scene.add(tableTop);
 const tableApronMat=new THREE.MeshPhysicalMaterial({color:0x302219,roughness:.3,clearcoat:.38});
 const tableApron=new THREE.Mesh(new THREE.BoxGeometry(9.75,.48,9.75),tableApronMat);
 tableApron.position.set(0,-.91,0);tableApron.castShadow=true;tableApron.receiveShadow=true;scene.add(tableApron);
 const tableApronBand=new THREE.Mesh(new THREE.BoxGeometry(9.82,.045,9.82),tableTrimMat);
 tableApronBand.position.set(0,-.72,0);tableApronBand.castShadow=true;scene.add(tableApronBand);
 for(const x of [-4.72,4.72])for(const z of [-4.72,4.72]){
  const leg=new THREE.Mesh(new THREE.BoxGeometry(.42,2.55,.42),tableApronMat);
  leg.position.set(x,-2.23,z);leg.castShadow=true;leg.receiveShadow=true;scene.add(leg);
  const foot=new THREE.Mesh(new THREE.BoxGeometry(.48,.09,.48),tableTrimMat);
  foot.position.set(x,-3.48,z);foot.castShadow=true;scene.add(foot);
 }
 const base=new THREE.Mesh(new THREE.BoxGeometry(8.8,.42,8.8),walnut);base.position.y=-.27;base.castShadow=true;base.receiveShadow=true;scene.add(base);
 const lowerBand=new THREE.Mesh(new THREE.BoxGeometry(8.84,.055,8.84),gold);lowerBand.position.y=-.405;lowerBand.castShadow=true;scene.add(lowerBand);
 const trim=new THREE.Mesh(new THREE.BoxGeometry(8.86,.07,8.86),gold);trim.position.y=-.045;trim.castShadow=true;scene.add(trim);
 const surface=new THREE.Mesh(new THREE.BoxGeometry(8.55,.1,8.55),walnut);surface.position.y=.015;surface.castShadow=true;surface.receiveShadow=true;scene.add(surface);
 const edgeBead=new THREE.Mesh(new THREE.BoxGeometry(8.68,.025,8.68),walnut);edgeBead.position.y=.065;scene.add(edgeBead);
 // Removed the four decorative rails and colored inlays around the chessboard.
 const tiles=[],tileGeo=new THREE.BoxGeometry(1,.085,1);
 for(let rank=1;rank<=8;rank++)for(let file=0;file<8;file++){const tile=new THREE.Mesh(tileGeo,(file+rank)%2===0?ivoryTile:darkTile);tile.position.set(file-3.5,.105,4.5-rank);tile.receiveShadow=true;tile.userData.square=String.fromCharCode(97+file)+rank;scene.add(tile);tiles.push(tile)}
 const ivory=new THREE.MeshPhysicalMaterial({color:0xf4e6c8,metalness:.06,roughness:.19,clearcoat:1,clearcoatRoughness:.12,ior:1.48});
 const ivoryGold=new THREE.MeshPhysicalMaterial({color:0xc5a16a,metalness:.78,roughness:.2,clearcoat:.55});
 const onyx=new THREE.MeshPhysicalMaterial({color:0x10151c,metalness:.28,roughness:.16,clearcoat:1,clearcoatRoughness:.09,ior:1.5});
 const onyxGold=new THREE.MeshPhysicalMaterial({color:0xc3a16b,metalness:.86,roughness:.17,clearcoat:.6});
 const profiles={
 p:[[0,.245],[.19,.245],[.215,.265],[.205,.285],[.16,.31],[.125,.37],[.12,.48],[.135,.57],[.18,.61],[.205,.65],[.2,.69],[.17,.715],[0,.715]],
 r:[[0,.245],[.2,.245],[.225,.27],[.215,.295],[.17,.325],[.155,.39],[.17,.48],[.205,.52],[.23,.55],[.23,.59],[.205,.615],[.205,.83],[.255,.85],[.255,.9],[0,.9]],
 n:[[0,.245],[.2,.245],[.225,.27],[.215,.295],[.17,.325],[.15,.4],[.17,.48],[.205,.52],[.23,.56],[.22,.59],[.18,.62],[.17,.7],[.2,.75],[0,.75]],
 b:[[0,.245],[.2,.245],[.225,.27],[.215,.295],[.17,.325],[.15,.4],[.17,.5],[.2,.55],[.19,.61],[.15,.68],[.13,.76],[.19,.8],[0,.8]],
 q:[[0,.245],[.2,.245],[.23,.27],[.22,.3],[.17,.33],[.15,.41],[.17,.51],[.21,.55],[.24,.59],[.25,.64],[.23,.69],[.25,.74],[.29,.79],[.27,.84],[0,.84]],
 k:[[0,.245],[.2,.245],[.23,.27],[.22,.3],[.17,.33],[.15,.41],[.17,.51],[.21,.55],[.24,.59],[.25,.64],[.23,.69],[.25,.74],[.29,.79],[.27,.87],[0,.87]]
 };
 const pieces=new Map(),highlights=new Map();
 const highlightGeo=new THREE.PlaneGeometry(.94,.94);
 const highlightMaterials={selected:new THREE.MeshBasicMaterial({color:0xd49a36,transparent:true,opacity:.52,depthWrite:false}),legal:new THREE.MeshBasicMaterial({color:0x347b4b,transparent:true,opacity:.48,depthWrite:false}),capture:new THREE.MeshBasicMaterial({color:0xa94b2b,transparent:true,opacity:.52,depthWrite:false}),last:new THREE.MeshBasicMaterial({color:0xb47b27,transparent:true,opacity:.34,depthWrite:false})};
 function lathe(g,pts,mat){const m=new THREE.Mesh(new THREE.LatheGeometry(pts.map(p=>new THREE.Vector2(...p)),128),mat);m.castShadow=true;m.receiveShadow=true;g.add(m)}
 function ring(g,y,r,mat){const m=new THREE.Mesh(new THREE.TorusGeometry(r,.022,16,80),mat);m.rotation.x=Math.PI/2;m.position.y=y;g.add(m)}
 function makePiece(type,color){
  const g=new THREE.Group(),main=color==='w'?ivory:onyx,accent=color==='w'?ivoryGold:onyxGold;
  lathe(g,[[0,.025],[.23,.025],[.3,.04],[.34,.075],[.355,.11],[.35,.145],[.33,.17],[.3,.18],[.29,.205],[.27,.22],[.245,.235],[.22,.25],[0,.25]],main);ring(g,.105,.345,accent);ring(g,.19,.29,accent);const footInlay=new THREE.Mesh(new THREE.TorusGeometry(.245,.012,12,72),accent);footInlay.rotation.x=Math.PI/2;footInlay.position.y=.235;g.add(footInlay);lathe(g,profiles[type]||profiles.p,main);ring(g,.29,.205,accent);
  if(type==='p'){const collar=new THREE.Mesh(new THREE.TorusGeometry(.155,.025,14,48),accent);collar.rotation.x=Math.PI/2;collar.position.y=.69;g.add(collar);const h=new THREE.Mesh(new THREE.SphereGeometry(.155,48,36),main);h.scale.set(1,1.08,1);h.position.y=.84;g.add(h)}
  if(type==='r'){const crown=new THREE.Mesh(new THREE.CylinderGeometry(.275,.245,.1,64),main);crown.position.y=.87;g.add(crown);const inner=new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.035,64),accent);inner.position.y=.93;g.add(inner);for(let i=0;i<8;i++){const a=i*Math.PI/4,crenel=new THREE.Mesh(new THREE.BoxGeometry(.105,.14,.115),main);crenel.position.set(Math.cos(a)*.22,.99,Math.sin(a)*.22);crenel.rotation.y=-a;g.add(crenel)}}
  if(type==='n'){const s=new THREE.Shape();s.moveTo(-.205,.02);s.quadraticCurveTo(-.12,.16,-.02,.27);s.quadraticCurveTo(-.12,.4,-.1,.56);s.quadraticCurveTo(-.13,.72,-.04,.88);s.quadraticCurveTo(.04,1.02,.19,.94);s.lineTo(.13,.82);s.quadraticCurveTo(.31,.78,.34,.62);s.quadraticCurveTo(.38,.47,.22,.37);s.quadraticCurveTo(.12,.3,.04,.27);s.quadraticCurveTo(.17,.17,.22,.04);s.closePath();const neck=new THREE.Mesh(new THREE.ExtrudeGeometry(s,{depth:.19,bevelEnabled:true,bevelSegments:5,bevelSize:.045,bevelThickness:.04,curveSegments:16}),main);neck.position.set(0,.39,-.095);g.add(neck);const muzzle=new THREE.Mesh(new THREE.SphereGeometry(.115,28,20),main);muzzle.scale.set(1.25,.7,.8);muzzle.position.set(.205,1.02,.015);g.add(muzzle);const eye=new THREE.Mesh(new THREE.SphereGeometry(.025,16,12),accent);eye.position.set(.12,1.12,.205);g.add(eye);const mane=new THREE.Mesh(new THREE.TorusGeometry(.13,.035,12,32,Math.PI*1.25),accent);mane.position.set(-.04,1.12,-.015);mane.rotation.set(Math.PI/2,0,-.55);g.add(mane);const ear=new THREE.Mesh(new THREE.ConeGeometry(.055,.17,16),main);ear.position.set(.04,1.25,-.02);ear.rotation.z=-.2;g.add(ear)}
  if(type==='b'){const mitre=new THREE.Mesh(new THREE.SphereGeometry(.155,36,28),main);mitre.scale.set(.88,1.28,.88);mitre.position.y=.91;g.add(mitre);const tip=new THREE.Mesh(new THREE.ConeGeometry(.075,.2,32),accent);tip.position.y=1.095;g.add(tip);const slit=new THREE.Mesh(new THREE.BoxGeometry(.027,.23,.027),accent);slit.position.set(.045,.91,.132);slit.rotation.z=-.35;g.add(slit);const band=new THREE.Mesh(new THREE.TorusGeometry(.145,.018,12,48),accent);band.rotation.x=Math.PI/2;band.position.y=.79;g.add(band)}
  if(type==='q'){const cap=new THREE.Mesh(new THREE.CylinderGeometry(.25,.2,.09,64),main);cap.position.y=.84;g.add(cap);ring(g,.9,.25,accent);for(let i=0;i<8;i++){const a=i*Math.PI/4,spike=new THREE.Mesh(new THREE.ConeGeometry(.047,.17,24),accent);spike.position.set(Math.cos(a)*.205,1.015,Math.sin(a)*.205);g.add(spike);const jewel=new THREE.Mesh(new THREE.SphereGeometry(.035,20,16),accent);jewel.position.set(Math.cos(a)*.205,1.105,Math.sin(a)*.205);g.add(jewel)}const top=new THREE.Mesh(new THREE.SphereGeometry(.09,32,24),main);top.position.y=1.1;g.add(top)}
  if(type==='k'){const collar=new THREE.Mesh(new THREE.CylinderGeometry(.17,.21,.075,48),accent);collar.position.y=.91;g.add(collar);const stem=new THREE.Mesh(new THREE.BoxGeometry(.065,.31,.065),accent);stem.position.y=1.105;g.add(stem);const vertical=new THREE.Mesh(new THREE.BoxGeometry(.075,.25,.075),accent);vertical.position.y=1.245;g.add(vertical);const arms=new THREE.Mesh(new THREE.BoxGeometry(.255,.07,.075),accent);arms.position.y=1.245;g.add(arms);const orb=new THREE.Mesh(new THREE.SphereGeometry(.052,32,24),main);orb.position.y=1.385;g.add(orb);const crownRing=new THREE.Mesh(new THREE.TorusGeometry(.14,.018,12,48),accent);crownRing.rotation.x=Math.PI/2;crownRing.position.y=.98;g.add(crownRing)}
  g.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});g.userData={type,color};return g
 }
 function pos(sq,flip){let x=sq.charCodeAt(0)-97-3.5,z=4.5-Number(sq[1]);if(flip){x=-x;z=-z}return new THREE.Vector3(x,.16,z)}
 const ray=new THREE.Raycaster(),pointer=new THREE.Vector2();let flipped=false,cameraFlipped=false,lastKey='',audio=null,down=null,previousBoard=null;
 const canvas=renderer.domElement,pointers=new Map();let gestureMoved=false,pinchStart=0,pinchRadius=0;
 function pointerDistance(){const a=[...pointers.values()];return a.length<2?0:Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}
 function applyCameraOrbit(dx,dy){const offset=camera.position.clone().sub(controls.target);const spherical=new THREE.Spherical().setFromVector3(offset);spherical.theta-=dx*.0055;spherical.phi=THREE.MathUtils.clamp(spherical.phi+dy*.0055,.055,Math.PI-.055);camera.position.setFromSpherical(spherical).add(controls.target);camera.lookAt(controls.target)}
 canvas.addEventListener('pointerdown',e=>{e.preventDefault();try{canvas.setPointerCapture(e.pointerId)}catch(_){}pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,startX:e.clientX,startY:e.clientY});down={x:e.clientX,y:e.clientY,pointerId:e.pointerId};gestureMoved=false;if(pointers.size===2){pinchStart=pointerDistance();pinchRadius=camera.position.distanceTo(controls.target)}try{const C=window.AudioContext||window.webkitAudioContext;if(C&&!audio)audio=new C()}catch(err){}});
 canvas.addEventListener('pointermove',e=>{if(!pointers.has(e.pointerId))return;e.preventDefault();const p=pointers.get(e.pointerId),dx=e.clientX-p.x,dy=e.clientY-p.y;if(Math.abs(e.clientX-p.startX)+Math.abs(e.clientY-p.startY)>5)gestureMoved=true;p.x=e.clientX;p.y=e.clientY;if(pointers.size>=2){const d=pointerDistance();if(pinchStart>0&&d>0){const radius=THREE.MathUtils.clamp(pinchRadius*pinchStart/d,7.5,20);const off=camera.position.clone().sub(controls.target).normalize().multiplyScalar(radius);camera.position.copy(controls.target).add(off);camera.lookAt(controls.target)}}});
 function finishPointer(e){const wasTap=down&&down.pointerId===e.pointerId&&!gestureMoved&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<=8;pointers.delete(e.pointerId);if(down?.pointerId===e.pointerId)down=null;if(pointers.size<2)pinchStart=0;if(wasTap){const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1));ray.setFromCamera(pointer,camera);const hit=ray.intersectObjects(tiles,false)[0];if(hit?.object?.userData?.square)onSquareClick(hit.object.userData.square)}if(pointers.size===0)gestureMoved=false}
 canvas.addEventListener('pointerup',finishPointer);canvas.addEventListener('pointercancel',finishPointer);
 function sound(capture){try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;audio ||=new C();if(audio.state==='suspended')audio.resume();const now=audio.currentTime,o=audio.createOscillator(),g=audio.createGain(),f=audio.createBiquadFilter();o.type='triangle';o.frequency.setValueAtTime(capture?110:160,now);o.frequency.exponentialRampToValueAtTime(65,now+.13);f.type='lowpass';f.frequency.value=430;g.gain.setValueAtTime(.0001,now);g.gain.exponentialRampToValueAtTime(capture?.18:.12,now+.008);g.gain.exponentialRampToValueAtTime(.0001,now+.19);o.connect(f);f.connect(g);g.connect(audio.destination);o.start(now);o.stop(now+.2);const n=Math.floor(audio.sampleRate*.045),buf=audio.createBuffer(1,n,audio.sampleRate),data=buf.getChannelData(0);for(let i=0;i<n;i++)data[i]=(Math.random()*2-1)*(1-i/n);const noise=audio.createBufferSource(),ng=audio.createGain(),nf=audio.createBiquadFilter();noise.buffer=buf;nf.type='lowpass';nf.frequency.value=760;ng.gain.setValueAtTime(.0001,now);ng.gain.exponentialRampToValueAtTime(.1,now+.004);ng.gain.exponentialRampToValueAtTime(.0001,now+.05);noise.connect(nf);nf.connect(ng);ng.connect(audio.destination);noise.start(now)}catch(e){}}
 function moveAnim(mesh,target){const from=mesh.position.clone(),start=performance.now(),duration=205,rotation=mesh.rotation.y;function tick(now){const t=Math.min(1,(now-start)/duration),ease=t<.5?4*t*t*t:1-Math.pow(-2*t+2,3)/2;mesh.position.x=THREE.MathUtils.lerp(from.x,target.x,ease);mesh.position.z=THREE.MathUtils.lerp(from.z,target.z,ease);mesh.position.y=.16+Math.sin(Math.PI*t)*.58;mesh.rotation.y=rotation+Math.sin(Math.PI*t)*.12;if(t<1)requestAnimationFrame(tick);else{mesh.position.copy(target);mesh.rotation.y=rotation}}requestAnimationFrame(tick)}
 function disposePiece(mesh){mesh.traverse(o=>{if(o.isMesh&&o.geometry)o.geometry.dispose()});scene.remove(mesh)}
 function captureAnim(mesh){const start=performance.now(),duration=150;function tick(now){const t=Math.min(1,(now-start)/duration);mesh.scale.setScalar(Math.max(.001,1-t));mesh.position.y=.16+Math.sin(Math.PI*t)*.28;if(t<1)requestAnimationFrame(tick);else disposePiece(mesh)}requestAnimationFrame(tick)}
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
  for(let r=0;r<8;r++)for(let c=0;c<8;c++){const p=board[r][c];if(!p)continue;const sq=String.fromCharCode(97+c)+(8-r);present.add(sq);let m=pieces.get(sq);if(m&&(m.userData.type!==p.type||m.userData.color!==p.color)){disposePiece(m);pieces.delete(sq);m=null}if(!m){m=makePiece(p.type,p.color);m.position.copy(pos(sq,flipped));m.scale.setScalar(1.08);scene.add(m);pieces.set(sq,m)}else if(!(justMoved&&last&&sq===last.to))m.position.copy(pos(sq,flipped))}
  for(const [sq,m] of [...pieces])if(!present.has(sq)){disposePiece(m);pieces.delete(sq)}
  for(const [sq,m] of highlights){scene.remove(m);highlights.delete(sq)}
  const legalSet=new Set(legal||[]),marks=new Set([...legalSet,...(selected?[selected]:[]),...(last?[last.from,last.to]:[])]);
  for(const sq of marks){const r=8-Number(sq[1]),c=sq.charCodeAt(0)-97;const mat=sq===selected?highlightMaterials.selected:(legalSet.has(sq)?(board[r][c]?highlightMaterials.capture:highlightMaterials.legal):highlightMaterials.last);const h=new THREE.Mesh(highlightGeo,mat);h.rotation.x=-Math.PI/2;const p=pos(sq,flipped);h.position.set(p.x,.17,p.z);scene.add(h);highlights.set(sq,h)}
  if(flipped!==cameraFlipped){camera.position.set(flipped?-(isMobile?8.1:8.2):(isMobile?8.1:8.2),isMobile?10.5:11,flipped?-(isMobile?13:13.2):(isMobile?13:13.2));cameraFlipped=flipped;controls.target.set(0,.3,0);controls.update()}
 }
 let frame;function render(){frame=requestAnimationFrame(render);controls.update();renderer.render(scene,camera)}render();
 const resize=()=>{const w=Math.max(1,container.clientWidth||320),h=Math.max(1,container.clientHeight||w);camera.aspect=w/h;if(isMobile&&w>h){const horizontalFov=66*Math.PI/180;camera.fov=2*Math.atan(Math.tan(horizontalFov/2)/camera.aspect)*180/Math.PI}else camera.fov=39;camera.updateProjectionMatrix();renderer.setSize(w,h,false);renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelRatioCap))};const observer=new ResizeObserver(resize);observer.observe(container);resize();
 function setQuality(level){level=['high','balanced','low'].includes(level)?level:'high';pixelRatioCap=qualityCaps[level];renderer.setPixelRatio(Math.min(devicePixelRatio||1,pixelRatioCap));renderer.shadowMap.enabled=level!=='low';const size=level==='high'?(isMobile?2048:3072):level==='balanced'?1536:1024;sun.shadow.map?.dispose();sun.shadow.map=null;sun.shadow.mapSize.set(size,size);sun.shadow.needsUpdate=true;resize();}
 return{update,setQuality,dispose(){cancelAnimationFrame(frame);observer.disconnect();controls.dispose();for(const m of pieces.values())disposePiece(m);pieces.clear();for(const m of highlights.values())scene.remove(m);highlights.clear();highlightGeo.dispose();Object.values(highlightMaterials).forEach(m=>m.dispose());renderer.dispose()}}
}