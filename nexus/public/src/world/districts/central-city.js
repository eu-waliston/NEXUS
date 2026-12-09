import { beginDistrictScope } from '../district-scope.js';
import { stepWalker } from '../../systems/npc/walker-nav.js';
import { loadCharacterRoster, resolveClip } from '../../systems/npc/character-roster.js';

/** Distrito central-city: builder nativo com dependências explícitas e descarte próprio. */
export function build(context) {
  if (!context) throw new TypeError('build(context) exige o contexto do NEXUS.');
  const { C, F, THREE, add, addCol, beep, building, colliders, glow, glowTex, grid, npc, occ, player, plight, scene, sign, signMesh, toast, vehicleRegistry } = context;
  let liveTick = context.liveTick;
  let npcInit = context.npcInit;
  let npcTick = context.npcTick;
  const vehicleDisposers = [];
  const scope = beginDistrictScope(context, 'central-city', { globalKeys: ['__nexusLegacyCars'] });
  try {
    
     const H=Math.PI/2,rnd=(a,b)=>a+Math.random()*(b-a),CY=0x00E5FF,MG=0xFF00A8;
     grid.visible=false;
     // ---- ruas
     const road=new THREE.MeshStandardMaterial({color:0x06080f,roughness:.22,metalness:.55}),walk=new THREE.MeshStandardMaterial({color:0x151b2b,roughness:.7,metalness:.2});
     const flat=(geo,mat,x,y,z)=>{const m=new THREE.Mesh(geo,mat);m.rotation.x=-H;m.position.set(x,y,z);scene.add(m);return m;};
     flat(new THREE.RingGeometry(7.6,14.4,72),road,0,.022,0);
     [-1,1].forEach(s=>{flat(new THREE.PlaneGeometry(6,20),road,0,.02,s*24);flat(new THREE.PlaneGeometry(14,6),road,s*21,.02,0);
      [-1,1].forEach(t=>{flat(new THREE.PlaneGeometry(2,20),walk,t*4,.03,s*24);flat(new THREE.PlaneGeometry(14,2),walk,s*21,.03,t*4);});});
     const strip=(x,z,w,l,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,.04,l),new THREE.MeshBasicMaterial({color:c}));m.position.set(x,.045,z);scene.add(m);};
     [-1,1].forEach(s=>{strip(3,s*24,.12,20,CY);strip(-3,s*24,.12,20,MG);strip(s*21,3,14,.12,CY);strip(s*21,-3,14,.12,MG);});
     flat(new THREE.RingGeometry(7.5,7.75,64),new THREE.MeshBasicMaterial({color:CY}),0,.05,0);
     const mk=[];
     [-1,1].forEach(s=>{for(let z=16;z<=33;z+=3)mk.push([0,s*z,0,.18,1.4]);for(let x=16;x<=27;x+=3)mk.push([s*x,0,H,.18,1.4]);
      for(let i=-2;i<=2;i++){mk.push([i,s*15.8,0,.5,2.2]);mk.push([s*15.8,i,H,.5,2.2]);}});
     for(let i=0;i<24;i++){const a=i/24*Math.PI*2;mk.push([Math.cos(a)*11,Math.sin(a)*11,-a,.18,1.4]);}
     const im=new THREE.InstancedMesh(new THREE.BoxGeometry(1,.02,1),new THREE.MeshBasicMaterial({color:0xcfe9ff,transparent:true,opacity:.55}),mk.length),o3=new THREE.Object3D();
     mk.forEach((m,i)=>{o3.position.set(m[0],.04,m[1]);o3.rotation.set(0,m[2],0);o3.scale.set(m[3],1,m[4]);o3.updateMatrix();im.setMatrixAt(i,o3.matrix);});scene.add(im);
     // ---- Árvore de Dados (central)
     const isl=new THREE.Mesh(new THREE.CylinderGeometry(7.4,7.6,.2,48),new THREE.MeshStandardMaterial({color:0x0a1020,roughness:.4,metalness:.5}));isl.position.y=.1;scene.add(isl);

     // ---- Fonte ao redor da Árvore: água no lugar do antigo musgo da ilha (a árvore e as raízes não mudam).
     const waterY=.215;
     const rim=new THREE.Mesh(new THREE.TorusGeometry(7.45,.15,8,96),new THREE.MeshStandardMaterial({color:0x18263a,emissive:CY,emissiveIntensity:.18,metalness:.7,roughness:.3}));rim.rotation.x=H;rim.position.y=.27;scene.add(rim);
     const waterNormal=(()=>{const S=128,cv=document.createElement('canvas');cv.width=cv.height=S;const g=cv.getContext('2d'),img=g.createImageData(S,S),k=2.2,TAU=Math.PI*2;
      const hf=(x,y)=>Math.sin(x/S*TAU*3)*Math.sin(y/S*TAU*2)*.5+Math.sin((x+y)/S*TAU*5)*.3+Math.sin((x-2*y)/S*TAU*7)*.2;
      for(let y=0;y<S;y++)for(let x=0;x<S;x++){const dx=hf(x+1,y)-hf(x-1,y),dy=hf(x,y+1)-hf(x,y-1);let nx=-dx*k,ny=-dy*k,nz=1;const l=Math.hypot(nx,ny,nz);nx/=l;ny/=l;nz/=l;const i=(y*S+x)*4;img.data[i]=(nx*.5+.5)*255;img.data[i+1]=(ny*.5+.5)*255;img.data[i+2]=(nz*.5+.5)*255;img.data[i+3]=255;}
      g.putImageData(img,0,0);const t=new THREE.CanvasTexture(cv);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return t;})();
     const waterMat=new THREE.MeshStandardMaterial({color:0x07455c,emissive:0x0088b0,emissiveIntensity:.3,metalness:.15,roughness:.06,transparent:true,opacity:.74,normalMap:waterNormal,depthWrite:false});waterMat.normalScale.set(.55,.55);
     waterMat.polygonOffset=true;waterMat.polygonOffsetFactor=-1;waterMat.polygonOffsetUnits=-4;
     const water=new THREE.Mesh(new THREE.CircleGeometry(7.3,72),waterMat);water.rotation.x=-H;water.position.y=waterY;water.renderOrder=2;scene.add(water);
     // luzes submersas
     for(let i=0;i<12;i++){const a=i/12*Math.PI*2,lamp=new THREE.Mesh(new THREE.CircleGeometry(.2,12),new THREE.MeshBasicMaterial({color:i%2?MG:CY}));lamp.rotation.x=-H;lamp.position.set(Math.cos(a)*5.6,.205,Math.sin(a)*5.6);scene.add(lamp);}
     // ondulações que partem do tronco
     const ripples=[0,1,2,3].map(i=>{const m=new THREE.Mesh(new THREE.RingGeometry(.97,1,72),new THREE.MeshBasicMaterial({color:0xbff8ff,transparent:true,opacity:0,depthWrite:false,blending:THREE.AdditiveBlending}));m.rotation.x=-H;m.position.y=waterY+.012;m.renderOrder=3;scene.add(m);return{m,off:i/4};});
     // gotas dos jatos em arco (12 bicos ao redor do tronco)
     const ND=240,dpos=new Float32Array(ND*3),dgeo=new THREE.BufferGeometry(),drops=[];
     for(let i=0;i<ND;i++)drops.push({a:(i%12)/12*Math.PI*2+rnd(-.05,.05),vr:rnd(1.6,2.6),vy:rnd(3.4,4.6),ph:Math.random()*1.7});
     dgeo.setAttribute('position',new THREE.BufferAttribute(dpos,3));
     const dropPts=new THREE.Points(dgeo,new THREE.PointsMaterial({size:.2,map:glowTex,color:0xcff8ff,transparent:true,opacity:.9,depthWrite:false,blending:THREE.AdditiveBlending}));dropPts.frustumCulled=false;scene.add(dropPts);
     const fountainTick=(T,dt)=>{waterNormal.offset.set((T*.018)%1,(T*.012)%1);waterMat.emissiveIntensity=.3+Math.sin(T*1.7)*.06+pulse*.5;
      ripples.forEach(r=>{const u=(T*.22+r.off)%1,rad=2.7+u*4.5;r.m.scale.set(rad,rad,1);r.m.material.opacity=Math.sin(u*Math.PI)*.38;});
      const life=1.7,g=9.8;for(let i=0;i<ND;i++){const d=drops[i],t=(T+d.ph)%life,rr=2.5+d.vr*t,y=waterY+.2+d.vy*t-.5*g*t*t*.55;const vis=y>=waterY;dpos[i*3]=Math.cos(d.a)*rr;dpos[i*3+1]=vis?y:-5;dpos[i*3+2]=Math.sin(d.a)*rr;}
      dgeo.attributes.position.needsUpdate=true;};
     const tc=document.createElement('canvas');tc.width=128;tc.height=256;const tg2=tc.getContext('2d');tg2.fillStyle='#050a14';tg2.fillRect(0,0,128,256);tg2.font='14px monospace';
     for(let y=0;y<256;y+=16)for(let x=0;x<128;x+=12){tg2.fillStyle=Math.random()<.5?'#00E5FF':'#0a5a6a';tg2.fillText(Math.random()<.5?'0':'1',x+2,y+13);}
     const tt=new THREE.CanvasTexture(tc);tt.wrapS=tt.wrapT=THREE.RepeatWrapping;tt.repeat.set(4,5);tt.encoding=THREE.sRGBEncoding;
     const trunkM=new THREE.MeshStandardMaterial({map:tt,emissiveMap:tt,emissive:0xffffff,emissiveIntensity:.9,color:0x334455,roughness:.5,metalness:.5});
     const trunk=new THREE.Mesh(new THREE.CylinderGeometry(1.3,2.3,28,20,1,true),trunkM);trunk.position.y=14;scene.add(trunk);occ.push(trunk);addCol(0,0,4.6,4.6,40);
     const bm=new THREE.MeshStandardMaterial({color:0x0d1526,emissive:CY,emissiveIntensity:.35,metalness:.6,roughness:.4}),tips=[new THREE.Vector3(0,29,0)];
     for(let i=0;i<7;i++){const piv=new THREE.Object3D(),th=.9+rnd(0,.5),len=10;piv.rotation.y=i*.9;piv.position.y=15+(i%3)*3;
      const g=new THREE.CylinderGeometry(.2,.5,len,8);g.translate(0,len/2,0);const br=new THREE.Mesh(g,bm);br.rotation.z=-th;piv.add(br);scene.add(piv);
      const x=Math.sin(th)*len;tips.push(new THREE.Vector3(x*Math.cos(i*.9),piv.position.y+Math.cos(th)*len,-x*Math.sin(i*.9)));}
     for(let i=0;i<6;i++){const piv=new THREE.Object3D();piv.rotation.y=i*1.05;piv.position.y=.3;const g=new THREE.CylinderGeometry(.15,.6,6,8);g.translate(0,3,0);const r=new THREE.Mesh(g,bm);r.rotation.z=-1.45;piv.add(r);scene.add(piv);}
     const NP=900,cp=new Float32Array(NP*3),cc=new Float32Array(NP*3),col=new THREE.Color();
     for(let i=0;i<NP;i++){const t=tips[i%tips.length],r=Math.random()*4.5,a=Math.random()*6.28,b=Math.acos(rnd(-1,1));
      cp.set([t.x+r*Math.sin(b)*Math.cos(a),t.y+r*Math.cos(b),t.z+r*Math.sin(b)*Math.sin(a)],i*3);col.setHex([CY,MG,0xbff8ff][i%3===0?0:i%3===1?1:2]);cc.set([col.r,col.g,col.b],i*3);}
     const cg=new THREE.BufferGeometry();cg.setAttribute('position',new THREE.BufferAttribute(cp,3));cg.setAttribute('color',new THREE.BufferAttribute(cc,3));
     const cMat=new THREE.PointsMaterial({size:.55,map:glowTex,vertexColors:true,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});scene.add(new THREE.Points(cg,cMat));
     const NS=260,sp=new Float32Array(NS*3),sv=new Float32Array(NS);
     for(let i=0;i<NS;i++){const r=rnd(1.8,9),a=Math.random()*6.28;sp.set([Math.cos(a)*r,Math.random()*26,Math.sin(a)*r],i*3);sv[i]=rnd(.8,2.4);}
     const sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
     scene.add(new THREE.Points(sg,new THREE.PointsMaterial({size:.35,map:glowTex,color:CY,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending})));
     const rings=[[3.6,6,CY],[4.6,14,MG]].map(([r,y,c])=>{const m=new THREE.Mesh(new THREE.TorusGeometry(r,.05,6,48),new THREE.MeshBasicMaterial({color:c}));m.rotation.x=H;m.position.y=y;scene.add(m);return m;});
     const label=new THREE.Mesh(new THREE.CylinderGeometry(3,3,1.2,32,1,true),new THREE.MeshBasicMaterial({map:sign('CENTRAL DE DADOS','#00E5FF',1024,128),side:THREE.DoubleSide}));label.position.y=3.2;scene.add(label);
     const tl=plight(CY,1.6,0,26,0,60);glow(0,0,CY,40);
     let pulse=0,treeN=0;
     add(0,0,5.2,'Acessar Central de Dados',()=>{pulse=1;F.tree=true;[440,660,880].forEach((f,i)=>setTimeout(()=>beep(f,.2,'sine',.12),i*120));
      toast(['Central de Dados: 4,2 PB sincronizados.','Fluxo ascendente estável. Nenhuma intrusão.','Raiz 07 responde: “NEXUS é uma rota.”'][treeN++%3]);},0,()=>true,4.5);
     // ---- árvores digitais menores
     const tgm=new THREE.CylinderGeometry(.1,.18,2.4,8),cgm=new THREE.IcosahedronGeometry(1.1,1),tmm=new THREE.MeshStandardMaterial({color:0x111a2b,emissive:CY,emissiveIntensity:.25,metalness:.6,roughness:.4}),
      cms=[CY,MG].map(c=>new THREE.MeshBasicMaterial({color:c,wireframe:true,transparent:true,opacity:.85})),crowns=[];
     [[8.4,13.5],[-8.4,13.5],[5.5,30],[-5.5,30],[5.5,-18],[-5.5,-14],[17,5.5],[-17,5.5],[17,-5.5],[-17,-5.5]].forEach(([x,z],i)=>{const g=new THREE.Group(),tr=new THREE.Mesh(tgm,tmm),cr=new THREE.Mesh(cgm,cms[i%2]),
      core=new THREE.Mesh(new THREE.SphereGeometry(.3,8,6),new THREE.MeshBasicMaterial({color:i%2?MG:CY}));tr.position.y=1.2;cr.position.y=core.position.y=3.2;g.add(tr,cr,core);g.position.set(x,0,z);scene.add(g);
      addCol(x,z,.5,.5,3);glow(x,z,i%2?MG:CY,6);crowns.push(cr);});
     // ---- skyline, faixas de neon, letreiros
     for(let i=0;i<22;i++){const a=i/22*Math.PI*2+rnd(-.1,.1),r=rnd(150,190),w=rnd(10,22);building(Math.cos(a)*r,Math.sin(a)*r,w,w,rnd(55,150),0,false);}
     colliders.filter(c=>c.h>20&&c.x1-c.x0>8).forEach((c,i)=>{const w=c.x1-c.x0+.3,d=c.z1-c.z0+.3,cx=(c.x0+c.x1)/2,cz=(c.z0+c.z1)/2,cl=i%2?MG:CY;
      [8,Math.min(22,c.h-3)].forEach(y=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,.25,d),new THREE.MeshBasicMaterial({color:cl}));m.position.set(cx,y,cz);scene.add(m);});});
     const flick=[['RAMEN 24H',C.mg,8,2,-27.85,16,25,H],['CYBER-LINK',C.cy,9,2.2,27.85,14,24,-H],['DATA//TREE',C.ye,10,2.5,-14,22,-35.85,0]].map(a=>{const m=signMesh(...a);m.material.transparent=true;return m;});
     // ---- vapor
     const SS=[[-8,8],[9,-8],[2,-20]],NV=90,vp=new Float32Array(NV*3),vg=new THREE.BufferGeometry();
     for(let i=0;i<NV;i++){const s=SS[i%3];vp.set([s[0]+rnd(-.4,.4),rnd(0,4),s[1]+rnd(-.4,.4)],i*3);}
     vg.setAttribute('position',new THREE.BufferAttribute(vp,3));scene.add(new THREE.Points(vg,new THREE.PointsMaterial({size:1.5,map:glowTex,color:0x9fdfff,transparent:true,opacity:.22,depthWrite:false})));
     // ---- tráfego hover em órbita no anel
     const cars=[[11.3,1,.5,CY],[12.8,-1,.42,MG],[11.3,1,.6,0xFCEE0A]].map(([r,dir,w,c],i)=>{const g=new THREE.Group();
      g.add(new THREE.Mesh(new THREE.BoxGeometry(2.6,.5,1.2),new THREE.MeshStandardMaterial({color:0x0f1624,metalness:.7,roughness:.3})));
      const u=new THREE.Mesh(new THREE.BoxGeometry(2.4,.06,1),new THREE.MeshBasicMaterial({color:c}));u.position.y=-.28;g.add(u);
      const hl=new THREE.Mesh(new THREE.BoxGeometry(.1,.14,.8),new THREE.MeshBasicMaterial({color:0xffffff}));hl.position.x=1.3;g.add(hl);scene.add(g);return{g,r,dir,w,a:i*2.1};});
      window.__nexusLegacyCars=cars;
      vehicleDisposers.push(vehicleRegistry.registerMany('orbital',cars));
     liveTick=(T,dt)=>{fountainTick(T,dt);tt.offset.y=-(T*.12)%1;cMat.size=.5+Math.sin(T*2)*.08+pulse*.4;tl.intensity=1.6+Math.sin(T*1.5)*.3+pulse*3;pulse=Math.max(0,pulse-dt*.5);
      rings[0].rotation.z=T*.5;rings[1].rotation.z=-T*.4;label.rotation.y=T*.25;
      for(let i=0;i<NS;i++){let y=sp[i*3+1]+sv[i]*dt;if(y>27)y=.3;sp[i*3+1]=y;}sg.attributes.position.needsUpdate=true;
      for(let i=0;i<NV;i++){let y=vp[i*3+1]+dt*(.6+(i%5)*.15);if(y>4.5)y=0;vp[i*3+1]=y;}vg.attributes.position.needsUpdate=true;
      if(window.__carStep)window.__carStep(cars,dt);
      crowns.forEach((c,i)=>c.rotation.y=T*.4+i);flick.forEach(m=>{m.material.opacity=Math.random()<.04?.35:1;});};
     // ---- NPCs
     const talk=window.NEXUS_DATA.centralNpcDialogues;;
     const rosterReady=loadCharacterRoster();
     npcInit=()=>{rosterReady.then(roster=>{
      // NEXUS 4.5: os NPCs usam o mesmo robô low-poly animado do protagonista.
      // Isso mantém proporções, rig e linguagem visual consistentes; altura-alvo = 1,80 m.
      const source=context.charG.scene;
      source.updateMatrixWorld(true);
      const baseBounds=new THREE.Box3().setFromObject(source);
      const sourceHeight=Math.max(.001,baseBounds.max.y-baseBounds.min.y);
      const npcScale=1.8/sourceHeight;
      const npcOffset=-baseBounds.min.y*npcScale;
      const tints=window.NEXUS_DATA.robotPalettes;;
      window.__nexusNpcInstances=window.__nexusNpcInstances||[];
      const mkN=(i,anim,x,z,ry)=>{
       const root=new THREE.Group();
       // Elenco de modelos (public/models/characters): cada persona usa um modelo; sem elenco, o robô padrão.
       const entry=roster.length?roster[i%roster.length]:null;
       const model=THREE.SkeletonUtils.clone(entry?entry.scene:source);
       model.scale.setScalar(entry?entry.scale:npcScale);
       model.position.y=entry?entry.offset:npcOffset;
       model.traverse(o=>{
        if(o.isMesh&&o.material){
         const tintMaterial=material=>{
          const copy=material.clone();
          if(copy.color&&!entry)copy.color.lerp(new THREE.Color(tints[i%tints.length]),.28);
          return copy;
         };
         o.material=Array.isArray(o.material)
          ? o.material.map(tintMaterial)
          : tintMaterial(o.material);
        }
       });
       root.add(model);
       const accessory=new THREE.MeshStandardMaterial({color:tints[i%tints.length],metalness:.72,roughness:.34,emissive:tints[i%tints.length],emissiveIntensity:.16});
       if(!entry&&i%3===0){const pack=new THREE.Mesh(new THREE.BoxGeometry(.34,.42,.22),new THREE.MeshStandardMaterial({color:0x172131,roughness:.45,metalness:.8}));pack.position.set(0,1.02,-.34);root.add(pack);}
       if(!entry&&i%3===1){const antenna=new THREE.Mesh(new THREE.CylinderGeometry(.025,.035,.22,6),accessory);antenna.position.set(-.18,1.88,0);root.add(antenna);const tip=new THREE.Mesh(new THREE.SphereGeometry(.055,8,6),new THREE.MeshBasicMaterial({color:tints[i%tints.length]}));tip.position.set(-.18,2.01,0);root.add(tip);}
       if(!entry&&i%3===2){const badge=new THREE.Mesh(new THREE.BoxGeometry(.2,.16,.045),accessory);badge.position.set(.22,1.12,.28);root.add(badge);}
       root.position.set(x,0,z);
       root.rotation.y=ry;
       root.scale.setScalar(1);
       scene.add(root);
       const mixer=new THREE.AnimationMixer(model);
       const aliases={Idle_Neutral:['Idle_Neutral','Idle','idle','Stand','Standing'],Walk:['Walk','Walking','walk','Move'],Run:['Run','Running','run','Sprint'],Wave:['Wave','Greet','Interact'],Interact:['Interact','Use','Wave']};
       const clipList=entry?entry.animations:(context.charG.animations||[]),clip=resolveClip(clipList,anim);
       if(clip)mixer.clipAction(clip).play();
       const state={model,mixer,anim};
       const npc={root,mx:{update(dt){if(!state.externalStatic)mixer.update(dt);}},_nexusState:state,_nexusAnim:anim,_nexusModel:entry?entry.name:'default'};window.__nexusNpcInstances.push(npc);return npc;
      };
      const stands=[[6.2,22,-.85,'Wave'],[-24.2,2.4,-2.29,'Idle_Neutral'],[10,-31.5,0,'Idle_Neutral']].map(([x,z,ry,a],i)=>{addCol(x,z,.7,.7,2);let k=0;
       add(x,z,2.4,'Conversar',()=>{toast(talk[i][k++%2]);beep(380+i*60,.08,'triangle',.1);},0,()=>true,2.6);return mkN(i,a,x,z,ry);});
      if(typeof npc!=='undefined'&&npc)npc.visible=false;
      const kiraRobot=mkN(7,'Idle_Neutral',-22,-12,0);stands.push(kiraRobot);
      const ring=a0=>Array.from({length:20},(_,k)=>{const a=a0+k/20*Math.PI*2;return[Math.cos(a)*7,Math.sin(a)*7];});
      const walkers=[[ring(0),1.5],[ring(Math.PI),1.8],[[[6,19],[6,32],[-6,32],[-6,19]],1.6],[[[16,-4],[27,-4],[27,4],[16,4]],1.4],[[[-16,-4],[-27,-4],[-27,4],[-16,4]],1.7]]
       .map(([pts,v],i)=>({pts,v,k:1,...mkN(i+3,'Walk',pts[0][0],pts[0][1],0)}));
      const centralNpcTick=dt=>{if(context.paused||context.termOpen||player.position.x>100)return;const p=player.position;
       stands.forEach(n=>{n.mx.update(dt);const dx=p.x-n.root.position.x,dz=p.z-n.root.position.z;if(dx*dx+dz*dz<49){const d=Math.atan2(dx,dz)-n.root.rotation.y;n.root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*3);}});
       (window.__centralMarketBots||[]).forEach(n=>{n.mx.update(dt);const dx=p.x-n.root.position.x,dz=p.z-n.root.position.z;if(dx*dx+dz*dz<49){const d=Math.atan2(dx,dz)-n.root.rotation.y;n.root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*3);}});
       walkers.forEach(w=>{w.mx.update(dt);stepWalker(w,dt,{radius:.38});});};
      // CORREÇÃO: o tick precisa ser publicado no runtime (context.npcTick). Atribuir só à variável local
      // deixava stands, caminhantes e bots do mercado sem animação e sem movimento. Encadeia com o tick anterior.
      const previousNpcTick=context.npcTick;
      npcTick=dt=>{previousNpcTick?.(dt);centralNpcTick(dt);};
      context.npcTick=npcTick;
      if(window.__npcReady)window.__npcReady(mkN);});};
    
  context.liveTick = liveTick;
  context.npcInit = npcInit;
  context.npcTick = npcTick;
    scope.captureGlobals();
    context.events?.emit('district:built', { name: 'central-city' });
    return () => { vehicleDisposers.splice(0).forEach(dispose => dispose()); return scope.dispose(); };
  } catch (error) {
    vehicleDisposers.splice(0).forEach(dispose => dispose());
    scope.captureGlobals();
    scope.dispose();
    throw new Error('Falha ao construir o distrito central-city: ' + error.message, { cause: error });
  }
}
