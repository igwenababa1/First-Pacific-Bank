import * as THREE from 'three';

export type RoleId = 'all' | 'customer' | 'banker' | 'nurse' | 'parent';

export interface CharacterSpec {
  id: Exclude<RoleId, 'all'>;
  name: string;
  label: string;
  roleColor: string;
  phaseOffset: number;
  speed: number;
  description: string;
  actionLabel: string;
  actionRoute: string;
  waypoints: Array<{ x: number; z: number; pauseSec?: number; status: string }>;
}

export const CHARACTER_SPECS: CharacterSpec[] = [
  {
    id: 'customer',
    name: 'David Mercer',
    label: 'Customer',
    roleColor: '#334155',
    phaseOffset: 0.0,
    speed: 0.94,
    description: 'Visiting Private Savings to review ledger deposits and transfer options.',
    actionLabel: 'Open Accounts',
    actionRoute: '/accounts',
    waypoints: [
      { x: -0.9, z: -5.4, status: 'Entering through glass doors' },
      { x: -0.8, z: -2.2, status: 'Crossing grand atrium' },
      { x: 1.5, z: -0.8, pauseSec: 2.8, status: 'At Private Savings desk' },
      { x: -0.1, z: 1.5, pauseSec: 1.4, status: 'Reviewing deposit receipt' },
      { x: 4.1, z: 2.6, status: 'Departing lobby' },
    ],
  },
  {
    id: 'banker',
    name: 'Marcus Sterling',
    label: 'Banker',
    roleColor: '#012169',
    phaseOffset: 0.24,
    speed: 0.88,
    description: 'Senior Relationship Director greeting clients across the private banking hall.',
    actionLabel: 'Meet Advisor',
    actionRoute: '/advisor',
    waypoints: [
      { x: 3.8, z: -2.8, status: 'Stepping from executive suite' },
      { x: 1.65, z: -1.7, pauseSec: 2.6, status: 'Welcoming arriving guests' },
      { x: -0.15, z: -0.6, pauseSec: 2.1, status: 'Consulting on private savings' },
      { x: -2.1, z: 0.9, pauseSec: 1.4, status: 'Checking advisory lounge' },
      { x: -4.2, z: 2.4, status: 'Escorting client out' },
    ],
  },
  {
    id: 'nurse',
    name: 'Maya Patel, RN',
    label: 'Nurse',
    roleColor: '#0284C7',
    phaseOffset: 0.5,
    speed: 1.02,
    description: 'Checking automated deposits and using the 24/7 smart ATM kiosk before her shift.',
    actionLabel: 'Go to ATM & Withdraw',
    actionRoute: '/withdrawals',
    waypoints: [
      { x: 0.3, z: -5.4, status: 'Stepping inside the hall' },
      { x: -1.2, z: -2.3, status: 'Walking toward smart ATM' },
      { x: -3.25, z: -1.2, pauseSec: 2.5, status: 'Using Self-Service ATM' },
      { x: 0.9, z: 0.2, pauseSec: 1.8, status: 'Speaking with banker' },
      { x: 3.9, z: 1.1, status: 'Heading to next shift' },
    ],
  },
  {
    id: 'parent',
    name: 'Eleanor Wright',
    label: 'Older Parent',
    roleColor: '#5C6F52',
    phaseOffset: 0.74,
    speed: 0.58,
    description: 'Enjoying calm, guided service at the Private Savings desk and Advisory Lounge.',
    actionLabel: 'Contact Support',
    actionRoute: '/support',
    waypoints: [
      { x: -0.25, z: -5.4, status: 'Entering carefully' },
      { x: -0.25, z: -2.1, pauseSec: 1.4, status: 'Pausing in the atrium' },
      { x: 1.45, z: 0.25, pauseSec: 2.8, status: 'Consulting savings advisor' },
      { x: -1.5, z: 1.5, pauseSec: 2.2, status: 'Resting by advisory lounge' },
      { x: -4.1, z: 2.2, status: 'Leaving hall peacefully' },
    ],
  },
];

export interface ArticulatedHuman {
  spec?: CharacterSpec;
  group: THREE.Group;
  bodyPivot: THREE.Group;
  torsoPivot: THREE.Group;
  headPivot: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  materials: THREE.MeshStandardMaterial[];
  shadowMat: THREE.MeshBasicMaterial;
  cycleDuration: number;
  elapsed: number;
  currentStatus: string;
  currentOpacity: number;
}

function makeMat(
  color: number,
  roughness = 0.6,
  metalness = 0.04,
  track?: THREE.MeshStandardMaterial[]
): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    transparent: true,
    opacity: 1,
  });
  if (track) track.push(m);
  return m;
}

function tagInteractive(obj: THREE.Object3D, personId: string) {
  obj.traverse((child) => {
    child.userData.interactiveType = 'person';
    child.userData.personId = personId;
  });
}

function addLimbSegment(
  parent: THREE.Object3D,
  topR: number,
  botR: number,
  len: number,
  mat: THREE.Material,
  offsetY: number
): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(topR, botR, len, 14, 1), mat);
  mesh.position.y = offsetY;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

interface HumanBuildOptions {
  id: 'customer' | 'banker' | 'nurse' | 'parent' | 'teller';
  spec?: CharacterSpec;
}

export function buildRealisticHuman(opts: HumanBuildOptions): ArticulatedHuman {
  const { id, spec } = opts;
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const materials: THREE.MeshStandardMaterial[] = [];

  const isParent = id === 'parent';
  const isBanker = id === 'banker' || id === 'teller';
  const isNurse = id === 'nurse';
  const isCustomer = id === 'customer';
  const isFemale = isNurse || isParent;

  // Natural skin, hair, and tailored wardrobe palettes
  const skinHex =
    id === 'teller'
      ? 0xd29c7c
      : isBanker
      ? 0xc68a65
      : isNurse
      ? 0xb97d5b
      : isParent
      ? 0xe4bca2
      : 0xdca988;

  const hairHex = isParent
    ? 0xd6dbe0
    : id === 'teller'
    ? 0x261a14
    : isBanker
    ? 0x1a1614
    : isNurse
    ? 0x201511
    : 0x35251a;

  const suitHex = isBanker
    ? 0x012169
    : isNurse
    ? 0x0284c7
    : isParent
    ? 0x5c6f52
    : 0x2c3647;

  const pantHex = isBanker
    ? 0x0b152b
    : isNurse
    ? 0x0369a1
    : isParent
    ? 0x4f463d
    : 0x1f2733;

  const shoeHex = isNurse ? 0xf1f5f9 : isParent ? 0x3e2d20 : isCustomer ? 0x4a2e19 : 0x11151d;

  const skinMat = makeMat(skinHex, 0.54, 0.02, materials);
  const hairMat = makeMat(hairHex, 0.72, 0.06, materials);
  const suitMat = makeMat(suitHex, 0.66, 0.05, materials);
  const shirtMat = makeMat(
    isCustomer ? 0xdbeafe : isParent ? 0xfef9f0 : 0xf8fafc,
    0.58,
    0.02,
    materials
  );
  const pantMat = makeMat(pantHex, 0.72, 0.03, materials);
  const shoeMat = makeMat(shoeHex, 0.36, 0.16, materials);
  const soleMat = makeMat(0x1f2937, 0.85, 0.02, materials);
  const beltMat = makeMat(isCustomer ? 0x4a2e19 : 0x111827, 0.42, 0.18, materials);
  const brassMat = makeMat(0xd4b45c, 0.24, 0.88, materials);
  const accentMat = makeMat(
    isBanker ? 0x9f1239 : isNurse ? 0x334155 : isParent ? 0x6b4423 : 0x5e3a20,
    0.36,
    isNurse ? 0.5 : 0.12,
    materials
  );
  const eyeWhiteMat = makeMat(0xffffff, 0.2, 0.0, materials);
  const irisMat = makeMat(isParent ? 0x475569 : 0x2b1d14, 0.12, 0.08, materials);
  const lipMat = makeMat(isFemale ? 0xb56d66 : 0xa5695b, 0.52, 0.02, materials);

  // Subtle realistic stature scaling
  const stature = isParent ? 0.91 : isNurse ? 0.95 : isBanker ? 1.04 : 1.0;
  bodyPivot.scale.setScalar(stature);

  // Pelvis / Hips (approx y = 0.88m)
  const pelvis = new THREE.Mesh(
    new THREE.SphereGeometry(isFemale ? 0.145 : 0.14, 16, 12),
    pantMat
  );
  pelvis.scale.set(1.12, 0.72, 0.78);
  pelvis.position.y = 0.87;
  pelvis.castShadow = true;
  bodyPivot.add(pelvis);

  // Waist belt + buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.15, 0.045, 16), beltMat);
  belt.scale.z = 0.78;
  belt.position.y = 0.935;
  bodyPivot.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.038, 0.02), brassMat);
  buckle.position.set(0, 0.935, 0.118);
  bodyPivot.add(buckle);

  // Multi-segment Legs (Hip -> Thigh -> Knee -> Calf -> Ankle -> Shoe)
  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.092, 0.85, 0);

    addLimbSegment(hip, 0.078, 0.058, 0.42, pantMat, -0.21);

    const kneeJoint = new THREE.Mesh(new THREE.SphereGeometry(0.058, 12, 10), pantMat);
    kneeJoint.position.y = -0.42;
    hip.add(kneeJoint);

    const knee = new THREE.Group();
    knee.position.set(0, -0.42, 0);
    hip.add(knee);

    addLimbSegment(knee, 0.056, 0.042, 0.37, pantMat, -0.185);

    // Ankle cuff showing tiny hint of skin or sock
    const ankle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.036, 0.034, 0.05, 10),
      isNurse ? skinMat : pantMat
    );
    ankle.position.y = -0.375;
    knee.add(ankle);

    // Sculpted realistic shoe (upper + rounded toe + sole)
    const shoeUpper = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.055, 0.21), shoeMat);
    shoeUpper.position.set(0, -0.41, 0.045);
    shoeUpper.castShadow = true;
    knee.add(shoeUpper);

    const shoeToe = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), shoeMat);
    shoeToe.scale.set(1.0, 0.62, 1.3);
    shoeToe.position.set(0, -0.41, 0.14);
    knee.add(shoeToe);

    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.096, 0.018, 0.24), soleMat);
    sole.position.set(0, -0.438, 0.055);
    knee.add(sole);

    bodyPivot.add(hip);
    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Upper Torso Pivot (subtle breathing, twist, and slight stoop for older parent)
  const torsoPivot = new THREE.Group();
  torsoPivot.position.set(0, 0.94, 0);
  if (isParent) torsoPivot.rotation.x = 0.09;
  bodyPivot.add(torsoPivot);

  // Lower abdomen / waist taper
  const waist = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.155 : 0.175, isFemale ? 0.145 : 0.155, 0.22, 16),
    suitMat
  );
  waist.scale.z = 0.72;
  waist.position.y = 0.11;
  waist.castShadow = true;
  torsoPivot.add(waist);

  // Chest / Ribcage
  const chest = new THREE.Mesh(
    new THREE.CylinderGeometry(isFemale ? 0.185 : 0.215, isFemale ? 0.155 : 0.175, 0.28, 16),
    suitMat
  );
  chest.scale.z = 0.72;
  chest.position.y = 0.34;
  chest.castShadow = true;
  torsoPivot.add(chest);

  // Shoulders yoke rounded nicely
  const yoke = new THREE.Mesh(new THREE.SphereGeometry(isFemale ? 0.18 : 0.21, 16, 12), suitMat);
  yoke.scale.set(1.12, 0.34, 0.7);
  yoke.position.y = 0.48;
  yoke.castShadow = true;
  torsoPivot.add(yoke);

  // Tailored shirt V / collar opening
  const shirtV = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.28, 12), shirtMat);
  shirtV.rotation.x = Math.PI;
  shirtV.scale.z = 0.36;
  shirtV.position.set(0, 0.38, 0.112);
  torsoPivot.add(shirtV);

  // Suit blazer jacket hem flap (below belt)
  if (!isNurse) {
    const jacketHem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.172, 0.15, 16),
      suitMat
    );
    jacketHem.scale.z = 0.75;
    jacketHem.position.y = -0.05;
    torsoPivot.add(jacketHem);

    // Subtle crisp notch lapels
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.22, 0.018), suitMat);
      lapel.position.set(side * 0.068, 0.37, 0.132);
      lapel.rotation.z = side * 0.26;
      torsoPivot.add(lapel);
    });
  }

  // Wardrobe role specifics
  if (isBanker) {
    // Silk tie knot + blade
    const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.025), accentMat);
    tieKnot.position.set(0, 0.46, 0.138);
    const tieBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.26, 0.018), accentMat);
    tieBlade.position.set(0, 0.31, 0.138);
    const lapelPin = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), brassMat);
    lapelPin.position.set(0.088, 0.4, 0.145);
    torsoPivot.add(tieKnot, tieBlade, lapelPin);
  } else if (isNurse) {
    // Realistic draped stethoscope
    const tube = new THREE.Mesh(
      new THREE.TorusGeometry(0.105, 0.013, 10, 22, Math.PI * 1.25),
      accentMat
    );
    tube.position.set(0, 0.45, 0.075);
    tube.rotation.x = Math.PI * 0.44;
    tube.rotation.z = Math.PI * 0.87;
    const chestPiece = new THREE.Mesh(
      new THREE.CylinderGeometry(0.024, 0.024, 0.014, 14),
      brassMat
    );
    chestPiece.rotation.x = Math.PI / 2;
    chestPiece.position.set(0.078, 0.32, 0.145);
    // ID Photo Badge
    const badge = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.012), shirtMat);
    badge.position.set(-0.085, 0.36, 0.14);
    const badgeBand = new THREE.Mesh(
      new THREE.BoxGeometry(0.068, 0.013, 0.014),
      makeMat(0x0ea5e9, 0.4, 0.1, materials)
    );
    badgeBand.position.set(-0.085, 0.382, 0.141);
    torsoPivot.add(tube, chestPiece, badge, badgeBand);
  } else if (isParent) {
    // Knit cardigan brass buttons & subtle scarf
    for (let i = 0; i < 4; i++) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.012, 8, 8), brassMat);
      btn.position.set(0, 0.35 - i * 0.09, 0.138);
      torsoPivot.add(btn);
    }
    const scarf = new THREE.Mesh(
      new THREE.TorusGeometry(0.088, 0.022, 8, 16),
      makeMat(0xe7e0d2, 0.85, 0.0, materials)
    );
    scarf.rotation.x = Math.PI / 2;
    scarf.position.set(0, 0.49, 0.01);
    torsoPivot.add(scarf);
  } else {
    // Customer pocket square
    const sq = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.022, 0.012), shirtMat);
    sq.position.set(0.09, 0.38, 0.138);
    torsoPivot.add(sq);
  }

  // Multi-segment Arms (Shoulder -> Upper arm -> Elbow -> Forearm -> Hand)
  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * (isFemale ? 0.215 : 0.245), 0.46, 0);

    const deltoid = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), suitMat);
    shoulder.add(deltoid);

    addLimbSegment(shoulder, 0.054, 0.044, 0.27, suitMat, -0.135);

    const elbowJoint = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), suitMat);
    elbowJoint.position.y = -0.27;
    shoulder.add(elbowJoint);

    const elbow = new THREE.Group();
    elbow.position.set(0, -0.27, 0);
    shoulder.add(elbow);

    addLimbSegment(elbow, 0.043, 0.036, 0.24, isNurse ? skinMat : suitMat, -0.12);

    // Shirt cuff on suits
    if (!isNurse) {
      const cuff = new THREE.Mesh(
        new THREE.CylinderGeometry(0.036, 0.034, 0.025, 10),
        shirtMat
      );
      cuff.position.y = -0.245;
      elbow.add(cuff);
    }

    // Wristwatch on left arm
    if (side === -1) {
      const watch = new THREE.Mesh(new THREE.CylinderGeometry(0.037, 0.037, 0.016, 12), brassMat);
      watch.position.y = -0.245;
      elbow.add(watch);
    }

    // Sculpted palm + thumb
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 10), skinMat);
    hand.scale.set(0.75, 1.18, 0.92);
    hand.position.y = -0.285;
    elbow.add(hand);

    // Role Props attached smoothly to forearm/hand
    if (side === 1 && isCustomer) {
      // Stitched leather executive briefcase
      const bag = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.26, 0.36), accentMat);
      bag.position.set(0.03, -0.44, 0.02);
      bag.castShadow = true;
      elbow.add(bag);
      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.055, 0.13), brassMat);
      handle.position.set(0.03, -0.29, 0.02);
      elbow.add(handle);
      [-0.08, 0.08].forEach((cz) => {
        const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.026, 0.026), brassMat);
        clasp.position.set(0.03, -0.34, cz + 0.02);
        elbow.add(clasp);
      });
    } else if (side === 1 && id === 'banker') {
      // Executive leather portfolio
      const folio = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.25, 0.19), accentMat);
      folio.position.set(0.032, -0.25, 0.1);
      folio.rotation.x = -0.45;
      folio.castShadow = true;
      elbow.add(folio);
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.018, 0.195), brassMat);
      goldTrim.position.set(0.032, -0.15, 0.05);
      goldTrim.rotation.x = -0.45;
      elbow.add(goldTrim);
    } else if (side === 1 && isParent) {
      // Polished walnut walking cane with brass tip
      const shaft = addLimbSegment(elbow, 0.014, 0.011, 0.84, accentMat, -0.68);
      shaft.position.set(0.02, -0.68, 0.05);
      const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.012, 0.04, 10), brassMat);
      ferrule.position.set(0.02, -1.09, 0.05);
      const crook = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.013, 8, 12, Math.PI), accentMat);
      crook.position.set(0.02, -0.26, 0.086);
      crook.rotation.y = Math.PI / 2;
      elbow.add(ferrule, crook);
    } else if (side === -1 && isNurse) {
      // Medical clipboard + sheet
      const board = new THREE.Mesh(
        new THREE.BoxGeometry(0.018, 0.22, 0.16),
        makeMat(0xdbeafe, 0.45, 0.1, materials)
      );
      board.position.set(-0.025, -0.25, 0.09);
      board.rotation.x = -0.42;
      elbow.add(board);
    }

    torsoPivot.add(shoulder);
    return { shoulder, elbow };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  // Neck
  const neck = addLimbSegment(torsoPivot, 0.052, 0.058, 0.11, skinMat, 0.54);
  neck.castShadow = false;

  // Sculpted Head & Subtle Realistic Facial Features
  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.68, isParent ? 0.02 : 0.006);
  torsoPivot.add(headPivot);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.116, 20, 18), skinMat);
  cranium.scale.set(0.92, 1.12, 0.96);
  cranium.castShadow = true;
  headPivot.add(cranium);

  // Sculpted jawline/chin
  const jaw = new THREE.Mesh(new THREE.SphereGeometry(0.08, 14, 10), skinMat);
  jaw.scale.set(0.9, 0.72, 0.85);
  jaw.position.set(0, -0.055, 0.028);
  headPivot.add(jaw);

  // Ears
  [-1, 1].forEach((side) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), skinMat);
    ear.scale.set(0.55, 1.0, 0.8);
    ear.position.set(side * 0.105, -0.005, -0.006);
    headPivot.add(ear);
  });

  // Subtle nose bridge & tip
  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.017, 0.048, 8), skinMat);
  nose.rotation.x = Math.PI * 0.44;
  nose.position.set(0, -0.008, 0.112);
  headPivot.add(nose);

  // Eyes (whites + irises + eyebrows)
  [-1, 1].forEach((side) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.0155, 10, 8), eyeWhiteMat);
    sclera.scale.set(1.1, 0.8, 0.6);
    sclera.position.set(side * 0.039, 0.018, 0.097);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), irisMat);
    iris.position.set(side * 0.039, 0.018, 0.105);
    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.007, 0.01), hairMat);
    brow.position.set(side * 0.04, 0.04, 0.102);
    brow.rotation.z = side * -0.08;
    headPivot.add(sclera, iris, brow);
  });

  // Soft natural lips
  const lips = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.011, 0.012), lipMat);
  lips.position.set(0, -0.056, 0.1);
  headPivot.add(lips);

  // Sculpted Hair
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.122, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.56),
    hairMat
  );
  hairCap.scale.set(0.95, 1.08, 0.99);
  hairCap.position.set(0, 0.022, -0.006);
  hairCap.rotation.x = -0.2;
  headPivot.add(hairCap);

  if (isNurse) {
    // Neat hair bun + soft crown
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 10), hairMat);
    bun.position.set(0, 0.025, -0.122);
    headPivot.add(bun);
  } else if (isParent) {
    // Elegant silver swept volume + delicate wire-rim glasses
    const backHair = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 10), hairMat);
    backHair.scale.set(1.02, 0.85, 0.82);
    backHair.position.set(0, -0.015, -0.058);
    headPivot.add(backHair);

    const glassFrameMat = makeMat(0x64748b, 0.22, 0.78, materials);
    [-1, 1].forEach((side) => {
      const lens = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.0045, 6, 14), glassFrameMat);
      lens.position.set(side * 0.04, 0.016, 0.114);
      headPivot.add(lens);
    });
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.005, 0.006), glassFrameMat);
    bridge.position.set(0, 0.017, 0.115);
    headPivot.add(bridge);
  }

  // Soft contact shadow directly under feet
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x0b1120,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
  });
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(0.36, 22), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.012;
  group.add(shadow);

  if (spec) {
    tagInteractive(group, spec.id);
  }

  // Precompute walk cycle timing
  let totalDist = 0;
  let totalPauses = 0;
  const wps = spec?.waypoints ?? [];
  for (let i = 0; i < wps.length; i++) {
    totalPauses += wps[i].pauseSec || 0;
    if (i > 0) {
      totalDist += Math.hypot(wps[i].x - wps[i - 1].x, wps[i].z - wps[i - 1].z);
    }
  }
  const speed = spec?.speed ?? 1;
  const cycleDuration = totalDist > 0 ? totalDist / (1.02 * speed) + totalPauses + 1.8 : 10;

  return {
    spec,
    group,
    bodyPivot,
    torsoPivot,
    headPivot,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    materials,
    shadowMat,
    cycleDuration,
    elapsed: (spec?.phaseOffset ?? 0) * cycleDuration,
    currentStatus: wps[0]?.status ?? 'Ready at Private Savings desk',
    currentOpacity: 1,
  };
}

export function sampleHumanPath(human: ArticulatedHuman, timeSec: number) {
  const spec = human.spec;
  if (!spec) {
    return { x: 0, z: 0, yaw: 0, isWalking: false, status: '', opacity: 1 };
  }
  const { waypoints, speed } = spec;
  const localT = ((timeSec % human.cycleDuration) + human.cycleDuration) % human.cycleDuration;
  const moveSpeed = 1.02 * speed;

  let cursor = 0;
  let x = waypoints[0].x;
  let z = waypoints[0].z;
  let yaw = 0;
  let isWalking = false;
  let status = waypoints[0].status;

  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i];
    if (i > 0) {
      const prev = waypoints[i - 1];
      const dx = wp.x - prev.x;
      const dz = wp.z - prev.z;
      const dist = Math.hypot(dx, dz);
      const segDur = dist / moveSpeed;
      if (localT >= cursor && localT < cursor + segDur) {
        const u = (localT - cursor) / segDur;
        const eased = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        const p = 0.65 * u + 0.35 * eased;
        x = prev.x + dx * p;
        z = prev.z + dz * p;
        yaw = Math.atan2(dx, dz);
        isWalking = true;
        status = wp.status;
        break;
      }
      cursor += segDur;
    }

    const pause = wp.pauseSec || 0;
    if (pause > 0) {
      if (localT >= cursor && localT < cursor + pause) {
        x = wp.x;
        z = wp.z;
        // Turn gently toward Private Savings desk or ATM depending on side
        yaw = wp.x < -2 ? -Math.PI * 0.45 : Math.atan2(3.6 - wp.x, -0.7 - wp.z) * 0.85;
        isWalking = false;
        status = wp.status;
        break;
      }
      cursor += pause;
    }

    if (i === waypoints.length - 1) {
      x = wp.x;
      z = wp.z;
      status = wp.status;
      const prev = waypoints[Math.max(0, i - 1)];
      yaw = Math.atan2(wp.x - prev.x, wp.z - prev.z);
    }
  }

  // Smooth fade-in and fade-out at entrance/exit
  const fadeIn = Math.min(1, Math.max(0, localT / 1.15));
  const fadeOut = Math.min(1, Math.max(0, (human.cycleDuration - localT) / 1.45));
  const opacity = Math.min(fadeIn, fadeOut);

  return { x, z, yaw, isWalking, status, opacity };
}

export function animateHumanPose(
  human: ArticulatedHuman,
  simTime: number,
  isWalking: boolean,
  isTellerIdle = false
) {
  const id = human.spec?.id ?? 'teller';
  const offset = (human.spec?.phaseOffset ?? 0.3) * Math.PI * 2;

  if (isWalking) {
    const strideFreq = id === 'parent' ? 4.3 : id === 'nurse' ? 6.9 : 6.2;
    const p = simTime * strideFreq + offset;
    const hipAmp = id === 'parent' ? 0.25 : 0.42;

    const lSwing = Math.sin(p);
    const rSwing = -lSwing;

    human.leftHip.rotation.x = lSwing * hipAmp;
    human.rightHip.rotation.x = rSwing * hipAmp;

    // Realistic forward knee bend on swing recovery phase
    human.leftKnee.rotation.x = Math.max(0, Math.sin(p + Math.PI * 0.52)) * (id === 'parent' ? 0.35 : 0.62);
    human.rightKnee.rotation.x = Math.max(0, Math.sin(p - Math.PI * 0.48)) * (id === 'parent' ? 0.35 : 0.62);

    // Opposite natural arm swing with bent elbows
    human.leftShoulder.rotation.x = rSwing * (id === 'parent' ? 0.16 : 0.32);
    human.leftElbow.rotation.x = id === 'nurse' ? -0.95 : -0.22 - Math.max(0, -rSwing) * 0.22;

    human.rightShoulder.rotation.x =
      id === 'parent' ? -0.24 + lSwing * 0.08 : lSwing * 0.3;
    human.rightElbow.rotation.x =
      id === 'banker'
        ? -0.78
        : id === 'parent'
        ? -0.45
        : id === 'customer'
        ? -0.14
        : -0.24 - Math.max(0, -lSwing) * 0.22;

    // Subtle human hip bob, torso counter-twist, and head look-around
    human.bodyPivot.position.y = Math.abs(Math.sin(p)) * (id === 'parent' ? 0.018 : 0.036);
    human.torsoPivot.rotation.y = Math.sin(p) * 0.06;
    human.headPivot.rotation.y = Math.sin(p * 0.45) * 0.12;
    human.headPivot.rotation.x = Math.sin(p * 2) * 0.025;
  } else {
    const t = simTime * (isTellerIdle ? 1.8 : 2.1) + offset;
    human.leftHip.rotation.x *= 0.85;
    human.rightHip.rotation.x *= 0.85;
    human.leftKnee.rotation.x *= 0.85;
    human.rightKnee.rotation.x *= 0.85;

    human.leftShoulder.rotation.x = isTellerIdle
      ? -0.45 + Math.sin(t) * 0.08
      : -0.05 + Math.sin(t) * 0.04;
    human.leftElbow.rotation.x = id === 'nurse' ? -0.95 : isTellerIdle ? -0.65 : -0.22;

    human.rightShoulder.rotation.x =
      isTellerIdle
        ? -0.42 + Math.cos(t * 0.9) * 0.08
        : id === 'banker'
        ? -0.36 + Math.sin(t * 1.15) * 0.09
        : id === 'parent'
        ? -0.22
        : -0.06 + Math.sin(t * 0.8) * 0.04;
    human.rightElbow.rotation.x =
      id === 'banker' ? -0.62 + Math.sin(t * 1.2) * 0.12 : isTellerIdle ? -0.62 : -0.24;

    human.bodyPivot.position.y = Math.sin(t) * 0.008;
    human.torsoPivot.rotation.y = Math.sin(t * 0.5) * 0.04;
    human.headPivot.rotation.y = Math.sin(t * 0.62) * 0.22;
    human.headPivot.rotation.x = Math.sin(t * 0.9) * 0.06;
  }
}
