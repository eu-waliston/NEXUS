// NEXUS v6.4 — adaptador de compatibilidade, carregado em ordem por src/core/legacy-loader.js.
/* ===== v1.0: fases 04–07 ===== */
let introT=0,flash=0,mg,infoMode=null;const F={npc:0,chip:false,sky:false,tree:false};
const mc=$('mapc').getContext('2d');
function openInfo(m){if(termOpen&&!infoMode)return;infoMode=m;termOpen=true;document.exitPointerLock&&document.exitPointerLock();$('info').classList.remove('hide');$('mapc').style.display=m==='map'?'block':'none';$('ititle').textContent=m==='map'?'MAPA // CENTRAL DISTRICT':'DESCOBERTAS';
 $('ilist').innerHTML=m==='map'?'<span style="opacity:.6">Ciano: você · amarelo: interativos</span>':[[S.term,'Terminal NX-01 acessado'],[S.card,'Cartão de acesso obtido'],[S.door,'Porta do Setor Corporativo aberta'],[S.done,'Núcleo NEXUS sincronizado'],[F.npc>0,'Conversou com Kira'],[F.chip,'Chip de memória recebido'],[F.sky,'Sky District avistado'],[F.tree,'Central de Dados acessada'],[F.deliv,'Ramen entregue ao guarda'],[F.metro,'Estação Underground visitada'],[S.ramen>0,'Ramen sintético ×'+S.ramen],[F.sub,'Submundo de NEXUS visitado'],[F.nm,'Neon Market explorado'],[F.indv,'Zona Industrial visitada'],[F.ind,'Pressão industrial restabelecida'],[F.sky2,'Torre Sky visitada'],[true,'Créditos: '+(S.cr===undefined?40:S.cr)+(Object.keys(S.inv||{}).length?' · Itens: '+Object.entries(S.inv).map(e=>e[0]+' ×'+e[1]).join(', '):'')]].map(([a,t])=>(a?'✔ ':'· ')+t).join('<br>');}
$('iclose').onclick=()=>{closeTerm();lock();};
// Teclas de inventário/mapa são registradas pelo InputManager ES Module.
function drawMap(){const s=1.25,X=x=>(x+120)*s,Z=z=>(z+120)*s;mc.fillStyle='#05070D';mc.fillRect(0,0,300,300);mc.fillStyle='#1b2540';colliders.forEach(c=>{if(c.h>20)mc.fillRect(X(c.x0),Z(c.z0),(c.x1-c.x0)*s,(c.z1-c.z0)*s);});
 mc.fillStyle='#FCEE0A';inter.forEach(i=>{if(i.active.call(i))mc.fillRect(X(i.p.x)-2,Z(i.p.z)-2,4,4);});const p=player.position;mc.save();mc.translate(X(p.x),Z(p.z));mc.rotate(Math.PI-faceA);mc.fillStyle='#00E5FF';mc.beginPath();mc.moveTo(0,-7);mc.lineTo(5,5);mc.lineTo(-5,5);mc.fill();mc.restore();}
// NPC Kira (Neon Market)
const npc=new THREE.Group();npc.add(part(new THREE.CylinderGeometry(.3,.35,1.5,10),jack,0,.75,0),part(new THREE.SphereGeometry(.28,12,10),dark,0,1.75,0),part(new THREE.BoxGeometry(.4,.1,.05),new THREE.MeshBasicMaterial({color:0xFF00A8}),0,1.78,.24));
npc.position.set(-22,0,-12);scene.add(npc);addCol(-22,-12,.8,.8,2);plight(0xFF00A8,.6,-22,3,-12,10);
const kira=['Kira: Você não é daqui. Ninguém anda a pé na chuva por prazer.','Kira: O núcleo do Setor Corporativo só responde a quem tem o cartão. Procure uma caixa a oeste.','Kira: Pegue este chip. E suba o elevador do distrito: a vista compensa.','Kira: Boa sorte, viajante.'];
add(-22,-12,2.6,'Falar com Kira',()=>{toast(kira[Math.min(F.npc,3)]);F.npc++;if(F.npc===3){F.chip=true;beep(900,.2);}else beep(440,.08,'triangle',.1);},0,()=>true,2.6);
// Elevador e Sky District
const pad=new THREE.Mesh(new THREE.CylinderGeometry(1.6,1.6,.1,24),new THREE.MeshBasicMaterial({color:0x00E5FF}));pad.position.set(-20,.05,22);scene.add(pad);glow(-20,22,0x00E5FF,10);
const beam=new THREE.Mesh(new THREE.CylinderGeometry(1.4,1.4,14,20,1,true),new THREE.MeshBasicMaterial({color:0x00E5FF,transparent:true,opacity:.12,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,depthWrite:false}));beam.position.set(-20,7,22);scene.add(beam);
const deck=new THREE.Mesh(new THREE.BoxGeometry(10,.4,10),new THREE.MeshStandardMaterial({color:0x111827,emissive:0xFF00A8,emissiveIntensity:.18,metalness:.6,roughness:.4}));deck.position.set(-20,14.2,22);scene.add(deck);plight(0xFF00A8,.8,-20,16,22,18);
add(-20,22,2.4,'Subir ao Sky District',()=>{player.position.set(-20,14.4,24);window.NEXUS_RUNTIME.core.vy=0;beep(300,.5,'sawtooth',.1);toast('Sky District');},0,()=>player.position.y<5,1.8);
add(-20,22,2.4,'Descer à praça',()=>{player.position.set(-20,0,18);window.NEXUS_RUNTIME.core.vy=0;beep(300,.4,'sawtooth',.1);},0,()=>player.position.y>10,16.2);
// Áudio espacial e trilha são administrados por systems/audio/audio-manager.js.
let charTick=null,charG=null,npcInit=null,npcTick=null,liveTick=null;function extra(T,dt){const p=player.position;if(charTick)charTick(dt);if(npcTick)npcTick(dt);if(liveTick)liveTick(T,dt);if(window.__metroEntranceTick)window.__metroEntranceTick(dt,p);
 if(window.NEXUS_RUNTIME.core.vy<=0&&p.x>-25&&p.x<-15&&p.z>17&&p.z<27&&p.y<14.4&&p.y>13.4){p.y=14.4;window.NEXUS_RUNTIME.core.vy=0;window.NEXUS_RUNTIME.core.grounded=true;}
 if(p.y>13)F.sky=true;
 npc.lookAt(p.x,0,p.z);beam.material.opacity=.1+Math.sin(T*3)*.03;
 if(Math.random()<dt*.04*(window.__storm||1)){flash=1;setTimeout(()=>beep(55,1.4,'sawtooth',.2),600+Math.random()*900);}
 flash=Math.max(0,flash-dt*3);moon.intensity=(window.__moon||.35)+flash*(1.5+Math.random());
 window.NEXUS_AUDIO_MANAGER?.updateListener?.(cam);
 if(infoMode==='map')drawMap();}

// API mínimo para QuestSystem e NPCManager.
window.NEXUS_RUNTIME = window.NEXUS_RUNTIME || {};
window.NEXUS_RUNTIME.story = {
 get flags(){return F;},
 get infoMode(){return infoMode;},
 get openInfo(){return openInfo;},
 closeInfo(){closeTerm();},
 get introT(){return introT;},
 set introT(value){introT=Number(value)||0;},
 get F(){return F;},
 get npc(){return npc;},
 get charG(){return charG;},
 get npcInit(){return npcInit;},
 set npcInit(callback){npcInit=callback;},
 get npcTick(){return npcTick;},
 set npcTick(callback){npcTick=callback;},
 get liveTick(){return liveTick;},
 set liveTick(callback){liveTick=callback;},
};
