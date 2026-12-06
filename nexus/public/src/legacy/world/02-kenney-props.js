// NEXUS v6.3 — adaptador de compatibilidade, carregado em ordem por src/core/legacy-loader.js.
/* ===== Kenney Retro Urban Kit (CC0): props GLB ===== */
window.NEXUS_WORLD_BUILDERS.register('kenney-props', () => {if(!THREE.GLTFLoader||typeof KA==='undefined'){console.warn('GLB indisponível: usando geometria procedural.');return;}
 const mgr=new THREE.LoadingManager();mgr.setURLModifier(u=>KT[u.split('/').pop()]||u);const ld=new THREE.GLTFLoader(mgr);
 const b64=s=>{const b=atob(s),a=new Uint8Array(b.length);for(let i=0;i<b.length;i++)a[i]=b.charCodeAt(i);return a.buffer;};
 const H=Math.PI/2;
 const P=window.NEXUS_DATA.kenneyPropPlacement;
 Object.keys(P).forEach(name=>{ld.parse(b64(KA[name]),'',g=>{
  g.scene.traverse(o=>{if(o.isMesh){const m=o.material;if(m.map){m.map.magFilter=THREE.NearestFilter;m.map.encoding=THREE.sRGBEncoding;}
   o.material=new THREE.MeshStandardMaterial({map:m.map,color:0x8a9bc8,roughness:.8,metalness:.15,emissive:0xffffff,emissiveMap:m.map,emissiveIntensity:.3});}});
  P[name].forEach(([x,z,s,ry,col,gl])=>{const o=g.scene.clone(true);o.scale.setScalar(s);o.position.set(x,0,z);o.rotation.y=ry;scene.add(o);
   if(col){o.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o);addCol((b.min.x+b.max.x)/2,(b.min.z+b.max.z)/2,b.max.x-b.min.x,b.max.z-b.min.z,b.max.y);}
   if(gl)glow(x,z,gl===1?0x00E5FF:0xFF00A8,9);});
  if(window.__syncWorldColliders)window.__syncWorldColliders();
  setQ(q);},e=>console.warn('GLB falhou:',name,e));});
});
