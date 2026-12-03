import * as THREE from 'three';
import { FacultyMember, Student } from '../types/school';

export interface AnimatedRig {
  root: THREE.Group;
  head: THREE.Object3D;
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  phase: number;
  kind: 'teacher' | 'student';
}

const SKIN_TONES = [0xf2c9a5, 0xd9a77e, 0xc0885c, 0x8d5836, 0xe8ba95, 0xcf9b73];
const HAIR_TONES = [0x1c1917, 0x3b2a1e, 0x4a3525, 0x262626, 0x5c3d28];
const BACKPACK_COLORS = [0x1e3a5f, 0x7c2d36, 0x163229, 0x8a6721, 0x334155];

function makeShoe(mat: THREE.Material): THREE.Mesh {
  const geo = new THREE.BoxGeometry(0.11, 0.06, 0.21);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function addFaceAndHead(
  group: THREE.Group,
  yOffset: number,
  skinColor: number,
  hairColor: number,
  hasGlasses: boolean,
  isFemaleStyle: boolean,
): THREE.Group {
  const headPivot = new THREE.Group();
  headPivot.position.set(0, yOffset, 0);

  const skinMat = new THREE.MeshStandardMaterial({
    color: skinColor,
    roughness: 0.65,
    metalness: 0.02,
  });
  const hairMat = new THREE.MeshStandardMaterial({
    color: hairColor,
    roughness: 0.88,
    metalness: 0.04,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x111827,
    roughness: 0.2,
    metalness: 0.1,
  });

  // Neck
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.09, 12), skinMat);
  neck.position.y = 0.04;
  neck.castShadow = true;
  headPivot.add(neck);

  // Cranium
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 20, 16), skinMat);
  head.position.y = 0.2;
  head.castShadow = true;
  head.receiveShadow = true;
  headPivot.add(head);

  // Hair cap
  const hairTop = new THREE.Mesh(
    new THREE.SphereGeometry(0.153, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat,
  );
  hairTop.position.set(0, 0.21, -0.01);
  hairTop.rotation.x = -0.18;
  hairTop.castShadow = true;
  headPivot.add(hairTop);

  if (isFemaleStyle) {
    const hairBack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.2, 0.12), hairMat);
    hairBack.position.set(0, 0.16, -0.09);
    hairBack.castShadow = true;
    headPivot.add(hairBack);
  }

  // Eyes
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.018, 10, 10), eyeMat);
  leftEye.position.set(-0.048, 0.21, 0.13);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.048;
  headPivot.add(leftEye, rightEye);

  // Glasses on faculty
  if (hasGlasses) {
    const frameMat = new THREE.MeshStandardMaterial({
      color: 0xc89d45,
      roughness: 0.22,
      metalness: 0.85,
    });
    const leftRim = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.005, 8, 20), frameMat);
    leftRim.position.set(-0.048, 0.21, 0.142);
    const rightRim = leftRim.clone();
    rightRim.position.x = 0.048;
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.005, 0.006), frameMat);
    bridge.position.set(0, 0.212, 0.144);
    headPivot.add(leftRim, rightRim, bridge);
  }

  group.add(headPivot);
  return headPivot;
}

export function buildTeacherModel(faculty: FacultyMember, index: number): AnimatedRig {
  const root = new THREE.Group();
  root.userData = {
    entityType: 'teacher',
    entityId: faculty.id,
    label: faculty.name,
  };

  const skinColor = SKIN_TONES[index % SKIN_TONES.length];
  const hairColor = HAIR_TONES[index % HAIR_TONES.length];
  const isFemale = /dr\.|clara|amara|eleanor/i.test(faculty.name) && !/marcus/i.test(faculty.name);

  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x1e1b18, roughness: 0.32, metalness: 0.1 });
  const trouserMat = new THREE.MeshStandardMaterial({ color: 0x2a2f33, roughness: 0.82, metalness: 0.04 });
  const blazerMat = new THREE.MeshStandardMaterial({ color: 0x163229, roughness: 0.75, metalness: 0.05 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f0, roughness: 0.65, metalness: 0.02 });
  const tieMat = new THREE.MeshStandardMaterial({ color: 0x7c2d36, roughness: 0.55, metalness: 0.08 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xc89d45, roughness: 0.2, metalness: 0.88 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65, metalness: 0.02 });

  // Grounded shoes (bottom at y = 0)
  const leftShoe = makeShoe(shoeMat);
  leftShoe.position.set(-0.095, 0.03, 0.03);
  const rightShoe = makeShoe(shoeMat);
  rightShoe.position.set(0.095, 0.03, 0.03);
  root.add(leftShoe, rightShoe);

  // Legs
  const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.78, 14), trouserMat);
  leftLeg.position.set(-0.095, 0.44, 0);
  leftLeg.castShadow = true;
  const rightLeg = leftLeg.clone();
  rightLeg.position.x = 0.095;
  root.add(leftLeg, rightLeg);

  // Blazer torso
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.58, 16), blazerMat);
  torso.position.set(0, 1.11, 0);
  torso.scale.set(1.15, 1, 0.74);
  torso.castShadow = true;
  torso.receiveShadow = true;
  root.add(torso);

  // Crisp inner shirt & tie
  const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.34, 0.04), shirtMat);
  shirtV.position.set(0, 1.21, 0.125);
  const tie = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.27, 0.02), tieMat);
  tie.position.set(0, 1.18, 0.145);
  // Gold academic crest pin
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.012, 12), brassMat);
  pin.rotation.x = Math.PI / 2;
  pin.position.set(0.095, 1.25, 0.135);
  root.add(shirtV, tie, pin);

  // Articulated Left Arm
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.24, 1.35, 0);
  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.46, 12), blazerMat);
  leftSleeve.position.y = -0.22;
  leftSleeve.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skinMat);
  leftHand.position.y = -0.47;
  leftArmPivot.add(leftSleeve, leftHand);
  root.add(leftArmPivot);

  // Articulated Right Arm + wooden pointer stick
  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.24, 1.35, 0);
  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.46, 12), blazerMat);
  rightSleeve.position.y = -0.22;
  rightSleeve.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.045, 12, 10), skinMat);
  rightHand.position.y = -0.47;
  const pointerMat = new THREE.MeshStandardMaterial({ color: 0x785028, roughness: 0.4, metalness: 0.05 });
  const pointer = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.012, 0.56, 8), pointerMat);
  pointer.rotation.x = Math.PI / 2.4;
  pointer.position.set(0, -0.48, 0.22);
  rightArmPivot.add(rightSleeve, rightHand, pointer);
  root.add(rightArmPivot);

  // Head + Glasses
  const headPivot = addFaceAndHead(root, 1.4, skinColor, hairColor, true, isFemale);

  // Invisible proxy hit box for crisp click picking
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 1.85, 0.55),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.925;
  hitProxy.userData = root.userData;
  root.add(hitProxy);

  return {
    root,
    head: headPivot,
    leftArm: leftArmPivot,
    rightArm: rightArmPivot,
    phase: index * 1.1,
    kind: 'teacher',
  };
}

export function buildStudentModel(student: Student, index: number, seated: boolean): AnimatedRig {
  const root = new THREE.Group();
  root.userData = {
    entityType: 'student',
    entityId: student.id,
    label: `${student.firstName} ${student.lastName}`,
  };

  const skinColor = SKIN_TONES[(index + 1) % SKIN_TONES.length];
  const hairColor = HAIR_TONES[(index + 2) % HAIR_TONES.length];
  const packColor = BACKPACK_COLORS[index % BACKPACK_COLORS.length];
  const isFemale = /sophia|maya|chloe|zara|ava|hannah/i.test(student.firstName);

  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.4, metalness: 0.08 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.02 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: 0xfafaf9, roughness: 0.72, metalness: 0.02 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0x1b365d, roughness: 0.78, metalness: 0.04 });
  const packMat = new THREE.MeshStandardMaterial({ color: packColor, roughness: 0.86, metalness: 0.05 });
  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65, metalness: 0.02 });

  const hipY = seated ? 0.5 : 0.74;

  // Shoes & Legs
  const leftShoe = makeShoe(shoeMat);
  const rightShoe = makeShoe(shoeMat);
  if (seated) {
    leftShoe.position.set(-0.085, 0.03, 0.25);
    rightShoe.position.set(0.085, 0.03, 0.25);
    // Lower shins vertical
    const leftShin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.42, 12), pantsMat);
    leftShin.position.set(-0.085, 0.24, 0.23);
    leftShin.castShadow = true;
    const rightShin = leftShin.clone();
    rightShin.position.x = 0.085;
    // Thighs horizontal
    const leftThigh = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.05, 0.34, 12), pantsMat);
    leftThigh.rotation.x = Math.PI / 2;
    leftThigh.position.set(-0.085, 0.46, 0.08);
    leftThigh.castShadow = true;
    const rightThigh = leftThigh.clone();
    rightThigh.position.x = 0.085;
    root.add(leftShoe, rightShoe, leftShin, rightShin, leftThigh, rightThigh);
  } else {
    leftShoe.position.set(-0.085, 0.03, 0.02);
    rightShoe.position.set(0.085, 0.03, 0.02);
    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.68, 12), pantsMat);
    leftLeg.position.set(-0.085, 0.38, 0);
    leftLeg.castShadow = true;
    const rightLeg = leftLeg.clone();
    rightLeg.position.x = 0.085;
    root.add(leftShoe, rightShoe, leftLeg, rightLeg);
  }

  // Uniform Torso (white collar shirt + navy sweater vest)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.48, 14), vestMat);
  torso.position.set(0, hipY + 0.24, -0.02);
  torso.scale.set(1.12, 1, 0.72);
  torso.castShadow = true;
  torso.receiveShadow = true;
  root.add(torso);

  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.08, 12), shirtMat);
  collar.position.set(0, hipY + 0.47, -0.01);
  root.add(collar);

  // School Backpack on back (if standing, or resting on chair back)
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.3, 0.11), packMat);
  backpack.position.set(0, hipY + 0.25, -0.15);
  backpack.castShadow = true;
  const packPocket = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.04), packMat);
  packPocket.position.set(0, hipY + 0.19, -0.21);
  root.add(backpack, packPocket);

  // Arms
  const leftArmPivot = new THREE.Group();
  leftArmPivot.position.set(-0.19, hipY + 0.43, -0.02);
  const leftSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.38, 10), shirtMat);
  leftSleeve.position.y = -0.18;
  leftSleeve.castShadow = true;
  const leftHand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), skinMat);
  leftHand.position.y = -0.39;
  leftArmPivot.add(leftSleeve, leftHand);
  if (seated) {
    leftArmPivot.rotation.x = -0.85;
    leftArmPivot.rotation.z = -0.08;
  }
  root.add(leftArmPivot);

  const rightArmPivot = new THREE.Group();
  rightArmPivot.position.set(0.19, hipY + 0.43, -0.02);
  const rightSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.036, 0.38, 10), shirtMat);
  rightSleeve.position.y = -0.18;
  rightSleeve.castShadow = true;
  const rightHand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), skinMat);
  rightHand.position.y = -0.39;
  rightArmPivot.add(rightSleeve, rightHand);
  if (seated) {
    rightArmPivot.rotation.x = -0.85;
    rightArmPivot.rotation.z = 0.08;
  }
  root.add(rightArmPivot);

  const headPivot = addFaceAndHead(root, hipY + 0.48, skinColor, hairColor, false, isFemale);
  headPivot.scale.setScalar(0.92);

  // Proxy hit box
  const hitProxy = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 1.5, 0.65),
    new THREE.MeshBasicMaterial({ visible: false }),
  );
  hitProxy.position.y = 0.75;
  hitProxy.userData = root.userData;
  root.add(hitProxy);

  return {
    root,
    head: headPivot,
    leftArm: leftArmPivot,
    rightArm: rightArmPivot,
    phase: index * 0.85 + 0.4,
    kind: 'student',
  };
}

export function buildDeskAndChair(woodTexture: THREE.Texture): THREE.Group {
  const unit = new THREE.Group();

  const oakMat = new THREE.MeshStandardMaterial({
    map: woodTexture,
    roughness: 0.4,
    metalness: 0.04,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    roughness: 0.3,
    metalness: 0.82,
  });
  const paperMat = new THREE.MeshStandardMaterial({
    color: 0xfffef8,
    roughness: 0.88,
    metalness: 0,
  });
  const coverMat = new THREE.MeshStandardMaterial({
    color: 0x163229,
    roughness: 0.7,
    metalness: 0.05,
  });

  // Desk top (y = 0.72)
  const top = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.045, 0.56), oakMat);
  top.position.set(0, 0.72, 0.36);
  top.castShadow = true;
  top.receiveShadow = true;
  unit.add(top);

  // 4 steel desk legs grounded at y = 0
  const legGeo = new THREE.CylinderGeometry(0.018, 0.018, 0.71, 8);
  const legOffsets: [number, number][] = [
    [-0.4, 0.14],
    [0.4, 0.14],
    [-0.4, 0.58],
    [0.4, 0.58],
  ];
  for (const [lx, lz] of legOffsets) {
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(lx, 0.355, lz);
    leg.castShadow = true;
    unit.add(leg);
  }

  // Open notebook on desk
  const bookCover = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.016, 0.21), coverMat);
  bookCover.position.set(-0.08, 0.75, 0.34);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.014, 0.19), paperMat);
  pages.position.set(-0.08, 0.76, 0.34);
  unit.add(bookCover, pages);

  // Chair seat & backrest behind desk (z = -0.05)
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.42), oakMat);
  seat.position.set(0, 0.43, -0.04);
  seat.castShadow = true;
  seat.receiveShadow = true;
  const backrest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.035), oakMat);
  backrest.position.set(0, 0.74, -0.24);
  backrest.castShadow = true;
  unit.add(seat, backrest);

  const chairLegGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.43, 8);
  const chairOffsets: [number, number][] = [
    [-0.19, -0.22],
    [0.19, -0.22],
    [-0.19, 0.13],
    [0.19, 0.13],
  ];
  for (const [cx, cz] of chairOffsets) {
    const cLeg = new THREE.Mesh(chairLegGeo, steelMat);
    cLeg.position.set(cx, 0.215, cz);
    cLeg.castShadow = true;
    unit.add(cLeg);
  }

  return unit;
}

export function buildLecternAndChalkboard(
  woodTexture: THREE.Texture,
  chalkboardTexture: THREE.Texture,
): THREE.Group {
  const stage = new THREE.Group();

  const oakMat = new THREE.MeshStandardMaterial({
    map: woodTexture,
    roughness: 0.38,
    metalness: 0.05,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xc89d45,
    roughness: 0.22,
    metalness: 0.85,
  });
  const boardMat = new THREE.MeshStandardMaterial({
    map: chalkboardTexture,
    roughness: 0.88,
    metalness: 0.02,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0xf4efe3,
    roughness: 0.9,
    metalness: 0,
  });

  // Back classroom wall
  const wall = new THREE.Mesh(new THREE.BoxGeometry(11.6, 4.2, 0.22), wallMat);
  wall.position.set(0, 2.1, -3.9);
  wall.receiveShadow = true;
  stage.add(wall);

  // Chalkboard wooden frame + face
  const frame = new THREE.Mesh(new THREE.BoxGeometry(5.8, 2.55, 0.09), oakMat);
  frame.position.set(0, 2.35, -3.76);
  frame.castShadow = true;
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 2.28), boardMat);
  boardFace.position.set(0, 2.35, -3.71);
  // Brass chalk tray
  const tray = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.05, 0.12), brassMat);
  tray.position.set(0, 1.07, -3.69);
  stage.add(frame, boardFace, tray);

  // Teacher Lectern at front-left
  const lectern = new THREE.Group();
  lectern.position.set(-1.65, 0, -2.55);
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.06, 0.56), oakMat);
  base.position.y = 0.03;
  base.castShadow = true;
  const column = new THREE.Mesh(new THREE.BoxGeometry(0.54, 1.02, 0.38), oakMat);
  column.position.y = 0.56;
  column.castShadow = true;
  const topSlope = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.045, 0.52), oakMat);
  topSlope.position.set(0, 1.1, 0.02);
  topSlope.rotation.x = 0.18;
  topSlope.castShadow = true;
  const emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.015, 20), brassMat);
  emblem.rotation.x = Math.PI / 2;
  emblem.position.set(0, 0.8, 0.2);
  lectern.add(base, column, topSlope, emblem);
  stage.add(lectern);

  return stage;
}
