import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { ChevronRight, RotateCcw } from 'lucide-react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RealCountryFlag, SupportedFlagCode } from './RealCountryFlag';
import darkEarthTexUrl from '../src/assets/images/earth_globe_tex_dark_1798365057814.jpg';
import lightEarthTexUrl from '../src/assets/images/earth_globe_tex_light_1798365057768.jpg';

interface GlobalCorridor {
  code: SupportedFlagCode;
  currency: string;
  country: string;
  hub: string;
  rail: string;
  settlement: string;
  note: string;
  /** True geographic latitude / longitude (degrees) for exact 3D sphere placement */
  lat: number;
  lon: number;
}

const GLOBAL_CORRIDORS: GlobalCorridor[] = [
  {
    code: 'US',
    currency: 'USD',
    country: 'United States',
    hub: 'New York',
    rail: 'Fedwire · ACH',
    settlement: 'Same day',
    note: 'Primary dollar treasury hub for domestic wires, payroll, and institutional reserve clearing.',
    lat: 40.71,
    lon: -74.01,
  },
  {
    code: 'GB',
    currency: 'GBP',
    country: 'United Kingdom',
    hub: 'London',
    rail: 'FPS · CHAPS',
    settlement: 'Seconds',
    note: 'Direct sterling liquidity bridging transatlantic corporate accounts and London FX markets.',
    lat: 51.51,
    lon: -0.13,
  },
  {
    code: 'EU',
    currency: 'EUR',
    country: 'European Union',
    hub: 'Frankfurt',
    rail: 'SEPA Instant',
    settlement: 'Under 10s',
    note: 'Unified eurozone clearing across 27+ nations with automated IBAN validation and instant payout.',
    lat: 52.3,
    lon: 13.4,
  },
  {
    code: 'CH',
    currency: 'CHF',
    country: 'Switzerland',
    hub: 'Zurich',
    rail: 'SIC Real-Time',
    settlement: 'Real time',
    note: 'Conservative Swiss franc custody and cross-border private settlement with deep FX stability.',
    lat: 45.8,
    lon: 6.9,
  },
  {
    code: 'CA',
    currency: 'CAD',
    country: 'Canada',
    hub: 'Toronto',
    rail: 'EFT · Lynx',
    settlement: 'Same day',
    note: 'Seamless North American dollar corridors for supplier invoices and bi-national households.',
    lat: 54.0,
    lon: -96.0,
  },
  {
    code: 'BR',
    currency: 'BRL',
    country: 'Brazil',
    hub: 'São Paulo',
    rail: 'PIX · SWIFT gpi',
    settlement: 'Minutes',
    note: 'Fast real-to-dollar commercial settlement supporting Latin American trade and treasury desks.',
    lat: -23.55,
    lon: -46.63,
  },
  {
    code: 'NG',
    currency: 'NGN',
    country: 'Nigeria',
    hub: 'Lagos',
    rail: 'NIP · SWIFT gpi',
    settlement: 'Same day',
    note: 'Verified West African remittance and merchant payout routing with transparent live FX rates.',
    lat: 6.52,
    lon: 3.38,
  },
  {
    code: 'ZA',
    currency: 'ZAR',
    country: 'South Africa',
    hub: 'Johannesburg',
    rail: 'RTC · SAMOS',
    settlement: 'Same day',
    note: 'Southern African corporate clearing hub connecting regional trade directly to global USD.',
    lat: -26.2,
    lon: 28.05,
  },
  {
    code: 'AE',
    currency: 'AED',
    country: 'United Arab Emirates',
    hub: 'Dubai',
    rail: 'IPP · SWIFT gpi',
    settlement: 'Same day',
    note: 'Strategic Gulf corridor linking USD-pegged dirham liquidity across Europe, Africa, and Asia.',
    lat: 25.2,
    lon: 55.27,
  },
  {
    code: 'IN',
    currency: 'INR',
    country: 'India',
    hub: 'Mumbai',
    rail: 'IMPS · RTGS',
    settlement: 'Minutes',
    note: 'High-volume South Asian settlement for international contractors, tuition, and family support.',
    lat: 19.08,
    lon: 72.88,
  },
  {
    code: 'SG',
    currency: 'SGD',
    country: 'Singapore',
    hub: 'Singapore',
    rail: 'FAST · MEPS+',
    settlement: 'Seconds',
    note: 'Asia-Pacific multi-currency anchor offering around-the-clock treasury and instant local payouts.',
    lat: 1.35,
    lon: 103.82,
  },
  {
    code: 'JP',
    currency: 'JPY',
    country: 'Japan',
    hub: 'Tokyo',
    rail: 'Zengin · BOJ-NET',
    settlement: 'Same day',
    note: 'Direct yen clearing for capital goods imports, equities settlement, and Pacific trade flows.',
    lat: 35.68,
    lon: 139.69,
  },
  {
    code: 'AU',
    currency: 'AUD',
    country: 'Australia',
    hub: 'Sydney',
    rail: 'NPP · Osko',
    settlement: 'Seconds',
    note: 'Real-time Australian dollar rails built for Pacific businesses, relocation, and asset transfers.',
    lat: -33.87,
    lon: 151.21,
  },
];

// Secondary background backbone corridors (subtle banking mesh around Earth)
const MESH_PAIRS: Array<[SupportedFlagCode, SupportedFlagCode]> = [
  ['US', 'GB'],
  ['GB', 'EU'],
  ['EU', 'AE'],
  ['AE', 'IN'],
  ['IN', 'SG'],
  ['SG', 'JP'],
  ['SG', 'AU'],
  ['US', 'BR'],
  ['GB', 'NG'],
  ['NG', 'ZA'],
];

const GLOBE_RADIUS = 1.0;
const CAMERA_DISTANCE = 2.82;
const UP_AXIS = new THREE.Vector3(0, 1, 0);

// Module-level scratch vectors to avoid per-frame GC allocations
const _surfacePos = new THREE.Vector3();
const _worldNormal = new THREE.Vector3();
const _toCam = new THREE.Vector3();
const _proj = new THREE.Vector3();
const _targetCamDir = new THREE.Vector3();
const _curCamDir = new THREE.Vector3();
const _slAxis = new THREE.Vector3();

function latLonToVector3(lat: number, lon: number, radius: number, out: THREE.Vector3): THREE.Vector3 {
  const phi = THREE.MathUtils.degToRad(90 - lat);
  const theta = THREE.MathUtils.degToRad(lon + 180);
  return out.set(
    -radius * Math.sin(phi) * Math.cos(theta),
    radius * Math.cos(phi),
    radius * Math.sin(phi) * Math.sin(theta),
  );
}

function buildGreatCircleCurve(
  a: GlobalCorridor,
  b: GlobalCorridor,
  baseRadius: number,
  segments = 48,
): THREE.CatmullRomCurve3 {
  const start = latLonToVector3(a.lat, a.lon, baseRadius, new THREE.Vector3()).normalize();
  const end = latLonToVector3(b.lat, b.lon, baseRadius, new THREE.Vector3()).normalize();
  const angle = Math.acos(THREE.MathUtils.clamp(start.dot(end), -1, 1));
  const altitudeBoost = THREE.MathUtils.clamp(angle * 0.24, 0.14, 0.44);
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const v = new THREE.Vector3();
    if (angle < 0.001) {
      v.copy(start);
    } else {
      const sinTotal = Math.sin(angle);
      const wA = Math.sin((1 - t) * angle) / sinTotal;
      const wB = Math.sin(t * angle) / sinTotal;
      v.set(
        start.x * wA + end.x * wB,
        start.y * wA + end.y * wB,
        start.z * wA + end.z * wB,
      ).normalize();
    }
    const arch = Math.sin(t * Math.PI) * altitudeBoost;
    v.multiplyScalar(baseRadius + 0.006 + arch);
    pts.push(v);
  }
  return new THREE.CatmullRomCurve3(pts);
}

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement('canvas');
    const gl = probe.getContext('webgl2') || probe.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface GlobalAccessMapShowcaseProps {
  isDark: boolean;
  onOpenOverview: () => void;
}

export const GlobalAccessMapShowcase: React.FC<GlobalAccessMapShowcaseProps> = ({
  isDark,
  onOpenOverview,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const mountRef = useRef<HTMLDivElement | null>(null);
  const flagBtnRefs = useRef<Array<HTMLButtonElement | null>>([]);

  // Mutable refs read inside the stable WebGL loop (no canvas teardown on prop/state change)
  const activeIndexRef = useRef(activeIndex);
  const isDarkRef = useRef(isDark);
  const isPausedRef = useRef(isPaused);
  const reducedMotionRef = useRef(reducedMotion);
  const cameraGoalRef = useRef<THREE.Vector3 | null>(null);
  const rebuildActiveArcRef = useRef<((idx: number) => void) | null>(null);
  const applyThemeRef = useRef<((dark: boolean) => void) | null>(null);

  useEffect(() => {
    activeIndexRef.current = activeIndex;
    const hub = GLOBAL_CORRIDORS[activeIndex];
    cameraGoalRef.current = latLonToVector3(hub.lat, hub.lon, 1, new THREE.Vector3()).normalize();
    rebuildActiveArcRef.current?.(activeIndex);
  }, [activeIndex]);

  useEffect(() => {
    isDarkRef.current = isDark;
    applyThemeRef.current?.(isDark);
  }, [isDark]);

  useEffect(() => {
    isPausedRef.current = isPaused;
  }, [isPaused]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  // Gentle auto-cycle across global hubs (pauses while hovering/dragging)
  useEffect(() => {
    if (isPaused || reducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % GLOBAL_CORRIDORS.length);
    }, 4600);
    return () => window.clearInterval(timer);
  }, [isPaused, reducedMotion]);

  // Mount Three.js 3D Earth Globe once
  useEffect(() => {
    const container = mountRef.current;
    const stage = stageRef.current;
    if (!container || !stage) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0x000000, 0);

    const width = Math.max(240, container.clientWidth);
    const height = Math.max(240, container.clientHeight);
    renderer.setSize(width, height);
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.cursor = 'grab';

    const scene = new THREE.Scene();

    // Studio environment map for crisp metallic pins and ocean sheen
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 50);
    const initialHub = GLOBAL_CORRIDORS[activeIndexRef.current];
    latLonToVector3(initialHub.lat, initialHub.lon, CAMERA_DISTANCE, camera.position);
    camera.lookAt(0, 0, 0);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableRotate = true;
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.rotateSpeed = 0.55;
    controls.minPolarAngle = THREE.MathUtils.degToRad(26);
    controls.maxPolarAngle = THREE.MathUtils.degToRad(154);

    let userDragging = false;
    const onControlStart = () => {
      userDragging = true;
      cameraGoalRef.current = null; // never fight manual drag
      setIsPaused(true);
      renderer.domElement.style.cursor = 'grabbing';
    };
    const onControlEnd = () => {
      userDragging = false;
      renderer.domElement.style.cursor = 'grab';
      window.setTimeout(() => setIsPaused(false), 1800);
    };
    controls.addEventListener('start', onControlStart);
    controls.addEventListener('end', onControlEnd);

    // Warm/cool studio lighting rig
    const hemiLight = new THREE.HemisphereLight(0xdce8f8, 0x162238, 0.95);
    scene.add(hemiLight);
    const keyLight = new THREE.DirectionalLight(0xfff4df, 1.45);
    keyLight.position.set(4.5, 3.2, 5.0);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x6ea8fe, 0.75);
    rimLight.position.set(-4.5, 1.4, -3.5);
    scene.add(rimLight);

    // Root globe group
    const globeGroup = new THREE.Group();
    scene.add(globeGroup);

    // Load bundled high-res equirectangular Earth textures
    const texLoader = new THREE.TextureLoader();
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const darkTex = texLoader.load(darkEarthTexUrl);
    darkTex.colorSpace = THREE.SRGBColorSpace;
    darkTex.anisotropy = maxAniso;

    const lightTex = texLoader.load(lightEarthTexUrl);
    lightTex.colorSpace = THREE.SRGBColorSpace;
    lightTex.anisotropy = maxAniso;

    // 1. Primary 3D Earth Sphere
    const earthGeo = new THREE.SphereGeometry(GLOBE_RADIUS, 64, 48);
    const earthMat = new THREE.MeshPhysicalMaterial({
      map: isDarkRef.current ? darkTex : lightTex,
      roughness: isDarkRef.current ? 0.62 : 0.74,
      metalness: isDarkRef.current ? 0.08 : 0.02,
      clearcoat: isDarkRef.current ? 0.28 : 0.14,
      clearcoatRoughness: 0.45,
    });
    const earthMesh = new THREE.Mesh(earthGeo, earthMat);
    globeGroup.add(earthMesh);

    // 2. Subtle Latitude / Longitude Meridian Cage
    const graticulePts: number[] = [];
    const gratR = GLOBE_RADIUS + 0.004;
    for (let lat = -60; lat <= 60; lat += 30) {
      for (let lon = -180; lon < 180; lon += 6) {
        const a = latLonToVector3(lat, lon, gratR, new THREE.Vector3());
        const b = latLonToVector3(lat, lon + 6, gratR, new THREE.Vector3());
        graticulePts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    for (let lon = -180; lon < 180; lon += 30) {
      for (let lat = -84; lat < 84; lat += 6) {
        const a = latLonToVector3(lat, lon, gratR, new THREE.Vector3());
        const b = latLonToVector3(lat + 6, lon, gratR, new THREE.Vector3());
        graticulePts.push(a.x, a.y, a.z, b.x, b.y, b.z);
      }
    }
    const gratGeo = new THREE.BufferGeometry();
    gratGeo.setAttribute('position', new THREE.Float32BufferAttribute(graticulePts, 3));
    const gratMat = new THREE.LineBasicMaterial({
      color: isDarkRef.current ? 0xd4af37 : 0x334155,
      transparent: true,
      opacity: isDarkRef.current ? 0.11 : 0.08,
      depthWrite: false,
    });
    globeGroup.add(new THREE.LineSegments(gratGeo, gratMat));

    // 3. Fresnel Atmospheric Rim Glow Shell
    const atmoGeo = new THREE.SphereGeometry(GLOBE_RADIUS * 1.11, 48, 32);
    const atmoMat = new THREE.ShaderMaterial({
      uniforms: {
        uColor: { value: new THREE.Color(isDarkRef.current ? 0x5c8fd6 : 0x475569) },
        uIntensity: { value: isDarkRef.current ? 0.72 : 0.34 },
      },
      vertexShader: `
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vNormal = normalize(normalMatrix * normal);
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec3 vNormal;
        varying vec3 vViewPos;
        void main() {
          vec3 viewDir = normalize(vViewPos);
          float rim = pow(clamp(0.68 - dot(vNormal, -viewDir), 0.0, 1.0), 3.4);
          gl_FragColor = vec4(uColor, rim * uIntensity);
        }
      `,
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.NormalBlending,
    });
    const atmoMesh = new THREE.Mesh(atmoGeo, atmoMat);
    atmoMesh.renderOrder = 2;
    globeGroup.add(atmoMesh);

    // 4. Composite 3D Surface Anchor Pins (base ring + mast + crown cap per hub)
    const pinBaseGeo = new THREE.CylinderGeometry(0.016, 0.02, 0.008, 16);
    const pinMastGeo = new THREE.CylinderGeometry(0.0045, 0.0045, 0.055, 8);
    const pinCapGeo = new THREE.SphereGeometry(0.011, 12, 12);
    const inactivePinMat = new THREE.MeshStandardMaterial({
      color: isDarkRef.current ? 0xcbd5e1 : 0x475569,
      metalness: 0.85,
      roughness: 0.25,
    });
    const activePinMat = new THREE.MeshStandardMaterial({
      color: 0xd4af37,
      emissive: 0x927012,
      emissiveIntensity: 0.45,
      metalness: 0.9,
      roughness: 0.18,
    });

    const hubPinGroups: THREE.Group[] = [];
    const hubNormals: THREE.Vector3[] = [];
    const hubTipPositions: THREE.Vector3[] = [];

    GLOBAL_CORRIDORS.forEach((hub) => {
      const surface = latLonToVector3(hub.lat, hub.lon, GLOBE_RADIUS, new THREE.Vector3());
      const normal = surface.clone().normalize();
      hubNormals.push(normal);

      const pinGroup = new THREE.Group();
      pinGroup.position.copy(surface);
      pinGroup.quaternion.setFromUnitVectors(UP_AXIS, normal);

      const base = new THREE.Mesh(pinBaseGeo, inactivePinMat);
      base.position.y = 0.002;
      const mast = new THREE.Mesh(pinMastGeo, inactivePinMat);
      mast.position.y = 0.028;
      const cap = new THREE.Mesh(pinCapGeo, inactivePinMat);
      cap.position.y = 0.056;
      pinGroup.add(base, mast, cap);
      globeGroup.add(pinGroup);
      hubPinGroups.push(pinGroup);

      hubTipPositions.push(normal.clone().multiplyScalar(GLOBE_RADIUS + 0.088));
    });

    // 5. Secondary Background Banking Mesh Arcs
    const meshMat = new THREE.LineBasicMaterial({
      color: isDarkRef.current ? 0xd4af37 : 0x1e293b,
      transparent: true,
      opacity: isDarkRef.current ? 0.16 : 0.14,
      depthWrite: false,
    });
    const meshGeos: THREE.BufferGeometry[] = [];
    MESH_PAIRS.forEach(([aCode, bCode]) => {
      const a = GLOBAL_CORRIDORS.find((h) => h.code === aCode);
      const b = GLOBAL_CORRIDORS.find((h) => h.code === bCode);
      if (!a || !b) return;
      const curve = buildGreatCircleCurve(a, b, GLOBE_RADIUS, 36);
      const geo = new THREE.BufferGeometry().setFromPoints(curve.getPoints(36));
      meshGeos.push(geo);
      globeGroup.add(new THREE.Line(geo, meshMat));
    });

    // 6. Active Highlighted 3D Settlement Corridor Arc + Traveling Pulse Bead
    const activeArcMat = new THREE.MeshStandardMaterial({
      color: isDarkRef.current ? 0xf5d477 : 0x0f172a,
      emissive: isDarkRef.current ? 0xd4af37 : 0x1e293b,
      emissiveIntensity: isDarkRef.current ? 0.65 : 0.15,
      metalness: 0.6,
      roughness: 0.3,
      transparent: true,
      opacity: 0.92,
    });
    let activeArcMesh: THREE.Mesh | null = null;
    let activeCurve: THREE.CatmullRomCurve3 | null = null;
    let pulseProgress = 0;

    const beadGeo = new THREE.SphereGeometry(0.022, 16, 16);
    const beadMat = new THREE.MeshBasicMaterial({
      color: isDarkRef.current ? 0xffe8a3 : 0xd97706,
    });
    const beadMesh = new THREE.Mesh(beadGeo, beadMat);
    globeGroup.add(beadMesh);

    const rebuildActiveArc = (idx: number) => {
      if (activeArcMesh) {
        globeGroup.remove(activeArcMesh);
        activeArcMesh.geometry.dispose();
        activeArcMesh = null;
      }
      const target = GLOBAL_CORRIDORS[idx];
      const anchor = target.code === 'US' ? GLOBAL_CORRIDORS[1] : GLOBAL_CORRIDORS[0];
      activeCurve = buildGreatCircleCurve(anchor, target, GLOBE_RADIUS, 52);
      const tubeGeo = new THREE.TubeGeometry(activeCurve, 52, 0.0085, 8, false);
      activeArcMesh = new THREE.Mesh(tubeGeo, activeArcMat);
      globeGroup.add(activeArcMesh);
      pulseProgress = 0;

      // Update pin highlights
      hubPinGroups.forEach((grp, i) => {
        const mat = i === idx ? activePinMat : inactivePinMat;
        grp.children.forEach((child) => {
          if (child instanceof THREE.Mesh) child.material = mat;
        });
      });
    };
    rebuildActiveArcRef.current = rebuildActiveArc;
    rebuildActiveArc(activeIndexRef.current);

    // Live theme switching without recreating WebGL context
    applyThemeRef.current = (dark: boolean) => {
      earthMat.map = dark ? darkTex : lightTex;
      earthMat.roughness = dark ? 0.62 : 0.74;
      earthMat.metalness = dark ? 0.08 : 0.02;
      earthMat.clearcoat = dark ? 0.28 : 0.14;
      earthMat.needsUpdate = true;

      gratMat.color.setHex(dark ? 0xd4af37 : 0x334155);
      gratMat.opacity = dark ? 0.11 : 0.08;

      atmoMat.uniforms.uColor.value.setHex(dark ? 0x5c8fd6 : 0x475569);
      atmoMat.uniforms.uIntensity.value = dark ? 0.72 : 0.34;

      inactivePinMat.color.setHex(dark ? 0xcbd5e1 : 0x475569);
      meshMat.color.setHex(dark ? 0xd4af37 : 0x1e293b);
      meshMat.opacity = dark ? 0.16 : 0.14;

      activeArcMat.color.setHex(dark ? 0xf5d477 : 0x0f172a);
      activeArcMat.emissive.setHex(dark ? 0xd4af37 : 0x1e293b);
      activeArcMat.emissiveIntensity = dark ? 0.65 : 0.15;

      beadMat.color.setHex(dark ? 0xffe8a3 : 0xd97706);

      hemiLight.intensity = dark ? 0.95 : 1.15;
      keyLight.intensity = dark ? 1.45 : 1.3;
    };

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Project 3D country flag tips to crisp 2D DOM positions every frame (zero React re-renders!)
    const projectFlags = () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      if (w === 0 || h === 0) return;

      _toCam.copy(camera.position).normalize();
      for (let i = 0; i < GLOBAL_CORRIDORS.length; i++) {
        const btn = flagBtnRefs.current[i];
        if (!btn) continue;

        _worldNormal.copy(hubNormals[i]);
        const facing = _worldNormal.dot(_toCam);

        if (facing < 0.05) {
          btn.style.opacity = '0';
          btn.style.pointerEvents = 'none';
          continue;
        }

        _proj.copy(hubTipPositions[i]).project(camera);
        const sx = (_proj.x * 0.5 + 0.5) * w;
        const sy = (-_proj.y * 0.5 + 0.5) * h;

        const isSel = i === activeIndexRef.current;
        const horizonFade = THREE.MathUtils.smoothstep(facing, 0.05, 0.34);
        const depthScale = isSel ? 1.18 : 0.72 + facing * 0.28;

        btn.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%) scale(${depthScale.toFixed(3)})`;
        btn.style.opacity = (isSel ? Math.max(0.95, horizonFade) : horizonFade * 0.95).toFixed(3);
        btn.style.zIndex = String(isSel ? 40 : Math.round(facing * 25));
        btn.style.pointerEvents = horizonFade > 0.25 ? 'auto' : 'none';
      }
    };

    // Resize observer keeps globe crisp across desktop, tablet, and mobile
    const ro = new ResizeObserver(() => {
      const rw = Math.max(200, container.clientWidth);
      const rh = Math.max(200, container.clientHeight);
      camera.aspect = rw / rh;
      camera.updateProjectionMatrix();
      renderer.setSize(rw, rh);
      projectFlags();
    });
    ro.observe(stage);

    // Animation loop with software-WebGL afterDraw pacing
    let frameId = 0;
    let disposed = false;
    let lastNow = performance.now();

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync?.(sync);
          return;
        }
        const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 8);
        } else {
          if (sync) gl.deleteSync?.(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 8);
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - lastNow) / 1000, 0.064);
      lastNow = now;

      // Smoothly orbit camera to face the selected country flag
      if (cameraGoalRef.current && !userDragging) {
        _curCamDir.copy(camera.position).normalize();
        _targetCamDir.copy(cameraGoalRef.current);
        const angle = Math.acos(THREE.MathUtils.clamp(_curCamDir.dot(_targetCamDir), -1, 1));
        if (angle > 0.008) {
          const factor = reducedMotionRef.current ? 1 : 1 - Math.exp(-3.6 * dt);
          _slAxis.crossVectors(_curCamDir, _targetCamDir);
          if (_slAxis.lengthSq() > 1e-8) {
            _slAxis.normalize();
            _curCamDir.applyAxisAngle(_slAxis, angle * factor);
          } else {
            _curCamDir.lerp(_targetCamDir, factor).normalize();
          }
          camera.position.copy(_curCamDir).multiplyScalar(CAMERA_DISTANCE);
        } else {
          cameraGoalRef.current = null;
        }
      } else if (!userDragging && !isPausedRef.current && !reducedMotionRef.current) {
        // Gentle idle drift around Earth
        _curCamDir.copy(camera.position).applyAxisAngle(UP_AXIS, dt * 0.075);
        camera.position.copy(_curCamDir);
      }

      // Advance golden settlement pulse bead along the 3D great-circle arc
      if (activeCurve) {
        if (!reducedMotionRef.current) {
          pulseProgress = (pulseProgress + dt * 0.36) % 1;
        } else {
          pulseProgress = 0.5;
        }
        activeCurve.getPointAt(pulseProgress, _surfacePos);
        beadMesh.position.copy(_surfacePos);
      }

      controls.update();
      renderer.render(scene, camera);
      projectFlags();

      if (isSoftwareGl) afterDraw(tick);
      else frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onControlStart);
      controls.removeEventListener('end', onControlEnd);
      controls.dispose();
      earthGeo.dispose();
      earthMat.dispose();
      darkTex.dispose();
      lightTex.dispose();
      gratGeo.dispose();
      gratMat.dispose();
      atmoGeo.dispose();
      atmoMat.dispose();
      pinBaseGeo.dispose();
      pinMastGeo.dispose();
      pinCapGeo.dispose();
      inactivePinMat.dispose();
      activePinMat.dispose();
      meshGeos.forEach((g) => g.dispose());
      meshMat.dispose();
      if (activeArcMesh) activeArcMesh.geometry.dispose();
      activeArcMat.dispose();
      beadGeo.dispose();
      beadMat.dispose();
      envTex.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  const active = GLOBAL_CORRIDORS[activeIndex];
  const anchor = active.code === 'US' ? GLOBAL_CORRIDORS[1] : GLOBAL_CORRIDORS[0];

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      onOpenOverview();
    }
  };

  return (
    <div
      role="region"
      aria-label="Global Access interactive 3D Earth map"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onFocus={() => setIsPaused(true)}
      onBlur={() => setIsPaused(false)}
      className={`pt-4 pb-2 relative border-t transition-colors ${
        isDark ? 'border-white/15' : 'border-slate-300/80'
      }`}
    >
      {/* Minimalist Frameless Header */}
      <div className="flex items-baseline justify-between gap-4">
        <div className="min-w-0">
          <h3
            className={`text-sm font-semibold tracking-wide ${
              isDark ? 'text-white' : 'text-slate-950'
            }`}
          >
            Global Access
          </h3>
          <p
            className={`text-xs mt-0.5 ${
              isDark ? 'text-slate-400' : 'text-slate-600'
            }`}
          >
            Interactive 3D Earth · 150+ currencies · Drag to rotate
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              const hub = GLOBAL_CORRIDORS[activeIndex];
              cameraGoalRef.current = latLonToVector3(hub.lat, hub.lon, 1, new THREE.Vector3()).normalize();
            }}
            aria-label="Center globe on active corridor"
            title="Re-center globe"
            className={`p-1 rounded-md transition-colors cursor-pointer ${
              isDark
                ? 'text-slate-400 hover:text-white'
                : 'text-slate-500 hover:text-slate-950'
            }`}
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenOverview}
            onKeyDown={handleKeyDown}
            className={`inline-flex items-center gap-1 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              isDark
                ? 'text-slate-300 hover:text-white'
                : 'text-slate-600 hover:text-slate-950'
            }`}
          >
            <span>Overview</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Real 3D WebGL Earth Globe Stage (Frameless floating sphere) */}
      <div
        ref={stageRef}
        className="relative mt-2 w-full h-[265px] sm:h-[295px] select-none overflow-hidden"
      >
        {!webglFailed ? (
          <>
            {/* Isolated WebGL canvas mount */}
            <div ref={mountRef} className="w-full h-full" />

            {/* Projected crisp inline SVG country flags tracking the 3D sphere */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              {GLOBAL_CORRIDORS.map((hub, idx) => {
                const isSelected = idx === activeIndex;
                return (
                  <button
                    key={hub.code}
                    ref={(el) => {
                      flagBtnRefs.current[idx] = el;
                    }}
                    type="button"
                    onClick={() => setActiveIndex(idx)}
                    aria-label={`${hub.country} (${hub.currency}) — ${hub.hub}`}
                    title={`${hub.country} · ${hub.hub} (${hub.currency})`}
                    style={{
                      position: 'absolute',
                      left: 0,
                      top: 0,
                      opacity: 0,
                      willChange: 'transform, opacity',
                    }}
                    className="rounded-full cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400"
                  >
                    <span
                      className={`block rounded-full overflow-hidden transition-shadow ${
                        isSelected
                          ? isDark
                            ? 'w-7 h-7 ring-2 ring-[#d4af37] shadow-[0_0_16px_rgba(212,175,55,0.5)]'
                            : 'w-7 h-7 ring-2 ring-slate-900 shadow-[0_4px_14px_rgba(15,23,42,0.34)]'
                          : isDark
                            ? 'w-5 h-5 ring-1 ring-white/55 shadow-[0_2px_8px_rgba(0,0,0,0.55)]'
                            : 'w-5 h-5 ring-1 ring-white shadow-[0_2px_8px_rgba(15,23,42,0.28)]'
                      }`}
                    >
                      <RealCountryFlag code={hub.code} label={`${hub.country} flag`} />
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Quiet bottom corridor telemetry caption (no backdrop-blur over WebGL) */}
            <div
              className={`absolute bottom-1 left-0 right-0 flex items-center justify-between text-[10px] font-mono tabular-nums pointer-events-none ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}
            >
              <span>
                {anchor.hub} → {active.hub}
              </span>
              <span>
                {active.currency} · {active.settlement}
              </span>
            </div>
          </>
        ) : (
          /* Graceful fallback if WebGL is disabled in the browser */
          <div className="w-full h-full flex flex-col items-center justify-center gap-3 text-center">
            <div className="w-16 h-16 rounded-full overflow-hidden ring-1 ring-slate-400/40">
              <RealCountryFlag code={active.code} label={`${active.country} flag`} />
            </div>
            <p className={`text-xs ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
              3D globe unavailable in this browser. Use the currency selector below to browse hubs.
            </p>
          </div>
        )}
      </div>

      {/* Minimal Corridor Detail Note */}
      <div className="mt-2 min-h-[58px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={active.code}
            initial={reducedMotion ? { opacity: 0 } : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -3 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-start gap-3 text-left"
          >
            <div
              className={`w-6 h-6 rounded-full overflow-hidden shrink-0 mt-0.5 ring-1 ${
                isDark ? 'ring-white/25' : 'ring-slate-300'
              }`}
            >
              <RealCountryFlag code={active.code} label={`${active.country} flag`} />
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                <span
                  className={`text-xs font-semibold ${
                    isDark ? 'text-white' : 'text-slate-950'
                  }`}
                >
                  {active.country}
                  <span
                    className={`ml-1.5 font-normal ${
                      isDark ? 'text-slate-400' : 'text-slate-500'
                    }`}
                  >
                    · {active.hub}
                  </span>
                </span>
                <span
                  className={`text-[10px] font-mono tabular-nums whitespace-nowrap ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}
                >
                  {active.rail} · {active.settlement}
                </span>
              </div>
              <p
                className={`text-[11px] leading-relaxed mt-0.5 ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {active.note}
              </p>
            </div>
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Minimal Underline Currency Selector Strip (zero filled pills) */}
      <div className="mt-2.5 flex items-center gap-3 overflow-x-auto no-scrollbar">
        {GLOBAL_CORRIDORS.map((c, idx) => {
          const isSelected = idx === activeIndex;
          return (
            <button
              key={c.code}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`pb-1 font-mono text-[10px] whitespace-nowrap shrink-0 border-b transition-colors flex items-center gap-1.5 cursor-pointer ${
                isSelected
                  ? isDark
                    ? 'border-[#d4af37] text-white font-semibold'
                    : 'border-slate-900 text-slate-950 font-semibold'
                  : isDark
                    ? 'border-transparent text-slate-400 hover:text-slate-200'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
              }`}
            >
              <span className="w-3.5 h-2.5 rounded-[2px] overflow-hidden inline-block shrink-0 opacity-90">
                <RealCountryFlag code={c.code} label="" />
              </span>
              <span>{c.currency}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
