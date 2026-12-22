import * as THREE from 'three';
import { CityTextures } from './textures';

export interface CityAABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CityBuildResult {
  group: THREE.Group;
  colliders: CityAABB[];
  worldRadius: number;
  dispose: () => void;
}

export function buildIndianCity(textures: CityTextures): CityBuildResult {
  const group = new THREE.Group();
  const colliders: CityAABB[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Extended lush ground terrain reaching far past horizon (never boxed inside walls!)
  const groundMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.grass, roughness: 0.94, metalness: 0.02 }));
  const ground = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(520, 520)), groundMat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.05;
  ground.receiveShadow = true;
  group.add(ground);

  // Arabian Sea bay on the north-west horizon for coastal Indian vibe
  const waterMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.water, roughness: 0.25, metalness: 0.35 }));
  const sea = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(600, 180)), waterMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(0, -0.08, -195);
  group.add(sea);

  // Distant rolling hills encircling the horizon
  const hillMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6b8550', roughness: 0.95 }));
  const hillGeo = trackGeo(new THREE.ConeGeometry(42, 26, 9));
  for (let i = 0; i < 16; i++) {
    const angle = (i / 16) * Math.PI * 2;
    const dist = 150 + (i % 3) * 26;
    const hx = Math.cos(angle) * dist;
    const hz = Math.sin(angle) * dist;
    if (hz < -105) continue; // Keep sea horizon open
    const hill = new THREE.Mesh(hillGeo, hillMat);
    hill.position.set(hx, 9, hz);
    hill.scale.set(1.2 + (i % 3) * 0.4, 0.7 + (i % 4) * 0.25, 1.1);
    group.add(hill);
  }

  // City road network: Ring boulevard at ±40 and central cross avenues at x=0, z=0
  const roadMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.asphalt,
      roughness: 0.85,
      metalness: 0.04,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const crossMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.asphaltCross,
      roughness: 0.85,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const sidewalkMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.sidewalk, roughness: 0.88 }));

  // Vertical roads at x = -40, 0, 40
  [-40, 0, 40].forEach((rx) => {
    const r = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11, 130)), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.position.set(rx, 0.02, 0);
    r.receiveShadow = true;
    group.add(r);
  });

  // Horizontal roads at z = -40, 0, 40
  [-40, 0, 40].forEach((rz) => {
    const r = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11, 130)), roadMat);
    r.rotation.x = -Math.PI / 2;
    r.rotation.z = Math.PI / 2;
    r.position.set(0, 0.025, rz);
    r.receiveShadow = true;
    group.add(r);
  });

  // Intersections
  [-40, 0, 40].forEach((ix) => {
    [-40, 0, 40].forEach((iz) => {
      if (ix === 0 && iz === 0) return;
      const c = new THREE.Mesh(trackGeo(new THREE.PlaneGeometry(11.4, 11.4)), crossMat);
      c.rotation.x = -Math.PI / 2;
      c.position.set(ix, 0.032, iz);
      c.receiveShadow = true;
      group.add(c);
    });
  });

  // Central Grand Clock Tower Plaza (30x30 marble courtyard!)
  const plazaMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.plaza, roughness: 0.65, metalness: 0.08 }));
  const plaza = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(32, 0.12, 32)), plazaMat);
  plaza.position.set(0, 0.01, 0);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Iconic Sheru Nagar Heritage Clock Tower (at center north edge so plaza stays open for fighting & dancing!)
  const towerGroup = new THREE.Group();
  towerGroup.position.set(0, 0, -10.5);
  const stoneMat = trackMat(new THREE.MeshStandardMaterial({ color: '#e9d3b0', roughness: 0.72 }));
  const accentTerracotta = trackMat(new THREE.MeshStandardMaterial({ color: '#c45b38', roughness: 0.66 }));
  const goldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f5b727', roughness: 0.25, metalness: 0.9 }));

  const towerBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(4.8, 3.2, 4.8)), accentTerracotta);
  towerBase.position.y = 1.6;
  towerBase.castShadow = true;
  towerBase.receiveShadow = true;
  towerGroup.add(towerBase);

  const towerShaft = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 11, 3.4)), stoneMat);
  towerShaft.position.y = 8.4;
  towerShaft.castShadow = true;
  towerGroup.add(towerShaft);

  const clockBand = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.9, 2.2, 3.9)), accentTerracotta);
  clockBand.position.y = 14.1;
  towerGroup.add(clockBand);

  const faceMat = trackMat(new THREE.MeshBasicMaterial({ color: '#fff8e1' }));
  [0, Math.PI / 2, Math.PI, -Math.PI / 2].forEach((rot) => {
    const face = new THREE.Mesh(trackGeo(new THREE.CircleGeometry(0.85, 20)), faceMat);
    face.position.set(Math.sin(rot) * 1.98, 14.1, Math.cos(rot) * 1.98);
    face.rotation.y = rot;
    towerGroup.add(face);
  });

  const dome = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(1.75, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2)), goldMat);
  dome.position.y = 15.2;
  towerGroup.add(dome);
  const spire = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.28, 2.6, 8)), goldMat);
  spire.position.y = 17.6;
  towerGroup.add(spire);
  group.add(towerGroup);
  colliders.push({ minX: -2.6, maxX: 2.6, minZ: -13.1, maxZ: -7.9 });

  // Marigold festival entrance arch on the South Avenue (hero framing for intro & menu!)
  const archGroup = new THREE.Group();
  archGroup.position.set(0, 0, 22);
  const pillarGeo = trackGeo(new THREE.BoxGeometry(1.1, 6.2, 1.1));
  const pL = new THREE.Mesh(pillarGeo, accentTerracotta);
  pL.position.set(-5.8, 3.1, 0);
  pL.castShadow = true;
  const pR = pL.clone();
  pR.position.x = 5.8;
  const lintel = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(13.2, 1.3, 1.4)), stoneMat);
  lintel.position.set(0, 6.4, 0);
  lintel.castShadow = true;
  archGroup.add(pL, pR, lintel);

  // Welcome signboard
  const welcomeSignMat = trackMat(new THREE.MeshStandardMaterial({ map: textures.shopSigns[0], roughness: 0.4 }));
  const welcomeBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.8, 1.5, 0.2)), welcomeSignMat);
  welcomeBoard.position.set(0, 7.6, 0.15);
  archGroup.add(welcomeBoard);

  // Marigold garland spheres across arch
  const marigoldMat = trackMat(new THREE.MeshStandardMaterial({ color: '#f97316', roughness: 0.78 }));
  const marigoldYMat = trackMat(new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.78 }));
  const flowerGeo = trackGeo(new THREE.SphereGeometry(0.28, 8, 8));
  for (let i = -5; i <= 5; i++) {
    const f = new THREE.Mesh(flowerGeo, i % 2 === 0 ? marigoldMat : marigoldYMat);
    f.position.set(i * 1.0, 5.55 - Math.cos((i / 5) * Math.PI * 0.5) * 0.35, 0.65);
    archGroup.add(f);
  }
  group.add(archGroup);
  colliders.push({ minX: -6.4, maxX: -5.2, minZ: 21.4, maxZ: 22.6 });
  colliders.push({ minX: 5.2, maxX: 6.4, minZ: 21.4, maxZ: 22.6 });

  // Colorful Indian city blocks placed in the 4 inner quadrants + outer ring blocks
  const awningColors = ['#b91c1c', '#0f766e', '#d97706', '#1d4ed8', '#be123c'];
  const facadeMats = textures.facades.map((f) => trackMat(new THREE.MeshStandardMaterial({ map: f, roughness: 0.78 })));
  const signMats = textures.shopSigns.map((s) => trackMat(new THREE.MeshStandardMaterial({ map: s, roughness: 0.42 })));
  const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: '#8f6b53', roughness: 0.88 }));
  const tankMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.6 }));

  const addBuilding = (x: number, z: number, w: number, h: number, d: number, idx: number, signRotY = 0) => {
    const bGroup = new THREE.Group();
    bGroup.position.set(x, 0, z);

    // Sidewalk apron beneath building
    const pad = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 2.4, 0.14, d + 2.4)), sidewalkMat);
    pad.position.y = 0.04;
    pad.receiveShadow = true;
    bGroup.add(pad);

    const mesh = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w, h, d)), facadeMats[idx % facadeMats.length]);
    mesh.position.y = h / 2;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    bGroup.add(mesh);

    // Parapet lip on roof
    const lip = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w + 0.5, 0.55, d + 0.5)), roofMat);
    lip.position.y = h + 0.25;
    bGroup.add(lip);

    // Rooftop water tank (classic Indian city silhouette detail!)
    const tank = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.65, 0.65, 1.1, 10)), tankMat);
    tank.position.set(w * 0.22, h + 1.0, -d * 0.2);
    bGroup.add(tank);

    // Colorful shopfront awning & Devanagari signboard
    const awningMat = trackMat(
      new THREE.MeshStandardMaterial({ color: awningColors[idx % awningColors.length], roughness: 0.65 })
    );
    const awning = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(w * 0.72, 0.18, 1.6)), awningMat);
    awning.rotation.x = 0.28;
    const dirZ = Math.cos(signRotY);
    const dirX = Math.sin(signRotY);
    awning.position.set(dirX * (d / 2 + 0.75), 2.85, dirZ * (d / 2 + 0.75));
    awning.rotation.y = signRotY;
    bGroup.add(awning);

    const sign = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(Math.min(w * 0.78, 5.2), 1.25, 0.18)), signMats[idx % signMats.length]);
    sign.position.set(dirX * (d / 2 + 0.22), 3.65, dirZ * (d / 2 + 0.22));
    sign.rotation.y = signRotY;
    bGroup.add(sign);

    group.add(bGroup);
    colliders.push({
      minX: x - w / 2 - 0.35,
      maxX: x + w / 2 + 0.35,
      minZ: z - d / 2 - 0.35,
      maxZ: z + d / 2 + 0.35,
    });
  };

  // Inner city blocks around the plaza (carefully leaving clean open streets!)
  const buildingDefs: Array<[number, number, number, number, number, number]> = [
    // NE Block
    [22, -22, 11, 13, 10, 0],
    [26, -12, 8, 9, 6.5, Math.PI],
    // NW Block
    [-22, -22, 11, 15, 10, 0],
    [-26, -12, 8, 10, 6.5, Math.PI],
    // SE Block
    [22, 22, 10, 11, 10, Math.PI],
    [27, 13, 7, 8, 6.5, -Math.PI / 2],
    // SW Block
    [-22, 22, 10, 12, 10, Math.PI],
    [-27, 13, 7, 9, 6.5, Math.PI / 2],

    // Outer East & West colorful skyline
    [58, -22, 12, 18, 12, -Math.PI / 2],
    [58, 0, 12, 14, 14, -Math.PI / 2],
    [58, 22, 12, 16, 12, -Math.PI / 2],
    [-58, -22, 12, 17, 12, Math.PI / 2],
    [-58, 0, 12, 13, 14, Math.PI / 2],
    [-58, 22, 12, 19, 12, Math.PI / 2],

    // Outer South & North colorful skyline
    [-22, 58, 13, 15, 11, Math.PI],
    [0, 62, 14, 21, 11, Math.PI],
    [22, 58, 13, 14, 11, Math.PI],
    [-22, -58, 13, 14, 11, 0],
    [22, -58, 13, 16, 11, 0],
  ];

  buildingDefs.forEach(([bx, bz, bw, bh, bd, rot], idx) => {
    addBuilding(bx, bz, bw, bh, bd, idx, rot);
  });

  // Roadside Masala Chai Stall (iconic landmark near plaza!)
  const stall = new THREE.Group();
  stall.position.set(13.5, 0, 14.5);
  const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.15, 1.5)), accentTerracotta);
  counter.position.y = 0.58;
  counter.castShadow = true;
  stall.add(counter);
  const top = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, 0.12, 1.7)), stoneMat);
  top.position.y = 1.18;
  stall.add(top);
  const kettle = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.28, 10, 10)), goldMat);
  kettle.position.set(-0.6, 1.48, 0);
  stall.add(kettle);
  const stallRoof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.8, 0.16, 2.2)), trackMat(new THREE.MeshStandardMaterial({ color: '#d97706', roughness: 0.7 })));
  stallRoof.position.y = 2.85;
  stall.add(stallRoof);
  [
    [-1.4, -0.6],
    [1.4, -0.6],
    [-1.4, 0.6],
    [1.4, 0.6],
  ].forEach(([px, pz]) => {
    const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.06, 2.8, 6)), roofMat);
    pole.position.set(px, 1.4, pz);
    stall.add(pole);
  });
  const chaiBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 0.7, 0.12)), signMats[0]);
  chaiBoard.position.set(0, 3.25, 0.9);
  stall.add(chaiBoard);
  group.add(stall);
  colliders.push({ minX: 11.7, maxX: 15.3, minZ: 13.5, maxZ: 15.5 });

  // Palm & Neem trees using InstancedMesh for silky-smooth performance!
  const treeCoords: Array<[number, number]> = [
    [-14, 14],
    [-14, -14],
    [14, -14],
    [-33, 33],
    [33, 33],
    [-33, -33],
    [33, -33],
    [48, 12],
    [48, -12],
    [-48, 12],
    [-48, -12],
    [-12, 48],
    [12, 48],
    [-12, -48],
    [12, -48],
    [52, 42],
    [-52, 42],
    [52, -42],
    [-52, -42],
    [0, -54],
    [30, -52],
    [-30, -52],
    [68, -42],
    [-68, -42],
  ];

  const trunkGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.38, 4.4, 8));
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: '#6b4a2e', roughness: 0.92 }));
  const canopyGeo = trackGeo(new THREE.DodecahedronGeometry(1.9, 1));
  const canopyMat = trackMat(new THREE.MeshStandardMaterial({ color: '#3f7d3a', roughness: 0.85 }));

  const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, treeCoords.length);
  const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, treeCoords.length);
  const dummy = new THREE.Object3D();
  const color = new THREE.Color();

  treeCoords.forEach(([tx, tz], i) => {
    const s = 0.88 + (i % 4) * 0.1;
    dummy.position.set(tx, 2.2 * s, tz);
    dummy.rotation.set(0, (i * 1.1) % Math.PI, (i % 2 === 0 ? 1 : -1) * 0.06);
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    trunks.setMatrixAt(i, dummy.matrix);

    dummy.position.set(tx, 4.8 * s, tz);
    dummy.scale.set(s * 1.12, s * 0.82, s * 1.12);
    dummy.updateMatrix();
    canopies.setMatrixAt(i, dummy.matrix);
    color.setHSL(0.29 + (i % 3) * 0.025, 0.45, 0.34 + (i % 4) * 0.03);
    canopies.setColorAt(i, color);
  });
  trunks.castShadow = true;
  canopies.castShadow = true;
  trunks.computeBoundingSphere();
  canopies.computeBoundingSphere();
  if (canopies.instanceColor) canopies.instanceColor.needsUpdate = true;
  group.add(trunks, canopies);

  // Decorative Street Lamps lining main avenues
  const lampCoords: Array<[number, number]> = [
    [-7, 32],
    [7, 32],
    [-7, 14],
    [7, 14],
    [-7, -26],
    [7, -26],
    [-28, 7],
    [28, 7],
    [-28, -7],
    [28, -7],
    [34, 34],
    [-34, 34],
  ];
  const poleGeo = trackGeo(new THREE.CylinderGeometry(0.08, 0.12, 5.2, 8));
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.45, metalness: 0.72 }));
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.24, 10, 10));
  const bulbMat = trackMat(new THREE.MeshBasicMaterial({ color: '#fef08a' }));

  const poles = new THREE.InstancedMesh(poleGeo, poleMat, lampCoords.length);
  const bulbs = new THREE.InstancedMesh(bulbGeo, bulbMat, lampCoords.length);
  lampCoords.forEach(([lx, lz], i) => {
    dummy.position.set(lx, 2.6, lz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    poles.setMatrixAt(i, dummy.matrix);

    dummy.position.set(lx, 5.3, lz);
    dummy.updateMatrix();
    bulbs.setMatrixAt(i, dummy.matrix);
  });
  poles.computeBoundingSphere();
  bulbs.computeBoundingSphere();
  group.add(poles, bulbs);

  return {
    group,
    colliders,
    worldRadius: 72,
    dispose: () => {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
