import * as THREE from 'three';
import { BankHallTextureSet } from './bankHallTextures';

export type ZoneId =
  | 'overview'
  | 'entrance'
  | 'atrium'
  | 'savings'
  | 'lounge'
  | 'atm'
  | 'vault';

export interface BankZoneSpec {
  id: ZoneId;
  label: string;
  title: string;
  subtitle: string;
  description: string;
  cameraPos: [number, number, number];
  cameraTarget: [number, number, number];
  actions: Array<{ label: string; route: string; primary?: boolean }>;
}

export const BANK_ZONES: BankZoneSpec[] = [
  {
    id: 'overview',
    label: 'Overview',
    title: 'First Pacific Private Banking Hall',
    subtitle: 'Grand Atrium & Services',
    description:
      'Explore freely with your hand to pan, orbit 360°, zoom, or click the floor to walk anywhere inside the hall.',
    cameraPos: [0.3, 3.8, 7.2],
    cameraTarget: [0, 1.15, -1.2],
    actions: [
      { label: 'Go to Accounts', route: '/accounts', primary: true },
      { label: 'Digital Store', route: '/digital-store' },
    ],
  },
  {
    id: 'entrance',
    label: 'Entrance',
    title: 'Grand Avenue Glass Entrance',
    subtitle: 'Automatic Brass-Trimmed Doors',
    description:
      'Sensor-activated frosted glass doors open smoothly as guests arrive from the avenue into the marble lobby.',
    cameraPos: [-0.2, 2.0, -0.9],
    cameraTarget: [-0.2, 1.5, -5.8],
    actions: [
      { label: 'Dashboard', route: '/dashboard', primary: true },
      { label: 'ATM Locator', route: '/atmLocator' },
    ],
  },
  {
    id: 'atrium',
    label: 'Atrium',
    title: 'Central Compass Atrium',
    subtitle: 'Inlaid Brass & Marble Medallion',
    description:
      'Sunlit coffered skylight canopy illuminates the central medallion, connecting Private Savings, Advisory Lounge, and ATM services.',
    cameraPos: [-2.6, 2.2, 2.9],
    cameraTarget: [0.1, 1.15, -1.0],
    actions: [
      { label: 'Make Deposit', route: '/deposits', primary: true },
      { label: 'Live Markets', route: '/crypto' },
    ],
  },
  {
    id: 'savings',
    label: 'Savings Desk',
    title: 'Private Savings Teller Counter',
    subtitle: 'Dedicated Ledger & Account Services',
    description:
      'Walnut and marble concierge counter staffed for Private Savings deposits, high-yield reviews, statements, and wire instructions.',
    cameraPos: [0.85, 1.95, 1.55],
    cameraTarget: [3.6, 1.25, -0.75],
    actions: [
      { label: 'Private Accounts', route: '/accounts', primary: true },
      { label: 'Deposit Funds', route: '/deposits' },
      { label: 'Statements', route: '/statements' },
    ],
  },
  {
    id: 'lounge',
    label: 'Lounge',
    title: 'Client Advisory Lounge',
    subtitle: 'Private Wealth Consultation',
    description:
      'Calm walnut seating area for family planning, estate consultations, loans, and one-on-one meetings with senior bankers.',
    cameraPos: [0.1, 1.95, 3.8],
    cameraTarget: [-2.7, 0.9, 1.4],
    actions: [
      { label: 'Talk to Advisor', route: '/advisor', primary: true },
      { label: 'Loans', route: '/loans' },
      { label: 'Support', route: '/support' },
    ],
  },
  {
    id: 'atm',
    label: 'ATM & FX',
    title: '24/7 Self-Service & Live FX Wall',
    subtitle: 'Smart Kiosks & Market Display',
    description:
      'Two touchscreen smart ATMs alongside our live foreign exchange and market board for rapid withdrawals, wires, and investments.',
    cameraPos: [-0.95, 1.9, 0.95],
    cameraTarget: [-4.9, 1.45, -1.3],
    actions: [
      { label: 'Withdraw Cash', route: '/withdrawals', primary: true },
      { label: 'Wire Transfer', route: '/wire-transfer' },
      { label: 'Invest', route: '/invest' },
    ],
  },
  {
    id: 'vault',
    label: 'Vault',
    title: 'High-Security Reserve Vault',
    subtitle: 'Multi-Signature Asset Protection',
    description:
      'Reinforced circular brushed-steel reserve vault protected by multi-layer security, real-time monitoring, and biometric approval.',
    cameraPos: [2.1, 1.95, -1.6],
    cameraTarget: [3.95, 1.45, -5.6],
    actions: [
      { label: 'Security Center', route: '/security', primary: true },
      { label: 'Multi-Sig Vault', route: '/multisig' },
    ],
  },
];

export interface HallBuildResult {
  doorLeft: THREE.Group;
  doorRight: THREE.Group;
  floorMesh: THREE.Mesh;
  applyTheme: (isEvening: boolean) => void;
  updateChandeliers: (simTime: number) => void;
  dispose: () => void;
}

function tagZone(obj: THREE.Object3D, zoneId: ZoneId) {
  obj.traverse((child) => {
    child.userData.interactiveType = 'zone';
    child.userData.zoneId = zoneId;
  });
}

export function buildBankHallArchitecture(
  scene: THREE.Scene,
  textures: BankHallTextureSet,
  initialEvening: boolean
): HallBuildResult {
  const disposableMats: THREE.Material[] = [];
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // Core architectural materials
  const floorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: initialEvening ? textures.marbleDark : textures.marbleLight,
      roughnessMap: textures.marbleRoughness,
      roughness: 0.28,
      metalness: 0.14,
    })
  );

  const wallMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initialEvening ? 0x151f32 : 0xf4f2ed,
      roughness: 0.84,
      metalness: 0.03,
    })
  );

  const ceilingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initialEvening ? 0x0f172a : 0xf8f7f3,
      roughness: 0.9,
      metalness: 0.02,
    })
  );

  const woodMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: initialEvening ? textures.woodDark : textures.woodLight,
      roughness: 0.48,
      metalness: 0.06,
    })
  );

  const navyMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initialEvening ? 0x10244d : 0x012169,
      roughness: 0.46,
      metalness: 0.18,
    })
  );

  const runnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initialEvening ? 0x172f66 : 0x012169,
      roughness: 0.92,
      metalness: 0.02,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd0ae57,
      roughness: 0.24,
      metalness: 0.86,
    })
  );

  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initialEvening ? 0x94a3b8 : 0xcbd5e1,
      roughness: 0.28,
      metalness: 0.82,
    })
  );

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: initialEvening ? 0x93c5fd : 0xeff6ff,
      roughness: 0.08,
      metalness: 0.1,
      transparent: true,
      opacity: 0.32,
      transmission: 0.2,
    })
  );

  const cityMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: initialEvening ? textures.cityEvening : textures.cityDay,
    })
  );

  const skylightMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: initialEvening ? 0x1e3a8a : 0xe0f2fe,
    })
  );

  const coveGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: 0xfde68a,
      emissiveIntensity: initialEvening ? 1.55 : 0.75,
      roughness: 0.3,
    })
  );

  const medallionMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: initialEvening ? textures.medallionDark : textures.medallionLight,
      transparent: true,
      opacity: 0.96,
    })
  );

  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x8a512a,
      roughness: 0.5,
      metalness: 0.08,
    })
  );

  const marbleTopMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: initialEvening ? 0x243044 : 0xffffff,
      roughness: 0.18,
      metalness: 0.14,
    })
  );

  const screenGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.atmScreen,
      emissive: 0x1e40af,
      emissiveMap: textures.atmScreen,
      emissiveIntensity: 0.55,
      roughness: 0.25,
    })
  );

  const rateBoardMat = trackMat(
    new THREE.MeshBasicMaterial({
      map: textures.rateBoardTex,
    })
  );

  const HALL_W = 11.4;
  const HALL_D = 12.0;
  const HALL_H = 4.65;

  // ── Floor (Tagged for click-to-walk teleport!) ──
  const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(HALL_W, HALL_D), floorMat);
  floorMesh.rotation.x = -Math.PI / 2;
  floorMesh.receiveShadow = true;
  floorMesh.userData.isWalkableFloor = true;
  scene.add(floorMesh);

  // Central inlaid brass & marble compass medallion
  const medallion = new THREE.Mesh(new THREE.CircleGeometry(1.55, 48), medallionMat);
  medallion.rotation.x = -Math.PI / 2;
  medallion.position.set(-0.2, 0.008, -0.9);
  medallion.receiveShadow = true;
  medallion.userData.isWalkableFloor = true;
  scene.add(medallion);

  // Grand navy runner carpet leading from entrance into atrium
  const runner = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.012, 3.1), runnerMat);
  runner.position.set(-0.2, 0.006, -4.15);
  runner.receiveShadow = true;
  runner.userData.isWalkableFloor = true;
  scene.add(runner);
  [-0.95, 0.95].forEach((offset) => {
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.015, 3.1), brassMat);
    trim.position.set(-0.2 + offset, 0.007, -4.15);
    scene.add(trim);
  });

  // ── Full 360° Perimeter Walls (No floating voids!) ──
  const northZ = -HALL_D / 2;
  const southZ = HALL_D / 2;
  const westX = -HALL_W / 2;
  const eastX = HALL_W / 2;

  // West wall (ATM & Live FX)
  const westWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, HALL_H, HALL_D), wallMat);
  westWall.position.set(westX, HALL_H / 2, 0);
  westWall.receiveShadow = true;
  scene.add(westWall);

  // East wall (Private Savings Counter backdrop)
  const eastWall = new THREE.Mesh(new THREE.BoxGeometry(0.28, HALL_H, HALL_D), wallMat);
  eastWall.position.set(eastX, HALL_H / 2, 0);
  eastWall.receiveShadow = true;
  scene.add(eastWall);

  // South rear wall (Behind camera in default view so 360° orbit is fully enclosed)
  const southWall = new THREE.Mesh(new THREE.BoxGeometry(HALL_W, HALL_H, 0.28), wallMat);
  southWall.position.set(0, HALL_H / 2, southZ);
  southWall.receiveShadow = true;
  scene.add(southWall);

  // Brass baseboard trim around entire perimeter
  const addBaseboard = (w: number, d: number, x: number, z: number) => {
    const bb = new THREE.Mesh(new THREE.BoxGeometry(w, 0.16, d), woodMat);
    bb.position.set(x, 0.08, z);
    const line = new THREE.Mesh(new THREE.BoxGeometry(w + 0.01, 0.028, d + 0.01), brassMat);
    line.position.set(x, 0.165, z);
    scene.add(bb, line);
  };
  addBaseboard(0.32, HALL_D, westX + 0.02, 0);
  addBaseboard(0.32, HALL_D, eastX - 0.02, 0);
  addBaseboard(HALL_W, 0.32, 0, southZ - 0.02);

  // Warm vertical walnut acoustic slats along South wall & flanking panels
  for (let sx = -4.2; sx <= 4.2; sx += 0.34) {
    if (Math.abs(sx) < 1.8) continue;
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 3.6, 0.06), woodMat);
    slat.position.set(sx, 2.0, southZ - 0.16);
    scene.add(slat);
  }
  const southSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 0.72),
    trackMat(new THREE.MeshBasicMaterial({ map: textures.signMain }))
  );
  southSign.rotation.y = Math.PI;
  southSign.position.set(0, 3.05, southZ - 0.17);
  scene.add(southSign);

  // ── North Grand Entrance Wall with Glass Curtain & City Skyline ──
  const nwLeft = new THREE.Mesh(new THREE.BoxGeometry(3.6, HALL_H, 0.28), wallMat);
  nwLeft.position.set(-3.9, HALL_H / 2, northZ);
  nwLeft.receiveShadow = true;
  scene.add(nwLeft);

  const nwRight = new THREE.Mesh(new THREE.BoxGeometry(3.6, HALL_H, 0.28), wallMat);
  nwRight.position.set(3.9, HALL_H / 2, northZ);
  nwRight.receiveShadow = true;
  scene.add(nwRight);

  const transom = new THREE.Mesh(new THREE.BoxGeometry(4.4, 1.45, 0.3), wallMat);
  transom.position.set(0, 3.92, northZ);
  scene.add(transom);

  // Grand bank title plaque above entrance
  const mainSign = new THREE.Mesh(
    new THREE.PlaneGeometry(3.5, 0.76),
    trackMat(new THREE.MeshBasicMaterial({ map: textures.signMain }))
  );
  mainSign.position.set(0, 3.82, northZ + 0.17);
  scene.add(mainSign);

  // Exterior daylight / twilight city streetscape outside glass entrance
  const cityBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(9.0, 4.6), cityMat);
  cityBackdrop.position.set(0, 2.25, northZ - 1.3);
  scene.add(cityBackdrop);

  // Fixed glass sidelights flanking automatic doors
  [-1.62, 1.62].forEach((gx) => {
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.0, 3.2, 0.04), glassMat);
    pane.position.set(gx, 1.6, northZ + 0.02);
    scene.add(pane);
    const mullion = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.25, 0.09), brassMat);
    mullion.position.set(gx + (gx < 0 ? 0.5 : -0.5), 1.62, northZ + 0.04);
    scene.add(mullion);
  });

  // Animated automatic sliding frosted glass doors
  const doorLeft = new THREE.Group();
  const doorRight = new THREE.Group();
  const buildSlidingDoor = (target: THREE.Group, handleSide: number) => {
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1.12, 3.12, 0.045), glassMat);
    const topRail = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.08, 0.075), brassMat);
    topRail.position.y = 1.54;
    const botRail = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.1, 0.075), brassMat);
    botRail.position.y = -1.52;
    const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.65, 10), brassMat);
    handle.position.set(handleSide * 0.42, -0.05, 0.07);
    target.add(glass, topRail, botRail, handle);
  };
  buildSlidingDoor(doorLeft, 1);
  buildSlidingDoor(doorRight, -1);
  doorLeft.position.set(-0.56, 1.58, northZ + 0.06);
  doorRight.position.set(0.56, 1.58, northZ + 0.06);
  tagZone(doorLeft, 'entrance');
  tagZone(doorRight, 'entrance');
  scene.add(doorLeft, doorRight);

  // ── Coffered Glass Skylight Ceiling (360° Complete Interior!) ──
  const ceilGroup = new THREE.Group();
  // Perimeter ceiling slabs framing the skylight opening
  const cLeft = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, HALL_D), ceilingMat);
  cLeft.position.set(-4.1, HALL_H, 0);
  const cRight = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, HALL_D), ceilingMat);
  cRight.position.set(4.1, HALL_H, 0);
  const cNorth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 2.8), ceilingMat);
  cNorth.position.set(0, HALL_H, -4.6);
  const cSouth = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.25, 2.8), ceilingMat);
  cSouth.position.set(0, HALL_H, 4.6);
  ceilGroup.add(cLeft, cRight, cNorth, cSouth);

  // Recessed illuminated skylight glazing panel
  const skylight = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 6.4), skylightMat);
  skylight.rotation.x = Math.PI / 2;
  skylight.position.set(0, HALL_H + 0.14, 0);
  ceilGroup.add(skylight);

  // Cross skylight brass beams
  for (let bz = -2.2; bz <= 2.2; bz += 2.2) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.12, 0.14), brassMat);
    beam.position.set(0, HALL_H + 0.02, bz);
    ceilGroup.add(beam);
  }
  const midBeam = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.12, 6.4), brassMat);
  midBeam.position.set(0, HALL_H + 0.02, 0);
  ceilGroup.add(midBeam);

  // Warm recessed LED cove trim
  const coveBorders: Array<[number, number, number, number]> = [
    [5.1, 0.08, 0, -3.18],
    [5.1, 0.08, 0, 3.18],
    [0.08, 6.4, -2.55, 0],
    [0.08, 6.4, 2.55, 0],
  ];
  coveBorders.forEach(([w, d, x, z]) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(w, 0.05, d), coveGlowMat);
    strip.position.set(x, HALL_H - 0.12, z);
    ceilGroup.add(strip);
  });
  scene.add(ceilGroup);

  // Sculptural Brass Halo Ring Chandeliers suspended over atrium
  const haloGroup = new THREE.Group();
  const buildHalo = (r: number, y: number) => {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.04, 14, 48), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = y;
    const led = new THREE.Mesh(new THREE.TorusGeometry(r - 0.02, 0.018, 8, 48), coveGlowMat);
    led.rotation.x = Math.PI / 2;
    led.position.y = y - 0.025;
    haloGroup.add(ring, led);
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      const rodLen = HALL_H + 0.08 - y;
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, rodLen, 6), brassMat);
      cable.position.set(Math.cos(a) * r, y + rodLen / 2, Math.sin(a) * r);
      haloGroup.add(cable);
    }
  };
  buildHalo(1.35, 3.55);
  buildHalo(0.85, 3.18);
  haloGroup.position.set(-0.2, 0, -0.9);
  scene.add(haloGroup);

  // ── Fluted Marble Architectural Columns ──
  const colPositions: Array<[number, number]> = [
    [-3.65, -3.55],
    [-3.65, 3.35],
    [3.25, 3.35],
  ];
  colPositions.forEach(([cx, cz]) => {
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.27, HALL_H - 0.3, 20), wallMat);
    shaft.position.set(cx, HALL_H / 2, cz);
    shaft.castShadow = true;
    shaft.receiveShadow = true;
    const plinth = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.35, 0.22, 20), steelMat);
    plinth.position.set(cx, 0.11, cz);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.08, 20), brassMat);
    ring.position.set(cx, 0.25, cz);
    const capital = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.25, 0.24, 20), brassMat);
    capital.position.set(cx, HALL_H - 0.24, cz);
    scene.add(shaft, plinth, ring, capital);
  });

  // ── Private Savings Teller Counter (East Wall, Interactive!) ──
  const savingsGroup = new THREE.Group();
  const counterBase = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.02, 4.4), navyMat);
  counterBase.position.y = 0.51;
  counterBase.castShadow = true;
  counterBase.receiveShadow = true;
  savingsGroup.add(counterBase);

  // Fluted walnut front accent panels
  for (let pz = -1.75; pz <= 1.75; pz += 0.5) {
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.72, 0.38), woodMat);
    panel.position.set(-0.48, 0.5, pz);
    savingsGroup.add(panel);
  }

  const counterBrass = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.06, 4.46), brassMat);
  counterBrass.position.y = 0.98;
  const counterTop = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.07, 4.58), marbleTopMat);
  counterTop.position.y = 1.05;
  counterTop.castShadow = true;
  savingsGroup.add(counterBrass, counterTop);

  // Clear acoustic glass divider with brass posts
  const divider = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.48, 4.1), glassMat);
  divider.position.set(-0.28, 1.33, 0);
  savingsGroup.add(divider);
  [-2.0, -0.65, 0.65, 2.0].forEach((pz) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.52, 8), brassMat);
    post.position.set(-0.28, 1.34, pz);
    savingsGroup.add(post);
  });

  // 3 realistic teller workstations (dual monitors + brass banker's lamp)
  [-1.3, 0, 1.3].forEach((tz, idx) => {
    const mon = new THREE.Mesh(
      new THREE.BoxGeometry(0.04, 0.28, 0.44),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.28, metalness: 0.6 }))
    );
    mon.position.set(0.18, 1.28, tz);
    const scr = new THREE.Mesh(
      new THREE.PlaneGeometry(0.4, 0.24),
      trackMat(new THREE.MeshBasicMaterial({ color: idx === 1 ? 0x1d4ed8 : 0x0284c7 }))
    );
    scr.rotation.y = Math.PI / 2;
    scr.position.set(0.205, 1.28, tz);
    const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.055, 0.14, 8), steelMat);
    stand.position.set(0.18, 1.13, tz);
    savingsGroup.add(mon, scr, stand);

    if (idx !== 1) {
      const lStem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.042, 0.28, 8), brassMat);
      lStem.position.set(0.12, 1.22, tz + 0.34);
      const lShade = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.1, 0.07, 12), coveGlowMat);
      lShade.position.set(0.12, 1.35, tz + 0.34);
      savingsGroup.add(lStem, lShade);
    }
  });

  // Wall plaque above Private Savings Desk
  const savingsSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.65, 0.58),
    trackMat(new THREE.MeshBasicMaterial({ map: textures.signSavings }))
  );
  savingsSign.rotation.y = -Math.PI / 2;
  savingsSign.position.set(1.88, 2.75, 0);
  savingsGroup.add(savingsSign);

  savingsGroup.position.set(3.65, 0, -0.75);
  tagZone(savingsGroup, 'savings');
  scene.add(savingsGroup);

  // Brass stanchions & navy velvet queue ropes neatly framing teller approach
  const stanchionPos: Array<[number, number]> = [
    [2.35, -2.55],
    [2.35, -1.2],
    [2.35, 0.95],
  ];
  stanchionPos.forEach(([sx, sz], i) => {
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.04, 14), brassMat);
    base.position.set(sx, 0.02, sz);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.86, 10), brassMat);
    pole.position.set(sx, 0.45, sz);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), brassMat);
    finial.position.set(sx, 0.9, sz);
    scene.add(base, pole, finial);
    if (i === 0) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(sx, 0.78, sz),
        new THREE.Vector3(sx, 0.56, (sz + stanchionPos[1][1]) / 2),
        new THREE.Vector3(stanchionPos[1][0], 0.78, stanchionPos[1][1]),
      ]);
      const rope = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.022, 8, false), runnerMat);
      scene.add(rope);
    }
  });

  // ── High-Security Circular Vault Door (North-East Back Corner, Interactive!) ──
  const vaultGroup = new THREE.Group();
  const vaultArch = new THREE.Mesh(new THREE.BoxGeometry(2.6, 3.0, 0.24), steelMat);
  vaultArch.position.y = 1.5;
  vaultGroup.add(vaultArch);

  const vaultRing = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.14, 16, 36), steelMat);
  vaultRing.position.set(0, 1.48, 0.16);
  const vaultDoor = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 0.18, 36), steelMat);
  vaultDoor.rotation.x = Math.PI / 2;
  vaultDoor.position.set(0, 1.48, 0.12);
  vaultGroup.add(vaultRing, vaultDoor);

  // Brass spoked vault locking wheel
  const wheelRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.032, 10, 24), brassMat);
  wheelRim.position.set(0, 1.48, 0.28);
  vaultGroup.add(wheelRim);
  for (let i = 0; i < 6; i++) {
    const spoke = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.64, 8), brassMat);
    spoke.rotation.z = (i * Math.PI) / 3;
    spoke.position.set(0, 1.48, 0.28);
    vaultGroup.add(spoke);
  }
  const greenLed = new THREE.Mesh(
    new THREE.SphereGeometry(0.05, 10, 10),
    trackMat(
      new THREE.MeshStandardMaterial({ color: 0x34d399, emissive: 0x10b981, emissiveIntensity: 1.8 })
    )
  );
  greenLed.position.set(0.95, 2.38, 0.16);
  vaultGroup.add(greenLed);

  const vaultSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 0.46),
    trackMat(new THREE.MeshBasicMaterial({ map: textures.signVault }))
  );
  vaultSign.position.set(0, 3.32, 0.16);
  vaultGroup.add(vaultSign);

  vaultGroup.position.set(3.95, 0, northZ + 0.16);
  tagZone(vaultGroup, 'vault');
  scene.add(vaultGroup);

  // ── Self-Service ATM Kiosks & Live FX Board (West Wall, Interactive!) ──
  const atmWallGroup = new THREE.Group();
  [-1.75, -0.45].forEach((az) => {
    const kiosk = new THREE.Mesh(new THREE.BoxGeometry(0.68, 1.72, 0.85), steelMat);
    kiosk.position.set(0.34, 0.86, az);
    kiosk.castShadow = true;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.71, 0.08, 0.88), navyMat);
    trim.position.set(0.34, 1.74, az);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.42), screenGlowMat);
    screen.rotation.y = Math.PI / 2;
    screen.position.set(0.695, 1.24, az);
    const keypad = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.04, 0.44),
      trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.5 }))
    );
    keypad.position.set(0.66, 0.9, az);
    keypad.rotation.z = -0.35;
    atmWallGroup.add(kiosk, trim, screen, keypad);
  });

  // Wall plaque above ATMs
  const atmSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.15, 0.48),
    trackMat(new THREE.MeshBasicMaterial({ map: textures.signAtm }))
  );
  atmSign.rotation.y = Math.PI / 2;
  atmSign.position.set(0.18, 2.38, -1.1);
  atmWallGroup.add(atmSign);

  // Live Market & FX Rates Wall Display
  const boardFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 1.18, 2.24), brassMat);
  boardFrame.position.set(0.18, 2.2, 1.45);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(2.14, 1.08), rateBoardMat);
  boardFace.rotation.y = Math.PI / 2;
  boardFace.position.set(0.23, 2.2, 1.45);
  atmWallGroup.add(boardFrame, boardFace);

  atmWallGroup.position.set(westX, 0, -0.2);
  tagZone(atmWallGroup, 'atm');
  scene.add(atmWallGroup);

  // ── Client Advisory Lounge (South-West, Interactive!) ──
  const loungeGroup = new THREE.Group();
  const rug = new THREE.Mesh(
    new THREE.BoxGeometry(3.2, 0.015, 2.7),
    trackMat(new THREE.MeshStandardMaterial({ color: initialEvening ? 0x1e293b : 0xe6e1d6, roughness: 0.95 }))
  );
  rug.position.set(0, 0.008, 0);
  rug.receiveShadow = true;
  rug.userData.isWalkableFloor = true;
  loungeGroup.add(rug);

  const buildArmchair = (cx: number, cz: number, rotY: number) => {
    const chair = new THREE.Group();
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.72), leatherMat);
    seat.position.y = 0.42;
    seat.castShadow = true;
    const back = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.48, 0.14), leatherMat);
    back.position.set(0, 0.7, -0.29);
    back.rotation.x = -0.1;
    back.castShadow = true;
    [-0.34, 0.34].forEach((ax) => {
      const arm = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.22, 0.68), leatherMat);
      arm.position.set(ax, 0.56, 0);
      chair.add(arm);
    });
    [
      [-0.3, -0.28], [0.3, -0.28], [-0.3, 0.28], [0.3, 0.28],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.36, 8), woodMat);
      leg.position.set(lx, 0.18, lz);
      chair.add(leg);
    });
    chair.add(seat, back);
    chair.position.set(cx, 0, cz);
    chair.rotation.y = rotY;
    return chair;
  };
  loungeGroup.add(buildArmchair(-0.88, -0.58, Math.PI * 0.22));
  loungeGroup.add(buildArmchair(-0.88, 0.68, Math.PI * 0.78));
  loungeGroup.add(buildArmchair(0.88, 0.05, -Math.PI * 0.5));

  // Round walnut & marble coffee table with espresso cups
  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.05, 28), marbleTopMat);
  tableTop.position.set(0, 0.46, 0.05);
  tableTop.castShadow = true;
  const tableStem = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, 0.44, 18), woodMat);
  tableStem.position.set(0, 0.22, 0.05);
  const cup = new THREE.Mesh(
    new THREE.CylinderGeometry(0.045, 0.036, 0.07, 12),
    trackMat(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.2 }))
  );
  cup.position.set(0.16, 0.52, -0.05);
  const brochure = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.014, 0.18), navyMat);
  brochure.position.set(-0.14, 0.495, 0.12);
  brochure.rotation.y = 0.28;
  loungeGroup.add(tableTop, tableStem, cup, brochure);

  loungeGroup.position.set(-2.65, 0, 1.55);
  tagZone(loungeGroup, 'lounge');
  scene.add(loungeGroup);

  // Subtle architectural olive/ficus trees in fluted ceramic planters
  const buildTree = (tx: number, tz: number, scale = 1) => {
    const planter = new THREE.Group();
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.2, 0.56, 18),
      trackMat(new THREE.MeshStandardMaterial({ color: initialEvening ? 0x334155 : 0xe5e0d5, roughness: 0.65 }))
    );
    pot.position.y = 0.28;
    pot.castShadow = true;
    const potRim = new THREE.Mesh(new THREE.TorusGeometry(0.275, 0.02, 8, 18), brassMat);
    potRim.rotation.x = Math.PI / 2;
    potRim.position.y = 0.55;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.055, 0.85, 10), woodMat);
    trunk.position.y = 0.92;
    const leafMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3f6212, roughness: 0.82 }));
    const crownA = new THREE.Mesh(new THREE.DodecahedronGeometry(0.36, 1), leafMat);
    crownA.position.set(0, 1.48, 0);
    crownA.scale.set(1.05, 1.25, 1.05);
    crownA.castShadow = true;
    const crownB = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26, 1), leafMat);
    crownB.position.set(0.18, 1.32, 0.14);
    crownB.castShadow = true;
    planter.add(pot, potRim, trunk, crownA, crownB);
    planter.position.set(tx, 0, tz);
    planter.scale.setScalar(scale);
    scene.add(planter);
  };
  buildTree(-2.35, -5.05, 1.05);
  buildTree(2.15, -5.05, 1.05);
  buildTree(-4.85, 4.3, 1.15);
  buildTree(4.75, 4.3, 1.15);

  // Subtle floor sign plaque for Advisory Lounge on south-west wall
  const loungeSign = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 0.5),
    trackMat(new THREE.MeshBasicMaterial({ map: textures.signLounge }))
  );
  loungeSign.rotation.y = Math.PI / 2;
  loungeSign.position.set(westX + 0.18, 2.35, 3.35);
  scene.add(loungeSign);

  const applyTheme = (isEvening: boolean) => {
    floorMat.map = isEvening ? textures.marbleDark : textures.marbleLight;
    floorMat.needsUpdate = true;
    woodMat.map = isEvening ? textures.woodDark : textures.woodLight;
    woodMat.needsUpdate = true;
    cityMat.map = isEvening ? textures.cityEvening : textures.cityDay;
    cityMat.needsUpdate = true;
    medallionMat.map = isEvening ? textures.medallionDark : textures.medallionLight;
    medallionMat.needsUpdate = true;
    wallMat.color.setHex(isEvening ? 0x151f32 : 0xf4f2ed);
    ceilingMat.color.setHex(isEvening ? 0x0f172a : 0xf8f7f3);
    navyMat.color.setHex(isEvening ? 0x10244d : 0x012169);
    runnerMat.color.setHex(isEvening ? 0x172f66 : 0x012169);
    steelMat.color.setHex(isEvening ? 0x94a3b8 : 0xcbd5e1);
    marbleTopMat.color.setHex(isEvening ? 0x243044 : 0xffffff);
    glassMat.color.setHex(isEvening ? 0x93c5fd : 0xeff6ff);
    skylightMat.color.setHex(isEvening ? 0x1e3a8a : 0xe0f2fe);
    coveGlowMat.emissiveIntensity = isEvening ? 1.55 : 0.75;
    (rug.material as THREE.MeshStandardMaterial).color.setHex(isEvening ? 0x1e293b : 0xe6e1d6);
  };

  const updateChandeliers = (simTime: number) => {
    haloGroup.rotation.y = simTime * 0.04;
  };

  return {
    doorLeft,
    doorRight,
    floorMesh,
    applyTheme,
    updateChandeliers,
    dispose: () => {
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
