// NEXUS v6.3 — adaptador de compatibilidade, carregado em ordem por src/core/legacy-loader.js.
/* ===== NEXUS 5.0: frota GLB CC0 unificada ===== */
(function(){
 const registry=window.NEXUS_VEHICLE_REGISTRY;
 const roots=registry&&typeof registry.getAssetRoots==='function'
  ?registry.getAssetRoots()
  :[...(window.__nexusTrafficCars||[]),...(window.__nexusLegacyCars||[]),...(window.__nexusFlyingCars||[])];
 if(!roots.length||!THREE.GLTFLoader)return;
 // Hide the previous box-built meshes while detailed CC0 models are loading.
 roots.forEach(item=>{if(item&&item.g){item.g.visible=false;item.g.userData.assetReady=false;}});
 const palette=[0xFF00A8,0x00E5FF,0xFCEE0A];
 const assets=[
  {name:'Mint Cyberpunk Sports Car',url:'https://cdn.mint.gg/owned-artifacts/46182b549c806b54ce5651fd30923441cdf2ae8084afff13e207e43b3e695d98',page:'https://mint.gg/free-3d-models/cyberpunk-sports-car'},
  {name:'Mint Black Sports Car',url:'https://cdn.mint.gg/owned-artifacts/976c83fc5cb1b2fa07eb22a3b938efe95ad8bdb77c5e1650950ce33d3a4da6d6',page:'https://mint.gg/pt/modelos-3d-gratis/carro-esportivo-preto'},
  {name:'Mint Silver Sports Car',url:'https://cdn.mint.gg/owned-artifacts/753edc31f9099d776bdec89ead6f6a4b697ec30608512a9e1482f6fb1cfcb6b9',page:'https://mint.gg/pt/modelos-3d-gratis/carro-esportivo-prateado'}
 ];
 const loader=new THREE.GLTFLoader();
 function buildMountedModel(source,index,trafficCar){
  const model=source.clone(true);
  model.traverse(o=>{if(!o.isMesh||!o.material)return;const neutralize=m=>{const c=m.clone();if(c.emissive)c.emissive.setHex(0x000000);if('emissiveIntensity'in c)c.emissiveIntensity=0;if('emissiveMap'in c)c.emissiveMap=null;return c;};o.material=Array.isArray(o.material)?o.material.map(neutralize):neutralize(o.material);});
  model.updateMatrixWorld(true);
  let bounds=new THREE.Box3().setFromObject(model);
  const size=bounds.getSize(new THREE.Vector3());
  const longest=Math.max(size.x,size.z)||1;
  model.scale.setScalar(3.55/longest);
  // The source models use their long axis on Z. Rotate it to face the +X traffic heading.
  model.rotation.y=Math.PI/2;
  model.updateMatrixWorld(true);
  bounds.setFromObject(model);
  const center=bounds.getCenter(new THREE.Vector3());
  model.position.x-=center.x;
  model.position.z-=center.z;
  model.position.y-=bounds.min.y;
  const root=new THREE.Group();
  root.add(model);
  const accent=palette[index%palette.length];
  // Sem plano emissivo sob a carroceria: o asfalto permanece limpo e sem aura artificial.
  const head=new THREE.Mesh(new THREE.BoxGeometry(.1,.07,.94),new THREE.MeshBasicMaterial({color:0xeafaff}));
  head.position.set(1.72,.28,0);root.add(head);
  const tail=new THREE.Mesh(new THREE.BoxGeometry(.09,.075,1.02),new THREE.MeshBasicMaterial({color:0xff264d}));
  tail.position.set(-1.72,.25,0);root.add(tail);
  if(trafficCar&&trafficCar.isPolice){
   const bar=new THREE.Group();bar.position.set(0,.93,0);
   const base=new THREE.Mesh(new THREE.BoxGeometry(.82,.075,.25),new THREE.MeshStandardMaterial({color:0x101827,metalness:.8,roughness:.3}));bar.add(base);
   const red=new THREE.Mesh(new THREE.BoxGeometry(.34,.13,.22),new THREE.MeshBasicMaterial({color:0xff174f}));red.position.x=-.22;bar.add(red);
   const blue=new THREE.Mesh(new THREE.BoxGeometry(.34,.13,.22),new THREE.MeshBasicMaterial({color:0x00aaff}));blue.position.x=.22;bar.add(blue);root.add(bar);root.userData.policeLights={red,blue};
  }
  return root;
 }
 const targetsForAsset=assetIndex=>roots.filter((_,i)=>i%assets.length===assetIndex);
 assets.forEach((asset,assetIndex)=>{
  loader.load(asset.url,gltf=>{
   // Road, orbital and aerial traffic share the same detailed CC0 model fleet.
   const targets=targetsForAsset(assetIndex);
   targets.forEach((trafficCar,copyIndex)=>{
    const mounted=buildMountedModel(gltf.scene,assetIndex+copyIndex,trafficCar);
    while(trafficCar.g.children.length)trafficCar.g.remove(trafficCar.g.children[0]);
    trafficCar.g.add(mounted);
    trafficCar.g.userData.nexusAsset=asset.name;
    trafficCar.g.userData.assetReady=true;
    trafficCar.g.userData.policeLights=mounted.userData.policeLights||null;
    trafficCar.g.visible=true;
   });
   console.info('[NEXUS] Veículo CC0 carregado:',asset.name,'(',targets.length,'unidades )');
  },undefined,error=>{targetsForAsset(assetIndex).forEach(item=>{item.g.visible=false;item.g.userData.assetReady=false;});console.warn('[NEXUS] Asset externo indisponível; lote oculto para evitar carros geométricos improvisados:',asset.name,error);});
 });
})();

