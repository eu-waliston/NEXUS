// NEXUS v6.4 — adaptador de runtime base (compatibilidade global; veja docs/ARCHITECTURE.md).
const { KC, KX, KB, KA, KT } = window.NEXUS_ASSETS;

const $=id=>document.getElementById(id);
const rendererService=window.NEXUS_RENDERER_SERVICE;
if(!rendererService)throw new Error('Renderer ES Module não foi inicializado.');
const renderer=rendererService.renderer;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x05070D);scene.fog=new THREE.FogExp2(0x070b16,0.017);
const cam=new THREE.PerspectiveCamera(62,1,.1,300);
rendererService.attachCamera(cam);
const colliders=[],occ=[],inter=[];
const C={cy:'#00E5FF',mg:'#FF00A8',ye:'#FCEE0A'};

/* ---------- textures ---------- */
const pal=['#00E5FF','#FF00A8','#FCEE0A','#ffd9a0','#7ee9ff'];
const baseTex=(()=>{const c=document.createElement('canvas');c.width=64;c.height=128;const g=c.getContext('2d');
 g.fillStyle='#0c1220';g.fillRect(0,0,64,128);
 for(let y=0;y<16;y++)for(let x=0;x<8;x++){if(Math.random()<.34){g.fillStyle=pal[Math.random()*5|0];g.fillRect(x*8+1,y*8+2,6,4);}}
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;})();
function sign(text,col,w=512,h=128){const c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');
 g.fillStyle='#05070D';g.fillRect(0,0,w,h);g.strokeStyle=col;g.lineWidth=6;g.strokeRect(6,6,w-12,h-12);
 g.fillStyle=col;g.font='bold '+(h*.42|0)+'px monospace';g.textAlign='center';g.textBaseline='middle';g.shadowColor=col;g.shadowBlur=18;g.fillText(text,w/2,h/2+3);
 const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;return t;}
const glowTex=(()=>{const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d');
 const r=g.createRadialGradient(64,64,0,64,64,64);r.addColorStop(0,'rgba(255,255,255,.9)');r.addColorStop(1,'rgba(255,255,255,0)');
 g.fillStyle=r;g.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);})();

/* ---------- world helpers ---------- */
function addCol(x,z,w,d,h){const c={x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2,h,off:false};colliders.push(c);return c;}
function building(x,z,w,d,h,y0=0,col=true){
 const t=baseTex.clone();t.needsUpdate=true;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(Math.max(1,w/7|0),Math.max(1,h/9|0));
 const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({map:t,emissiveMap:t,emissive:0xffffff,emissiveIntensity:.85,color:0x222c44,roughness:.8}));
 m.position.set(x,y0+h/2,z);scene.add(m);occ.push(m);if(col)addCol(x,z,w,d,y0+h);return m;}
function signMesh(text,col,w,h,x,y,z,ry=0){const m=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map:sign(text,col)}));
 m.position.set(x,y,z);m.rotation.y=ry;scene.add(m);return m;}
const glows=[];
function glow(x,z,col,s=14){const m=new THREE.Mesh(new THREE.PlaneGeometry(s,s),new THREE.MeshBasicMaterial({map:glowTex,color:col,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false}));
 m.rotation.x=-Math.PI/2;m.position.set(x,.04,z);scene.add(m);glows.push(m);return m;}
function plight(col,i,x,y,z,d=26){const l=new THREE.PointLight(col,i,d);l.position.set(x,y,z);scene.add(l);return l;}

/* ---------- lighting & ground ---------- */
scene.add(new THREE.HemisphereLight(0x3a4a7a,0x0a0e18,.55));
const moon=new THREE.DirectionalLight(0x6f86c8,.35);moon.position.set(-30,60,20);scene.add(moon);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(240,240),new THREE.MeshStandardMaterial({color:0x0b0f1a,roughness:.35,metalness:.35}));
ground.rotation.x=-Math.PI/2;scene.add(ground);
const grid=new THREE.GridHelper(120,60,0x0a4a5a,0x0a1a28);grid.position.y=.02;scene.add(grid);

/* ---------- city block ---------- */
building(-38,-10,18,30,46);building(-36,22,16,18,30);
building(38,-8,18,34,58);building(36,24,16,16,34);
building(-14,-44,26,16,40);
// corporate building with alcove
building(9.25,-44,8.5,18,64,0);building(22.75,-44,8.5,18,64,0);
building(16,-44,22,18,57.5,6.5,false);building(16,-46,22,14,64,0);
const doorMat=new THREE.MeshStandardMaterial({color:0x1b2540,emissive:0xFCEE0A,emissiveIntensity:.25,roughness:.4,metalness:.6});
const door=new THREE.Mesh(new THREE.BoxGeometry(5,6.5,.4),doorMat);door.position.set(16,3.25,-35.6);scene.add(door);occ.push(door);
const doorCol=addCol(16,-35.6,5,.4,7);
const core=new THREE.Mesh(new THREE.IcosahedronGeometry(.8,1),new THREE.MeshBasicMaterial({color:0x00E5FF,wireframe:true}));core.position.set(16,1.8,-37.6);scene.add(core);
const core2=new THREE.Mesh(new THREE.SphereGeometry(.4,16,12),new THREE.MeshBasicMaterial({color:0xFF00A8}));core2.position.copy(core.position);scene.add(core2);
const alcoveL=plight(0xFCEE0A,1.2,16,3,-37,14);
signMesh('CORPORATE SECTOR',C.ye,14,3.5,16,10,-34.9);
signMesh('NEON MARKET',C.mg,14,3.5,-28.9,14,-10,Math.PI/2);
signMesh('NEXUS//CORP',C.cy,14,3.5,28.9,18,-8,-Math.PI/2);
// crates
function crate(x,z,w,h,d,col=0x151d30){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshStandardMaterial({color:col,roughness:.6,metalness:.4}));
 m.position.set(x,h/2,z);scene.add(m);occ.push(m);addCol(x,z,w,d,h);return m;}
crate(-9,16.5,2,1.2,2);crate(-6.5,17.5,1.4,.8,1.4);crate(15.5,9,2.4,1.6,2);crate(-18,-18,3,2,1.6);crate(20,-20,2,1.2,2);
// terminal NX-01
const term=crate(7,18,1.2,1.8,.6,0x0d1424);
const scr=new THREE.Mesh(new THREE.PlaneGeometry(.9,.8),new THREE.MeshBasicMaterial({map:sign('NX-01',C.cy,256,224)}));scr.position.set(7,1.2,18.32);scene.add(scr);
const tLight=plight(0x00E5FF,.8,7,2,19.5,10);glow(7,19,0x00E5FF,8);
// vending
const vend=crate(-27.6,5,1,2.2,1.4,0x1a1030);
const vscr=new THREE.Mesh(new THREE.PlaneGeometry(1.1,1.6),new THREE.MeshBasicMaterial({map:sign('RAMEN',C.mg,160,230)}));
vscr.position.set(-27.09,1.3,5);vscr.rotation.y=Math.PI/2;scene.add(vscr);plight(0xFF00A8,.9,-25.5,2.5,5,12);glow(-25.5,5,0xFF00A8,9);
// holo
const holoMat=new THREE.MeshBasicMaterial({map:sign('HOLO·AD',C.mg,256,512),transparent:true,opacity:.75,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false});
const holo=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,4,24,1,true),holoMat);holo.position.set(22,3.2,-8);scene.add(holo);
const base=new THREE.Mesh(new THREE.CylinderGeometry(1.2,1.4,.4,16),new THREE.MeshStandardMaterial({color:0x111827,metalness:.7,roughness:.3}));base.position.set(22,.2,-8);scene.add(base);addCol(22,-8,2.6,2.6,.5);
const holoL=plight(0xFF00A8,1,22,4,-8,16);glow(22,-8,0xFF00A8,12);
// light pole sign (toggle)
const pole=new THREE.Mesh(new THREE.CylinderGeometry(.12,.15,6,8),new THREE.MeshStandardMaterial({color:0x222a3a}));pole.position.set(-6,3,-20);scene.add(pole);addCol(-6,-20,.4,.4,6);
const lsign=signMesh('OPEN 24H',C.ye,5,1.4,-6,5.6,-19.8);const sLight=plight(0xFCEE0A,.9,-6,5,-18,14);const sGlow=glow(-6,-18,0xFCEE0A,10);
// keycard box
const kbox=crate(-18,-5.5,1.2,.9,.9,0x2a1a10);const kmark=new THREE.Mesh(new THREE.BoxGeometry(.5,.05,.3),new THREE.MeshBasicMaterial({color:0xFCEE0A}));kmark.position.set(-18,.95,-5.5);scene.add(kmark);
// drone
const drone=new THREE.Group();const dB=new THREE.Mesh(new THREE.SphereGeometry(.45,16,12),new THREE.MeshStandardMaterial({color:0x1b2540,metalness:.8,roughness:.3}));
const dR=new THREE.Mesh(new THREE.TorusGeometry(.7,.04,6,24),new THREE.MeshBasicMaterial({color:0x00E5FF}));dR.rotation.x=Math.PI/2;
const dE=new THREE.Mesh(new THREE.SphereGeometry(.12,8,8),new THREE.MeshBasicMaterial({color:0xFF00A8}));dE.position.z=.42;
drone.add(dB,dR,dE);drone.position.set(12,1.6,-14);scene.add(drone);
// flying traffic
const cars=[];[[22,.045,-70],[28,-.06,30],[34,.03,-20]].forEach(([y,v,z0])=>{
 const g=new THREE.Group();g.add(new THREE.Mesh(new THREE.BoxGeometry(3,.5,1.4),new THREE.MeshStandardMaterial({color:0x151d30})));
 [-.5,.5].forEach(s=>{const t=new THREE.Mesh(new THREE.BoxGeometry(.1,.15,.3),new THREE.MeshBasicMaterial({color:0xff2040}));t.position.set(-1.5*Math.sign(v),0,s);g.add(t);});
 const h=new THREE.Mesh(new THREE.BoxGeometry(.1,.15,.8),new THREE.MeshBasicMaterial({color:0x00E5FF}));h.position.set(1.5*Math.sign(v),0,0);g.add(h);
 g.position.set(Math.random()*160-80,y,z0);g.rotation.y=v<0?Math.PI:0;g.userData.v=v*100;scene.add(g);cars.push(g);});
window.__nexusFlyingCars=cars.map(g=>({g,isFlying:true}));

/* ---------- player ---------- */
const player=new THREE.Group();const pm=(c,e)=>new THREE.MeshStandardMaterial({color:c,roughness:.5,metalness:.4,emissive:e||0,emissiveIntensity:.8});
function part(g,mat,x,y,z){const m=new THREE.Mesh(g,mat);m.position.set(x,y,z);return m;}
const dark=pm(0x151d30),jack=pm(0x1b2540);
player.add(part(new THREE.BoxGeometry(.6,.75,.35),jack,0,1.15,0));
player.add(part(new THREE.BoxGeometry(.62,.08,.37),pm(0x000000,0xFF00A8),0,1.35,0));
player.add(part(new THREE.BoxGeometry(.4,.4,.4),dark,0,1.75,0));
player.add(part(new THREE.BoxGeometry(.34,.1,.05),new THREE.MeshBasicMaterial({color:0x00E5FF}),0,1.78,.21));
player.add(part(new THREE.BoxGeometry(.4,.5,.15),pm(0x0d1424,0x00E5FF),0,1.2,-.25));
const mkLimb=(w,h,x,y)=>{const g=new THREE.Group();g.position.set(x,y,0);g.add(part(new THREE.BoxGeometry(w,h,w),dark,0,-h/2,0));player.add(g);return g;};
const legL=mkLimb(.22,.8,-.15,.8),legR=mkLimb(.22,.8,.15,.8),armL=mkLimb(.16,.65,-.4,1.5),armR=mkLimb(.16,.65,.4,1.5);
scene.add(player);player.position.set(0,0,26);

/* ---------- rain ---------- */
const RMAX=5000,rp=new Float32Array(RMAX*6),rs=new Float32Array(RMAX);
for(let i=0;i<RMAX;i++){const x=Math.random()*60-30,y=Math.random()*40,z=Math.random()*60-30;rs[i]=28+Math.random()*14;
 rp.set([x,y,z,x+.08,y+.9,z],i*6);}
const rg=new THREE.BufferGeometry();rg.setAttribute('position',new THREE.BufferAttribute(rp,3));
const rain=new THREE.LineSegments(rg,new THREE.LineBasicMaterial({color:0x8fdcff,transparent:true,opacity:.35}));rain.frustumCulled=false;scene.add(rain);

/* ---------- quality ---------- */
const Q=window.NEXUS_CONFIG.qualityProfiles;let q=2;
function setQ(i){q=+i;rendererService.setQuality(q);rg.setDrawRange(0,Q[q].rain*2);glows.forEach(g=>g.visible=Q[q].glow&&(g!==sGlow||lightsOn));$('qsel').value=q;window.__bloomOn=q>=1;}
function resize(){rendererService.resize();}
const weak=matchMedia('(pointer:coarse)').matches?0:(navigator.hardwareConcurrency||8)<=4?1:2;

/* ---------- audio adapter: implementação em systems/audio/audio-manager.js ---------- */
const audioManager=window.NEXUS_AUDIO_MANAGER;
function initAudio(){return audioManager?.initialize?.()||false;}
function beep(f=660,t=.12,type='sine',v=.2){return audioManager?.beep?.(f,t,type,v)||false;}

/* ---------- interactions & state ---------- */
const S={term:false,card:false,door:false,ramen:0,done:false};let lightsOn=true,toastT;
function toast(t){const e=$('toast');e.textContent=t;e.style.opacity=1;clearTimeout(toastT);toastT=setTimeout(()=>e.style.opacity=0,2600);}
function objective(){const o=!S.term?'Examine o terminal NX-01 perto do ponto de entrada.':!S.card?'Encontre o cartão de acesso na caixa de dados (oeste da praça).':!S.door?'Abra a porta do Setor Corporativo, ao norte.':!S.done?'Toque o núcleo NEXUS dentro da câmara.':'Extras: '+window.__extras();
 $('obj').innerHTML='<b>OBJETIVO</b><br>'+o+'<br><span style="opacity:.6">Cartão: '+(S.card?'sim':'não')+' · Ramen: '+S.ramen+' · Créditos: '+(S.cr===undefined?40:S.cr)+'</span>';}
const droneLines=['Drone de manutenção D-7. Bateria em 12%.','Varreduras recentes: chuva ácida leve, zero intrusos.','Uma etiqueta quase apagada: “NEXUS não é um lugar. É uma rota.”'];let dl=0;
const holoCols=[0xFF00A8,0x00E5FF,0xFCEE0A];let hc=0;
function add(x,z,r,label,act,mark,active=()=>true,y=2.6){const m=new THREE.Mesh(new THREE.OctahedronGeometry(.18),new THREE.MeshBasicMaterial({color:0x00E5FF}));m.position.set(x,y,z);scene.add(m);
 const entry={p:new THREE.Vector3(x,0,z),r,label,act,m,active,y};inter.push(entry);return entry;}
add(7,19.5,2.8,'Usar terminal NX-01',()=>openTerm());
add(-18,-5.5,2.4,'Abrir caixa de dados',function(){S.card=true;this.done=true;kmark.visible=false;beep(880,.2);toast('Cartão de acesso obtido.');objective();},0,function(){return!S.card;},1.6);
add(16,-32.8,3.4,'Usar porta do Setor Corporativo',()=>{if(!S.card){beep(180,.3,'square');toast('Acesso negado: cartão necessário.');return;}if(S.door)return;S.door=true;doorCol.off=true;beep(520,.4,'triangle');toast('Porta aberta.');objective();},0,()=>!S.door,3.6);
add(16,-37.6,2.8,'Tocar o núcleo NEXUS',()=>{if(S.done)return;S.done=true;beep(990,.5,'sine',.3);toast('Núcleo sincronizado. Conexão estabelecida.');objective();},0,()=>S.door&&!S.done,2.9);
add(-25.8,5,2.2,'Comprar ramen sintético',()=>{S.ramen++;beep(300,.15,'square');toast('Ramen sintético ×'+S.ramen+'. Quente, estranho, bom.');objective();},0,()=>true,2.8);
add(22,-5.6,3.2,'Trocar anúncio holográfico',()=>{hc=(hc+1)%3;holoMat.color.setHex(holoCols[hc]);holoL.color.setHex(holoCols[hc]);beep(500+hc*120,.12,'sawtooth',.1);toast('Anúncio reconfigurado.');},0,()=>true,4.6);
add(-6,-18.4,2.4,'Ligar / desligar letreiro',()=>{lightsOn=!lightsOn;lsign.visible=lightsOn;sLight.intensity=lightsOn?.9:0;sGlow.visible=lightsOn&&Q[q].glow;beep(lightsOn?700:300,.1);},0,()=>true,3.2);
add(12,-14,2.4,'Examinar drone',()=>{toast(droneLines[dl++%3]);beep(420,.1,'triangle');},0,()=>true,2.5);
function openTerm(){S.term=true;termOpen=true;document.exitPointerLock&&document.exitPointerLock();$('term').classList.remove('hide');$('termout').textContent='> Conexão segura estabelecida. Selecione um comando.';beep(600,.1);objective();}
function closeTerm(){termOpen=false;infoMode=null;$('term').classList.add('hide');$('info').classList.add('hide');if($('shop'))$('shop').classList.add('hide');}
const out={status:'NEXUS NODE 01 // ONLINE\nREDE: ESTÁVEL · CHUVA: ATIVA\nDISTRITO: CENTRAL DISTRICT\nPROTÓTIPO: VERTICAL SLICE v0.2',
 mapa:'CENTRAL DISTRICT ........ ABERTO\nNEON MARKET .............. EM BREVE\nCORPORATE SECTOR ......... PORTA N.\nINDUSTRIAL ZONE .......... EM BREVE\nUNDERGROUND .............. EM BREVE\nSKY DISTRICT ............. EM BREVE',
 diario:'Registro 001: a cidade nunca dorme, só troca de turno.\nRegistro 002: o cartão ficou numa caixa a oeste. Alguém quis que fosse achado.\nRegistro 003: o núcleo responde a quem chega até ele.'};
document.querySelectorAll('#term [data-c]').forEach(b=>b.onclick=()=>{$('termout').textContent='> '+b.dataset.c.toUpperCase()+'\n'+out[b.dataset.c];beep(700,.06);});
$('tclose').onclick=()=>{closeTerm();lock();};

/* ---------- input state + lifecycle adapter ---------- */
let started=false,paused=true,termOpen=false,yaw=0,pitch=.35,sens=1;
const keys={};
let playerController=null,cameraController=null,interactionSystem=null;
function lock(){try{const result=$('c').requestPointerLock();if(result&&result.catch)result.catch(()=>{});}catch(e){}}
function pause(){paused=true;$('pause').classList.remove('hide');}
function resume(){paused=false;$('pause').classList.add('hide');lock();}
function startGame(){if(started)return false;started=true;paused=false;$('boot-ov').classList.add('hide');$('hud').classList.remove('hide');initAudio();audioManager?.startMusic?.();introT=3.2;beep(520,.15);lock();objective();toast('Use WASD para se mover.');return true;}
$('qsel').onchange=e=>{setQ(e.target.value);if(window.__save)window.__save();};
$('sens').oninput=e=>{sens=+e.target.value;if(window.__save)window.__save();};

/* ---------- boot ---------- */
const gl=renderer.getContext();
const lines=['> BOOT SEQUENCE ...... OK','> CONNECTION ESTABLISHED','> GPU: '+(()=>{try{const x=gl.getExtension('WEBGL_debug_renderer_info');return x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL).slice(0,38):'detectada';}catch(e){return'detectada';}})(),
 '> QUALIDADE AUTO: '+['BAIXA','MÉDIA','ALTA'][weak],'> CHARACTER DEPLOYMENT: PRONTO'];
lines.forEach((l,i)=>setTimeout(()=>{$('boot').textContent+=l+'\n';if(i===lines.length-1)$('go').classList.remove('hide');},350*(i+1)));
// O InputManager liga o botão de entrada e as transições de estado.
setQ(weak);

/* ---------- loop ---------- */
const camPos=new THREE.Vector3(5,6,32);
let vy=0,grounded=true,focus=null,faceA=Math.PI,t0=performance.now(),fT=0,fN=0,adapt=0,last=t0;
function loop(now){
let dt=Math.min(.05,(now-last)/1000);last=now;
 const T=now/1000;
 window.NEXUS_INPUT_MANAGER?.update(dt);
 const active=started&&!paused&&!termOpen;
 const movement=playerController?.update(dt,{active,yaw,speedMultiplier:window.__spd||1})||{moving:false,running:false,speed:0};
 interactionSystem?.update(dt,T,{active});
 // O rig legado ainda consulta `focus` para disparar a animação de interação;
 // espelhamos o foco do InteractionSystem durante a migração.
 focus=interactionSystem?.getFocused?.()||null;
 const calm=$('calm').checked;
 cameraController?.update({dt,keys,calm,moving:movement.moving});
 // ambient anim
 core.rotation.y=T;core.rotation.x=T*.6;core2.scale.setScalar(1+Math.sin(T*3)*.2);
 holo.rotation.y=T*.6;holo.material.opacity=.6+Math.sin(T*9)*.08+(Math.random()<.02?-.3:0);
 drone.position.y=1.6+Math.sin(T*1.7)*.15;dR.rotation.z=T*4;drone.rotation.y=T*.3;
 cars.forEach(c=>{c.position.x+=c.userData.v*dt;if(c.position.x>90)c.position.x=-90;if(c.position.x<-90)c.position.x=90;});
 // rain
 rain.position.set(player.position.x,0,player.position.z);
 const n=Q[q].rain;for(let i=0;i<n;i++){const o=i*6;let y=rp[o+1]-rs[i]*dt;if(y<0)y+=40;rp[o+1]=y;rp[o+4]=y+.9;}
 rg.attributes.position.needsUpdate=true;
 extra(T,dt);rendererService.render(scene,cam,{composer:window.__comp,bloom:window.__bloomOn});
 // stats + adaptive quality
 fT+=dt;fN++;if(fT>=1){const fps=fN/fT;$('stat').textContent='NEXUS v6.4.0 · '+Math.round(fps)+' FPS · Q:'+['baixa','média','alta'][q];
  if(started&&!paused){adapt=fps<34?adapt+1:0;if(adapt>=3&&q>0){setQ(q-1);adapt=0;toast('Qualidade ajustada automaticamente.');}}fT=0;fN=0;}}

// Ponte explícita para os novos módulos ES. A implementação interna permanece privada.
window.NEXUS_RUNTIME = window.NEXUS_RUNTIME || {};
window.NEXUS_RUNTIME.core = {
 get THREE(){return THREE;},
 get scene(){return scene;},
 get player(){return player;},
 get state(){return S;},
 get S(){return S;},
 get C(){return C;},
 get KX(){return KX;},
 get renderer(){return renderer;},
 get cam(){return cam;},
 get camPos(){return camPos;},
 get grid(){return grid;},
 get glowTex(){return glowTex;},
 get occ(){return occ;},
 get interactions(){return inter;},
 get q(){return q;},
 set q(value){setQ(value);},
 get yaw(){return yaw;},
 set yaw(value){yaw=Number(value)||0;},
 get pitch(){return pitch;},
 set pitch(value){pitch=Math.max(-.15,Math.min(1.15,Number(value)||0));},
 get vy(){return playerController?playerController.vy:vy;},
 set vy(value){if(playerController)playerController.vy=value;else vy=Number(value)||0;},
 get grounded(){return playerController?playerController.grounded:grounded;},
 set grounded(value){if(playerController)playerController.grounded=value;else grounded=Boolean(value);},
 get faceA(){return playerController?playerController.faceA:faceA;},
 set faceA(value){if(playerController)playerController.faceA=value;else faceA=Number(value)||0;},
 get keys(){return keys;},
 get started(){return started;},
 set started(value){started=Boolean(value);},
 get paused(){return paused;},
 set paused(value){paused=Boolean(value);},
 set termOpen(value){termOpen=Boolean(value);},
 get sens(){return sens;},
 set sens(value){sens=Number(value)||1;},
 get $(){return $;},
 get add(){return interactionSystem?(...args)=>interactionSystem.add(...args):add;},
 get addCol(){return addCol;},
 get building(){return building;},
 get sign(){return sign;},
 get signMesh(){return signMesh;},
 get glow(){return glow;},
 get plight(){return plight;},
 get closeTerm(){return closeTerm;},
 get lock(){return lock;},
 get pause(){return pause;},
 get resume(){return resume;},
 get startGame(){return startGame;},
 get cameraPosition(){return camPos;},
 get limbs(){return {legL,legR,armL,armR};},
 get playerState(){return {getVy:()=>vy,setVy:value=>{vy=Number(value)||0;},getGrounded:()=>grounded,setGrounded:value=>{grounded=Boolean(value);},getFaceAngle:()=>faceA,setFaceAngle:value=>{faceA=Number(value)||0;}};},
 get introT(){return introT;},
 set introT(value){introT=Number(value)||0;},
 setControllers(controllers={}){playerController=controllers.player||playerController;cameraController=controllers.camera||cameraController;interactionSystem=controllers.interactions||interactionSystem;},
 get playerController(){return playerController;},
 get cameraController(){return cameraController;},
 get interactionSystem(){return interactionSystem;},
 get setQ(){return setQ;},
 get isPaused(){return paused;},
 get termOpen(){return termOpen;},
 get isTermOpen(){return termOpen;},
 get objectiveElement(){return $('obj');},
 get colliders(){return colliders;},
 addInteraction(...args){return interactionSystem?interactionSystem.add(...args):add(...args);},
 removeInteraction(entry){const index=inter.indexOf(entry);if(index>=0)inter.splice(index,1);if(entry?.m){scene.remove(entry.m);entry.m.geometry?.dispose?.();entry.m.material?.dispose?.();}},
 addCollider(...args){return addCol(...args);},
 removeCollider(collider){const index=colliders.indexOf(collider);if(index>=0)colliders.splice(index,1);},
 toast(...args){return toast(...args);},
 beep(...args){return beep(...args);},
 get audioManager(){return audioManager;},
 objective(){return objective();},
 save(){return window.__save&&window.__save();},
 wrapObjective(decorator){const previous=objective;objective=function(){previous();decorator();};}
};
window.NEXUS_ENGINE_RUNTIME = { frame: loop };
window.NEXUS_RENDER_RUNTIME = { renderer, scene, camera: cam, resize };
window.NEXUS_AUDIO_RUNTIME = audioManager;
