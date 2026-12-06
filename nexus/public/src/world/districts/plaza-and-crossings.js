import { beginDistrictScope } from '../district-scope.js';

/** Distrito plaza-and-crossings: builder nativo com dependências explícitas e descarte próprio. */
export function build(context) {
  if (!context) throw new TypeError('build(context) exige o contexto do NEXUS.');
  const { THREE, addCol, scene } = context;

  const scope = beginDistrictScope(context, 'plaza-and-crossings', { globalKeys: [] });
  try {
    
     const CY=0x00E5FF,MG=0xFF00A8,YE=0xFCEE0A;
     const metal=new THREE.MeshStandardMaterial({color:0x172131,metalness:.82,roughness:.38});
     const seat=new THREE.MeshStandardMaterial({color:0x374052,metalness:.5,roughness:.58});
     const stripe=new THREE.MeshBasicMaterial({color:0xe5edf6});
     const neon=c=>new THREE.MeshBasicMaterial({color:c});
     function bench(x,z,rotation,accent){
      const g=new THREE.Group();
      const part=(w,h,d,px,py,pz,mat)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat);m.position.set(px,py,pz);g.add(m);return m;};
      part(2.8,.16,.66,0,.61,0,seat);
      part(2.8,.72,.14,0,1.0,-.25,seat);
      [-1.08,1.08].forEach(px=>{
       part(.14,.58,.14,px,.29,.22,metal);
       part(.14,.58,.14,px,.29,-.23,metal);
      });
      for(let i=0;i<5;i++)part(.42,.045,.055,-.84+i*.42,.72,.345,neon(accent));
      const end=part(2.9,.055,.72,0,.12,0,metal);end.material=metal;
      g.position.set(x,0,z);g.rotation.y=rotation;scene.add(g);
      const halfX=(Math.abs(Math.cos(rotation))*2.9+Math.abs(Math.sin(rotation))*.85)/2;
      const halfZ=(Math.abs(Math.sin(rotation))*2.9+Math.abs(Math.cos(rotation))*.85)/2;
      addCol(x,z,halfX*2,halfZ*2,1.3);
     }
     // Four seats occupy diagonal pedestrian alcoves, never the four cardinal road approaches.
     // Their collision footprints follow the rotated bench, keeping the traffic lanes clear.
     bench(-20,-24,Math.PI/4,MG);
     bench(20,-24,-Math.PI/4,CY);
     bench(-20,24,3*Math.PI/4,YE);
     bench(20,24,-3*Math.PI/4,MG);
     // Zebra crossings at the four main approaches to the outer road ring.
     for(const sx of [-68,68])for(const sz of [-68,68]){
      for(let i=0;i<7;i++){
       const offset=-2.3+i*.76;
       const a=new THREE.Mesh(new THREE.BoxGeometry(.52,.025,6.8),stripe);
       a.position.set(sx+offset,.079,sz-7);scene.add(a);
       const b=new THREE.Mesh(new THREE.BoxGeometry(.52,.025,6.8),stripe);
       b.position.set(sx+offset,.079,sz+7);scene.add(b);
       const c=new THREE.Mesh(new THREE.BoxGeometry(6.8,.025,.52),stripe);
       c.position.set(sx-7,.079,sz+offset);scene.add(c);
       const d=new THREE.Mesh(new THREE.BoxGeometry(6.8,.025,.52),stripe);
       d.position.set(sx+7,.079,sz+offset);scene.add(d);
      }
     }
    

    scope.captureGlobals();
    context.events?.emit('district:built', { name: 'plaza-and-crossings' });
    return () => scope.dispose();
  } catch (error) {
    scope.captureGlobals();
    scope.dispose();
    throw new Error('Falha ao construir o distrito plaza-and-crossings: ' + error.message, { cause: error });
  }
}
