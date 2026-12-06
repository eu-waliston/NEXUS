import { beginDistrictScope } from '../district-scope.js';

/** Distrito expanded-world: builder nativo com dependências explícitas e descarte próprio. */
export function build(context) {
  if (!context) throw new TypeError('build(context) exige o contexto do NEXUS.');
  const { $: $, C, F, KX, S, THREE, add, addCol, beep, building, closeTerm, glow, glowTex, lock, objective, occ, player, scene, signMesh, toast } = context;
  let liveTick = context.liveTick;
  const scope = beginDistrictScope(context, 'expanded-world', { globalKeys: ['__npcReady', '__openShop', '__rainOn', '__spd'] });
  try {
    
     const H=Math.PI/2,CY=0x00E5FF,MG=0xFF00A8,YE=0xFCEE0A,OR=0xFF7A1A,rnd=(a,b)=>a+Math.random()*(b-a),IM={};
     const T=(k,rx,ry,s=true)=>{const i=IM[k]||(IM[k]=new Image());if(!i.src)i.src=KX[k];const t=new THREE.Texture(i);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(s)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;t.repeat.set(rx,ry);
      if(i.complete&&i.naturalWidth)t.needsUpdate=true;else i.addEventListener('load',()=>t.needsUpdate=true);return t;};
     const bas=c=>new THREE.MeshBasicMaterial({color:c}),std=(c,r=.7,m=.3)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
     const box=(w,h,d,x,y,z,m,o)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);k.position.set(x,y,z);scene.add(k);if(o)occ.push(k);return k;};
     const save=()=>window.__save&&window.__save();
     if(S.cr===undefined)S.cr=40;S.inv=S.inv||{};
     // ---------- ruas ampliadas
     const road=(cx,cz,w,d)=>{const m=new THREE.MeshStandardMaterial({map:T('asp',w/4,d/4),roughnessMap:T('aspr',w/4,d/4,false),color:0xa0a8bc,roughness:.5,metalness:.3});m.userData.wet=true;
      const p=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m);p.rotation.x=-H;p.position.set(cx,.02,cz);scene.add(p);};
     // The four perimeter avenues stop at the tangent points; curved ribbons complete their corners.
     [[0,-68,116,8],[0,68,116,8],[-68,0,8,116],[68,0,8,116],[0,49,6,30],[-41,9,46,6],[-21,6,6,12],[45,12.5,44,5],[21,7.75,5,9.5],[0,-84,8,36],
      // Closed side loops connect the market and industrial streets to the main perimeter avenue.
      [-84,-46,28,6],[-84,46,28,6],[-70,0,6,96],
      [84,-46,28,6],[84,46,28,6],[70,0,6,96]].forEach(r=>road(...r));
     const strip=(x,z,w,l,c)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),bas(c));m.rotation.x=-H;m.position.set(x,.045,z);scene.add(m);};
     [-64,72].forEach(a=>{strip(0,a,116,.14,CY);strip(a,0,.14,116,CY);});[-72,64].forEach(a=>{strip(0,a,116,.14,MG);strip(a,0,.14,116,MG);});
     [-46,46].forEach(z=>{strip(-84,z,28,.09,MG);strip(84,z,28,.09,CY);});strip(-70,0,.09,96,MG);strip(70,0,.09,96,CY);
     const roundedCorners=[[-58,-58,-90,-180],[58,-58,-90,0],[58,58,0,90],[-58,58,90,180]];
     const arcPoints=(cx,cz,r,a0,a1)=>{const pts=[];for(let j=0;j<=24;j++){const a=(a0+(a1-a0)*j/24)*Math.PI/180;pts.push([cx+r*Math.cos(a),cz+r*Math.sin(a)]);}return pts;};
     const ribbon=(pts,width,material,y=.028)=>{
      const verts=[],uv=[],idx=[];
      const curve=new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(p[0],y,p[1])),false,'centripetal');
      const steps=Math.max(32,pts.length*2);
      for(let j=0;j<=steps;j++){
       const t=j/steps,point=curve.getPoint(t),tan=curve.getTangent(t).normalize(),nx=-tan.z,nz=tan.x;
       verts.push(point.x+nx*width/2,y,point.z+nz*width/2, point.x-nx*width/2,y,point.z-nz*width/2);
       uv.push(t*4,0,t*4,1);
       if(j<steps){const a=j*2;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.setIndex(idx);geo.computeVertexNormals();
      const mesh=new THREE.Mesh(geo,material);mesh.receiveShadow=true;scene.add(mesh);
     };
     const arcAsphalt=new THREE.MeshStandardMaterial({map:T('asp',2,2),roughnessMap:T('aspr',2,2,false),color:0xa0a8bc,roughness:.5,metalness:.3});
     arcAsphalt.userData.wet=true;
     roundedCorners.forEach(([cx,cz,a0,a1])=>{
      ribbon(arcPoints(cx,cz,10,a0,a1),8,arcAsphalt,.026);
      [6,14].forEach((radius,k)=>{
       const pts=arcPoints(cx,cz,radius,a0,a1).map(([x,z])=>new THREE.Vector3(x,.052,z));
       const curve=new THREE.CatmullRomCurve3(pts,false,'centripetal');
       const line=new THREE.Mesh(new THREE.TubeGeometry(curve,40,.07,5,false),bas(k===0?CY:MG));
       scene.add(line);
      });
     });
     const dm=[];for(let i=-58;i<=58;i+=4){dm.push([i,-68,0],[i,68,0],[-68,i,H],[68,i,H]);}
     // Short dashed markings follow the radius of each rounded corner instead of ending at square cuts.
     roundedCorners.forEach(([cx,cz,a0,a1])=>{for(let j=1;j<6;j++){const a=(a0+(a1-a0)*j/6)*Math.PI/180;dm.push([cx+10*Math.cos(a),cz+10*Math.sin(a),Math.PI/2-a]);}});
     for(let z=36;z<=62;z+=4)dm.push([0,z,0]);for(let x=-62;x<=-22;x+=4)dm.push([x,9,H]);for(let x=26;x<=64;x+=4)dm.push([x,12.5,H]);
     const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.02,1),new THREE.MeshBasicMaterial({color:0xcfe9ff,transparent:true,opacity:.5}),dm.length),o3=new THREE.Object3D();
     dm.forEach((m,i)=>{o3.position.set(m[0],.04,m[1]);o3.rotation.set(0,m[2],0);o3.scale.set(.18,1,1.6);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);});scene.add(im);
     // postes instanciados com poça de luz
     const lp=[];for(let i=-64;i<=64;i+=16){lp.push([i,-63],[i,63],[-63,i],[63,i]);}for(let x=-60;x<=-24;x+=12)lp.push([x,4.5]);for(let x=30;x<=62;x+=12)lp.push([x,10]);for(let z=40;z<=62;z+=11)lp.push([4.5,z],[-4.5,z]);
     const pm=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.16,6,6),std(0x1b2236,.5,.6),lp.length),hm=new THREE.InstancedMesh(new THREE.BoxGeometry(.9,.15,.45),bas(0xffe9c0),lp.length),
      gm=new THREE.InstancedMesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}),lp.length),cc=new THREE.Color();
     lp.forEach((p,i)=>{o3.rotation.set(0,0,0);o3.scale.set(1,1,1);o3.position.set(p[0],3,p[1]);o3.updateMatrix();pm.setMatrixAt(i,o3.matrix);o3.position.set(p[0],6.1,p[1]);o3.updateMatrix();hm.setMatrixAt(i,o3.matrix);
      o3.rotation.x=-H;o3.position.set(p[0],.05,p[1]);o3.updateMatrix();gm.setMatrixAt(i,o3.matrix);gm.setColorAt(i,cc.setHex(i%3?CY:MG));});scene.add(pm,hm,gm);
     // ---------- novos quarteirões
     const beac=[],band=(x,z,w,d,h,i)=>{[8,Math.min(24,h-3)].forEach(y=>box(w+.3,.25,d+.3,x,y,z,bas(i%2?MG:CY)));beac.push(box(.6,.6,.6,x,h+.4,z,bas(0xff2040)));};
     [[56,-45,12,28,62],[56,-10,12,26,48],[56,32,12,22,70],[-56,-45,12,28,58],[-56,-11,12,22,74],[-56,32,12,28,52],[-40,-58,22,9,45],[32,-58,24,9,66],[-35,53,24,13,56],[35,53,24,13,44],[-12,53,10,13,38],[12,53,10,13,60]]
      .forEach((b,i)=>{building(b[0],b[1],b[2],b[3],b[4],0,true);band(...b,i);});
     const flick=[['SYNTH RAMEN',C.mg,9,2.2,49.85,14,-10,-H],['NEURO-LINK',C.cy,9,2.2,-49.85,16,-11,H],['BANCO NEXUS',C.ye,9,2.2,62.15,18,32,H],['HOTEL ORBITA',C.mg,9,2.2,-49.85,14,32,H],['AKIRA-X',C.cy,12,3,0,16,46.85-.0,Math.PI]].map(a=>{const m=signMesh(...a);m.material.transparent=true;return m;});
     [[-68,26,-68,.8,'NEURO-LINK'],[68,26,-68,2.4,'AKIRA-X'],[68,26,68,-2.4,'NEXUS BANK'],[-68,26,68,-.8,'SYNTH RAMEN']].forEach(([x,y,z,ry,t],i)=>{const m=signMesh(t,i%2?C.cy:C.mg,16,4,x,y,z,ry);m.material.transparent=true;m.material.side=THREE.DoubleSide;flick.push(m);});
     // ---------- tráfego no anel externo
     const PL=136,PS=(s,o)=>{s=((s%(4*PL))+4*PL)%(4*PL);const k=Math.floor(s/PL),u=s-k*PL-68;return k===0?[u,-68+o,0]:k===1?[68-o,u,-H]:k===2?[-u,68-o,Math.PI]:[-68+o,-u,H];};
     const oc=[];setTimeout(()=>{if(1)return;for(let i=0;i<6;i++){const g=new THREE.Group();scene.add(g);const c={g,s:i*90,dir:i<3?1:-1,v:i<3?9:8,i};window.__carStyle(c,i+2);oc.push(c);}},1500);
     // ---------- Submundo
     const CX=400,tin=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#6b4a36';g.fillRect(0,0,64,64);for(let x=0;x<64;x+=8){g.fillStyle=x%16?'#5a3d2c':'#7a5640';g.fillRect(x,0,5,64);}
      for(let i=0;i<40;i++){g.fillStyle='rgba(40,20,10,.5)';g.fillRect(Math.random()*64,Math.random()*64,3,6);}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t;})();
     const tm=c=>{const t=tin.clone();t.needsUpdate=true;t.repeat.set(2,1.5);return new THREE.MeshStandardMaterial({map:t,color:c,roughness:.8,metalness:.5});};
     const fm=new THREE.MeshStandardMaterial({map:T('gra',24,24),color:0x555a66,roughness:.9,metalness:.1}),wm=new THREE.MeshStandardMaterial({map:T('gra',16,4),color:0x3a3f4a,roughness:.9});
     box(140,.4,140,CX,-.2,0,fm);box(140,.6,140,CX,18.3,0,std(0x0a0d14,.9,.2),1);
     [[CX,-71,140,2],[CX,71,140,2],[CX-71,0,2,140],[CX+71,0,2,140]].forEach(([x,z,w,d])=>{box(w,18,d,x,9,z,wm,1);addCol(x,z,w,d,18);});
     const flames=[],sflick=[],sub=[];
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
     const sh=document.createElement('div');sh.id='shop';sh.className='ov hide';sh.innerHTML='<div class="panel"><h2 id="shn"></h2><div id="shl" style="min-height:44px;margin:8px 0"></div><div id="shg"></div><div id="shc" style="opacity:.8;margin:8px 0"></div><button id="shx" class="pri">FECHAR [E]</button></div>';document.body.appendChild(sh);
     $('shx').onclick=()=>{closeTerm();lock();};
     const tint=c=>{S.tint=c;player.traverse(o=>{if(o.isMesh&&o.material&&o.material.emissive){o.material.emissive.setHex(c);o.material.emissiveIntensity=.35;}});};if(S.tint)setTimeout(()=>tint(S.tint),5000);
     const refresh=()=>{$('shc').textContent='Créditos: '+S.cr+(Object.keys(S.inv).length?' · Itens: '+Object.entries(S.inv).map(e=>e[0]+' ×'+e[1]).join(', '):'');};
     function buy(g){if(S.cr<g[1]){toast('Créditos insuficientes.');beep(160,.2,'square',.1);return;}S.cr-=g[1];const k=g[2];
      if(k==='ramen')S.ramen++;else if(k==='boost'){window.__spd=1.35;setTimeout(()=>{window.__spd=1;toast('O estimulante passou.');},60000);toast('Velocidade aumentada por 60 s.');}
      else if(k.startsWith('tint:')){tint(parseInt(k.slice(5)));toast('Jaqueta nova!');}else{S.inv[g[0]]=(S.inv[g[0]]||0)+1;toast(g[0]+' adquirido.');}beep(660,.1);refresh();objective();save();}
     window.__openShop=openShop;function openShop(v){context.termOpen=true;document.exitPointerLock&&document.exitPointerLock();$('shn').textContent=v.n;$('shl').textContent='“'+v.l[Math.random()*v.l.length|0]+'”';
      const g=$('shg');g.innerHTML='';(v.g||[]).forEach(it=>{const b=document.createElement('button');b.textContent=it[0]+' — '+it[1]+' cr';b.onclick=()=>buy(it);g.appendChild(b);});refresh();sh.classList.remove('hide');beep(480,.08,'triangle',.1);}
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
     let subNpc=[],walk=[];
     window.__npcReady=mkN=>{V.forEach((v,i)=>{addCol(v.x,v.z,.7,.7,2);subNpc.push({...mkN(i+2,v.an,v.x,v.z,v.ry),v});
       add(v.x,v.z+(v.z<0?3.2:-3.2),2.4,v.g?'Comerciar com '+v.n:'Conversar com '+v.n,()=>openShop(v),0,()=>true,2.6);});
      WP.forEach((p,i)=>walk.push({pts:p.map(q=>[CX+q[0],q[1]]),k:1,v:1.1+i*.12,...mkN(i+5,'Walk',CX+p[0][0],p[0][1],0)}));if(window.__npcReady2)window.__npcReady2(mkN);};
     // ---------- ciclo
     const hemi=scene.children.find(o=>o.isHemisphereLight);let inSub=false,wasSub=false;
     const old=liveTick;liveTick=(T,dt)=>{if(old)old(T,dt);const p=player.position;inSub=p.x>300;
      if(inSub!==wasSub){wasSub=inSub;if(inSub){scene.fog.color.setHex(0x1a100a);scene.fog.density=.028;if(hemi)hemi.intensity=1.3;window.__rainOn=false;}else{$('tsel').onchange&&$('tsel').onchange();}}
      beac.forEach((b,i)=>b.visible=Math.sin(T*3+i*1.7)>0);
      oc.forEach(c=>{const off=c.dir>0?2.2:-2.2,ah=PS(c.s+c.dir*7,off),bl=Math.hypot(p.x-ah[0],p.z-ah[1])<3.5&&p.y<2;c.sp=c.sp===undefined?c.v:c.sp;c.sp+=((bl?0:c.v)-c.sp)*Math.min(1,dt*(bl?4:1.2));c.s+=c.dir*c.sp*dt;
       const a=PS(c.s,off);c.g.position.set(a[0],.35,a[1]);c.g.rotation.y=a[2]+(c.dir>0?0:Math.PI);
       const dx=p.x-a[0],dz=p.z-a[1],d=Math.hypot(dx,dz);if(p.y<1.4&&d<1.8&&d>.01){p.x+=dx/d*(1.8-d);p.z+=dz/d*(1.8-d);}});
      flick.forEach(m=>{m.material.opacity=Math.random()<.04?.35:1;});
      if(!inSub)return;
      flames.forEach((f,i)=>{const s=1.8+Math.sin(T*14+i*3)*.25+Math.random()*.15;f.scale.set(s,s*1.25,1);});
      sflick.forEach(m=>{m.material.opacity=Math.random()<.05?.25:1;});
      if(Math.random()<dt*.6)beep(1400+Math.random()*600,.03,'sine',.03);
      subNpc.forEach(n=>{n.mx.update(dt);const dx=p.x-n.root.position.x,dz=p.z-n.root.position.z;if(dx*dx+dz*dz<64){const d=Math.atan2(dx,dz)-n.root.rotation.y;n.root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*3);}});
      walk.forEach(w=>{w.mx.update(dt);const t=w.pts[w.k],r=w.root.position,dx=t[0]-r.x,dz=t[1]-r.z,L=Math.hypot(dx,dz);if(L<.35){w.k=(w.k+1)%w.pts.length;return;}
       const nx=r.x+dx/L*w.v*dt,nz=r.z+dz/L*w.v*dt;if(window.__npcCanMove&&!window.__npcCanMove(nx,nz,.36,0)){w.k=(w.k+1)%w.pts.length;return;}
       r.x=nx;r.z=nz;const d=Math.atan2(dx,dz)-w.root.rotation.y;w.root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*6);});};
    
  context.liveTick = liveTick;
    scope.captureGlobals();
    context.events?.emit('district:built', { name: 'expanded-world' });
    return () => scope.dispose();
  } catch (error) {
    scope.captureGlobals();
    scope.dispose();
    throw new Error('Falha ao construir o distrito expanded-world: ' + error.message, { cause: error });
  }
}
