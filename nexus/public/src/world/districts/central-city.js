import { beginDistrictScope } from '../district-scope.js';

/** Distrito central-city: builder nativo com dependências explícitas e descarte próprio. */
export function build(context) {
  if (!context) throw new TypeError('build(context) exige o contexto do NEXUS.');
  const { C, F, THREE, add, addCol, beep, building, colliders, glow, glowTex, grid, npc, occ, player, plight, scene, sign, signMesh, toast, vehicleRegistry } = context;
  const vehicleDisposers = [];
  const scope = beginDistrictScope(context, 'central-city');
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
     [[5.5,13.5],[-5.5,13.5],[5.5,30],[-5.5,30],[5.5,-18],[-5.5,-14],[17,5.5],[-17,5.5],[17,-5.5],[-17,-5.5]].forEach(([x,z],i)=>{const g=new THREE.Group(),tr=new THREE.Mesh(tgm,tmm),cr=new THREE.Mesh(cgm,cms[i%2]),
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
     // ---- tráfego orbital, compartilhando o mesmo registry de veículos GLB.
     const cars=[[11.3,1,.5,CY],[12.8,-1,.42,MG],[11.3,1,.6,0xFCEE0A]].map(([radius,dir,speed,accent],i)=>{
      const record=vehicleRegistry.acquireRecord('orbital',()=>({g:new THREE.Group()}),(item,phase={})=>{
       while(item.g.children.length)item.g.remove(item.g.children[0]);
       item.g.visible=phase.phase==='acquire';
       item.g.position.set(0,0,0);item.g.rotation.set?.(0,0,0);
       item.g.userData.assetReady=false;item.g.userData.nexusAsset=null;
      });
      const g=record.g;scene.add(g);
      Object.assign(record,{r:radius,rt:radius,cr:speed,v:0,a:i*2.1,dir,accent,i,fleetIndex:i});
      return record;
     });
     const unregisterOrbital=vehicleRegistry.registerMany('orbital',cars);
     vehicleDisposers.push(unregisterOrbital);

     const spawnNPC=(index,animation,x,z,rotation=0)=>{
      const instance=context.robots.createNPC(index,animation,x,z,rotation);
      context.addNPC(instance);
      scope.registerDispose(()=>{context.removeNPC(instance);instance.dispose?.();});
      return instance;
     };
     const talk=context.data.centralNpcDialogues||[];
     const standSpecs=[[4.5,22,-.85,'Wave'],[-24.2,8,-2.29,'Idle_Neutral'],[10,-31.5,0,'Idle_Neutral']];
     const stands=standSpecs.map(([x,z,rotation,animation],i)=>{
      addCol(x,z,.7,.7,2);
      let lineIndex=0;
      add(x,z,2.4,'Conversar',()=>{const lines=talk[i]||['A cidade não dorme. Apenas troca de turno.'];toast(lines[lineIndex++%lines.length]);beep(380+i*60,.08,'triangle',.1);},0,()=>true,2.6);
      return spawnNPC(i,animation,x,z,rotation);
     });
     const ring=offset=>Array.from({length:20},(_,k)=>{const a=offset+k/20*Math.PI*2;return[Math.cos(a)*8.4,Math.sin(a)*8.4];});
     const walkerSpecs=[[ring(0),1.5],[ring(Math.PI),1.8],[[[4.2,15],[4.2,32],[-4.2,32],[-4.2,15]],1.6],[[[16,-4],[27,-4],[27,4],[16,4]],1.4],[[[-16,-4],[-27,-4],[-27,4],[-16,4]],1.7]];
     const walkers=walkerSpecs.map(([points,speed],i)=>({
      ...spawnNPC(i+3,'Walk',points[0][0],points[0][1],0),points,speed,index:1,
     }));
     const rotateToward=(instance,target,dt)=>{
      const dx=target.x-instance.root.position.x,dz=target.z-instance.root.position.z;
      if(dx*dx+dz*dz<49){const delta=Math.atan2(dx,dz)-instance.root.rotation.y;instance.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*3);}
     };
     scope.registerUpdate((T,dt)=>{
      tt.offset.y=-(T*.12)%1;cMat.size=.5+Math.sin(T*2)*.08+pulse*.4;tl.intensity=1.6+Math.sin(T*1.5)*.3+pulse*3;pulse=Math.max(0,pulse-dt*.5);
      rings[0].rotation.z=T*.5;rings[1].rotation.z=-T*.4;label.rotation.y=T*.25;
      for(let i=0;i<NS;i++){let y=sp[i*3+1]+sv[i]*dt;if(y>27)y=.3;sp[i*3+1]=y;}sg.attributes.position.needsUpdate=true;
      for(let i=0;i<NV;i++){let y=vp[i*3+1]+dt*(.6+(i%5)*.15);if(y>4.5)y=0;vp[i*3+1]=y;}vg.attributes.position.needsUpdate=true;
      context.trafficPresentation?.updateOrbitalCars(cars,dt);
      crowns.forEach((c,i)=>c.rotation.y=T*.4+i);flick.forEach(m=>{m.material.opacity=Math.random()<.04?.35:1;});
      if(context.paused||context.termOpen||player.position.x>100)return;
      stands.forEach(n=>{n.mx?.update(dt);rotateToward(n,player.position,dt);});
      walkers.forEach(w=>{
       w.mx?.update(dt);const root=w.root.position,target=w.points[w.index],dx=target[0]-root.x,dz=target[1]-root.z,L=Math.hypot(dx,dz);
       if(L<.35){w.index=(w.index+1)%w.points.length;return;}
       const nx=root.x+dx/L*w.speed*dt,nz=root.z+dz/L*w.speed*dt;
       if(!context.canNPCMove(nx,nz,.38,0)){w.index=(w.index+1)%w.points.length;return;}
       root.x=nx;root.z=nz;const delta=Math.atan2(dx,dz)-w.root.rotation.y;w.root.rotation.y+=Math.atan2(Math.sin(delta),Math.cos(delta))*Math.min(1,dt*6);
      });
     });
    scope.capture();
    context.events?.emit('district:built', { name: 'central-city' });
    return () => { vehicleDisposers.splice(0).forEach(dispose => dispose()); return scope.dispose(); };
  } catch (error) {
    vehicleDisposers.splice(0).forEach(dispose => dispose());
    scope.dispose();
    throw new Error('Falha ao construir o distrito central-city: ' + error.message, { cause: error });
  }
}
