import { beginDistrictScope } from '../district-scope.js';

/** Base geometry and ambient systems for the Submundo. Streamed only near the district. */
export function build(context) {
  if (!context) throw new TypeError('build(context) exige o contexto do NEXUS.');
  const { $, C, F, KX, S, THREE, add, addCol, beep, closeTerm, glow, glowTex, lock, objective, occ, player, scene, signMesh, toast } = context;
  const scope = beginDistrictScope(context, 'underworld-foundation');
  const timers = new Set();
  let boostActive = false;
  const schedule = (callback, delay) => {
    const timer = context.setTimeoutRef(() => { timers.delete(timer); callback(); }, delay);
    timers.add(timer);
    return timer;
  };
  const spawnNPC = (index, animation, x, z, rotation = 0) => {
    const npc = context.robots.createNPC(index, animation, x, z, rotation);
    context.addNPC(npc);
    scope.registerDispose(() => { context.removeNPC(npc); npc.dispose?.(); });
    return npc;
  };
  try {
    const H = Math.PI / 2, CY = 0x00E5FF, MG = 0xFF00A8, YE = 0xFCEE0A, OR = 0xFF7A1A;
    const rnd = (a, b) => a + Math.random() * (b - a), IM = {};
    const T = (key, rx, ry, srgb = true) => {
      const ImageCtor = context.ImageCtor || Image;
      const image = IM[key] || (IM[key] = new ImageCtor());
      if (!image.src) image.src = KX[key];
      const texture = new THREE.Texture(image);
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      if (srgb) texture.encoding = THREE.sRGBEncoding;
      texture.anisotropy = 4;
      texture.repeat.set(rx, ry);
      if (image.complete && image.naturalWidth) texture.needsUpdate = true;
      else image.addEventListener('load', () => { texture.needsUpdate = true; }, { once: true });
      return texture;
    };
    const bas = color => new THREE.MeshBasicMaterial({ color });
    const std = (color, roughness = .7, metalness = .3) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
    const box = (w, h, d, x, y, z, material, collidable = false) => {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
      mesh.position.set(x, y, z);
      scene.add(mesh);
      if (collidable) occ.push(mesh);
      return mesh;
    };
    const save = () => context.save?.();
    if (S.cr === undefined) S.cr = 40;
    S.inv = S.inv || {};
     // ---------- Submundo
     const CX=400,tin=(()=>{const c=context.document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#6b4a36';g.fillRect(0,0,64,64);for(let x=0;x<64;x+=8){g.fillStyle=x%16?'#5a3d2c':'#7a5640';g.fillRect(x,0,5,64);}
      for(let i=0;i<40;i++){g.fillStyle='rgba(40,20,10,.5)';g.fillRect(Math.random()*64,Math.random()*64,3,6);}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t;})();
     const tm=c=>{const t=tin.clone();t.needsUpdate=true;t.repeat.set(2,1.5);return new THREE.MeshStandardMaterial({map:t,color:c,roughness:.8,metalness:.5});};
     const fm=new THREE.MeshStandardMaterial({map:T('gra',24,24),color:0x555a66,roughness:.9,metalness:.1}),wm=new THREE.MeshStandardMaterial({map:T('gra',16,4),color:0x3a3f4a,roughness:.9});
     box(140,.4,140,CX,-.2,0,fm);box(140,.6,140,CX,18.3,0,std(0x0a0d14,.9,.2),1);
     [[CX,-71,140,2],[CX,71,140,2],[CX-71,0,2,140],[CX+71,0,2,140]].forEach(([x,z,w,d])=>{box(w,18,d,x,9,z,wm,1);addCol(x,z,w,d,18);});
     const flames=[],sflick=[];
     const sg=(t,c,w,h,x,y,z,ry)=>{const m=signMesh(t,c,w,h,x,y,z,ry);m.material.transparent=true;sflick.push(m);return m;};
     sg('ESTAÇÃO ↑',C.ye,5,1.2,CX,4,49.8,Math.PI);
     // pilares, tubulações, cabos
     [[-30,-24],[30,-24],[-30,24],[30,24],[-30,0],[30,0],[0,-40],[0,30]].forEach(([x,z])=>{box(1.6,18,1.6,CX+x,9,z,wm,1);addCol(CX+x,z,1.6,1.6,18);});
     for(let i=0;i<9;i++){const p=new THREE.Mesh(new THREE.CylinderGeometry(.35+rnd(0,.3),.35,98,8),std(0x3a2a22,.6,.6));p.rotation.z=H;p.position.set(CX,14+rnd(0,3.2),-44+i*11);scene.add(p);}
     for(let i=0;i<16;i++){const x0=CX+rnd(-46,46),z0=rnd(-46,46),pts=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x0,17.8,z0),new THREE.Vector3(x0+rnd(-6,6),rnd(9,13),z0+rnd(-6,6)),new THREE.Vector3(x0+rnd(-14,14),17.8,z0+rnd(-14,14))).getPoints(14);
      scene.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts),new THREE.LineBasicMaterial({color:i%3?0x222a3a:0xFF7A1A})));}
     // barracas e vendedores
     const stM=std(0x2a2018,.8,.3),good=[0xff5f8a,0x00E5FF,0xFCEE0A,0x7bff9d];
     const NAMES=['RAMEN DA MO','DOC VEX','HACK//GLITCH','SUCATA DEDO','COSTURA IVY','BAR DO CANO','VIDENTE ORLA','PEÇAS 24H','CÂMBIO','NÉON-COLA','ENTREGAS ZIP','FÉ DIGITAL','REMENDOS','TROCA-TROCA'];
     let ni=0;[-1,1].forEach(s=>{for(let k=0;k<7;k++){const x=CX-30+k*10,c=[0x6a7a8a,0x7a5a4a,0x4a6a7a,0x8a6a3a][(k+ni)%4];
      box(3,1,1,x,.5,s*5,stM);addCol(x,s*5,3,1,1);box(3.6,2.8,.2,x,1.4,s*8.8,tm(c),1);addCol(x,s*8.8,3.6,.2,2.8);const r=box(3.8,.12,3.2,x,3,s*7,tm(c));r.rotation.x=s*.18;
      for(let g=0;g<3;g++)box(.5,.4,.5,x-1+g,1.2,s*5,bas(good[(g+k)%4]));const b=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),bas(0xffd9a0));b.position.set(x,2.6,s*5.4);scene.add(b);
      glow(x,s*4,[OR,CY,MG][k%3],7);sg(NAMES[ni%14],[C.mg,C.cy,C.ye][ni%3],3.2,.8,x,3.55,s*3.4,s<0?0:Math.PI);ni++;}});
     // contêineres-moradia
     const cont=(x,z,y,c,ry)=>{box(6,2.6,2.4,x,y+1.3,z,tm(c),1).rotation.y=ry||0;if(y===0)addCol(x,z,6,2.4,2.6);};
     [-1,1].forEach(s=>{for(let i=0;i<5;i++){[CX-40+i*7,CX+9+i*7].forEach((x,j)=>{const c=[0x7a3a2a,0x3a5a7a,0x6a6a3a,0x5a3a6a][(i+j)%4];cont(x,s*15,0,c);if((i+j)%2)cont(x,s*15,2.6,[0x6a3a3a,0x3a6a5a][i%2],rnd(-.1,.1));if(i%2)sg(['QUARTO','ALUGA-SE','SEM LUZ','VAGAS'][i%4],[C.mg,C.cy,C.ye][i%3],2.4,.6,x,2.2,s*13.7,s<0?0:Math.PI);});}});
     // entulho, ruínas, fogueiras
     const o3=new THREE.Object3D();
     const rb=new THREE.InstancedMesh(new THREE.BoxGeometry(1,1,1),std(0x2c2e36,.9,.2),320);
     for(let i=0;i<320;i++){let x,z;do{x=CX+rnd(-47,47);z=rnd(-47,47);}while(Math.abs(z)<11||(Math.abs(x-CX)<5&&z>0));o3.position.set(x,.2,z);o3.rotation.set(rnd(0,3),rnd(0,3),rnd(0,3));const s=rnd(.3,1.6);o3.scale.set(s,s*rnd(.4,1),s*rnd(.6,1.4));o3.updateMatrix();rb.setMatrixAt(i,o3.matrix);}scene.add(rb);
     [[-36,-34],[36,-34],[-34,36],[34,34]].forEach(([x,z],n)=>{for(let k=0;k<4;k++){const w=rnd(4,8),h=rnd(5,11),sl=box(w,h,.9,CX+x+k*5-8,h/2,z+rnd(-3,3),wm,1);sl.rotation.z=rnd(-.2,.2);sl.rotation.y=rnd(-.5,.5);addCol(sl.position.x,sl.position.z,w*.8,w*.8,h);
      for(let r=0;r<4;r++){const b=new THREE.Mesh(new THREE.CylinderGeometry(.04,.04,rnd(1.5,3),4),std(0x7a3a1a,.7,.6));b.position.set(sl.position.x+rnd(-2,2),h+.5,sl.position.z);b.rotation.set(rnd(-.4,.4),0,rnd(-.4,.4));scene.add(b);}}
      const sc=new THREE.Mesh(new THREE.OctahedronGeometry(.3),bas(OR));sc.position.set(CX+x+rnd(-4,4),.8,z+rnd(-6,6));scene.add(sc);let got=false;
      add(sc.position.x,sc.position.z,2.2,'Recolher sucata',()=>{got=true;sc.visible=false;S.cr+=8;beep(900,.1);toast('+8 créditos de sucata.');objective();save();},0,()=>!got&&player.position.x>300,1.4);});
     [[-24,-3.4],[-4,3.4],[16,-3.4],[32,3.4],[-8,42],[8,42],[-44,-44],[44,44]].forEach(([x,z])=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.45,.4,1,10),std(0x5a2a1a,.8,.5));b.position.set(CX+x,.5,z);scene.add(b);addCol(CX+x,z,.9,.9,1);
      const f=new THREE.Sprite(new THREE.SpriteMaterial({map:glowTex,color:OR,blending:THREE.AdditiveBlending,depthWrite:false,transparent:true}));f.position.set(CX+x,1.5,z);f.scale.set(1.8,2.2,1);scene.add(f);flames.push(f);glow(CX+x,z,OR,9).position.x=CX+x;});
     const bl=[];for(let i=0;i<30;i++){const x=CX-38+i*2.6;const m=new THREE.Mesh(new THREE.SphereGeometry(.12,6,5),bas(0xffd9a0));m.position.set(x,4.4-Math.sin(i*.4)*.35,0);scene.add(m);}
     // entrada/saída
     add(216,-4,3,'Descer ao Submundo',()=>{player.position.set(CX,0,44);context.vy=0;context.yaw=0;F.sub=true;beep(180,.7,'sawtooth',.1);toast('Submundo de NEXUS');objective();save();},0,()=>player.position.x>100&&player.position.x<300,2.4);
     signMesh('SUBMUNDO ↓',C.ye,5,1.2,221.6,3,-4,-H);
     add(CX,46,3,'Subir à estação',()=>{player.position.set(214,0,-3);context.vy=0;context.yaw=-H;beep(350,.4,'sawtooth',.1);},0,()=>player.position.x>300,2.4);
     // ---------- loja e diálogo
     const sh=context.document.createElement('div');sh.id='shop';sh.className='ov hide';sh.innerHTML='<div class="panel"><h2 id="shn"></h2><div id="shl" style="min-height:44px;margin:8px 0"></div><div id="shg"></div><div id="shc" style="opacity:.8;margin:8px 0"></div><button id="shx" class="pri">FECHAR [E]</button></div>';context.document.body.appendChild(sh);
     $('shx').onclick=()=>{closeTerm();lock();};
     const tint=c=>{S.tint=c;player.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissive){o.material.emissive.setHex(c);o.material.emissiveIntensity=.35;}});};if(S.tint)schedule(()=>tint(S.tint),5000);
     const refresh=()=>{$('shc').textContent='Créditos: '+S.cr+(Object.keys(S.inv).length?' · Itens: '+Object.entries(S.inv).map(e=>e[0]+' ×'+e[1]).join(', '):'');};
     function buy(g){if(S.cr<g[1]){toast('Créditos insuficientes.');beep(160,.2,'square',.1);return;}S.cr-=g[1];const k=g[2];
      if(k==='ramen')S.ramen++;else if(k==='boost'){boostActive=true;context.core.setSpeedMultiplier(1.35);schedule(()=>{boostActive=false;context.core.setSpeedMultiplier(1);toast('O estimulante passou.');},60000);toast('Velocidade aumentada por 60 s.');}
      else if(k.startsWith('tint:')){tint(parseInt(k.slice(5)));toast('Jaqueta nova!');}else{S.inv[g[0]]=(S.inv[g[0]]||0)+1;toast(g[0]+' adquirido.');}beep(660,.1);refresh();objective();save();}
     function openShop(v){context.termOpen=true;context.document?.exitPointerLock?.();$('shn').textContent=v.n;$('shl').textContent='“'+v.l[Math.random()*v.l.length|0]+'”';
      const g=$('shg');g.innerHTML='';(v.g||[]).forEach(it=>{const b=context.document.createElement('button');b.textContent=it[0]+' — '+it[1]+' cr';b.onclick=()=>buy(it);g.appendChild(b);});refresh();sh.classList.remove('hide');beep(480,.08,'triangle',.1);}
     context.setOpenShop(openShop);
     // ---------- NPCs do Submundo
     const X=(n,x,z,ry,an,g,l)=>({n,x:CX+x,z,ry,an,g,l});
     const V=[X('Tia Mo',-30,-7,0,'Idle_Neutral',[['Ramen sintético',6,'ramen'],['Néon-cola',3,'i']],['Ramen quente, sem perguntas.','O caldo? Melhor não saber.']),
      X('Doc Vex',-20,7,Math.PI,'Idle_Neutral',[['Kit de reparo',15,'i'],['Estimulante',25,'boost']],['Corpo ou máquina, eu conserto. Sem recibo.']),
      X('Glitch',-10,-7,0,'Wave',[['Chip pirata',40,'i'],['Mapa do Submundo',12,'i']],['A Corporação vigia tudo. Menos aqui embaixo.']),
      X('Dedo',0,7,Math.PI,'Idle_Neutral',[['Peça de drone',9,'i'],['Estimulante',27,'boost']],['Sucata de hoje é relíquia de amanhã.']),
      X('Madame Ivy',10,-7,0,'Idle_Neutral',[['Jaqueta neon magenta',30,'tint:'+MG],['Jaqueta neon ciano',30,'tint:'+CY]],['Estilo é a única coisa que ninguém confisca.']),
      X('Bar do Cano',20,7,Math.PI,'Idle_Neutral',[['Néon-cola',3,'i'],['Dose de coragem',10,'i']],['Aqui todo mundo é da casa. Até quem não quer.']),
      X('Vidente Orla',30,-7,0,'Idle_Neutral',[['Previsão do dia',5,'i']],['Vejo você voltando aqui. Muitas vezes.']),
      X('Velha Ana',-24,-11,0,'Idle_Neutral',0,['Eu vi a cidade lá em cima ser construída. Agora a vejo cair até aqui.']),
      X('Rui, o veterano',-22,23,2.4,'Idle_Neutral',0,['Antes da Árvore, o céu tinha estrelas. Dizem.']),
      X('Irmão Byte',22,24,-2.4,'Wave',0,['A Árvore é o coração de NEXUS. Nós somos as raízes.']),
      X('Zip, entregador',6,36,3.1,'Idle_Neutral',0,['Entrego qualquer coisa. Menos de graça.']),
      X('Ferro, guarda',-3,43,0,'Idle_Neutral',0,['Quem desce aqui sobe diferente.']),
      X('Loop, músico',34,-26,H*2,'Wave',0,['♪ ...ninguém ouve, mas a música não para ♪']),
      X('Ghost-9',-30,7,Math.PI,'Idle_Neutral',[['Fragmento de identidade',18,'i'],['Chave de dados',24,'i']],['Identidade nova. História velha.']),
      X('Cipher',-10,7,Math.PI,'Wave',[['Pacote de exploits fictício',28,'i'],['Chip cifrado',16,'i']],['Não existe rede segura. Só rede cara.']),
      X('Nika',10,7,Math.PI,'Idle_Neutral',[['Jaqueta refletiva',26,'tint:'+MG],['Lentes neon',19,'i']],['A moda muda. A vigilância também.']),
      X('Dead Drop',30,7,Math.PI,'Idle_Neutral',[['Pacote lacrado',20,'i'],['Mapa de rotas',14,'i']],['Não pergunte o que tem dentro.']),
      X('Mec-0',-20,-7,0,'Idle_Neutral',[['Kit de manutenção',17,'i'],['Servomotor usado',31,'i']],['Se faz barulho, ainda tem conserto.']),
      X('Cripta',0,-7,0,'Wave',[['Memória fragmentada',23,'i'],['Bateria roubada',12,'i']],['Toda lembrança tem um preço.']),
      X('Mira-7',20,-7,0,'Idle_Neutral',[['Peça de drone',15,'i'],['Sensor óptico',29,'i']],['Olhos extras nunca são demais.'])];
     const WP=[[[-34,2],[34,2],[34,-2],[-34,-2]],[[34,-2],[-34,-2],[-34,2],[34,2]],[[-3,12],[-3,40],[3,40],[3,12]],[[-30,28],[30,28],[30,32],[-30,32]],[[-47,-36],[-47,36],[-44,36],[-44,-36]],[[47,-36],[47,36],[44,36],[44,-36]]];
     const subNpc=[],walk=[];
     V.forEach((v,i)=>{
      addCol(v.x,v.z,.7,.7,2);
      subNpc.push({ ...spawnNPC(i+2,v.an,v.x,v.z,v.ry), v });
      add(v.x,v.z+(v.z<0?3.2:-3.2),2.4,v.g?'Comerciar com '+v.n:'Conversar com '+v.n,()=>openShop(v),0,()=>true,2.6);
     });
     WP.forEach((p,i)=>walk.push({pts:p.map(q=>[CX+q[0],q[1]]),k:1,v:1.1+i*.12,...spawnNPC(i+5,'Walk',CX+p[0][0],p[0][1],0)}));
     // ---------- ciclo
     const hemi=scene.children.find(o=>o.isHemisphereLight);let inSub=false,wasSub=false;
     const isInsideSubworld=position=>position.x>300&&position.x<500&&Math.abs(position.z)<100;
     scope.registerUpdate((T,dt)=>{const p=player.position;inSub=isInsideSubworld(p);
      if(inSub!==wasSub){wasSub=inSub;if(inSub){scene.fog.color.setHex(0x1a100a);scene.fog.density=.028;if(hemi)hemi.intensity=1.3;context.environment.rain=false;}else{context.gameplay?.applyEnvironment?.();}}
      if(!inSub)return;
      flames.forEach((f,i)=>{const s=1.8+Math.sin(T*14+i*3)*.25+Math.random()*.15;f.scale.set(s,s*1.25,1);});
      sflick.forEach(m=>{m.material.opacity=Math.random()<.05?.25:1;});
      if(Math.random()<dt*.6)beep(1400+Math.random()*600,.03,'sine',.03);
      subNpc.forEach(n=>{n.mx.update(dt);const dx=p.x-n.root.position.x,dz=p.z-n.root.position.z;if(dx*dx+dz*dz<64){const d=Math.atan2(dx,dz)-n.root.rotation.y;n.root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*3);}});
      walk.forEach(w=>{w.mx.update(dt);const t=w.pts[w.k],r=w.root.position,dx=t[0]-r.x,dz=t[1]-r.z,L=Math.hypot(dx,dz);if(L<.35){w.k=(w.k+1)%w.pts.length;return;}
       const nx=r.x+dx/L*w.v*dt,nz=r.z+dz/L*w.v*dt;if(!context.canNPCMove(nx,nz,.36,0)){w.k=(w.k+1)%w.pts.length;return;}
       r.x=nx;r.z=nz;const d=Math.atan2(dx,dz)-w.root.rotation.y;w.root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*6);});});

    scope.registerDispose(() => {
      for (const timer of [...timers]) context.clearTimeoutRef(timer);
      timers.clear();
      context.setOpenShop(null);
      if (boostActive) context.core?.setSpeedMultiplier?.(1);
      if (wasSub && !isInsideSubworld(player.position)) context.gameplay?.applyEnvironment?.();
    });
    scope.capture();
    context.events?.emit('district:built', { name: 'underworld-foundation' });
    return () => scope.dispose();
  } catch (error) {
    scope.dispose();
    throw new Error('Falha ao construir a fundação do Submundo: ' + error.message, { cause: error });
  }
}
