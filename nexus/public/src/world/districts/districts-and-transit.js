import { beginDistrictScope } from '../district-scope.js';

/** Distrito districts-and-transit: builder nativo com dependências explícitas e descarte próprio. */
export function build(context) {
  if (!context) throw new TypeError('build(context) exige o contexto do NEXUS.');
  const { $: $, C, F, KX, S, THREE, add, addCol, beep, building, camPos, closeTerm, colliders, glow, glowTex, objective, occ, player, scene, signMesh, toast, roadNetwork, vehicleRegistry } = context;
  const document = context.document;
  const ImageCtor = context.ImageCtor;
  if (typeof ImageCtor !== 'function') throw new TypeError('Districts & Transit requer ImageCtor injetado.');
  const marketStalls = [], marketStalls2 = [], zoneNpcs = [], walkers = [];
  let industrialState = null, skyState = null;
  const registeredRouteNames = [];
  const vehicleDisposers = [];
  const scope = beginDistrictScope(context, 'districts-and-transit');
  const spawnNPC = (index, animation, x, z, rotation = 0, y = 0) => {
    const npc = context.robots.createNPC(index, animation, x, z, rotation);
    npc.root.position.y = y; context.addNPC(npc);
    scope.registerDispose(() => { context.removeNPC(npc); npc.dispose?.(); });
    return npc;
  };
  try {
    
     const H=Math.PI/2,CY=0x00E5FF,MG=0xFF00A8,YE=0xFCEE0A,OR=0xFF7A1A,rnd=(a,b)=>a+Math.random()*(b-a),IM={};
     const T=(k,rx,ry,s=true)=>{const i=IM[k]||(IM[k]=new ImageCtor());if(!i.src)i.src=KX[k];const t=new THREE.Texture(i);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(s)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;t.repeat.set(rx,ry);
      if(i.complete&&i.naturalWidth)t.needsUpdate=true;else i.addEventListener('load',()=>t.needsUpdate=true);return t;};
     const bas=c=>new THREE.MeshBasicMaterial({color:c}),std=(c,r=.7,m=.3)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
     const box=(w,h,d,x,y,z,m,o)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);k.position.set(x,y,z);scene.add(k);if(o)occ.push(k);return k;};
     const save=()=>context.save?.();
     let rc=0;const road=(cx,cz,w,d,tex)=>{const m=new THREE.MeshStandardMaterial({map:T(tex||'asp',w/4,d/4),color:tex?0x9a8f86:0xa0a8bc,roughness:.55,metalness:.25});if(!tex){m.roughnessMap=T('aspr',w/4,d/4,false);m.userData.wet=true;}
      const p=new THREE.Mesh(new THREE.PlaneGeometry(w,d),m);p.rotation.x=-H;p.position.set(cx,.025+(rc+=.0004),cz);scene.add(p);};
     const strip=(x,z,w,l,c)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,l),bas(c));m.rotation.x=-H;m.position.set(x,.05,z);scene.add(m);return m;};
     const curveRoad=(points,width,material)=>{const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(points[0][0],.043,points[0][1]),new THREE.Vector3(points[1][0],.043,points[1][1]),new THREE.Vector3(points[2][0],.043,points[2][1]));const count=36,verts=[],uv=[],idx=[];for(let i=0;i<=count;i++){const t=i/count,p=curve.getPoint(t),tan=curve.getTangent(t),nx=-tan.z,nz=tan.x;verts.push(p.x+nx*width/2,p.y,p.z+nz*width/2,p.x-nx*width/2,p.y,p.z-nz*width/2);uv.push(t,0,t,1);if(i<count){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}}const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(verts,3));geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geo.setIndex(idx);geo.computeVertexNormals();const mesh=new THREE.Mesh(geo,material);mesh.material.side=THREE.DoubleSide;scene.add(mesh);return curve;};
     const curveLaneGuides=(curve,width,accent)=>{
      const edge=(side)=>{const pts=[];for(let i=0;i<=36;i++){const t=i/36,p=curve.getPoint(t),v=curve.getTangent(t),nx=-v.z,nz=v.x;pts.push(new THREE.Vector3(p.x+nx*side*(width/2-.16),.085,p.z+nz*side*(width/2-.16)));}const path=new THREE.CatmullRomCurve3(pts);const line=new THREE.Mesh(new THREE.TubeGeometry(path,48,.035,5,false),bas(accent));scene.add(line);};
      edge(-1);edge(1);
      const L=curve.getLength(),dashMat=bas(0xc5d2df);for(let d=1.8;d<L-1;d+=3.4){const t=curve.getUtoTmapping(0,d),p=curve.getPoint(t),v=curve.getTangent(t),mark=new THREE.Mesh(new THREE.BoxGeometry(.1,.022,1.1),dashMat);mark.position.set(p.x,.091,p.z);mark.rotation.y=Math.atan2(v.x,v.z);scene.add(mark);}
     };
     const band=(x,z,w,d,h,i)=>{[8,Math.min(24,h-3)].forEach(y=>box(w+.3,.25,d+.3,x,y,z,bas(i%2?MG:CY)));};
     const o3=new THREE.Object3D(),cc=new THREE.Color();
     // Faixas centrais discretas: melhor leitura visual das pistas, sem poluir as interseções.
     const laneMat=bas(0xb7c6d4),laneMarks=[];
     for(let v=-62;v<=62;v+=9){if(Math.abs(v)<14)continue;laneMarks.push([v,-68,3.2,.11],[v,68,3.2,.11],[-68,v,.11,3.2],[68,v,.11,3.2]);}
     laneMarks.forEach(([x,z,w,d])=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,.018,d),laneMat);m.position.set(x,.073,z);scene.add(m);});
     // postes instanciados com cor
     function lamps(list,col){const n=list.length,pm=new THREE.InstancedMesh(new THREE.CylinderGeometry(.12,.16,6,6),std(0x1b2236,.5,.6),n),hm=new THREE.InstancedMesh(new THREE.BoxGeometry(.9,.15,.45),bas(0xffe9c0),n),
      gm=new THREE.InstancedMesh(new THREE.PlaneGeometry(9,9),new THREE.MeshBasicMaterial({map:glowTex,transparent:true,opacity:.5,blending:THREE.AdditiveBlending,depthWrite:false}),n);
      list.forEach((p,i)=>{o3.rotation.set(0,0,0);o3.scale.set(1,1,1);o3.position.set(p[0],3,p[1]);o3.updateMatrix();pm.setMatrixAt(i,o3.matrix);o3.position.set(p[0],6.1,p[1]);o3.updateMatrix();hm.setMatrixAt(i,o3.matrix);
       o3.rotation.x=-H;o3.position.set(p[0],.06,p[1]);o3.updateMatrix();gm.setMatrixAt(i,o3.matrix);gm.setColorAt(i,cc.setHex(col[i%col.length]));});scene.add(pm,hm,gm);}
     const group=(x,z,ry,y=0)=>{const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=ry;scene.add(g);return g;};
     const lbox=(g,w,h,d,x,y,z,m)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);k.position.set(x,y,z);g.add(k);return k;};
     const wp=(x,z,ry,lx,lz)=>{const c=Math.cos(ry),s=Math.sin(ry);return[x+lx*c+lz*s,z-lx*s+lz*c];};
     const wcol=(x,z,ry,lx,lz,w,d,h,y=0)=>{const q=wp(x,z,ry,lx,lz),sw=Math.abs(Math.sin(ry))>.5,c=addCol(q[0],q[1],sw?d:w,sw?w:d,h+y);if(y)c.y0=y;return c;};
     const plats=[],anim=[],fl=[],metroDoors=[];let bar,opt,flr;
     // NPCs respeitam o mesmo volume de colisão do mundo: nunca atravessam paredes, bancas ou máquinas.
     // O teste de navegação é um serviço do WorldContext; não existe callback global.
     // ================= TRÁFEGO EM ROTAS =================
     const arc=(r,a0,a1,st)=>{const o=[],d=a1<a0?-1:1;for(let a=a0;d>0?a<=a1:a>=a1;a+=d*st)o.push([r*Math.cos(a*Math.PI/180),r*Math.sin(a*Math.PI/180)]);return o;};
     const ringA=arc(12.6,66,-162,12),S66=[[1.5,66],[1.5,24],[3,16.5]];
     const loopAsphalt=new THREE.MeshStandardMaterial({map:T('asp',2,2),roughness:.62,metalness:.22,color:0x9ba3b2});
     const loopCorners=[
      [[-98,-39],[-98,-46],[-91,-46]], [[-77,-46],[-70,-46],[-70,-39]], [[-70,39],[-70,46],[-77,46]], [[-91,46],[-98,46],[-98,39]],
      [[70,-39],[70,-46],[77,-46]], [[91,-46],[98,-46],[98,-39]], [[98,39],[98,46],[91,46]], [[77,46],[70,46],[70,39]],
      [[344,-35],[344,-43],[352,-43]], [[448,-43],[456,-43],[456,-35]], [[456,35],[456,43],[448,43]], [[352,43],[344,43],[344,35]]
     ];
     loopCorners.forEach((pts,i)=>{const curve=curveRoad(pts, i>=8?8:6,loopAsphalt);curveLaneGuides(curve,i>=8?8:6,i>=8?0xff174f:i<4?0xff00a8:0x00e5ff);});
     const makeRoute=(name,vertices,radius)=>{const result=roadNetwork.createClosedRoute(name,vertices,radius);registeredRouteNames.push(name);return result;};
     const RT={
      cw:makeRoute('cw',[[-66,-66],[66,-66],[66,66],[-66,66]],9),ccw:makeRoute('ccw',[[-70,70],[70,70],[70,-70],[-70,-70]],9),
      r2:makeRoute('r2',[...S66,...arc(12.6,66,30,12),[16,1.5],[20,1.5],[20,13.5],[66,13.5],[66,66]],5),
      r3:makeRoute('r3',[...ringA,[-20,-1.5],[-20,7.5],[-66,7.5],[-66,-66],[66,-66],[66,66],...S66],5),
      ring:makeRoute('ring',arc(10.6,360,12,12),0),
      market:makeRoute('market',[[-98,-46],[-70,-46],[-70,46],[-98,46]],7),
      industry:makeRoute('industry',[[70,-46],[98,-46],[98,46],[70,46]],7),
      under:makeRoute('under',[[344,-43],[456,-43],[456,43],[344,43]],8)
     };
     const cars=[],CS=[['cw',0,7],['cw',.5,7],['ccw',0,8],['ccw',.33,8],['ccw',.66,8],['r2',0,6],['r2',.4,6],['r2',.75,6],['r3',.1,6.5],['r3',.55,6.5],['ring',0,5],['ring',.5,5],
      ['market',0,5.1],['market',.27,5.3],['market',.55,5.2],['market',.8,4.9],
      ['industry',.08,5.2],['industry',.34,5.4],['industry',.62,5.1],['industry',.86,4.8],
      ['under',.02,5.6],['under',.28,5.8],['under',.55,5.6],['under',.8,5.4],
      ['cw',.75,5.8,'police'],['market',.43,5.4,'police'],['industry',.48,5.4,'police'],['under',.48,5.7,'police']];
     CS.forEach(([routeName,fraction,speed,role],index)=>{
      const record=vehicleRegistry.acquireRecord('road',()=>({g:new THREE.Group()}),(item,phase={})=>{
       while(item.g.children.length)item.g.remove(item.g.children[0]);
       item.g.visible=false;item.g.position.set(0,0,0);item.g.rotation.set?.(0,0,0);
       item.g.userData.assetReady=false;item.g.userData.nexusAsset=null;item.g.userData.policeLights=null;
      });
      const g=record.g;g.visible=false;scene.add(g);
      Object.assign(record,{R:RT[routeName],routeName,s:fraction*RT[routeName].N,v:speed*.6,vm:speed+rnd(-.45,.45),a:0,x:0,z:0,stuck:0,isPolice:role==='police',fleetIndex:index});
      cars.push(record);
     });
     // ================= CARROS VOADORES =================
     const fg=[new THREE.BoxGeometry(3.4,.5,1.4),new THREE.BoxGeometry(.1,.14,.4),new THREE.PlaneGeometry(12,.7)],fm=[std(0x151b2c,.3,.8),bas(0xffffff),bas(0xff2040)];
     const FL=[['x',-68,28,1,15],['x',68,31,-1,14],['z',68,34,1,16],['z',-68,26,-1,13],['x',-20,100,1,24],['x',20,110,-1,22],['z',-20,105,1,26],['z',20,95,-1,23],['x',-96,92,1,20],['z',96,98,-1,19],['x',96,125,-1,28],['z',-96,120,1,27]],fly=[];
     FL.forEach(([ax,fx,y,dr,sp],i)=>{
      const record=vehicleRegistry.acquireRecord('aerial',()=>({g:new THREE.Group()}),(item)=>{
       while(item.g.children.length)item.g.remove(item.g.children[0]);
       item.g.visible=false;item.g.position.set(0,0,0);item.g.rotation.set?.(0,0,0);
       item.g.userData.assetReady=false;item.g.userData.nexusAsset=null;item.g.userData.policeLights=null;
      });
      const g=record.g;g.add(new THREE.Mesh(fg[0],fm[0]));[-.45,.45].forEach(z=>{const l=new THREE.Mesh(fg[1],fm[1]);l.position.set(1.75,0,z);g.add(l);});
      const tl=new THREE.Mesh(fg[1],fm[2]);tl.scale.set(1,1,4);tl.position.set(-1.75,0,0);g.add(tl);
      const ac=[CY,MG,YE][i%3],tr=new THREE.Mesh(fg[2],new THREE.MeshBasicMaterial({color:ac,transparent:true,opacity:.55,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide}));tr.position.x=-7.5;g.add(tr);
      const u=new THREE.Mesh(new THREE.PlaneGeometry(3.4,2),new THREE.MeshBasicMaterial({map:glowTex,color:ac,transparent:true,opacity:.7,blending:THREE.AdditiveBlending,depthWrite:false}));u.rotation.x=-H;u.position.y=-.35;g.add(u);
      scene.add(g);Object.assign(record,{ax,fx,y,dr,sp,u:rnd(-170,170),i,fleetIndex:i});fly.push(record);});
     // O tráfego aéreo também é atualizado pelo TrafficSystem.
     context.trafficRuntime.cars=cars;
     context.trafficRuntime.fly=fly;
     context.trafficRuntime.routes=RT;
     context.trafficRuntime.player=player;
     context.trafficRuntime.colliders=colliders;
     context.trafficRuntime.npcInstances=context.npcInstances;
     context.trafficRuntime.beep=(...args)=>beep(...args);
     vehicleDisposers.push(vehicleRegistry.registerMany('road',cars));
     vehicleDisposers.push(vehicleRegistry.registerMany('aerial',fly));
     // ================= HELPERS: barraca, menu, metrô =================
     const SM=std(0x2a2018,.8,.3),GD=[0xff5f8a,0x00E5FF,0xFCEE0A,0x7bff9d],corr=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d');g.fillStyle='#6b4a36';g.fillRect(0,0,64,64);for(let x=0;x<64;x+=8){g.fillStyle=x%16?'#5a3d2c':'#7a5640';g.fillRect(x,0,5,64);}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.encoding=THREE.sRGBEncoding;return t;})();
     const tm=c=>{const t=corr.clone();t.needsUpdate=true;t.repeat.set(2,1.5);return new THREE.MeshStandardMaterial({map:t,color:c,roughness:.8,metalness:.5});};
     function stall(x,z,ry,col,name,ac,y=0){const g=group(x,z,ry,y),m=tm(col);lbox(g,3.4,1,1,0,.5,.9,SM);lbox(g,3.8,2.8,.2,0,1.4,-1.8,m);const r=lbox(g,4,.12,3.4,0,3,-.2,m);r.rotation.x=-.18;
      // Products sit on the counter (top y=1.0): crates, canisters and packaged neon goods.
      for(let i=0;i<3;i++){const hue=GD[(i+(Math.abs(x+z)|0))%4],product=new THREE.Mesh(i===1?new THREE.CylinderGeometry(.17,.17,.32,8):new THREE.BoxGeometry(.42,.3,.34),bas(hue));product.position.set(-.95+i*.95,1.16,.88);g.add(product);}
      const register=lbox(g,.38,.24,.28,.95,1.12,.45,std(0x101725,.4,.8));register.rotation.y=-.18;const b=new THREE.Mesh(new THREE.SphereGeometry(.14,8,6),bas(0xffd9a0));b.position.set(0,2.6,.7);g.add(b);
      const s=signMesh(name,ac,3.4,.85,0,3.55,1.5,0);scene.remove(s);g.add(s);s.material.transparent=true;fl.push(s);wcol(x,z,ry,0,.9,3.4,1,1,y);wcol(x,z,ry,0,-1.8,3.8,.2,2.8,y);
      const q=wp(x,z,ry,0,2.7);const gl=glow(q[0],q[1],ac===C.cy?CY:ac===C.mg?MG:YE,7);gl.position.y=y+.05;return{vp:wp(x,z,ry,0,1.55),ip:q,ry:ry};}
     const mpanel=(title,line,opts)=>{context.termOpen=true;document.exitPointerLock&&document.exitPointerLock();$('shn').textContent=title;$('shl').textContent=line;const g=$('shg');g.innerHTML='';
      opts.forEach(([t,f])=>{const b=document.createElement('button');b.textContent=t;b.onclick=()=>{closeTerm();f();};g.appendChild(b);});$('shc').textContent='';$('shop').classList.remove('hide');};
     const go=(x,z,yw,y=0)=>{player.position.set(x,y,z);context.vy=0;context.yaw=yw;beep(300,.5,'sawtooth',.1);camPos.set(x,y+3,z+6);};
     function metro(x,z,ry){const g=group(x,z,ry),em=std(0x111827,.5,.5);[-2,2].forEach(a=>lbox(g,.5,3.4,.5,a,1.7,0,em));lbox(g,4.8,.5,.6,0,3.6,0,bas(CY));
      const s=signMesh('METRÔ',C.cy,4.6,1.2,0,4.7,.1,0);scene.remove(s);g.add(s);
      const glass= new THREE.MeshStandardMaterial({color:0x123b52,emissive:0x00bcd4,emissiveIntensity:.18,transparent:true,opacity:.62,metalness:.65,roughness:.16,side:THREE.DoubleSide});
      const left=lbox(g,1.9,2.7,.09,-.95,1.35,-.22,glass.clone()),right=lbox(g,1.9,2.7,.09,.95,1.35,-.22,glass.clone());
      [-1,1].forEach(side=>{const edge=lbox(g,.055,2.7,.12,side*.95,1.35,-.29,bas(CY));edge.userData.doorEdge=true;});
      const lc=wcol(x,z,ry,-.95,-.22,1.9,.22,2.7),rc=wcol(x,z,ry,.95,-.22,1.9,.22,2.7),gate=wcol(x,z,ry,0,-.22,3.9,.24,2.7);
      const door={x,z,ry,y:0,left,right,lc,rc,gate,open:0,target:0};metroDoors.push(door);
      const q=wp(x,z,ry,0,2.35);glow(q[0],q[1],CY,10);
      add(q[0],q[1],3,'Descer ao metrô',()=>{go(200,-1,Math.PI);F.metro=true;toast('Estação Central');objective();save();},0,()=>player.position.x<100&&player.position.y<10,2.4);}
     function updateMetroDoors(dt,p){metroDoors.forEach(d=>{const dist=Math.hypot(p.x-d.x,p.z-d.z),onLevel=Math.abs((p.y||0)-d.y)<3;d.target=onLevel&&dist<7.4?1:0;d.open+=(d.target-d.open)*Math.min(1,dt*6.5);const slide=1.72*d.open;d.left.position.x=-.95-slide;d.right.position.x=.95+slide;
       const update=(c,lx)=>{const q=wp(d.x,d.z,d.ry,lx,-.22),sw=Math.abs(Math.sin(d.ry))>.5,w=1.9,dep=.22;c.x0=q[0]-(sw?dep:w)/2;c.x1=q[0]+(sw?dep:w)/2;c.z0=q[1]-(sw?w:dep)/2;c.z1=q[1]+(sw?w:dep)/2;c.off=d.open>.88;};
       update(d.lc,-.95-slide);update(d.rc,.95+slide);d.gate.off=d.open>.88;
      });}
     // painel de destinos na estação
     add(200,-4.2,2.8,'Painel de destinos',()=>mpanel('LINHA 01 // DESTINOS','Para onde vamos?',[['Central District',()=>go(32,37,0)],['Neon Market',()=>go(-98,44,0)],['Zona Industrial',()=>go(98,44,0)],['Sky District (praça)',()=>go(12,-84,Math.PI)],['Submundo',()=>{go(400,44,0);F.sub=true;}]]),0,()=>player.position.x>100&&player.position.x<300,2.6);
     // ================= NEON MARKET (oeste) =================
     {const CXn=-98;road(-98,0,10,104,'gra');road(-83,9,22,6);road(-68,9,8,6);
      const marketRoadMat=new THREE.MeshStandardMaterial({map:T('gra',2.5,2.5),color:0x8c94a8,roughness:.78,metalness:.12});const marketCurve=curveRoad([[-98,0],[-98,9],[-89,9]],6.2,marketRoadMat);
      curveLaneGuides(marketCurve,6.2,CY);
      const marketTie=curveRoad([[-68,9],[-66,9],[-66,7.5]],5.2,marketRoadMat);curveLaneGuides(marketTie,5.2,MG);
      [-103,-93].forEach(x=>{strip(x,0,.14,104,x<-98?MG:CY);});
      for(let x=-66;x<=-22;x+=8){if(x>-76&&x<-58)continue;const d=new THREE.Mesh(new THREE.BoxGeometry(1.35,.022,.09),bas(0xc5d2df));d.position.set(x,.081,9);scene.add(d);}
      lamps([[-103,-48],[-93,-48],[-103,-16],[-93,-16],[-103,16],[-93,16],[-103,48],[-93,48]].map(p=>p),[MG,CY,YE]);
      const hs=[40,55,35,60,45,50,38,58,44,52,36,48];
      [-45,-27,-9,9,27,45].forEach((z,i)=>{building(-112.5,z,9,14,hs[i],0,true);band(-112.5,z,9,14,hs[i],i);});
      [-45,-27,-9,27,45].forEach((z,i)=>{building(-84,z,8,14,hs[i+6],0,true);band(-84,z,8,14,hs[i+6],i+1);});
      // portais
      [-52,52].forEach(z=>{[-5.5,5.5].forEach(a=>{box(.8,8,.8,CXn+a,4,z,std(0x1b2236,.5,.6),1);addCol(CXn+a,z,.8,.8,8);});box(12,1.2,.8,CXn,8.4,z,bas(MG),1);const s=signMesh('NEON MARKET',C.cy,10,2.2,CXn,10.4,z,0);s.material.transparent=true;s.material.side=THREE.DoubleSide;fl.push(s);});
      // Árvores sintéticas: copas facetadas, anéis LED e troncos com colisão.
      const neonTree=(x,z,color,h=3.8)=>{const g=new THREE.Group(),tr=new THREE.Mesh(new THREE.CylinderGeometry(.16,.26,h*.62,7),std(0x152b35,.72,.38));tr.position.y=h*.31;g.add(tr);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(h*.35,1),new THREE.MeshStandardMaterial({color:0x152a38,emissive:color,emissiveIntensity:.16,roughness:.76,flatShading:true}));crown.position.y=h*.82;g.add(crown);for(let i=0;i<3;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry(h*(.24+i*.045),.035,5,18),bas(color));ring.rotation.x=Math.PI/2;ring.position.y=h*(.55+i*.16);g.add(ring);}g.position.set(x,0,z);scene.add(g);addCol(x,z,.52,.52,h*.65);return g;};
      [[-76,-34],[ -76,-20],[-76,24],[-76,38]].forEach((p,i)=>neonTree(p[0],p[1],[MG,CY,YE,MG][i],3.3+(i%2)*.7));
      // lanternas penduradas
      const ln=new THREE.InstancedMesh(new THREE.SphereGeometry(.25,8,6),new THREE.MeshBasicMaterial({color:0xffffff}),40);let n=0;[-36,-12,12,36].forEach(z=>{for(let k=0;k<10;k++){o3.position.set(-103+k*1.11,5.2-Math.sin(k/9*Math.PI)*.0+Math.sin(k/9*Math.PI)*-.5,z);o3.rotation.set(0,0,0);o3.scale.set(1,1,1);o3.updateMatrix();ln.setMatrixAt(n,o3.matrix);ln.setColorAt(n,cc.setHex([MG,CY,YE,OR][k%4]));n++;}});scene.add(ln);
      const NM=[['Mei Dumplings','Idle_Neutral',[['Dumplings holográficos',7,'i'],['Ramen sintético',6,'ramen']],['Dumplings frescos, ainda piscando.']],['Takeo Cyberware','Idle_Neutral',[['Implante de visão (réplica)',45,'i'],['Kit de reparo',15,'i']],['Peças de segunda mão, garantia de primeira.']],
       ['Sana Chá','Idle_Neutral',[['Chá de neon',4,'i'],['Estimulante',24,'boost']],['Um chá antes de se perder no mercado.']],['DJ Hex','Wave',[['Disco de vinil holo',18,'i']],['Esse beat vem direto da Árvore.']],
       ['Boutique Aya','Idle_Neutral',[['Jaqueta neon amarela',32,'tint:'+YE],['Jaqueta neon laranja',32,'tint:'+OR]],['Brilhe mais que os anúncios.']],['Drones do Kuro','Idle_Neutral',[['Drone de estimação',60,'i'],['Peça de drone',9,'i']],['Este aqui late. Quer dizer, zumbe.']],
       ['Livraria Dados','Idle_Neutral',[['Diário de rota',8,'i'],['Mapa do Mercado',10,'i']],['Livros de verdade. Quase ninguém lembra do cheiro.']],['Saquê Quântico','Idle_Neutral',[['Dose de coragem',10,'i'],['Néon-cola',3,'i']],['Só serve para quem lembra o caminho de volta.']]];
      const cols=[0x6a7a8a,0x7a5a4a,0x4a6a7a,0x8a6a3a],ac=[C.mg,C.cy,C.ye];
      [-38.5,-27.5,-16.5,-5.5,5.5,16.5,27.5,38.5].forEach((z,i)=>{const stallData=stall(-105.5,z,H,cols[i%4],NM[i][0].toUpperCase().slice(0,14),ac[i%3]);marketStalls.push({s:stallData,d:NM[i]});});
      const NM2=[['Ramen 24H','Idle_Neutral',[['Ramen picante',8,'ramen'],['Caldo sintético',5,'i']],['O caldo está quente. As câmeras, nem tanto.']],['Câmbio Zero','Idle_Neutral',[['Créditos digitais',12,'i']],['Troco dados por créditos. Sem perguntas.']],['Eletrônicos K-9','Wave',[['Chip neural',26,'i'],['Bateria compacta',11,'i']],['Tudo testado. Quase tudo.']],['Tatuagem Holo','Idle_Neutral',[['Tatuagem luminosa',22,'tint:'+MG]],['A tinta aparece melhor depois da meia-noite.']],['Noodles da Yumi','Idle_Neutral',[['Noodles de algas',7,'i'],['Néon-cola',3,'i']],['Receita da minha avó. Servida por uma impressora.']],['Holo-Foto','Wave',[['Retrato holográfico',15,'i']],['Uma lembrança que não ocupa espaço.']]];
      [-38.5,-27.5,-16.5,-5.5,27.5,38.5].forEach((z,i)=>{const name=['RAMEN 24H','CÂMBIO','ELETRÔNICOS','TATUAGEM','NOODLES','HOLO-FOTO'][i],stallData=stall(-90.5,z,-H,cols[(i+1)%4],name,ac[(i+1)%3]);marketStalls2.push({s:stallData,d:NM2[i]});});
      metro(-98,50,0);}
     // ================= ZONA INDUSTRIAL (leste) =================
     {road(98,0,8,112);road(83,12.5,22,5);road(69.5,12.5,5,5);
      const industrialRoadMat=new THREE.MeshStandardMaterial({map:T('asp',2.5,2.5),color:0x9298a6,roughness:.8,metalness:.12});const industrialCurve=curveRoad([[98,3],[88.5,3],[83,12.5]],5.2,industrialRoadMat);
      curveLaneGuides(industrialCurve,5.2,OR);
      const industrialTie=curveRoad([[69.5,12.5],[67.2,12.5],[66,13.5]],4.8,industrialRoadMat);curveLaneGuides(industrialTie,4.8,YE);
      [94,102].forEach(x=>strip(x,0,.14,112,OR));
      for(let x=26;x<=66;x+=8){if(x>64)continue;const d=new THREE.Mesh(new THREE.BoxGeometry(1.35,.022,.09),bas(0xc5d2df));d.position.set(x,.081,12.5);scene.add(d);}
      lamps([-48,-32,-16,0,16,32,48].flatMap(z=>[[94,z],[102,z]]),[OR]);
      const hm=std(0x2b3038,.7,.5),mk=[[111.5,-38,12,26,16],[111.5,-4,12,24,20],[111.5,32,12,28,14]];
      mk.forEach(([x,z,w,d,h],i)=>{building(x,z,w,d,h,0,true);for(let k=0;k<3;k++)box(w,3,d/3-.4,x,h+1.5,z-d/3+k*d/3,hm,0).rotation.z=.0;band(x,z,w,d,h,i);box(2.4,34,2.4,x-2,17,z-d/2+3,hm,1);box(2.8,.6,2.8,x-2,34.2,z-d/2+3,bas(0xff2040));});
      // tanques
      [-46,-34,-22].forEach(z=>{const t=new THREE.Mesh(new THREE.CylinderGeometry(3.5,3.5,10,16),std(0x4a5260,.5,.7));t.position.set(86,5,z);scene.add(t);occ.push(t);addCol(86,z,7,7,10);const r=new THREE.Mesh(new THREE.TorusGeometry(3.55,.1,6,24),bas(OR));r.rotation.x=H;r.position.set(86,7,z);scene.add(r);});
      for(let z=-50;z<=-18;z+=8)box(.5,7,.5,91,3.5,z,hm,0);const pp=new THREE.Mesh(new THREE.CylinderGeometry(.35,.35,34,8),std(0x7a3a1a,.6,.6));pp.rotation.x=H;pp.position.set(91,6.5,-34);scene.add(pp);
      // pátio de contêineres
      for(let i=0;i<14;i++){const x=79+(i%2)*7.5,z=22+Math.floor(i/2)*6.5,c=[0x7a3a2a,0x3a5a7a,0x6a6a3a,0x5a3a6a][i%4];box(6,2.6,2.4,x,1.3,z,tm(c),1);addCol(x,z,6,2.4,2.6);if(i%2){box(6,2.6,2.4,x,3.9,z,tm(c^0x202020),1);}}
      // Vegetação tecnológica no pátio, fora da faixa de tráfego e dos contêineres.
      const indTrees=[[74,-50],[74,-28],[74,44],[74,60]];indTrees.forEach(([x,z],i)=>{const g=new THREE.Group(),tr=new THREE.Mesh(new THREE.CylinderGeometry(.15,.23,2.3,7),std(0x202d38,.8,.25)),cr=new THREE.Mesh(new THREE.IcosahedronGeometry(1.05,1),new THREE.MeshStandardMaterial({color:0x152b3b,emissive:i%2?CY:OR,emissiveIntensity:.17,flatShading:true}));tr.position.y=1.15;cr.position.y=2.8;g.add(tr,cr);for(let k=0;k<2;k++){const ring=new THREE.Mesh(new THREE.TorusGeometry(.72+k*.22,.035,5,18),bas(i%2?CY:OR));ring.rotation.x=H;ring.position.y=1.75+k*.48;g.add(ring);}g.position.set(x,0,z);scene.add(g);addCol(x,z,2.25,2.25,4.1);});
      signMesh('FERRO-VELHO // 24H',CY,6,1.2,105.3,8,-38,H);signMesh('RECUPERAÇÃO DE DADOS',MG,7,1.2,105.3,11,32,H);
      // guindaste
      [93,103].forEach(x=>box(.8,14,.8,x,7,-12,hm,1));box(11,.8,1,98,14.4,-12,std(0xFCEE0A,.6,.4),0);const trol=box(1.4,.6,1.4,98,13.8,-12,hm,0),hook=box(.8,.8,.8,98,9,-12,bas(OR),0),cab=box(.1,5,.1,98,11.8,-12,hm,0);
      // braços robóticos
      const arms=[[103,-30],[103,24]].map(([x,z])=>{const b=new THREE.Mesh(new THREE.CylinderGeometry(.8,1,.8,10),hm);b.position.set(x,.4,z);scene.add(b);addCol(x,z,1.8,1.8,4.2);const a1=new THREE.Object3D();a1.position.set(x,.8,z);scene.add(a1);
       const s1=new THREE.Mesh(new THREE.BoxGeometry(.5,3,.5),std(0xFCEE0A,.6,.4));s1.position.y=1.5;a1.add(s1);const a2=new THREE.Object3D();a2.position.y=3;a1.add(a2);const s2=new THREE.Mesh(new THREE.BoxGeometry(.4,.4,2.8),std(0xFCEE0A,.6,.4));s2.position.z=1.4;a2.add(s2);return{a1,a2};});
      // empilhadeiras
      const fk=[[-10,100],[28,96]].map(([z,x],i)=>{const g=new THREE.Group();const body=new THREE.Mesh(new THREE.BoxGeometry(1.4,1,2.2),std(0xFCEE0A,.6,.4));const fork=new THREE.Mesh(new THREE.BoxGeometry(.9,1.6,.2),hm);fork.position.set(0,.8,1.2);g.add(body,fork);g.position.set(x,.6,z);scene.add(g);addCol(x,z,1.8,2.8,2.5);return{g,z0:z,i};});
      // vapor das chaminés
      const NV=120,vp=new Float32Array(NV*3),vg=new THREE.BufferGeometry(),src=mk.map(m=>[m[0]-2,m[1]-m[3]/2+3]);for(let i=0;i<NV;i++)vp.set([0,rnd(0,14),0],i*3);vg.setAttribute('position',new THREE.BufferAttribute(vp,3));
      const sp=new THREE.Points(vg,new THREE.PointsMaterial({size:5,map:glowTex,color:0x9aa0aa,transparent:true,opacity:.25,depthWrite:false}));scene.add(sp);
      // portal, válvulas, metrô
      [-3,3].forEach(a=>{box(.7,7,.7,80,3.5,12.5+a,std(0x1b2236,.5,.6),1);addCol(80,12.5+a,.7,.7,7);});box(.8,1,8,80,7.5,12.5,bas(OR),1);const gs=signMesh('ZONA INDUSTRIAL',C.ye,7.6,1.6,79.5,9,12.5,-H);gs.material.transparent=true;fl.push(gs);
      F.valves=F.valves||0;const vd={};[[80.5,-46],[80.5,-34],[80.5,-22]].forEach(([x,z],i)=>{const v=new THREE.Mesh(new THREE.TorusGeometry(.6,.12,6,12),bas(0xff2040));v.position.set(x,1.6,z);v.rotation.y=H;scene.add(v);vd[i]=0;
       add(x,z,2.4,'Girar válvula',()=>{if(vd[i])return;vd[i]=1;v.material.color.setHex(0x00ff88);F.valves++;beep(300+i*150,.2,'sawtooth',.1);if(F.valves>=3){F.ind=true;S.cr+=30;toast('Pressão restabelecida! +30 créditos.');if(context.questSystem){if(context.questSystem.getState('industry').status!=='active')context.questSystem.start('industry');context.questSystem.complete('industry');}objective();save();}else toast('Válvula '+F.valves+'/3 aberta.');},0,()=>!vd[i],1.9);});
      metro(98,50,0);
      industrialState={trol,hook,cab,arms,fk,vp,vg,src,NV,sp};}
     // ================= SKY DISTRICT (norte) =================
     {road(0,-84,8,36);road(0,-98,60,36,'gra');lamps([[-10,-82],[12,-82],[-24,-96],[26,-96]],[CY,MG]);
      const dk=std(0x131a2b,.4,.7),D=[[0,-98,36,22],[-30,-98,16,16],[30,-98,16,16],[0,-113,20,8]],Y=40;
      D.forEach(([x,z,w,d])=>{box(w,.6,d,x,Y-.3,z,dk,1);plats.push([x-w/2,x+w/2,z-d/2,z+d/2,Y]);strip(x,z,w-1,.12,CY).position.y=Y+.02;});
      box(4.4,.5,5,-20,Y-.25,-98,dk,1);box(4.4,.5,5,20,Y-.25,-98,dk,1);plats.push([-22.2,-17.8,-100.5,-95.5,Y],[17.8,22.2,-100.5,-95.5,Y]);
      // grades com colisão elevada
      const rail=(x,z,w,d)=>{box(w,1.1,d,x,Y+.55,z,bas(CY),0);const c=addCol(x,z,w,d,Y+1.3);c.y0=Y;};
      rail(0,-87.2,36,.3);rail(-18.1,-91,.3,8);rail(-18.1,-105,.3,8);rail(18.1,-91,.3,8);rail(18.1,-105,.3,8);rail(-14,-109,8,.3);rail(14,-109,8,.3);rail(-9.8,-113,.3,8);rail(9.8,-113,.3,8);rail(0,-117.2,20,.3);
      rail(-30,-106.2,16,.3);rail(-30,-89.8,16,.3);rail(-38.1,-98,.3,16);rail(30,-106.2,16,.3);rail(30,-89.8,16,.3);rail(38.1,-98,.3,16);rail(-21.9,-103.3,.3,5.5);rail(-21.9,-92.7,.3,5.5);rail(21.9,-103.3,.3,5.5);rail(21.9,-92.7,.3,5.5);
      // torres cenário
      [[-48,-100,12,12,58],[48,-100,12,12,62],[-20,-125,14,10,52],[22,-126,14,10,56]].forEach((b,i)=>{building(b[0],b[1],b[2],b[3],b[4],0,i<2);band(...b,i);});
      const ss=signMesh('SKY DISTRICT',C.cy,16,3.5,0,52,-126,0);ss.material.transparent=true;fl.push(ss);
      // elevador
      const el=new THREE.Mesh(new THREE.CylinderGeometry(2.4,2.4,Y,16,1,true),new THREE.MeshBasicMaterial({color:CY,transparent:true,opacity:.14,side:THREE.DoubleSide,depthWrite:false}));el.position.set(-10,Y/2,-92);scene.add(el);addCol(-10,-92,1,1,Y);
      const cabin=box(2,2.4,2,-10,1.2,-92,bas(MG),0);
      add(-10,-90,3,'Subir à Sky District',()=>{go(0,-91,Math.PI,Y);F.sky2=true;toast('Sky District');objective();save();},0,()=>player.position.y<10,2.6);
      add(0,-90,3,'Descer à praça',()=>go(-10,-87,0),0,()=>player.position.y>30&&player.position.z>-95,Y+2.4);
      // jardim, bar, mirante
      const tgm=new THREE.CylinderGeometry(.1,.18,2.4,8),cgm=new THREE.IcosahedronGeometry(1.1,1),cms=[CY,MG].map(c=>new THREE.MeshBasicMaterial({color:c,wireframe:true,transparent:true,opacity:.85})),crowns=[];
      [[-14,-92],[14,-92],[-14,-104],[14,-104],[-30,-92],[30,-92],[-30,-104],[30,-104]].forEach(([x,z],i)=>{const g=new THREE.Group(),tr=new THREE.Mesh(tgm,std(0x111a2b,.5,.6)),cr=new THREE.Mesh(cgm,cms[i%2]);tr.position.y=1.2;cr.position.y=3.2;g.add(tr,cr);g.position.set(x,Y,z);scene.add(g);crowns.push(cr);});
      bar=stall(-8,-104,Math.PI,0x2a3a5a,'BAR AURORA',C.mg,Y);opt=stall(8,-104,Math.PI,0x3a2a5a,'ÓPTICA ZENITH',C.cy,Y);flr=stall(0,-93.5,0,0x2a5a3a,'FLORES DIGITAIS',C.ye,Y);
      const tel=new THREE.Mesh(new THREE.CylinderGeometry(.1,.1,1.4,6),bas(CY));tel.position.set(0,Y+.7,-114);scene.add(tel);
      add(0,-114,2.6,'Usar telescópio',()=>{toast('Do alto: a Árvore de Dados pulsa ao sul, o Submundo é só um brilho laranja sob o chão.');F.sky2=true;beep(700,.2);},0,()=>player.position.y>30,Y+1.8);
      metro(12,-80,Math.PI);skyState={crowns,cabin};}
     // ================= NPCs dos novos distritos =================
     const SK=[['Bar Aurora','Idle_Neutral',[['Coquetel aurora',14,'i'],['Néon-cola',3,'i']],['A melhor vista pelo pior preço.']],['Óptica Zenith','Idle_Neutral',[['Óculos holo',28,'i'],['Jaqueta neon ciano',32,'tint:'+CY]],['Para ver o que a cidade esconde.']],['Flores Digitais','Wave',[['Semente de dados',20,'i']],['Plante e a árvore cresce em você.']]];
     const place=(n,anim,x,z,ry,y=0)=>spawnNPC(n,anim,x,z,ry,y);
     const addVendor=({s,d},i)=>{
      const v={n:d[0],g:d[2],l:d[3]},npc=place(i,d[1],s.vp[0],s.vp[1],s.ry);
      addCol(s.vp[0],s.vp[1],.7,.7,2);zoneNpcs.push(npc);
      add(s.ip[0],s.ip[1],2.4,'Comerciar com '+d[0],()=>context.openShop?.(v),0,()=>true,2.6);
     };
     marketStalls.forEach((item,i)=>addVendor(item,i+1));
     marketStalls2.forEach((item,i)=>addVendor(item,i+9));
     const talk=(n,an,x,z,ry,name,lines,y=0)=>{
      const npc=place(n,an,x,z,ry,y);zoneNpcs.push(npc);addCol(x,z,.7,.7,2);
      const vendor={n:name,l:lines,g:0};
      add(x,z+(Math.cos(ry)>0?2.2:-2.2),2.4,'Conversar com '+name,()=>context.openShop?.(vendor),0,()=>Math.abs(player.position.y-y)<8,y+2.6);
     };
     talk(3,'Idle_Neutral',-108.4,-30,Math.PI,'Mãe Luz',['Aqui todo mundo perde algo. Eu vendo o que acharam.']);
     talk(5,'Wave',-88.1,20,Math.PI,'Kenji',['Ouvi dizer que o mercado nunca fecha.','Cuidado com o Doc Vex, lá embaixo.']);
     talk(2,'Idle_Neutral',-108.4,35,0,'Rina',['Sigo o cheiro do ramen todas as noites.']);
     talk(6,'Idle_Neutral',-88.1,-12,Math.PI,'Velho Sato',['Já fui engenheiro da Corporação. Hoje vendo sorte.']);
     talk(4,'Idle_Neutral',90,16,Math.PI,'Mestre Turno',['Três válvulas, três tanques. Faça rápido, a pressão sobe.']);
     talk(1,'Idle_Neutral',103.2,-18,H,'Operária Zia',['A fumaça vira nuvem. A nuvem vira chuva ácida.']);
     talk(7,'Wave',91.8,44,0,'Gus Ferro-Velho',['Compro tudo que brilha. Menos o que me olha de volta.']);
     talk(3,'Idle_Neutral',0,-115,0,'Guia Sky',['Aqui em cima o ar é limpo. Só não olhe para baixo.'],40);
     SK.forEach((definition,index)=>{
      const stallData=[bar,opt,flr][index],vendor={n:definition[0],g:definition[2],l:definition[3]};
      const npc=place(index+2,definition[1],stallData.vp[0],stallData.vp[1],stallData.ry,40);
      addCol(stallData.vp[0],stallData.vp[1],.7,.7,2).y0=40;zoneNpcs.push(npc);
      add(stallData.ip[0],stallData.ip[1],2.4,'Comerciar com '+definition[0],()=>context.openShop?.(vendor),0,()=>player.position.y>30,42.6);
     });
     // Três vendedores das bancas de lona, usando o mesmo rig low-poly do jogador.
     (context.gameplay?.vendors||[]).forEach((vendor,index)=>{
      const npc=place(10+index,'Idle_Neutral',vendor.x,vendor.z,vendor.ry||0);
      zoneNpcs.push(npc);addCol(vendor.x,vendor.z,.62,.62,1.95);
     });
     const addWalker=(points,speed,index,y=0)=>{
      const npc=place(index,'Walk',points[0][0],points[0][1],0,y);
      walkers.push({...npc,pts:points,k:1,v:speed,y});
     };
     [[[-108.4,-44],[-108.4,44]],[[-88.1,44],[-88.1,-44]],[[-108.4,-40],[-108.4,40],[-107.8,40],[-107.8,-40]],[[-88.1,-38],[-88.1,38],[-87.7,38],[-87.7,-38]]].forEach((points,i)=>addWalker(points,.85+i*.12,i+2));
     [[[103.2,-50],[103.2,50]],[[91.8,-12],[91.8,50]],[[103.2,45],[91.8,45],[91.8,34]]].forEach((points,i)=>addWalker(points,.9+i*.12,i+1));
     [[[-14,-92],[14,-92],[14,-104],[-14,-104]],[[-30,-95],[-30,-101]],[[30,-101],[30,-95]]].forEach((points,i)=>addWalker(points,.9+i*.1,i+4,40));
     // ================= tick =================
     const syncWorldColliders=()=>{
      const near=(a,b)=>Math.abs(a-b)<.3;
      for(const obj of occ){
       if(!obj||!obj.isObject3D)continue;
       obj.updateMatrixWorld(true);
       const b=new THREE.Box3().setFromObject(obj);
       if(!Number.isFinite(b.min.x)||!Number.isFinite(b.min.z))continue;
       const w=b.max.x-b.min.x,d=b.max.z-b.min.z,h=b.max.y-b.min.y;
       if(w<.28||d<.28||h<.45||w>18||d>18||h>32)continue;
       const x=(b.min.x+b.max.x)/2,z=(b.min.z+b.max.z)/2;
       if(Math.abs(x)>120||Math.abs(z)>120)continue;
       const duplicate=colliders.some(c=>near((c.x0+c.x1)/2,x)&&near((c.z0+c.z1)/2,z)&&near(c.x1-c.x0,w)&&near(c.z1-c.z0,d));
       if(!duplicate)colliders.push({x0:b.min.x,x1:b.max.x,z0:b.min.z,z1:b.max.z,h:b.max.y,y0:b.min.y,off:false});
      }
     };
     syncWorldColliders();
     scope.registerUpdate((Tm,dt)=>{const p=player.position;
      for(const q of plats){if(p.x>q[0]&&p.x<q[1]&&p.z>q[2]&&p.z<q[3]&&context.vy<=0&&p.y<q[4]+.05&&p.y>q[4]-.6){p.y=q[4];context.vy=0;context.grounded=true;break;}}
      if(p.x<-78&&p.x>-118)F.nm=true;if(p.x>78&&p.x<118)F.indv=true;if(p.z<-78&&Math.abs(p.x)<60)F.sky2=F.sky2||p.y>30;
      fl.forEach(m=>{m.material.opacity=Math.random()<.04?.35:1;});
      const near=(x,z,r)=>(p.x-x)*(p.x-x)+(p.z-z)*(p.z-z)<r*r;
      if(near(-98,0,75)||near(98,0,80)||near(0,-100,70)){zoneNpcs.forEach(n=>{const r=n.root.position;if(near(r.x,r.z,60)){n.mx.update(dt);const dx=p.x-r.x,dz=p.z-r.z;if(dx*dx+dz*dz<49&&Math.abs(p.y-r.y)<8){const d=Math.atan2(dx,dz)-n.root.rotation.y;n.root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*3);}}});
       walkers.forEach(w=>{const r=w.root.position;if(!near(r.x,r.z,60))return;w.mx.update(dt);const t=w.pts[w.k],dx=t[0]-r.x,dz=t[1]-r.z,L=Math.hypot(dx,dz);if(L<.35){w.k=(w.k+1)%w.pts.length;return;}const step=Math.min(L,w.v*dt),nx=r.x+dx/L*step,nz=r.z+dz/L*step;if(!context.canNPCMove(nx,nz,.36,w.y||0)){w.k=(w.k+1)%w.pts.length;return;}r.x=nx;r.z=nz;const d=Math.atan2(dx,dz)-w.root.rotation.y;w.root.rotation.y+=Math.atan2(Math.sin(d),Math.cos(d))*Math.min(1,dt*6);});}
      updateMetroDoors(dt,p);
      const I=industrialState;if(I&&p.x>40){const t=Math.sin(Tm*.4);I.trol.position.x=98+t*4.5;I.hook.position.x=98+t*4.5;I.cab.position.x=98+t*4.5;I.hook.position.y=9+Math.sin(Tm*.8)*1.5;I.cab.scale.y=1+Math.sin(Tm*.8)*.3;
       I.arms.forEach((a,i)=>{a.a1.rotation.y=Math.sin(Tm*.8+i)*1.2;a.a2.rotation.x=Math.sin(Tm*1.3+i)*.6;});I.fk.forEach(f=>{f.g.position.z=f.z0+Math.sin(Tm*.3+f.i)*10;f.g.rotation.y=Math.cos(Tm*.3+f.i)>0?0:Math.PI;});
       const a=I.vp;for(let i=0;i<I.NV;i++){let y=a[i*3+1]+dt*(2+(i%5)*.4);if(y>16){y=0;const s=I.src[i%3];a[i*3]=s[0]+rnd(-.8,.8);a[i*3+2]=s[1]+rnd(-.8,.8);}a[i*3+1]=y+0;if(a[i*3]===0&&a[i*3+2]===0){const s=I.src[i%3];a[i*3]=s[0];a[i*3+2]=s[1];}a[i*3+1]=y;}
       I.sp.position.y=34;I.vg.attributes.position.needsUpdate=true;}
      const S2=skyState;if(S2){S2.cabin.position.y=21+Math.sin(Tm*.5)*19.5;S2.crowns.forEach((c,i)=>c.rotation.y=Tm*.4+i);}});

    scope.capture();
    context.events?.emit('district:built', { name: 'districts-and-transit' });
    return () => { vehicleDisposers.splice(0).forEach(dispose => dispose()); roadNetwork.removeMany(registeredRouteNames); return scope.dispose(); };
  } catch (error) {
    vehicleDisposers.splice(0).forEach(dispose => dispose());
    roadNetwork.removeMany(registeredRouteNames);
    scope.dispose();
    throw new Error('Falha ao construir o distrito districts-and-transit: ' + error.message, { cause: error });
  }
}
