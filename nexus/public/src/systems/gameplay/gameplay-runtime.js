import { createNeonReflectionTexture } from './neon-reflection.js';

/** GameplayRuntime: persistência da campanha, clima, mercado e metrô sem callbacks globais. */
export function createGameplayRuntime(context) {
  if (!context?.core || !context?.storage) throw new TypeError('GameplayRuntime requer core e storage.');
  const { core, storage, inputManager, windowRef, documentRef } = context;
  if (!windowRef || !documentRef) throw new TypeError('GameplayRuntime requer windowRef e documentRef injetados.');
  const document = documentRef;
  const THREE = context.THREE;
  const KC = context.assets?.KC || {};
  const { scene, cam, player, S, C, F, add, addCol, beep, toast, objective, closeTerm, lock, signMesh, glow, glowTex, occ, colliders, interactions, rain, ground, door, doorCollider: doorCol, keycardMarker: kmark, terminal: term, terminalScreen: scr, renderer } = core;
  const $ = core.$;
  const rendererService = context.rendererService;
  const audioManager = context.audioManager;
  const environment = core.environment;
  const inputManagerRef = inputManager;
  const input = inputManagerRef;
  const setQ = core.setQ;
  const resize = core.resize;
  const saveState = { resettingCampaign: false };
  let disposed = false;
  let reflectionTexture = null;
  let reflectionTimer = null;

 const H=Math.PI/2,CY=0x00E5FF,MG=0xFF00A8,YE=0xFCEE0A;
 // bloom
 if(THREE.EffectComposer&&THREE.UnrealBloomPass&&THREE.GammaCorrectionShader){const c=new THREE.EffectComposer(renderer);c.addPass(new THREE.RenderPass(scene,cam));
  c.addPass(new THREE.UnrealBloomPass(new THREE.Vector2(windowRef.innerWidth,windowRef.innerHeight),.7,.6,.55));c.addPass(new THREE.ShaderPass(THREE.GammaCorrectionShader));core.setRendererComposer(c,core.q>=1);resize();}
 // Reflexos neon estáticos: evita seis renderizações extras da cidade em um único frame.
 reflectionTimer = windowRef.setTimeout(() => {
  if (disposed) return;
  try {
   reflectionTexture = createNeonReflectionTexture({ THREE, documentRef });
   if (!reflectionTexture) return;
   let reflectedMaterials = 0;
   scene.traverse(object => {
    if (!object.isMesh || !object.material) return;
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    for (const material of materials) {
     if (!material?.isMeshStandardMaterial) continue;
     const wet = Boolean(material.userData?.wet);
     const asphalt = material.color?.getHex?.() === 0x06080f;
     if (!wet && !asphalt) continue;
     if (asphalt) material.color.setHex(0x222b44);
     material.envMap = reflectionTexture;
     material.envMapIntensity = wet ? 0.72 : 0.48;
     material.needsUpdate = true;
     reflectedMaterials += 1;
    }
   });
   console.info(`[NEXUS] Reflexos neon estáticos aplicados em ${reflectedMaterials} materiais.`);
  } catch (error) {
   reflectionTexture?.dispose?.();
   reflectionTexture = null;
   console.warn('[NEXUS] Reflexos neon opcionais indisponíveis:', error);
  }
 }, 6000);
 // hora e clima
 const TD=[[0x05070D,0x070b16,.017,.35,.55],[0x2a1030,0x4a2040,.014,.8,1],[0x0b1f2e,0x14384a,.016,.7,.9]],hemi=scene.children.find(o=>o.isHemisphereLight);
 function env(){const t=TD[+$('tsel').value]||TD[0],w=+$('wsel').value;scene.background=new THREE.Color(t[0]);scene.fog.color.setHex(t[1]);scene.fog.density=t[2]+(w===2?.02:w===1?.004:w===3?-.003:0);
  environment.moonIntensity=t[3];if(hemi)hemi.intensity=t[4];environment.rain=w<2;rain.material.opacity=w===1?.55:.35;environment.stormMultiplier=w===1?8:1;save();}
 $('tsel').onchange=$('wsel').onchange=env;
 // save/load
 let bind={};
 const safeRead=(key)=>storage.read(key);
 const savedSettings=safeRead('nexus-settings');
 if(savedSettings){bind=savedSettings.bind||{};core.sens=Number(savedSettings.sens??1);$('tsel').value=String(savedSettings.time??0);$('wsel').value=String(savedSettings.weather??0);$('sens').value=String(savedSettings.sens??1);$('vol').value=String(savedSettings.vol??.65);$('mvol').value=String(savedSettings.music??.25);const savedQuality=Number(savedSettings.quality??core.q);setQ(Math.min(Number.isFinite(savedQuality)?savedQuality:core.q,core.autoQuality??core.q));}
 function saveSettings(){storage.write('nexus-settings',{bind,time:$('tsel').value,weather:$('wsel').value,sens:core.sens,vol:$('vol').value,music:$('mvol').value,quality:core.q});}
 let resettingCampaign=false;
 function save(){if(saveState.resettingCampaign){saveSettings();return;}storage.write('nexus-save',{version:6,S,F,p:[player.position.x,player.position.y,player.position.z],updatedAt:Date.now()});saveSettings();}
 try{const d=safeRead('nexus-save');if(d){Object.assign(S,d.S||{});Object.assign(F,d.F||{});if(!savedSettings)bind=d.b||{};if(!savedSettings){$('tsel').value=String(d.t||0);$('wsel').value=String(d.w||0);}
  if(S.door)doorCol.off=true;if(S.card)kmark.visible=false;
  if(Array.isArray(d.p)){if(d.p.length>=3)player.position.set(+d.p[0]||0,+d.p[1]||0,+d.p[2]||0);else if(d.p.length===2)player.position.set(+d.p[0]||0,0,+d.p[1]||0);}
 }}catch(e){console.warn('[NEXUS] save antigo inválido; nova campanha será iniciada.',e);}
 $('newg').onclick=()=>{saveSettings();saveState.resettingCampaign=true;storage.removeMany(['nexus-save','nexus-campaign','nexus-quests','nexus-inventory','nexus-achievements','nexus-world-events']);windowRef.location.reload();};
 windowRef.addEventListener('pagehide',save);core.setSaveHandler(save);
 // Remapeamento de teclas é administrado pelo InputManager ES Module.
 const NAMES={KeyW:'Frente',KeyS:'Trás',KeyA:'Esquerda',KeyD:'Direita',Space:'Pular',ShiftLeft:'Correr',KeyE:'Interagir'};
 inputManager?.setBindings(bind,{labels:NAMES,container:$('keys'),onChange:save});
 // missões
 const extraObjectives=()=>['Árvore de Dados','Sky District','ramen ao guarda','Estação Underground','Submundo','Neon Market','Zona Industrial','Torre Sky'].filter((x,i)=>![F.tree,F.sky,F.deliv,F.metro,F.sub,F.nm,F.indv,F.sky2][i]).join(', ')||'tudo concluído!';
 add(10,-30.1,2.6,'Entregar ramen ao guarda',()=>{S.ramen--;S.cr=(S.cr||0)+20;F.deliv=true;beep(760,.2);toast('Guarda: “Quentinho. Pode passar, viajante.”');objective();save();},0,()=>S.ramen>0&&!F.deliv,2.6);
 // Neon Market
 const stM=new THREE.MeshStandardMaterial({color:0x151d30,roughness:.6,metalness:.4}),lan=[MG,CY,YE],stN=['Comprar no balcão','Comprar cyberware','Comprar dados e amuletos'];
 const neonCanopyVendors=[
  {n:'Mika-3',x:-23,z:-31.4,ry:0,g:[['Ramen sintético',6,'ramen'],['Néon-cola',3,'i']],l:['O caldo é sintético. O vício é natural.','A barraca fecha quando a cidade apagar.']},
  {n:'R-0N',x:-19,z:-31.4,ry:0,g:[['Chip neural',26,'i'],['Bateria compacta',11,'i'],['Kit de reparo',15,'i']],l:['Peças revisadas. Memórias, nem tanto.','Upgrade barato, consequência premium.']},
  {n:'Yuki-7',x:-15,z:-31.4,ry:0,g:[['Amuleto holográfico',12,'i'],['Mapa de rotas',10,'i'],['Fragmento de dados',18,'i']],l:['Dados frescos, colhidos da Árvore esta manhã.','Toda rota leva a algum segredo.']}
 ];
 const stA=neonCanopyVendors.map(v=>()=>{if(context.openShop)context.openShop(v);else toast(v.n+': balcão em manutenção.');});
 [-23,-19,-15].forEach((x,i)=>{const z=-30,t=new THREE.Mesh(new THREE.BoxGeometry(3,1,1.4),stM);t.position.set(x,.5,z);scene.add(t);addCol(x,z,3,1.4,1);
  const cn=new THREE.Mesh(new THREE.BoxGeometry(3.6,.15,2.2),new THREE.MeshBasicMaterial({color:lan[i]}));cn.position.set(x,2.7,z-.2);cn.rotation.x=.12;scene.add(cn);
  [[-1.7,-.9],[1.7,-.9],[-1.7,.9],[1.7,.9]].forEach(([a,b])=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.05,.05,2.7,6),stM);p.position.set(x+a,1.35,z+b);scene.add(p);});
  for(let k=0;k<5;k++){const l=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),new THREE.MeshBasicMaterial({color:lan[(i+k)%3]}));l.position.set(x-1.4+k*.7,2.35,z+1);scene.add(l);}
  // Food packs and compact cyberware boxes are placed on the counter, not suspended above it.
  for(let k=0;k<3;k++){const goods=new THREE.Mesh(k===1?new THREE.CylinderGeometry(.16,.16,.3,8):new THREE.BoxGeometry(.38,.28,.3),new THREE.MeshStandardMaterial({color:lan[(i+k)%3],metalness:.45,roughness:.42}));goods.position.set(x-.8+k*.8,1.16,z-.05);scene.add(goods);}
  glow(x,z+1.5,lan[i],8);add(x,z+1.4,2.2,stN[i],stA[i],0,()=>true,2.4);});
 signMesh('NEON MARKET',C.mg,7,1.6,-19,5,-28.9,0);
 // metrô: entrada
 const em=new THREE.MeshStandardMaterial({color:0x111827,roughness:.5,metalness:.5});
 [-2,2].forEach(a=>{const p=new THREE.Mesh(new THREE.BoxGeometry(.5,3.4,.5),em);p.position.set(32+a,1.7,40);scene.add(p);addCol(32+a,40,.5,.5,3.4);});
 const lt=new THREE.Mesh(new THREE.BoxGeometry(4.8,.5,.6),new THREE.MeshBasicMaterial({color:CY}));lt.position.set(32,3.6,40);scene.add(lt);
 const dn=new THREE.Mesh(new THREE.PlaneGeometry(3.4,3.6),new THREE.MeshBasicMaterial({color:0x000000}));dn.rotation.x=-H;dn.position.set(32,.05,41.8);scene.add(dn);
 // Porta deslizante física no acesso antigo da Estação Central (a moldura decorativa anterior não bloqueava o jogador).
 const metroGlass=new THREE.MeshStandardMaterial({color:0x123b52,emissive:0x00bcd4,emissiveIntensity:.12,transparent:true,opacity:.68,metalness:.62,roughness:.18,side:THREE.DoubleSide});
 const metroDoorL=new THREE.Mesh(new THREE.BoxGeometry(1.9,2.7,.12),metroGlass.clone()),metroDoorR=new THREE.Mesh(new THREE.BoxGeometry(1.9,2.7,.12),metroGlass.clone());
 metroDoorL.position.set(31.05,1.35,40);metroDoorR.position.set(32.95,1.35,40);scene.add(metroDoorL,metroDoorR);
 [-1,1].forEach((side)=>{const edge=new THREE.Mesh(new THREE.BoxGeometry(.055,2.7,.14),new THREE.MeshBasicMaterial({color:CY}));edge.position.set(side<0?30.1:33.9,1.35,39.96);scene.add(edge);});
 const metroGate=addCol(32,40,3.9,.2,2.75),metroDoorLC=addCol(31.05,40,1.95,.2,2.75),metroDoorRC=addCol(32.95,40,1.95,.2,2.75);let metroDoorOpen=0;
 const updateMetroEntrance=(dt,p)=>{const dist=Math.hypot(p.x-32,p.z-40),target=p.y<3&&dist<7.4?1:0;metroDoorOpen+=(target-metroDoorOpen)*Math.min(1,dt*6.5);const slide=1.72*metroDoorOpen,lx=31.05-slide,rx=32.95+slide;
  metroDoorL.position.x=lx;metroDoorR.position.x=rx;
  metroDoorLC.x0=lx-.95;metroDoorLC.x1=lx+.95;metroDoorRC.x0=rx-.95;metroDoorRC.x1=rx+.95;
  const opened=metroDoorOpen>.88;metroGate.off=opened;metroDoorLC.off=opened;metroDoorRC.off=opened;
 };
 signMesh('METRÔ',C.cy,4.6,1.2,32,4.7,40.1,0);glow(32,41,CY,10);
 add(32,41.8,3,'Descer ao metrô',()=>{player.position.set(200,0,-1);core.vy=0;core.yaw=Math.PI;F.metro=true;beep(250,.5,'sawtooth',.1);toast('Underground: Estação Central');objective();save();},0,()=>player.position.x<100,2.4);
 add(184,-4.5,2.6,'Subir à superfície',()=>{player.position.set(32,0,37);core.vy=0;core.yaw=0;beep(350,.4,'sawtooth',.1);},0,()=>player.position.x>100,2.4);
 // Underground: estação
 const SX=200,mt=(c,r=.5,m=.5)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m}),wm=mt(0x111827);
 const bx=(w,h,d,x,y,z,m,o)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);k.position.set(x,y,z);scene.add(k);if(o)occ.push(k);return k;};
 bx(44,.2,16.4,SX,-.1,0,mt(0x0c1220,.3,.5));bx(160,.2,3.4,SX,-.1,4.6,mt(0x05070d,.8,.2));bx(44,.2,16.4,SX,6.1,0,mt(0x0a0f1a),1);
 bx(44,6,.6,SX,3,-8.3,wm,1);bx(44,6,.6,SX,3,8.3,wm,1);addCol(SX,-8.3,44,.6,6);addCol(SX,8.3,44,.6,6);addCol(SX,3.1,44,.3,1.2);
 [-1,1].forEach(s=>{const x=SX+s*22;bx(.6,6,11,x,3,-2.5,wm,1);bx(.6,6,1.8,x,3,7.1,wm,1);bx(.6,2.4,3.2,x,4.8,4.6,wm,1);addCol(x,-2.5,.6,11,6);addCol(x,7.1,.6,1.8,6);});
 [-12,0,12].forEach(x=>bx(10,.1,.3,SX+x,5.95,-3,new THREE.MeshBasicMaterial({color:CY})));bx(40,.02,.25,SX,.02,2.5,new THREE.MeshBasicMaterial({color:YE}));
 [-8,6].forEach(x=>{bx(3,.5,.8,SX+x,.25,-5.5,wm);addCol(SX+x,-5.5,3,.8,.5);});
 signMesh('ESTAÇÃO CENTRAL',C.cy,10,2,SX,4.2,-7.95,0);signMesh('SAÍDA ↑',C.ye,3,1,184,3,-7.95,0);glow(SX,-3,CY,30);
 const trn=new THREE.Group();const tb1=new THREE.Mesh(new THREE.BoxGeometry(18,3.2,2.6),mt(0x1b2540,.3,.7));tb1.position.y=1.8;
 const tw=new THREE.Mesh(new THREE.BoxGeometry(16,.7,2.7),new THREE.MeshBasicMaterial({color:0x7ee9ff}));tw.position.y=2.5;const ts=new THREE.Mesh(new THREE.BoxGeometry(18.1,.15,2.7),new THREE.MeshBasicMaterial({color:MG}));ts.position.y=1.2;
 trn.add(tb1,tw,ts);trn.position.set(140,0,4.6);scene.add(trn);
 if(context.assetRegistry){
  let cancelled=false;
  context.assetRegistry.loadEmbedded('KC','Column_Simple',{clone:true}).then(g=>{if(cancelled)return;for(let i=0;i<6;i++){const o=g.scene.clone(true);o.scale.setScalar(1.05);o.position.set(SX-17+i*6.8,0,1.2);scene.add(o);addCol(SX-17+i*6.8,1.2,.9,.9,5);}}).catch(error=>console.warn('[NEXUS] Colunas Kenney opcionais indisponíveis:',error));
  context.assetRegistry.loadEmbedded('KC','WallAstra_Straight_Window',{clone:true}).then(g=>{if(cancelled)return;for(let i=0;i<7;i++){const o=g.scene.clone(true);o.scale.setScalar(1.6);o.rotation.y=H;o.position.set(SX-19.2+i*6.4,0,-7.9);scene.add(o);}}).catch(error=>console.warn('[NEXUS] Paredes Kenney opcionais indisponíveis:',error));

 }
 // minimapa e perfil
 const mc2=$('mini').getContext('2d');
 function mini(){const p=player.position;mc2.clearRect(0,0,150,150);if(p.x>100){mc2.fillStyle='#7ee9ff';mc2.font='11px monospace';mc2.fillText(p.x>300?'SUBMUNDO':'UNDERGROUND',36,78);return;}
  const s=2.1,c=Math.cos(core.yaw),sn=Math.sin(core.yaw),X=(x,z)=>{const dx=x-p.x,dz=z-p.z;return[75+(dx*c-dz*sn)*s,75+(dx*sn+dz*c)*s];};
  mc2.fillStyle='#1b2540';colliders.forEach(k=>{if(k.x0>100||(k.x1-k.x0<5&&k.z1-k.z0<5))return;const q=[X(k.x0,k.z0),X(k.x1,k.z0),X(k.x1,k.z1),X(k.x0,k.z1)];mc2.beginPath();q.forEach((v,i)=>i?mc2.lineTo(v[0],v[1]):mc2.moveTo(v[0],v[1]));mc2.fill();});
  const tr=X(0,0);mc2.strokeStyle='#00E5FF';mc2.beginPath();mc2.arc(tr[0],tr[1],8*s,0,6.3);mc2.stroke();
  mc2.fillStyle='#FCEE0A';if(Array.isArray(interactions))interactions.forEach(entry=>{if(typeof entry?.active!=='function'||!entry.active.call(entry)||!entry.p)return;const v=X(entry.p.x,entry.p.z);mc2.fillRect(v[0]-2,v[1]-2,4,4);});
  mc2.fillStyle='#00E5FF';mc2.beginPath();mc2.moveTo(75,68);mc2.lineTo(80,80);mc2.lineTo(70,80);mc2.fill();}
 const prof=document.createElement('div');prof.style.cssText='position:fixed;left:16px;top:110px;z-index:3;opacity:.8;font-size:11px;display:none;white-space:pre;pointer-events:none';$('hud').appendChild(prof);let pf=false,pn=0,st=0,mn=0;
 const onDebugKey = event => { if(event.code==='F3'){event.preventDefault();pf=!pf;prof.style.display=pf?'block':'none';} };
 windowRef.addEventListener('keydown',onDebugKey);
 const update=(T,dt)=>{updateMetroEntrance(dt,player.position);door.position.y+=((S.door?9.8:3.25)-door.position.y)*Math.min(1,dt*3);rain.visible=environment.rain!==false&&player.position.x<100;
  const tp=T%24;trn.position.x=tp<8?140+60*(1-Math.pow(1-tp/8,2)):tp<16?200:200+80*Math.pow((tp-16)/8,2);tw.material.color.setHex(tp>=8&&tp<16?0xFCEE0A:0x7ee9ff);
  mn+=dt;if(mn>.08){mn=0;mini();}st+=dt;if(st>5){st=0;save();objective();}
  pn+=dt;if(pn>.5){pn=0;if(pf){const i=renderer.info;prof.textContent='calls '+i.render.calls+' · tris '+i.render.triangles+'\ngeom '+i.memory.geometries+' · tex '+i.memory.textures+'\nbloom '+(core.bloomEnabled?'on':'off');}}};
  core.setExtraObjectivesProvider(extraObjectives);
  core.registerUpdate(update);
  inputManagerRef?.setBindings(bind,{labels:NAMES,container:$('keys'),onChange:save});
  return { save, saveSettings, vendors: neonCanopyVendors, update, applyEnvironment: env, dispose() { if(disposed)return false;disposed=true;if(reflectionTimer!==null)windowRef.clearTimeout(reflectionTimer);reflectionTexture?.dispose?.();reflectionTexture=null;windowRef.removeEventListener('pagehide', save);windowRef.removeEventListener('keydown', onDebugKey);return true; } };
}
