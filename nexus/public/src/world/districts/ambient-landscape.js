import { beginDistrictScope } from '../district-scope.js';

/** Distrito ambient-landscape: builder nativo com dependências explícitas e descarte próprio. */
export function build(context) {
  if (!context) throw new TypeError('build(context) exige o contexto do NEXUS.');
  const { THREE, scene } = context;

  const scope = beginDistrictScope(context, 'ambient-landscape', { globalKeys: [] });
  try {
    
     // Paleta local explícita: este bloco é isolado e não herda constantes de outros scripts.
     const CY=0x00E5FF, MG=0xFF00A8, YE=0xFCEE0A, RED=0xff174f;
     const makeMaterial=(c)=>new THREE.MeshStandardMaterial({color:c,roughness:.8,metalness:.28});
     const tree=(x,z,accent,scale=1)=>{const g=new THREE.Group();const trunk=new THREE.Mesh(new THREE.CylinderGeometry(.14*scale,.23*scale,1.55*scale,7),makeMaterial(0x172c36));trunk.position.y=.77*scale;g.add(trunk);const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(.92*scale,1),new THREE.MeshStandardMaterial({color:0x102c36,emissive:accent,emissiveIntensity:.2,flatShading:true,roughness:.82}));crown.position.y=1.85*scale;g.add(crown);for(let i=0;i<2;i++){const ring=new THREE.Mesh(new THREE.TorusGeometry((.52+i*.16)*scale,.025*scale,5,16),new THREE.MeshBasicMaterial({color:accent}));ring.rotation.x=Math.PI/2;ring.position.y=(1.3+i*.38)*scale;g.add(ring);}g.position.set(x,0,z);scene.add(g);return g;};
     // Plaza planters: placed inside pedestrian pockets, outside the central vehicle ring.
     [[-24,-15,MG],[24,-15,CY],[-24,15,YE],[24,15,MG]].forEach(([x,z,c],i)=>{const planter=new THREE.Mesh(new THREE.CylinderGeometry(.72,.84,.28,8),makeMaterial(0x1a2633));planter.position.set(x,.14,z);scene.add(planter);tree(x,z,c,.78+i*.04);});
     // Subworld warning pylons add a distinct visual cue without narrowing the vehicle lanes.
     [352,448].forEach((x,i)=>{const p=new THREE.Mesh(new THREE.CylinderGeometry(.28,.42,2.3,7),makeMaterial(0x251820));p.position.set(x,1.15,0);scene.add(p);const r=new THREE.Mesh(new THREE.TorusGeometry(.48,.045,6,18),new THREE.MeshBasicMaterial({color:i?CY:RED}));r.rotation.x=Math.PI/2;r.position.set(x,1.7,0);scene.add(r);});
    

    scope.captureGlobals();
    context.events?.emit('district:built', { name: 'ambient-landscape' });
    return () => scope.dispose();
  } catch (error) {
    scope.captureGlobals();
    scope.dispose();
    throw new Error('Falha ao construir o distrito ambient-landscape: ' + error.message, { cause: error });
  }
}
