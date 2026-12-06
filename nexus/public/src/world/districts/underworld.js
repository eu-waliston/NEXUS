import { beginDistrictScope } from '../district-scope.js';

/** Distrito underworld: builder nativo com dependências explícitas e descarte próprio. */
export function build(context) {
  if (!context) throw new TypeError('build(context) exige o contexto do NEXUS.');
  const { S, THREE, add, addCol, player, scene, signMesh } = context;
  let liveTick = context.liveTick;
  let npcTick = context.npcTick;
  const scope = beginDistrictScope(context, 'underworld', { globalKeys: ['__npcReady'] });
  try {
    
     const CX=400,H=Math.PI/2,CY=0x00E5FF,MG=0xFF00A8,RED=0xff174f,OR=0xFF7A1A,YE=0xFCEE0A;
     const bas=c=>new THREE.MeshBasicMaterial({color:c}),std=(c,r=.7,m=.35)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
     const box=(w,h,d,x,y,z,m)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);scene.add(o);return o;};
     const groundPanel=(w,d,x,z,c,opacity=.55)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,d),new THREE.MeshBasicMaterial({color:c,transparent:opacity<1,opacity,side:THREE.DoubleSide,depthWrite:false}));m.rotation.x=-H;m.position.set(x,.055,z);scene.add(m);return m;};
     const neon=(txt,c,w,h,x,y,z,ry=0)=>{const m=signMesh(txt,c,w,h,x,y,z,ry);m.material.side=THREE.DoubleSide;m.material.transparent=true;return m;};
     const light=(c,i,x,y,z,d)=>{const l=new THREE.PointLight(c,i,d);l.position.set(x,y,z);scene.add(l);return l;};
     const interact=(x,z,label,lines,goods)=>add(x,z,3,label,()=>window.__openShop({n:label,l:lines,g:goods||0}),0,()=>player.position.x<100,2.6);
     // BANCO NEXUS: fachada agora aponta para a avenida (x=68), com caixa e vestíbulo.
     const atmBody=box(.8,1.55,.52,64.1,.78,28,std(0x111d2c,.35,.85));
     box(.66,.48,.08,64.1,1.42,27.72,bas(0x07121e));box(.48,.08,.05,64.1,1.08,27.68,bas(CY));
     neon('NEXUS // ATM',CY,2.1,.42,64.1,2.1,27.64,0);
     addCol(64.1,28,.82,.56,1.65);light(CY,.7,64.2,2.2,28.3,8);
     interact(65.55,28.1,'Acessar caixa NEXUS',['Identidade confirmada. Saldo local: '+(S.cr||0)+' créditos.','O banco não pergunta de onde vieram os créditos. Só cobra a taxa.'],[['Recarga de dados',8,'i']]);
     // Entrada de pedestres/segurança na face leste, sem deslocar o volume estrutural original.
     box(.16,4.4,2.8,62.18,2.2,36,std(0x0a1423,.3,.8));
     box(.07,3.5,2.35,62.29,1.85,36,bas(0x07121c));
     box(.06,2.8,.08,62.34,1.8,36,bas(CY));
     neon('ENTRADA // CLIENTES',YE,4.2,.55,62.25,4.8,36,H);
     groundPanel(3.8,7,64.2,36,0x00e5ff,.12);light(CY,.9,64.3,3.1,36,12);
     add(65.3,36,2.8,'Entrar no saguão bancário',()=>{window.__openShop({n:'NEXUS BANK // Atendimento',l:['Bem-vindo. Toda transação deixa um rastro. Nem todo rastro chega à superfície.','A segurança é automatizada. A vigilância, também.'],g:[['Apagar taxa de consulta',12,'i']]});},0,()=>player.position.x<100,2.6);
     // Perímetro viário contínuo do Submundo: duas ruas horizontais + duas ligações laterais.
     groundPanel(122,7,CX,-43,0x18111b,.88);groundPanel(122,7,CX,43,0x160d16,.88);
     groundPanel(7,86,CX-56,0,0x17131a,.9);groundPanel(7,86,CX+56,0,0x17131a,.9);
     for(let x=-58;x<=58;x+=10){box(3,.025,.1,CX+x,.07,-43,bas(0x8e9aa8));box(3,.025,.1,CX+x,.07,43,bas(0x8e9aa8));}
     for(let z=-34;z<=34;z+=10){box(.1,.025,3,CX-56,.07,z,bas(0xff174f));box(.1,.025,3,CX+56,.07,z,bas(0x00e5ff));}
     // VELVET ROW: boulevard de entretenimento, fachadas e pista de dança.
     groundPanel(116,15,CX,-55,0x270817,.7);groundPanel(108,5,CX,-45.8,0x130b16,.75);
     const venue=(x,z,name,accent,width=15)=>{
      const wall=std(0x171321,.55,.75),trim=bas(accent),door=bas(0x090a12);
      // Two wings + rear wall leave a real opening for the entrance.
      box(4.8,6.8,8,x-width*.31,3.4,z,wall);box(4.8,6.8,8,x+width*.31,3.4,z,wall);box(width,1.4,.45,x,6.1,z-3.8,wall);
      addCol(x-width*.31,z,4.8,8,6.8);addCol(x+width*.31,z,4.8,8,6.8);addCol(x,z-3.8,width,0.45,6.8);
      box(width,.22,.3,x,.11,z+4,trim);box(width,.12,.3,x,6.95,z+4,trim);
      neon(name,accent,width-1,1.35,x,7.65,z+4.15,0);
      box(3.5,.18,5.8,x,.13,z,bas(0x201126));
      for(let j=-1;j<=1;j++){box(.09,.025,5.2,x+j*1.05,.25,z,trim);}
      light(accent,1.8,x,4.1,z+5.5,22);light(RED,.75,x,3,z-1,12);
      const d=box(2.1,3.6,.12,x,1.8,z+4.08,door);d.material=door;
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1.3,.055,6,32),bas(accent));ring.position.set(x,1.9,z+4.2);scene.add(ring);
      return{x,z,accent};
     };
     const velvet=[venue(CX-39,-59,'VELVET // CLUB',MG),venue(CX-13,-59,'MIRAGE CABARET',0xff387e),venue(CX+13,-59,'AFTERHOURS',CY),venue(CX+39,-59,'THE RED ROOM',RED)];
     // Raised stage, dance floor and laser rig inside the central venue.
     box(12,.5,4,CX+13,0.28,-62.2,std(0x120e20,.3,.7));
     const dance=new THREE.Mesh(new THREE.PlaneGeometry(10,5),new THREE.MeshBasicMaterial({color:MG,transparent:true,opacity:.25,blending:THREE.AdditiveBlending,side:THREE.DoubleSide}));dance.rotation.x=-H;dance.position.set(CX+13,.56,-59.7);scene.add(dance);
     const laserMat=[MG,CY,RED].map(c=>new THREE.MeshBasicMaterial({color:c,transparent:true,opacity:.45,blending:THREE.AdditiveBlending}));
     const lasers=[];[-1,0,1].forEach((v,i)=>{const b=box(.035,8,.035,CX+13+v*3.5,4.2,-60.5,laserMat[i]);b.rotation.z=(i-1)*.11;lasers.push(b);});
     const clubBeat=()=>{const t=performance.now()*.001;lasers.forEach((l,i)=>{l.rotation.x=Math.sin(t*1.6+i)*.28;l.rotation.z=Math.sin(t*1.2+i*1.8)*.18;});dance.material.opacity=.16+(.5+.5*Math.sin(t*4.5))*.22;};
     // THE PIT: ringue de luta clandestino, mercado de dados e oficina de peças roubadas.
     groundPanel(112,15,CX,55,0x13080b,.78);groundPanel(112,5,CX,45.8,0x10090d,.8);
     const pitWall=std(0x171317,.8,.65),pitMetal=std(0x42414b,.45,.8);
     // Arena cage at the centre of the southern wing.
     box(13,.35,11,CX,.18,59,pitMetal);
     const cage= new THREE.Group();scene.add(cage);
     for(let x=-6;x<=6;x+=3){const post=box(.2,4,.2,CX+x,2,59-5.2,pitMetal);cage.add(post);const post2=box(.2,4,.2,CX+x,2,64.2,pitMetal);cage.add(post2);}
     for(let z=-5;z<=5;z+=2.5){box(.2,4,.2,CX-6.2,2,59+z,pitMetal);box(.2,4,.2,CX+6.2,2,59+z,pitMetal);}
     for(let y=1;y<=3;y++){box(12.5,.07,.07,CX, y,53.85,bas(RED));box(12.5,.07,.07,CX,y,64.15,bas(RED));box(.07,.07,10.3,CX-6.15,y,59,bas(RED));box(.07,.07,10.3,CX+6.15,y,59,bas(RED));}
     neon('THE PIT // NO RULES',RED,12,1.1,CX,7,52.8,0);light(RED,2.4,CX,5,58,26);
     // Illegal market pods along the south wall, with narrow alleys between each stand.
     const blackMarket=[[-43,'GHOST DATA',CY],[-25,'REDLINE PARTS',OR],[25,'NO QUESTIONS',MG],[43,'DEAD DROP',RED]];
     blackMarket.forEach(([dx,name,col],i)=>{
      const x=CX+dx,z=62;box(12,4.2,5,x,2.1,z,pitWall);addCol(x,z,12,5,4.2);
      box(10,.12,5.4,x,4.25,z,bas(col));neon(name,col,10,1,x,5.25,z-2.55,0);
      box(2.1,1.4,.16,x,1.7,z-2.55,bas(0x05070d));light(col,1.1,x,3,z-4.3,14);
     });
     // Scrap workshop and back-alley medbay landmarks.
     box(14,5,7,CX-14,2.5,55,pitWall);neon('CHOP // GARAGE',OR,12,1,CX-14,5.7,51.35,0);light(OR,1.3,CX-14,3,50,18);
     box(13,5,7,CX+14,2.5,55,pitWall);neon('BLACK CLINIC',MG,11,1,CX+14,5.7,51.35,0);light(MG,1.3,CX+14,3,50,18);
     // Fences, warning lights, dirty neon and ventilation shafts.
     for(let i=0;i<11;i++){const x=CX-54+i*10.8;box(.13,2.6,.13,x,1.3,67,pitMetal);}
     box(110,.12,.12,CX,2.5,67,bas(RED));
     for(let i=0;i<8;i++){const x=CX-49+i*14;const shaft=box(1.2,3.5,1.2,x,17,-61,std(0x26232b,.9,.5));shaft.rotation.z=(i%2?-.08:.08);}
     [-54,-45,45,54].forEach(dx=>{const beacon=new THREE.Mesh(new THREE.SphereGeometry(.22,8,6),bas(RED));beacon.position.set(CX+dx,5,66);scene.add(beacon);light(RED,.55,CX+dx,5,66,8);});
     // Pedestrian guide lights tie the old 100m core to the new districts.
     for(let z=-40;z<=40;z+=20){const a=box(.09,4,.09,CX-50,2,z,std(0x303442,.4,.8));const b=box(.09,4,.09,CX+50,2,z,std(0x303442,.4,.8));const l=box(.55,.12,.28,CX-50,4.1,z,bas(z<0?MG:OR));box(.55,.12,.28,CX+50,4.1,z,bas(z<0?MG:OR));}
     // New inhabitants are attached after the existing NPC factory finishes loading its character rig.
     const previousReady=window.__npcReady;let extraNpcs=[],extraWalkers=[];
     window.__npcReady=mkN=>{
      if(previousReady)previousReady(mkN);
      const addNpc=(id,anim,x,z,ry,name,lines,goods)=>{
       const o=mkN(id,anim,CX+x,z,ry);extraNpcs.push(o);addCol(CX+x,z,.7,.7,2);
       const v={n:name,l:lines,g:goods||0};
       add(CX+x,z+(z<0?3.1:-3.1),2.8,'Falar com '+name,()=>window.__openShop(v),0,()=>player.position.x>300,2.6);
       return o;
      };
      // Velvet Row staff, performers and fixers.
      addNpc(1,'Wave',-39,-51,0,'Mara Vanta',['A superfície vende sonhos. Eu vendo uma noite em que você esquece que comprou.','O Velvet não fecha. Só troca a música quando a polícia passa.'],[['Passe Velvet VIP',18,'i'],['Néon-cola premium',5,'i']]);
      addNpc(3,'Idle_Neutral',-13,-51,0,'Sable',['Não fotografe os clientes. Aqui anonimato é parte do ingresso.','O camarim fica atrás da parede rosa. Não entre sem convite.'],[['Convite de camarim',12,'i']]);
      addNpc(5,'Wave',13,-51,0,'Juno',['A pista tem sensores no piso. A cidade dança mesmo quando ninguém quer.','A música daqui chega à estação antes dos trens.'],[['Fone de condução óssea',22,'i']]);
      addNpc(6,'Idle_Neutral',39,-51,0,'Kade',['Tenho rotas, nomes e horários. Não tenho memória, por segurança.','Procura alguém? Primeiro descubra quem não quer ser encontrado.'],[['Mapa de contatos',20,'i'],['Pista sobre The Pit',9,'i']]);
      // The Pit operators and underworld regulars.
      addNpc(2,'Idle_Neutral',0,49,Math.PI,'Rook',['A arena não tem campeões. Só gente que ainda consegue ficar de pé.','A dívida é anotada antes da luta. O resultado vem depois.'],[['Ficha da arena',10,'i']]);
      addNpc(4,'Idle_Neutral',-43,55,0,'Mantis',['Peças recuperadas, identidades limpas e dados sem origem. Nada vem barato.','Não toque nos recipientes vermelhos. Nem pergunte o que havia neles.'],[['Pacote de dados cifrados',24,'i'],['Peça cibernética',32,'i']]);
      addNpc(6,'Wave',-14,49,0,'Vanta-9',['Desmonto veículos, drones e reputações. Só os dois primeiros cabem na bancada.','Se uma peça ainda tem número de série, não está pronta para venda.'],[['Componente recuperado',18,'i']]);
      addNpc(0,'Idle_Neutral',14,49,Math.PI,'Dra. Ash',['A clínica não pede documentos. Pede que você pare de mentir sobre a dor.','Sem perguntas sobre o que foi removido. Sem respostas sobre o que foi instalado.'],[['Kit de primeiros socorros',12,'i']]);
      addNpc(5,'Idle_Neutral',43,55,Math.PI,'Hound',['Eu cuido da porta. O que acontece depois é problema de quem entrou.','A cidade tem olhos em cada esquina. Aqui nós temos pessoas.'],0);
      addNpc(2,'Wave',-28,49,0,'Echo',['Eu transmito lutas, shows e recados que não podem ficar gravados.','A melhor história é aquela que termina antes de virar prova.'],[['Canal de rádio clandestino',16,'i']]);
      const paths=[
       [[CX-48,-34],[CX-32,-34],[CX-16,-34],[CX,-34],[CX+16,-34],[CX+32,-34],[CX+48,-34]],
       [[CX-48,34],[CX-30,34],[CX-12,34],[CX+12,34],[CX+30,34],[CX+48,34]],
       [[CX-48,62],[CX-48,52],[CX-24,52],[CX-24,62]],
       [[CX+48,62],[CX+48,52],[CX+24,52],[CX+24,62]],
       [[CX-5,-45],[CX-5,-30],[CX+5,-30],[CX+5,-45]]
      ];
      paths.forEach((pts,i)=>{const o=mkN(i+1,'Walk',pts[0][0],pts[0][1],0);extraWalkers.push({...o,pts,k:1,v:1.15+(i%3)*.18});});
      const oldTick=npcTick;
      npcTick=dt=>{if(oldTick)oldTick(dt);if(context.paused||context.termOpen||player.position.x<300)return;const p=player.position;
       extraNpcs.forEach(n=>{n.mx.update(dt);const dx=p.x-n.root.position.x,dz=p.z-n.root.position.z;if(dx*dx+dz*dz<100&&Math.abs(p.y-n.root.position.y)<8){const a=Math.atan2(dx,dz)-n.root.rotation.y;n.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*3);}});
       extraWalkers.forEach(w=>{w.mx.update(dt);const t=w.pts[w.k],r=w.root.position,dx=t[0]-r.x,dz=t[1]-r.z,L=Math.hypot(dx,dz);if(L<.45){w.k=(w.k+1)%w.pts.length;return;}const step=Math.min(L,w.v*dt),nx=r.x+dx/L*step,nz=r.z+dz/L*step;if(window.__npcCanMove&&!window.__npcCanMove(nx,nz,.42,0)){w.k=(w.k+1)%w.pts.length;return;}r.x=nx;r.z=nz;const a=Math.atan2(dx,dz)-w.root.rotation.y;w.root.rotation.y+=Math.atan2(Math.sin(a),Math.cos(a))*Math.min(1,dt*6);});
      };
     };
     const oldLive=liveTick;liveTick=(T,dt)=>{if(oldLive)oldLive(T,dt);clubBeat();};
    
  context.liveTick = liveTick;
  context.npcTick = npcTick;
    scope.captureGlobals();
    context.events?.emit('district:built', { name: 'underworld' });
    return () => scope.dispose();
  } catch (error) {
    scope.captureGlobals();
    scope.dispose();
    throw new Error('Falha ao construir o distrito underworld: ' + error.message, { cause: error });
  }
}
