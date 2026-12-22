import * as THREE from 'three';
import {
  CharAnim,
  CharacterCustomization,
  CharacterPreset,
  Expression,
  OutfitPreset,
  SunglassesPreset,
  VehicleType,
} from './types';
import { getCharacterPreset, getOutfitPreset, getSunglassesPreset } from './content';

export interface CharacterRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  mouth: THREE.Mesh;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  sunglasses: THREE.Group;
  chain: THREE.Mesh;
  starsGroup: THREE.Group;
  applyCustomization: (cust: CharacterCustomization) => void;
  jacketMat: THREE.MeshStandardMaterial;
  shirtMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  shoeMat: THREE.MeshStandardMaterial;
  skinMat: THREE.MeshStandardMaterial;
  hairMat: THREE.MeshStandardMaterial;
  frameMat: THREE.MeshStandardMaterial;
  lensMat: THREE.MeshPhysicalMaterial;
  accentMat: THREE.MeshStandardMaterial;
}

export function createCharacterRig(
  cust: CharacterCustomization,
  shadowTex: THREE.Texture,
  isEnemy = false,
  isBoss = false,
  enemyColor?: string
): CharacterRig {
  const preset: CharacterPreset = getCharacterPreset(cust.characterId);
  const outfit: OutfitPreset = getOutfitPreset(cust.outfitId);
  const glasses: SunglassesPreset = getSunglassesPreset(cust.sunglassesId);

  const root = new THREE.Group();
  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const scale = isBoss ? 1.24 : 1.0;
  bodyPivot.scale.setScalar(scale);

  // Soft contact shadow directly under actor
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.5, 1.5),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.03;
  root.add(shadowPlane);

  const skinMat = new THREE.MeshStandardMaterial({
    color: isEnemy ? '#b87a4a' : preset.skinColor,
    roughness: 0.62,
    metalness: 0.04,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: isEnemy ? '#1d1815' : preset.hairColor,
    roughness: 0.72,
    metalness: 0.08,
  });
  const jacketMat = new THREE.MeshStandardMaterial({
    color: isEnemy ? enemyColor ?? '#991b1b' : outfit.jacketColor,
    roughness: 0.58,
    metalness: 0.14,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: isEnemy ? '#fde68a' : outfit.shirtColor,
    roughness: 0.72,
    metalness: 0.02,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: isEnemy ? '#27272a' : outfit.pantsColor,
    roughness: 0.78,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: outfit.shoeColor,
    roughness: 0.34,
    metalness: 0.25,
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: glasses.frameColor,
    roughness: 0.2,
    metalness: 0.9,
  });
  const lensMat = new THREE.MeshPhysicalMaterial({
    color: glasses.lensColor,
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: isBoss ? '#fbbf24' : cust.accentColor,
    roughness: 0.22,
    metalness: 0.92,
  });

  // Legs (grounded so feet sit at y = 0)
  const makeLeg = (side: number) => {
    const leg = new THREE.Group();
    leg.position.set(side * 0.17, 0.88, 0);
    const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.56, 6, 10), pantsMat);
    thigh.position.y = -0.4;
    thigh.castShadow = true;
    leg.add(thigh);
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.34), shoeMat);
    shoe.position.set(0, -0.81, 0.06);
    shoe.castShadow = true;
    leg.add(shoe);
    const sole = new THREE.Mesh(
      new THREE.BoxGeometry(0.23, 0.04, 0.35),
      new THREE.MeshStandardMaterial({ color: '#e5e5e5', roughness: 0.85 })
    );
    sole.position.set(0, -0.87, 0.06);
    leg.add(sole);
    return leg;
  };
  const leftLeg = makeLeg(-1);
  const rightLeg = makeLeg(1);
  bodyPivot.add(leftLeg, rightLeg);

  // Torso group
  const torso = new THREE.Group();
  torso.position.y = 0.9;
  bodyPivot.add(torso);

  const belt = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, 0.34), shoeMat);
  belt.position.y = 0.04;
  torso.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.05), accentMat);
  buckle.position.set(0, 0.04, 0.17);
  torso.add(buckle);

  const jacket = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.36), jacketMat);
  jacket.position.y = 0.42;
  jacket.castShadow = true;
  torso.add(jacket);

  // Inner shirt V-front & crisp lapels
  const shirt = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.62, 0.06), shirtMat);
  shirt.position.set(0, 0.44, 0.165);
  torso.add(shirt);

  const leftLapel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.05), jacketMat);
  leftLapel.position.set(-0.14, 0.49, 0.175);
  leftLapel.rotation.z = -0.22;
  torso.add(leftLapel);
  const rightLapel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.05), jacketMat);
  rightLapel.position.set(0.14, 0.49, 0.175);
  rightLapel.rotation.z = 0.22;
  torso.add(rightLapel);

  // Stylish gold Don chain
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 20, Math.PI), accentMat);
  chain.position.set(0, 0.69, 0.17);
  chain.rotation.z = Math.PI;
  chain.visible = !isEnemy || isBoss;
  torso.add(chain);

  // Pocket square
  const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.06, 0.04), accentMat);
  pocket.position.set(0.19, 0.56, 0.178);
  pocket.visible = !isEnemy || isBoss;
  torso.add(pocket);

  // Arms
  const makeArm = (side: number) => {
    const arm = new THREE.Group();
    arm.position.set(side * 0.39, 0.68, 0);
    const shoulder = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 10), jacketMat);
    arm.add(shoulder);
    const sleeve = new THREE.Mesh(new THREE.CapsuleGeometry(0.095, 0.44, 6, 10), jacketMat);
    sleeve.position.y = -0.28;
    sleeve.castShadow = true;
    arm.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), skinMat);
    hand.position.y = -0.56;
    arm.add(hand);
    // Watch / bracelet
    if (side === -1 && !isEnemy) {
      const watch = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.022, 6, 16), accentMat);
      watch.rotation.x = Math.PI / 2;
      watch.position.y = -0.46;
      arm.add(watch);
    }
    return arm;
  };
  const leftArm = makeArm(-1);
  const rightArm = makeArm(1);
  torso.add(leftArm, rightArm);

  // Head
  const head = new THREE.Group();
  head.position.set(0, 0.88, 0);
  torso.add(head);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 0.14, 10), skinMat);
  neck.position.y = -0.02;
  head.add(neck);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.24, 16, 16), skinMat);
  skull.position.y = 0.2;
  skull.scale.set(0.95, 1.05, 0.96);
  skull.castShadow = true;
  head.add(skull);

  // Ears
  const earGeo = new THREE.SphereGeometry(0.055, 8, 8);
  const leftEar = new THREE.Mesh(earGeo, skinMat);
  leftEar.position.set(-0.23, 0.18, 0);
  const rightEar = new THREE.Mesh(earGeo, skinMat);
  rightEar.position.set(0.23, 0.18, 0);
  head.add(leftEar, rightEar);

  // Hair quiff (stylish Bollywood pompadour)
  const hairTop = new THREE.Mesh(new THREE.SphereGeometry(0.235, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
  hairTop.position.set(0, 0.24, -0.01);
  hairTop.scale.set(1.0, 1.02, 1.08);
  head.add(hairTop);

  const quiff = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.13, 0.24), hairMat);
  quiff.position.set(0, 0.4, 0.11);
  quiff.rotation.x = -0.35;
  head.add(quiff);

  // Boss crown for Mission 10 Pappu Puncture
  if (isBoss) {
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.16, 0.16, 6), accentMat);
    crown.position.set(0, 0.5, 0);
    head.add(crown);
  }

  // Eyes (visible when sunglasses tilt or on goons)
  const eyeMat = new THREE.MeshBasicMaterial({ color: '#111111' });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  leftEye.position.set(-0.085, 0.22, 0.205);
  const rightEye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8), eyeMat);
  rightEye.position.set(0.085, 0.22, 0.205);
  head.add(leftEye, rightEye);

  // Expressive Eyebrows
  const browGeo = new THREE.BoxGeometry(0.095, 0.026, 0.03);
  const leftBrow = new THREE.Mesh(browGeo, hairMat);
  leftBrow.position.set(-0.085, 0.275, 0.215);
  const rightBrow = new THREE.Mesh(browGeo, hairMat);
  rightBrow.position.set(0.085, 0.275, 0.215);
  head.add(leftBrow, rightBrow);

  // Nose
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.09, 6), skinMat);
  nose.rotation.x = Math.PI / 2;
  nose.position.set(0, 0.165, 0.235);
  head.add(nose);

  // Swag Mustache
  const stacheL = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.035), hairMat);
  stacheL.position.set(-0.052, 0.115, 0.225);
  stacheL.rotation.z = 0.2;
  const stacheR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.035), hairMat);
  stacheR.position.set(0.052, 0.115, 0.225);
  stacheR.rotation.z = -0.2;
  head.add(stacheL, stacheR);

  // Expressive Mouth
  const mouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.11, 0.032, 0.03),
    new THREE.MeshBasicMaterial({ color: '#450a0a' })
  );
  mouth.position.set(0, 0.078, 0.218);
  head.add(mouth);

  // Iconic Sunglasses
  const sunglasses = new THREE.Group();
  sunglasses.position.set(0, 0.22, 0.222);
  const leftLens = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.078, 0.025), lensMat);
  leftLens.position.x = -0.082;
  const rightLens = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.078, 0.025), lensMat);
  rightLens.position.x = 0.082;
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.018, 0.024), frameMat);
  bridge.position.y = 0.015;
  const topBar = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.016, 0.026), frameMat);
  topBar.position.y = 0.04;
  const sideL = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.2), frameMat);
  sideL.position.set(-0.155, 0.02, -0.09);
  const sideR = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 0.2), frameMat);
  sideR.position.set(0.155, 0.02, -0.09);
  sunglasses.add(leftLens, rightLens, bridge, topBar, sideL, sideR);
  sunglasses.visible = !isEnemy || isBoss;
  head.add(sunglasses);

  // Dizzy spinning stars (shown when knocked out)
  const starsGroup = new THREE.Group();
  starsGroup.position.y = 2.45;
  starsGroup.visible = false;
  const starMat = new THREE.MeshBasicMaterial({ color: '#facc15' });
  for (let i = 0; i < 4; i++) {
    const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
    const a = (i / 4) * Math.PI * 2;
    s.position.set(Math.cos(a) * 0.48, 0, Math.sin(a) * 0.48);
    starsGroup.add(s);
  }
  bodyPivot.add(starsGroup);

  const applyCustomization = (next: CharacterCustomization) => {
    const p = getCharacterPreset(next.characterId);
    const o = getOutfitPreset(next.outfitId);
    const g = getSunglassesPreset(next.sunglassesId);
    skinMat.color.set(p.skinColor);
    hairMat.color.set(p.hairColor);
    jacketMat.color.set(o.jacketColor);
    shirtMat.color.set(o.shirtColor);
    pantsMat.color.set(o.pantsColor);
    shoeMat.color.set(o.shoeColor);
    frameMat.color.set(g.frameColor);
    lensMat.color.set(g.lensColor);
    accentMat.color.set(next.accentColor);
    if (p.mustacheStyle === 'handlebar') {
      stacheL.scale.set(1.5, 1.35, 1.2);
      stacheR.scale.set(1.5, 1.35, 1.2);
    } else if (p.mustacheStyle === 'stubble') {
      stacheL.scale.set(0.6, 0.55, 0.8);
      stacheR.scale.set(0.6, 0.55, 0.8);
    } else {
      stacheL.scale.set(1.0, 1.0, 1.0);
      stacheR.scale.set(1.0, 1.0, 1.0);
    }
  };

  if (!isEnemy) applyCustomization(cust);

  return {
    root,
    bodyPivot,
    torso,
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    mouth,
    leftBrow,
    rightBrow,
    sunglasses,
    chain,
    starsGroup,
    applyCustomization,
    jacketMat,
    shirtMat,
    pantsMat,
    shoeMat,
    skinMat,
    hairMat,
    frameMat,
    lensMat,
    accentMat,
  };
}

export function animateCharacterRig(
  rig: CharacterRig,
  anim: CharAnim,
  expression: Expression,
  t: number,
  talking = false
): void {
  // Facial expressions + lip sync
  let browTilt = 0;
  let browY = 0.275;
  let mouthScaleY = 1.0;
  let mouthScaleX = 1.0;
  let shadesY = 0.22;

  switch (expression) {
    case 'angry':
      browTilt = 0.35;
      browY = 0.262;
      mouthScaleX = 1.2;
      break;
    case 'shocked':
      browY = 0.305;
      mouthScaleY = 2.6;
      mouthScaleX = 0.8;
      shadesY = 0.195;
      break;
    case 'laughing':
      browY = 0.292;
      mouthScaleX = 1.5;
      mouthScaleY = 1.9;
      break;
    case 'funny':
      browTilt = -0.18;
      mouthScaleX = 1.25;
      shadesY = 0.2 + Math.sin(t * 6) * 0.014;
      break;
    case 'cool':
      browY = 0.278;
      shadesY = 0.218;
      break;
    default:
      break;
  }

  if (talking) {
    mouthScaleY = 1.1 + Math.abs(Math.sin(t * 14)) * 2.1;
    mouthScaleX = 0.9 + Math.abs(Math.cos(t * 10)) * 0.55;
  }

  rig.leftBrow.position.y = browY;
  rig.rightBrow.position.y = browY;
  rig.leftBrow.rotation.z = -browTilt;
  rig.rightBrow.rotation.z = browTilt;
  rig.mouth.scale.set(mouthScaleX, mouthScaleY, 1);
  rig.sunglasses.position.y = shadesY;

  // Reset base transforms
  rig.torso.rotation.set(0, 0, 0);
  rig.torso.position.y = 0.9;
  rig.head.rotation.set(0, 0, 0);
  rig.leftArm.rotation.set(0, 0, 0.12);
  rig.rightArm.rotation.set(0, 0, -0.12);
  rig.leftLeg.rotation.set(0, 0, 0);
  rig.rightLeg.rotation.set(0, 0, 0);

  if (anim === 'walk') {
    const s = Math.sin(t * 8.5);
    rig.leftLeg.rotation.x = s * 0.55;
    rig.rightLeg.rotation.x = -s * 0.55;
    rig.leftArm.rotation.x = -s * 0.45;
    rig.rightArm.rotation.x = s * 0.45;
    rig.torso.position.y = 0.9 + Math.abs(s) * 0.055;
    rig.torso.rotation.z = Math.cos(t * 8.5) * 0.05;
  } else if (anim === 'run') {
    const s = Math.sin(t * 13);
    rig.leftLeg.rotation.x = s * 0.95;
    rig.rightLeg.rotation.x = -s * 0.95;
    rig.leftArm.rotation.x = -s * 0.85;
    rig.rightArm.rotation.x = s * 0.85;
    rig.torso.rotation.x = 0.16;
    rig.torso.position.y = 0.9 + Math.abs(s) * 0.11;
  } else if (anim === 'punch') {
    const swing = Math.sin(t * 20);
    rig.torso.rotation.y = 0.55;
    rig.rightArm.rotation.x = -1.55;
    rig.rightArm.rotation.z = -0.25 + swing * 0.35;
    rig.leftArm.rotation.x = -0.65;
    rig.leftLeg.rotation.x = -0.25;
    rig.rightLeg.rotation.x = 0.25;
  } else if (anim === 'dance') {
    const b = Math.sin(t * 10);
    const b2 = Math.cos(t * 5);
    rig.torso.position.y = 0.9 + Math.abs(b) * 0.1;
    rig.torso.rotation.z = b2 * 0.18;
    rig.torso.rotation.y = Math.sin(t * 5) * 0.35;
    rig.leftArm.rotation.z = 2.4 + b * 0.45;
    rig.rightArm.rotation.z = -2.4 + b * 0.45;
    rig.leftLeg.rotation.z = b2 * 0.15;
    rig.rightLeg.rotation.z = -b2 * 0.15;
    rig.head.rotation.z = -b2 * 0.2;
  } else if (anim === 'victory') {
    rig.leftArm.rotation.z = 2.65 + Math.sin(t * 6) * 0.15;
    rig.rightArm.rotation.z = -2.65 - Math.sin(t * 6) * 0.15;
    rig.torso.position.y = 0.9 + Math.abs(Math.sin(t * 5)) * 0.08;
    rig.head.rotation.x = -0.1;
  } else if (anim === 'talk') {
    rig.torso.position.y = 0.9 + Math.sin(t * 3) * 0.02;
    rig.rightArm.rotation.x = -0.65 + Math.sin(t * 6.5) * 0.35;
    rig.rightArm.rotation.z = -0.35;
    rig.leftArm.rotation.x = -0.35 + Math.cos(t * 5.2) * 0.25;
    rig.head.rotation.y = Math.sin(t * 3.5) * 0.2;
    rig.head.rotation.x = Math.cos(t * 5) * 0.09;
  } else if (anim === 'hurt') {
    rig.torso.rotation.x = -0.32;
    rig.torso.rotation.z = Math.sin(t * 25) * 0.18;
    rig.leftArm.rotation.z = 0.9;
    rig.rightArm.rotation.z = -0.9;
  } else if (anim === 'jump') {
    rig.leftArm.rotation.z = 0.7;
    rig.rightArm.rotation.z = -0.7;
    rig.leftLeg.rotation.x = -0.35;
    rig.rightLeg.rotation.x = 0.4;
  } else if (anim === 'drive') {
    rig.leftLeg.rotation.x = -1.25;
    rig.rightLeg.rotation.x = -1.25;
    rig.leftArm.rotation.x = -1.0;
    rig.rightArm.rotation.x = -1.0;
  } else {
    // Stylish confident idle bounce
    rig.torso.position.y = 0.9 + Math.sin(t * 2.6) * 0.025;
    rig.head.rotation.y = Math.sin(t * 1.4) * 0.08;
  }
}

export interface VehicleRig {
  root: THREE.Group;
  body: THREE.Group;
  wheels: THREE.Mesh[];
  type: VehicleType;
  label: string;
  halfWidth: number;
  halfLength: number;
  maxSpeed: number;
  accel: number;
  turnSpeed: number;
}

export function createVehicleRig(type: VehicleType, shadowTex: THREE.Texture): VehicleRig {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const wheels: THREE.Mesh[] = [];

  const tireMat = new THREE.MeshStandardMaterial({ color: '#1a1a1d', roughness: 0.88, metalness: 0.05 });
  const rimMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.22, metalness: 0.9 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#102433', roughness: 0.08, metalness: 0.3, clearcoat: 1 });
  const headMat = new THREE.MeshBasicMaterial({ color: '#fef9c3' });
  const tailMat = new THREE.MeshBasicMaterial({ color: '#ef4444' });
  const goldMat = new THREE.MeshStandardMaterial({ color: '#f5b727', roughness: 0.2, metalness: 0.92 });

  const addWheel = (x: number, y: number, z: number, radius: number, width: number) => {
    const w = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 16), tireMat);
    w.rotation.z = Math.PI / 2;
    w.position.set(x, y, z);
    w.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 10), rimMat);
    w.add(rim);
    root.add(w);
    wheels.push(w);
  };

  if (type === 'suv') {
    // Sheru's glossy Black & Gold Don SUV
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 5.6),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.6 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    root.add(shadow);

    const paint = new THREE.MeshPhysicalMaterial({
      color: '#121215',
      roughness: 0.18,
      metalness: 0.78,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.78, 4.45), paint);
    chassis.position.y = 0.9;
    chassis.castShadow = true;
    body.add(chassis);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.72, 2.55), paint);
    cabin.position.set(0, 1.58, -0.25);
    cabin.castShadow = true;
    body.add(cabin);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.56, 0.08), glassMat);
    windshield.position.set(0, 1.56, 1.02);
    windshield.rotation.x = -0.18;
    body.add(windshield);

    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.48, 2.1), glassMat);
    sideGlass.position.set(0, 1.58, -0.25);
    body.add(sideGlass);

    // Gold trim stripes & bull bar
    const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.1, 4.3), goldMat);
    trimL.position.set(-1.08, 0.86, 0);
    const trimR = trimL.clone();
    trimR.position.x = 1.08;
    body.add(trimL, trimR);

    const grille = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.34, 0.12), goldMat);
    grille.position.set(0, 0.94, 2.24);
    body.add(grille);

    const hlL = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.2, 0.1), headMat);
    hlL.position.set(-0.78, 0.98, 2.24);
    const hlR = hlL.clone();
    hlR.position.x = 0.78;
    body.add(hlL, hlR);

    const tlL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.22, 0.1), tailMat);
    tlL.position.set(-0.8, 0.98, -2.24);
    const tlR = tlL.clone();
    tlR.position.x = 0.8;
    body.add(tlL, tlR);

    // Rear spare wheel
    const spare = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 14), tireMat);
    spare.rotation.x = Math.PI / 2;
    spare.position.set(0, 1.15, -2.32);
    body.add(spare);

    // Roof rails
    const railL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.8), rimMat);
    railL.position.set(-0.72, 1.98, -0.25);
    const railR = railL.clone();
    railR.position.x = 0.72;
    body.add(railL, railR);

    addWheel(-1.05, 0.48, 1.42, 0.48, 0.32);
    addWheel(1.05, 0.48, 1.42, 0.48, 0.32);
    addWheel(-1.05, 0.48, -1.38, 0.48, 0.32);
    addWheel(1.05, 0.48, -1.38, 0.48, 0.32);

    return {
      root,
      body,
      wheels,
      type,
      label: 'Don SUV',
      halfWidth: 1.2,
      halfLength: 2.35,
      maxSpeed: 28,
      accel: 20,
      turnSpeed: 2.15,
    };
  }

  if (type === 'auto') {
    // Classic Indian Green & Yellow Auto-Rickshaw!
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.2, 3.3),
      new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.55 })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.04;
    root.add(shadow);

    const greenMat = new THREE.MeshStandardMaterial({ color: '#15803d', roughness: 0.42, metalness: 0.25 });
    const yellowMat = new THREE.MeshStandardMaterial({ color: '#facc15', roughness: 0.38, metalness: 0.2 });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.5, 2.45), greenMat);
    base.position.y = 0.55;
    base.castShadow = true;
    body.add(base);

    const frontHood = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.72, 0.75), yellowMat);
    frontHood.position.set(0, 0.9, 0.92);
    frontHood.castShadow = true;
    body.add(frontHood);

    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.3, 2.25), yellowMat);
    canopy.position.set(0, 1.85, -0.1);
    canopy.castShadow = true;
    body.add(canopy);

    const rearWall = new THREE.Mesh(new THREE.BoxGeometry(1.46, 0.95, 0.2), greenMat);
    rearWall.position.set(0, 1.25, -1.1);
    body.add(rearWall);

    // Pillars
    [
      [-0.68, -0.05],
      [0.68, -0.05],
      [-0.58, 0.95],
      [0.58, 0.95],
    ].forEach(([px, pz]) => {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.05, 8), rimMat);
      p.position.set(px, 1.35, pz);
      body.add(p);
    });

    const wind = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.55, 0.05), glassMat);
    wind.position.set(0, 1.5, 1.05);
    body.add(wind);

    const headlight = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.1, 12), headMat);
    headlight.rotation.x = Math.PI / 2;
    headlight.position.set(0, 0.92, 1.33);
    body.add(headlight);

    const rearLightL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.08), tailMat);
    rearLightL.position.set(-0.5, 0.65, -1.24);
    const rearLightR = rearLightL.clone();
    rearLightR.position.x = 0.5;
    body.add(rearLightL, rearLightR);

    addWheel(0, 0.28, 1.06, 0.28, 0.18);
    addWheel(-0.74, 0.28, -0.82, 0.28, 0.18);
    addWheel(0.74, 0.28, -0.82, 0.28, 0.18);

    return {
      root,
      body,
      wheels,
      type,
      label: 'Auto-Rickshaw',
      halfWidth: 0.9,
      halfLength: 1.4,
      maxSpeed: 23,
      accel: 22,
      turnSpeed: 2.75,
    };
  }

  // Stylish Cruiser / Sports Bike
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(1.3, 2.8),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.5 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.04;
  root.add(shadow);

  const redPaint = new THREE.MeshPhysicalMaterial({
    color: '#dc2626',
    roughness: 0.2,
    metalness: 0.65,
    clearcoat: 1,
  });
  const tank = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.95), redPaint);
  tank.position.set(0, 0.88, 0.2);
  tank.castShadow = true;
  body.add(tank);

  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.18, 0.86), tireMat);
  seat.position.set(0, 0.78, -0.45);
  body.add(seat);

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.35, 1.25), rimMat);
  frame.position.set(0, 0.55, 0);
  body.add(frame);

  const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.82, 8), rimMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 1.12, 0.68);
  body.add(handlebar);

  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 12), headMat);
  lamp.position.set(0, 0.98, 0.88);
  body.add(lamp);

  const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.95, 10), rimMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.26, 0.42, -0.42);
  body.add(exhaust);

  addWheel(0, 0.34, 0.85, 0.34, 0.16);
  addWheel(0, 0.34, -0.78, 0.34, 0.16);

  return {
    root,
    body,
    wheels,
    type,
    label: 'Cruiser Bike',
    halfWidth: 0.6,
    halfLength: 1.3,
    maxSpeed: 31,
    accel: 25,
    turnSpeed: 2.9,
  };
}
