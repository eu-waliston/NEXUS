import { beginDistrictScope } from '../district-scope.js';

/** Distrito expanded-world: builder nativo com dependências explícitas e descarte próprio. */
export function build(context) {
  if (!context) throw new TypeError('build(context) exige o contexto do NEXUS.');
  const { C, KX, THREE, building, glow, glowTex, occ, scene, signMesh } = context;
  const scope = beginDistrictScope(context, 'expanded-world');
  try {
    
     const H=Math.PI/2,CY=0x00E5FF,MG=0xFF00A8,YE=0xFCEE0A,rnd=(a,b)=>a+Math.random()*(b-a),IM={};
     const T=(k,rx,ry,s=true)=>{const ImageCtor=context.ImageCtor||Image;const i=IM[k]||(IM[k]=new ImageCtor());if(!i.src)i.src=KX[k];const t=new THREE.Texture(i);t.wrapS=t.wrapT=THREE.RepeatWrapping;if(s)t.encoding=THREE.sRGBEncoding;t.anisotropy=4;t.repeat.set(rx,ry);
      if(i.complete&&i.naturalWidth)t.needsUpdate=true;else i.addEventListener('load',()=>t.needsUpdate=true);return t;};
     const bas=c=>new THREE.MeshBasicMaterial({color:c}),std=(c,r=.7,m=.3)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
     const box=(w,h,d,x,y,z,m,o)=>{const k=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);k.position.set(x,y,z);scene.add(k);if(o)occ.push(k);return k;};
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
     // O tráfego do anel é atualizado pelo TrafficSystem; este builder só anima os letreiros.
     scope.registerUpdate((T,dt)=>{
      beac.forEach((b,i)=>b.visible=Math.sin(T*3+i*1.7)>0);
      flick.forEach(m=>{m.material.opacity=Math.random()<.04?.35:1;});
     });

    scope.capture();
    context.events?.emit('district:built', { name: 'expanded-world' });
    return () => scope.dispose();
  } catch (error) {
    scope.dispose();
    throw new Error('Falha ao construir o distrito expanded-world: ' + error.message, { cause: error });
  }
}
