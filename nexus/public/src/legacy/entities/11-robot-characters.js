// NEXUS v6.3 — adaptador de compatibilidade, carregado em ordem por src/core/legacy-loader.js.
/* ===== Quaternius (CC0): Cyberpunk Game Kit + Sci-Fi Essentials ===== */
(function(){if(!THREE.GLTFLoader||typeof KB==='undefined')return;
 const ld=new THREE.GLTFLoader(),H=Math.PI/2;
 const get=(n,cb)=>ld.parse(KB[n],'',cb,e=>console.warn('GLTF falhou',n,e));
 function put(g,x,y,z,s,ry,col){const o=THREE.SkeletonUtils?g.scene:g.scene.clone(true);o.scale.setScalar(s);o.position.set(x,y,z);o.rotation.y=ry;scene.add(o);
  if(col){o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o);addCol((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2,b.max.x-b.min.x,b.max.z-b.min.z,b.max.y);}return o;}
 const many=(n,list,col)=>get(n,g=>{list.forEach(([x,y,z,s,ry,gl])=>{put({scene:g.scene.clone(true)},x,y,z,s,ry,col);if(gl)glow(x,z,gl===1?0x00E5FF:0xFF00A8,9);});});
 many('Light_Street_1',[[-15,0,-1,1.5,H,1],[15,0,3,1.5,-H,2]]);
 many('Light_Street_2',[[-4.5,0,-18,1.5,0,2],[-30,0,36,1.5,0,1]]);
 many('Sign_1',[[-27.7,9,22,5,H],[-27.7,12,-26,5,H]]);
 many('Sign_4',[[28.8,7,-14,5,-H],[28.8,7,14,5,-H]]);
 many('AC',[[28.6,3,2,2.5,-H]]);
 many('Prop_Barrel1',[[-17,0,-16,1.6,0],[-15.5,0,-17.5,1.6,1],[21,0,-19,1.6,2]],true);
 many('Prop_Locker',[[26.5,0,-30,1.2,Math.PI]],true);
 get('Computer_Large',g=>{put(g,7,0,18.6,.75,0,false);term.visible=false;scr.visible=false;});
 get('Lootbox',g=>{put(g,-18,0,-5.5,1.4,0,false);kbox.visible=false;});
 get('Enemy_Flying',g=>{drone.children.forEach(c=>c.visible=false);const o=g.scene;o.scale.setScalar(1.1);o.position.y=-.2;drone.add(o);});
 // Personagem: aceita um GLB personalizado em public/models/player-character.glb.
 // O arquivo do usuário não veio no pacote v4.5; na ausência dele, usa o robô Quaternius embarcado.
 const mountPlayerCharacter=g=>{charG=g;if(npcInit)npcInit();const m=g.scene;const b=new THREE.Box3().setFromObject(m),sy=b.max.y-b.min.y||1;m.scale.setScalar(1.8/sy);m.position.y=-b.min.y*1.8/sy;
  player.children.forEach(c=>c.visible=false);player.add(m);
  const mx=new THREE.AnimationMixer(m),A={},clips=g.animations||[];
  const findClip=names=>clips.find(a=>names.includes(a.name))||clips.find(a=>names.some(n=>a.name.toLowerCase()===n.toLowerCase()));
  const aliases={Idle_Neutral:['Idle_Neutral','Idle','idle','Stand','Standing'],Walk:['Walk','Walking','walk','Move'],Run:['Run','Running','run','Sprint'],Interact:['Interact','Use','Wave','Greet']};
  const U=window.NEXUS_CHARACTER_UTILS;Object.entries(aliases).forEach(([key,names])=>{const clip=(U&&U.resolveClip(clips,key))||findClip(names);if(clip)A[key]=mx.clipAction(clip);});
  const st={cur:null,prevE:0,once:0};
  const play=(n,loop=true)=>{const a=A[n]||A.Idle_Neutral;if(!a||st.cur===a)return;a.reset().setLoop(loop?THREE.LoopRepeat:THREE.LoopOnce,Infinity);a.clampWhenFinished=true;a.fadeIn(.2).play();if(st.cur)st.cur.fadeOut(.2);st.cur=a;};
  play('Idle_Neutral');
  charTick=dt=>{if(paused||termOpen){return;}const mv=keys.KeyW||keys.KeyA||keys.KeyS||keys.KeyD,run=keys.ShiftLeft||keys.ShiftRight;
   if(keys.KeyE&&!st.prevE&&focus&&A.Interact){st.once=.9;play('Interact',false);}st.prevE=keys.KeyE;
   if(st.once>0){st.once-=dt;}else play(mv?(run?'Run':'Walk'):'Idle_Neutral');
   mx.update(dt);};};
 const useEmbeddedRobot=()=>get('Character',mountPlayerCharacter);
 // O modelo personalizado é opcional. Verifique sua existência antes do GET para evitar
 // 404 no console quando o usuário ainda não colocou public/models/player-character.glb.
 const useCustomOrEmbedded=()=>{
  if(!THREE.GLTFLoader||typeof fetch!=='function'){useEmbeddedRobot();return;}
  fetch('models/player-character.glb',{method:'HEAD',cache:'no-store'})
   .then(response=>{
    if(!response.ok){console.info('[NEXUS] Modelo personalizado ausente; usando o robô Quaternius incorporado.');useEmbeddedRobot();return;}
    const customLoader=new THREE.GLTFLoader();
    customLoader.load('models/player-character.glb',g=>{
     const names=(g.animations||[]).map(a=>a.name.toLowerCase()),U=window.NEXUS_CHARACTER_UTILS;
     const hasIdle=U?!!U.resolveClip(g.animations,'Idle_Neutral'):names.some(n=>['idle_neutral','idle','stand','standing'].includes(n));
     const hasWalk=U?!!U.resolveClip(g.animations,'Walk'):names.some(n=>['walk','walking','move'].includes(n));
     if(!hasIdle||!hasWalk){console.warn('[NEXUS] GLB personalizado sem Idle/Walk compatíveis; usando robô padrão.');useEmbeddedRobot();return;}
     mountPlayerCharacter(g);
    },undefined,error=>{console.warn('[NEXUS] Falha no GLB personalizado; usando robô padrão.',error);useEmbeddedRobot();});
   })
   .catch(()=>useEmbeddedRobot());
 };
 useCustomOrEmbedded();
})();
