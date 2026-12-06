// NEXUS v6.3 — adaptador de compatibilidade, carregado em ordem por src/core/legacy-loader.js.
/* ===== v1.3: texturas PBR (Poly Haven CC0) e carros com física ===== */
(function(){
 const H=Math.PI/2,L=new THREE.TextureLoader(),mx=Math.min(8,renderer.capabilities.getMaxAnisotropy());
 const T=(k,rx,ry,srgb=true)=>{const t=L.load(KX[k]);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(srgb)t.encoding=THREE.sRGBEncoding;t.anisotropy=mx;t.repeat.set(rx,ry);return t;};
 scene.traverse(o=>{if(!o.isMesh||!o.material||!o.material.isMeshStandardMaterial||!o.geometry)return;const g=o.geometry,m=o.material,h=m.color.getHex(),p=g.parameters||{};
  if(h===0x06080f){const rx=g.type==='RingGeometry'?p.outerRadius/2:p.width/4,ry=g.type==='RingGeometry'?p.outerRadius/2:p.height/4,n=m.clone();
   n.map=T('asp',rx,ry);n.roughnessMap=T('aspr',rx,ry,false);n.roughness=.5;n.metalness=.3;n.color.setHex(0xa0a8bc);n.userData.wet=true;o.material=n;}
  else if(h===0x151b2b&&g.type==='PlaneGeometry'){const n=m.clone();n.map=T('gra',p.width/3,p.height/3);n.color.setHex(0x8c94a8);n.roughness=.75;o.material=n;}
  else if(h===0x0a1020&&g.type==='CylinderGeometry'&&p.radiusTop>7){const n=m.clone();n.map=T('moss',4,4);n.color.setHex(0x8a9a8a);n.roughness=.9;n.metalness=0;o.material=n;}});
 ground.material.map=T('gra',80,80);ground.material.color.setHex(0x6c7488);ground.material.metalness=.15;ground.material.roughness=.7;
 // ---- carros: modelo melhorado + física simples
 const gB=new THREE.BoxGeometry(3.55,.42,1.55),gN=new THREE.BoxGeometry(1.08,.24,1.48),gR=new THREE.BoxGeometry(.9,.23,1.48),gC=new THREE.BoxGeometry(1.55,.58,1.16),gW=new THREE.CylinderGeometry(.29,.29,.18,14),gHub=new THREE.CylinderGeometry(.12,.12,.19,12),gS=new THREE.BoxGeometry(.32,.07,1.68),gH=new THREE.BoxGeometry(.1,.12,.34),gT=new THREE.BoxGeometry(.08,.12,1.08);
 const glass=new THREE.MeshStandardMaterial({color:0x071322,emissive:0x0b5368,emissiveIntensity:.38,metalness:.75,roughness:.14}),white=new THREE.MeshBasicMaterial({color:0xe8fbff}),red=new THREE.MeshBasicMaterial({color:0xff244f}),rubber=new THREE.MeshStandardMaterial({color:0x080b12,roughness:.95}),chrome=new THREE.MeshStandardMaterial({color:0x8799ad,metalness:.9,roughness:.22});
 const COL=[0x18263a,0x301327,0x12303a,0x353018,0x31151d],ACC=[0x00E5FF,0xFF00A8,0xFCEE0A,0x00E5FF,0xFF00A8];
 function style(c,i){const g=c.g;while(g.children.length)g.remove(g.children[0]);const ac=new THREE.MeshBasicMaterial({color:ACC[i%5]});const paint=new THREE.MeshStandardMaterial({color:COL[i%5],metalness:.82,roughness:.24});
  const addPart=(geo,mat,x,y,z,rz=0)=>{const m=new THREE.Mesh(geo,mat);m.position.set(x,y,z);m.rotation.z=rz;g.add(m);return m;};
  addPart(gB,paint,0,.12,0);addPart(gN,paint,1.18,.18,0,-.035);addPart(gR,paint,-1.22,.18,0,.025);
  addPart(gC,glass,-.18,.57,0);addPart(new THREE.BoxGeometry(.42,.11,1.18),paint,-.18,.9,0);
  addPart(new THREE.BoxGeometry(.48,.035,1.2),chrome,-.95,.88,0);addPart(gS,paint,-1.48,.48,0);
  addPart(new THREE.BoxGeometry(.13,.18,1.3),paint,1.72,.04,0);addPart(new THREE.BoxGeometry(.16,.2,1.3),paint,-1.72,.04,0);
  [-.48,.48].forEach(z=>{const l=addPart(gH,white,1.78,.18,z);l.material=white;});addPart(gT,red,-1.79,.15,0);
  [[1.12,.62],[1.12,-.62],[-1.12,.62],[-1.12,-.62]].forEach(([x,z])=>{const w=addPart(gW,rubber,x,-.12,z);w.rotation.x=H;const h=addPart(gHub,chrome,x,-.12,z);h.rotation.x=H;});
  addPart(new THREE.BoxGeometry(.55,.06,1.5),ac,-.98,.48,0);addPart(new THREE.BoxGeometry(.06,.04,1.38),ac,.45,.38,0);
  if(i%3===1){addPart(new THREE.BoxGeometry(.62,.07,1.7),paint,-1.58,.62,0);addPart(new THREE.BoxGeometry(.08,.22,.1),chrome,-1.48,.5,.72);addPart(new THREE.BoxGeometry(.08,.22,.1),chrome,-1.48,.5,-.72);}
  if(i%3===2){addPart(new THREE.BoxGeometry(.42,.38,.42),paint,-.95,.55,0);}
  // Sem halo no chão: iluminação emissiva fica apenas nas peças do veículo.
  const headLight=new THREE.Mesh(new THREE.BoxGeometry(.08,.1,.3),new THREE.MeshBasicMaterial({color:0xeafaff}));headLight.position.set(1.78,.18,0);g.add(headLight);
 }
 window.__carStyle=style;const lanes=d=>d>0?[10.6,11.7]:[12.7,13.7];
 function init(cars){while(cars.length<5){const g=new THREE.Group();scene.add(g);cars.push({g,r:12,dir:cars.length%2?-1:1,w:.4,a:cars.length*1.3});}
  cars.forEach((c,i)=>{style(c,i);const l=lanes(c.dir);c.r=c.rt=l[i%2];c.cr=4.3+(i%3)*.9;c.v=c.cr;c.honk=0;c.a=i*1.3;});}
 const blk=(cars,c,r,a)=>{const x=Math.cos(a)*r,z=Math.sin(a)*r;
  for(const k of colliders){if(k.off||k.h<.4||k.x0>100)continue;if(x>k.x0-.9&&x<k.x1+.9&&z>k.z0-.9&&z<k.z1+.9)return true;}
  const p=player.position;if(p.y<2&&Math.hypot(p.x-x,p.z-z)<1.7)return true;
  for(const o of cars)if(o!==c&&o.dir===c.dir&&Math.hypot(o.g.position.x-x,o.g.position.z-z)<2.8)return true;return false;};
 window.__carStep=(cars,dt)=>{if(!cars.__i){cars.__i=1;init(cars);}const T=performance.now()/1000;
  cars.forEach((c,i)=>{const chk=r=>(r===c.rt?[1.5,3,5,3+c.v*.9]:[-2,0,1.5,3,5,3+c.v*.9]).some(d=>blk(cars,c,r,c.a+c.dir*d/r));
   let stop=chk(c.rt);if(stop){const alt=lanes(c.dir).find(r=>Math.abs(r-c.rt)>.5&&!chk(r));if(alt!==undefined){c.rt=alt;stop=false;}}
   const tg=stop?0:c.cr,ac=stop?14:4;c.v+=Math.sign(tg-c.v)*Math.min(Math.abs(tg-c.v),ac*dt);
   c.r+=(c.rt-c.r)*Math.min(1,dt*2.2);c.a+=c.dir*(c.v/c.r)*dt;
   c.g.position.set(Math.cos(c.a)*c.r,.35,Math.sin(c.a)*c.r);c.g.rotation.y=c.dir>0?c.a-H:c.a+H;c.g.rotation.z=0;
   const p=player.position,dx=p.x-c.g.position.x,dz=p.z-c.g.position.z,d=Math.hypot(dx,dz);
   if(stop&&c.v<.4&&d<4&&c.honk<=0){beep(280,.3,'square',.06);c.honk=3;}c.honk-=dt;
   if(p.y<1.4&&d<1.8&&d>.01){p.x+=dx/d*(1.8-d);p.z+=dz/d*(1.8-d);}});};
})();
