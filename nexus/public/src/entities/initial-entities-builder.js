/** InitialEntitiesBuilder: geometria e entidades essenciais do Central District. */
export function buildInitialEntities({ THREE, scene, helpers, occ = [], resourceManager = null } = {}) {
  if (!THREE || !scene || !helpers) throw new TypeError('InitialEntitiesBuilder requer THREE, scene e helpers.');
  const { addCol, building, signMesh, glow, plight, crate } = helpers;
  const owned = new Set();
  const leases = new Map();
  const own = object => { scene.add(object); owned.add(object); if (resourceManager) leases.set(object, resourceManager.retainObjectTree(object, 'initial-entities')); return object; };
  const C = { cy: '#00E5FF', mg: '#FF00A8', ye: '#FCEE0A' };

  // Massa urbana e bloco corporativo.
  building(-38, -10, 18, 30, 46); building(-36, 22, 16, 18, 30);
  building(38, -8, 18, 34, 58); building(36, 24, 16, 16, 34);
  building(-14, -44, 26, 16, 40);
  building(9.25, -44, 8.5, 18, 64, 0); building(22.75, -44, 8.5, 18, 64, 0);
  building(16, -44, 22, 18, 57.5, 6.5, false); building(16, -46, 22, 14, 64, 0);

  const doorMaterial = new THREE.MeshStandardMaterial({ color: 0x1b2540, emissive: 0xfcee0a, emissiveIntensity: 0.25, roughness: 0.4, metalness: 0.6 });
  const door = own(new THREE.Mesh(new THREE.BoxGeometry(5, 6.5, 0.4), doorMaterial));
  door.position.set(16, 3.25, -35.6); occ.push(door);
  const doorCollider = addCol(16, -35.6, 5, 0.4, 7);
  const nexusCore = own(new THREE.Mesh(new THREE.IcosahedronGeometry(0.8, 1), new THREE.MeshBasicMaterial({ color: 0x00e5ff, wireframe: true })));
  nexusCore.position.set(16, 1.8, -37.6);
  const nexusCoreGlow = own(new THREE.Mesh(new THREE.SphereGeometry(0.4, 16, 12), new THREE.MeshBasicMaterial({ color: 0xff00a8 })));
  nexusCoreGlow.position.copy(nexusCore.position);
  const corporateLight = plight(0xfcee0a, 1.2, 16, 3, -37, 14);
  signMesh('CORPORATE SECTOR', C.ye, 14, 3.5, 16, 10, -34.9);
  signMesh('NEON MARKET', C.mg, 14, 3.5, -28.9, 14, -10, Math.PI / 2);
  signMesh('NEXUS//CORP', C.cy, 14, 3.5, 28.9, 18, -8, -Math.PI / 2);

  crate(-9, 16.5, 2, 1.2, 2); crate(-6.5, 17.5, 1.4, 0.8, 1.4);
  crate(15.5, 9, 2.4, 1.6, 2); crate(-18, -18, 3, 2, 1.6); crate(20, -20, 2, 1.2, 2);
  const terminal = crate(7, 18, 1.2, 1.8, 0.6, 0x0d1424);
  const terminalScreen = own(new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.8), new THREE.MeshBasicMaterial({ map: helpers.sign('NX-01', C.cy, 256, 224) })));
  terminalScreen.position.set(7, 1.2, 18.32);
  plight(0x00e5ff, 0.8, 7, 2, 19.5, 10); glow(7, 19, 0x00e5ff, 8);

  const vendingMachine = crate(-27.6, 5, 1, 2.2, 1.4, 0x1a1030);
  const vendingScreen = own(new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.6), new THREE.MeshBasicMaterial({ map: helpers.sign('RAMEN', C.mg, 160, 230) })));
  vendingScreen.position.set(-27.09, 1.3, 5); vendingScreen.rotation.y = Math.PI / 2;
  plight(0xff00a8, 0.9, -25.5, 2.5, 5, 12); glow(-25.5, 5, 0xff00a8, 9);

  const hologramMaterial = new THREE.MeshBasicMaterial({ map: helpers.sign('HOLO·AD', C.mg, 256, 512), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false });
  const hologram = own(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 4, 24, 1, true), hologramMaterial));
  hologram.position.set(22, 3.2, -8);
  const hologramBase = own(new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.4, 0.4, 16), new THREE.MeshStandardMaterial({ color: 0x111827, metalness: 0.7, roughness: 0.3 })));
  hologramBase.position.set(22, 0.2, -8); addCol(22, -8, 2.6, 2.6, 0.5);
  const hologramLight = plight(0xff00a8, 1, 22, 4, -8, 16); glow(22, -8, 0xff00a8, 12);

  const pole = own(new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.15, 6, 8), new THREE.MeshStandardMaterial({ color: 0x222a3a })));
  pole.position.set(-6, 3, -20); addCol(-6, -20, 0.4, 0.4, 6);
  const streetSign = signMesh('OPEN 24H', C.ye, 5, 1.4, -6, 5.6, -19.8);
  const streetLight = plight(0xfcee0a, 0.9, -6, 5, -18, 14);
  const streetGlow = glow(-6, -18, 0xfcee0a, 10);

  const keycardBox = crate(-18, -5.5, 1.2, 0.9, 0.9, 0x2a1a10);
  const keycardMarker = own(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.05, 0.3), new THREE.MeshBasicMaterial({ color: 0xfcee0a })));
  keycardMarker.position.set(-18, 0.95, -5.5);

  const drone = new THREE.Group();
  const droneBody = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 12), new THREE.MeshStandardMaterial({ color: 0x1b2540, metalness: 0.8, roughness: 0.3 }));
  const droneRing = new THREE.Mesh(new THREE.TorusGeometry(0.7, 0.04, 6, 24), new THREE.MeshBasicMaterial({ color: 0x00e5ff })); droneRing.rotation.x = Math.PI / 2;
  const droneEye = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff00a8 })); droneEye.position.z = 0.42;
  drone.add(droneBody, droneRing, droneEye); drone.position.set(12, 1.6, -14); own(drone);

  const flyingCars = [];
  [[22, 0.045, -70], [28, -0.06, 30], [34, 0.03, -20]].forEach(([height, velocity, z0]) => {
    const group = new THREE.Group();
    group.add(new THREE.Mesh(new THREE.BoxGeometry(3, 0.5, 1.4), new THREE.MeshStandardMaterial({ color: 0x151d30 })));
    [-0.5, 0.5].forEach(side => { const tail = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.3), new THREE.MeshBasicMaterial({ color: 0xff2040 })); tail.position.set(-1.5 * Math.sign(velocity), 0, side); group.add(tail); });
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.8), new THREE.MeshBasicMaterial({ color: 0x00e5ff })); head.position.set(1.5 * Math.sign(velocity), 0, 0); group.add(head);
    group.position.set(Math.random() * 160 - 80, height, z0); group.rotation.y = velocity < 0 ? Math.PI : 0; group.userData.v = velocity * 100;
    own(group); flyingCars.push(group);
  });

  // Placeholder mínimo: RobotRigFactory substitui os filhos pelo rig embarcado.
  const player = new THREE.Group();
  const material = (color, emissive = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.4, emissive, emissiveIntensity: 0.8 });
  const part = (geometry, mat, x, y, z) => { const mesh = new THREE.Mesh(geometry, mat); mesh.position.set(x, y, z); return mesh; };
  const dark = material(0x151d30), jacket = material(0x1b2540);
  player.add(part(new THREE.BoxGeometry(0.6, 0.75, 0.35), jacket, 0, 1.15, 0));
  player.add(part(new THREE.BoxGeometry(0.62, 0.08, 0.37), material(0x000000, 0xff00a8), 0, 1.35, 0));
  player.add(part(new THREE.BoxGeometry(0.4, 0.4, 0.4), dark, 0, 1.75, 0));
  player.add(part(new THREE.BoxGeometry(0.34, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: 0x00e5ff }), 0, 1.78, 0.21));
  player.add(part(new THREE.BoxGeometry(0.4, 0.5, 0.15), material(0x0d1424, 0x00e5ff), 0, 1.2, -0.25));
  const limb = (width, height, x, y) => { const pivot = new THREE.Group(); pivot.position.set(x, y, 0); pivot.add(part(new THREE.BoxGeometry(width, height, width), dark, 0, -height / 2, 0)); player.add(pivot); return pivot; };
  const limbs = { legL: limb(0.22, 0.8, -0.15, 0.8), legR: limb(0.22, 0.8, 0.15, 0.8), armL: limb(0.16, 0.65, -0.4, 1.5), armR: limb(0.16, 0.65, 0.4, 1.5) };
  player.position.set(0, 0, 26); own(player);

  const initialNPC = new THREE.Group();
  initialNPC.add(part(new THREE.CylinderGeometry(0.3, 0.35, 1.5, 10), jacket, 0, 0.75, 0));
  initialNPC.add(part(new THREE.SphereGeometry(0.28, 12, 10), dark, 0, 1.75, 0));
  initialNPC.add(part(new THREE.BoxGeometry(0.4, 0.1, 0.05), new THREE.MeshBasicMaterial({ color: 0xff00a8 }), 0, 1.78, 0.24));
  initialNPC.position.set(-22, 0, -12); own(initialNPC); addCol(-22, -12, 0.8, 0.8, 2); plight(0xff00a8, 0.6, -22, 3, -12, 10);

  const skyPad = own(new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.1, 24), new THREE.MeshBasicMaterial({ color: 0x00e5ff })));
  skyPad.position.set(-20, 0.05, 22); glow(-20, 22, 0x00e5ff, 10);
  const skyBeam = own(new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 14, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x00e5ff, transparent: true, opacity: 0.12, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })));
  skyBeam.position.set(-20, 7, 22);
  const skyDeck = own(new THREE.Mesh(new THREE.BoxGeometry(10, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x111827, emissive: 0xff00a8, emissiveIntensity: 0.18, metalness: 0.6, roughness: 0.4 })));
  skyDeck.position.set(-20, 14.2, 22); plight(0xff00a8, 0.8, -20, 16, 22, 18);

  function update(time, dt) {
    nexusCore.rotation.y = time; nexusCore.rotation.x = time * 0.6;
    nexusCoreGlow.scale.setScalar(1 + Math.sin(time * 3) * 0.2);
    hologram.rotation.y = time * 0.6;
    hologram.material.opacity = 0.6 + Math.sin(time * 9) * 0.08 + (Math.random() < 0.02 ? -0.3 : 0);
    drone.position.y = 1.6 + Math.sin(time * 1.7) * 0.15;
    droneRing.rotation.z = time * 4; drone.rotation.y = time * 0.3;
    flyingCars.forEach(car => {
      car.position.x += car.userData.v * dt;
      if (car.position.x > 90) car.position.x = -90;
      if (car.position.x < -90) car.position.x = 90;
    });
    skyBeam.material.opacity = 0.1 + Math.sin(time * 3) * 0.03;
  }

  function dispose() {
    for (const object of owned) {
      scene.remove(object);
      const lease = leases.get(object);
      if (lease) lease.release();
      else if (!resourceManager) object.traverse?.(child => {
        child.geometry?.dispose?.();
        const materials = Array.isArray(child.material) ? child.material : [child.material];
        materials.filter(Boolean).forEach(mat => mat.dispose?.());
      });
      leases.delete(object);
    }
    owned.clear();
    for (const object of [door]) { const index = occ.indexOf(object); if (index >= 0) occ.splice(index, 1); }
  }

  return {
    player, limbs, door, doorCollider, nexusCore, nexusCoreGlow, corporateLight,
    terminal, terminalScreen, vendingMachine, vendingScreen,
    hologram, hologramLight, streetSign, streetLight, streetGlow,
    keycardBox, keycardMarker, drone, droneRing, flyingCars,
    initialNPC, skyPad, skyBeam, skyDeck, update, dispose,
  };
}
