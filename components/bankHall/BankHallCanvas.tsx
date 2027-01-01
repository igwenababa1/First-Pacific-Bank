import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createBankHallTextures, drawRateBoard } from './bankHallTextures';
import {
  animateHumanPose,
  buildRealisticHuman,
  CHARACTER_SPECS,
  RoleId,
  sampleHumanPath,
} from './bankHallHumans';
import {
  BANK_ZONES,
  buildBankHallArchitecture,
  ZoneId,
} from './bankHallArchitecture';

export type NavMode = 'hand' | 'orbit' | 'walk';

export interface SelectionEvent {
  type: 'zone' | 'person';
  id: string;
}

interface BankHallCanvasProps {
  mode: 'inline' | 'fullscreen';
  isEvening: boolean;
  isPlaying: boolean;
  activeRole: RoleId;
  navMode: NavMode;
  targetZone: ZoneId;
  zoneTrigger: number;
  resetSeed: number;
  onStatusChange?: (caption: string) => void;
  onSelect?: (sel: SelectionEvent) => void;
  onUserInteract?: () => void;
  onWebglError?: () => void;
  className?: string;
}

const WALL_LIMIT_X = 4.95;
const WALL_LIMIT_Z = 5.15;

export const BankHallCanvas: React.FC<BankHallCanvasProps> = ({
  mode,
  isEvening,
  isPlaying,
  activeRole,
  navMode,
  targetZone,
  zoneTrigger,
  resetSeed,
  onStatusChange,
  onSelect,
  onUserInteract,
  onWebglError,
  className = '',
}) => {
  const hostRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef({
    isEvening,
    isPlaying,
    activeRole,
    navMode,
    mode,
  });
  const flyToRef = useRef<{
    active: boolean;
    pos: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    pos: new THREE.Vector3(0.3, 3.8, 7.2),
    target: new THREE.Vector3(0, 1.15, -1.2),
  });
  const onStatusRef = useRef(onStatusChange);
  const onSelectRef = useRef(onSelect);
  const onInteractRef = useRef(onUserInteract);
  const onErrorRef = useRef(onWebglError);

  useEffect(() => {
    stateRef.current = { isEvening, isPlaying, activeRole, navMode, mode };
  }, [isEvening, isPlaying, activeRole, navMode, mode]);

  useEffect(() => {
    onStatusRef.current = onStatusChange;
    onSelectRef.current = onSelect;
    onInteractRef.current = onUserInteract;
    onErrorRef.current = onWebglError;
  }, [onStatusChange, onSelect, onUserInteract, onWebglError]);

  // Smooth camera transition whenever a preset zone button is clicked
  useEffect(() => {
    if (mode !== 'fullscreen') return;
    const zone = BANK_ZONES.find((z) => z.id === targetZone);
    if (!zone) return;
    flyToRef.current = {
      active: true,
      pos: new THREE.Vector3(...zone.cameraPos),
      target: new THREE.Vector3(...zone.cameraTarget),
    };
  }, [targetZone, zoneTrigger, mode]);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      onErrorRef.current?.();
      return;
    }

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;

    const initW = Math.max(host.clientWidth, 240);
    const initH = Math.max(host.clientHeight, 160);
    renderer.setSize(initW, initH);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.touchAction = 'none';
    host.innerHTML = '';
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const bgHex = stateRef.current.isEvening ? 0x0b1220 : 0xeef2f6;
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.Fog(bgHex, 12.5, 25);

    const camera = new THREE.PerspectiveCamera(
      mode === 'fullscreen' ? 50 : 38,
      initW / initH,
      0.1,
      45
    );
    if (mode === 'fullscreen') {
      camera.position.set(0.3, 3.8, 7.2);
    } else {
      camera.position.set(0.25, 2.75, 5.95);
    }

    // Lighting rig (Skylight + Warm Chandelier + Counter Accent)
    const hemi = new THREE.HemisphereLight(
      stateRef.current.isEvening ? 0x93c5fd : 0xffffff,
      stateRef.current.isEvening ? 0x0f172a : 0xd6d3d1,
      stateRef.current.isEvening ? 0.85 : 1.2
    );
    scene.add(hemi);

    const skylightDir = new THREE.DirectionalLight(
      stateRef.current.isEvening ? 0xc7d2fe : 0xfff8eb,
      stateRef.current.isEvening ? 1.05 : 1.55
    );
    skylightDir.position.set(-2.5, 7.5, 2.5);
    skylightDir.castShadow = true;
    skylightDir.shadow.mapSize.width = mode === 'fullscreen' ? 2048 : 1024;
    skylightDir.shadow.mapSize.height = mode === 'fullscreen' ? 2048 : 1024;
    skylightDir.shadow.camera.near = 1;
    skylightDir.shadow.camera.far = 20;
    skylightDir.shadow.camera.left = -7;
    skylightDir.shadow.camera.right = 7;
    skylightDir.shadow.camera.top = 7;
    skylightDir.shadow.camera.bottom = -7;
    skylightDir.shadow.bias = -0.0005;
    scene.add(skylightDir);

    const atriumWarm = new THREE.PointLight(0xffe8b0, stateRef.current.isEvening ? 2.4 : 1.35, 11);
    atriumWarm.position.set(-0.2, 3.2, -0.9);
    scene.add(atriumWarm);

    const deskGlow = new THREE.PointLight(0xfde68a, stateRef.current.isEvening ? 2.0 : 1.15, 7.5);
    deskGlow.position.set(3.2, 2.1, -0.75);
    scene.add(deskGlow);

    const atmGlow = new THREE.PointLight(0x60a5fa, stateRef.current.isEvening ? 1.8 : 0.85, 6);
    atmGlow.position.set(-4.3, 1.9, -1.1);
    scene.add(atmGlow);

    // Procedural high-res textures & 360° architecture
    const textures = createBankHallTextures();
    const arch = buildBankHallArchitecture(scene, textures, stateRef.current.isEvening);

    // Build all 4 walking visitors + live stationary Private Savings Teller
    const visitors = CHARACTER_SPECS.map((spec) => {
      const h = buildRealisticHuman({ id: spec.id, spec });
      scene.add(h.group);
      return h;
    });

    const teller = buildRealisticHuman({ id: 'teller' });
    teller.group.position.set(4.55, 0, -0.75);
    teller.group.rotation.y = -Math.PI / 2;
    scene.add(teller.group);

    // Glowing brass floor teleport ring (shown when hovering/clicking floor in fullscreen)
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd4b45c,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const teleportRing = new THREE.Mesh(new THREE.RingGeometry(0.26, 0.36, 32), ringMat);
    teleportRing.rotation.x = -Math.PI / 2;
    teleportRing.position.y = 0.025;
    scene.add(teleportRing);

    // Smooth OrbitControls (configured dynamically for Hand Pan / Orbit 360° / Eye-Level Walk)
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.target.set(0, mode === 'fullscreen' ? 1.15 : 1.05, -1.0);
    controls.minDistance = 1.1;
    controls.maxDistance = 10.5;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.14;
    controls.panSpeed = 1.15;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.95;
    controls.screenSpacePanning = false;
    controls.enabled = mode === 'fullscreen';

    const syncControlsMode = (nm: NavMode) => {
      if (nm === 'hand') {
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.PAN,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.ROTATE,
        };
        controls.touches = {
          ONE: THREE.TOUCH.PAN,
          TWO: THREE.TOUCH.DOLLY_ROTATE,
        };
        controls.enablePan = true;
      } else if (nm === 'walk') {
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN,
        };
        controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        };
        controls.enablePan = true;
      } else {
        controls.mouseButtons = {
          LEFT: THREE.MOUSE.ROTATE,
          MIDDLE: THREE.MOUSE.DOLLY,
          RIGHT: THREE.MOUSE.PAN,
        };
        controls.touches = {
          ONE: THREE.TOUCH.ROTATE,
          TWO: THREE.TOUCH.DOLLY_PAN,
        };
        controls.enablePan = true;
      }
    };
    syncControlsMode(stateRef.current.navMode);

    const stopFlyTo = () => {
      flyToRef.current.active = false;
      onInteractRef.current?.();
    };
    controls.addEventListener('start', stopFlyTo);

    // Raycaster for clicking any banking station, walking person, or floor
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let downTime = 0;
    let ringLife = 0;

    // Inline gentle pointer peek
    let inlineYaw = 0;
    let inlinePitch = 0;
    let targetInlineYaw = 0;
    let targetInlinePitch = 0;

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
      downTime = performance.now();
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = renderer?.domElement.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      if (stateRef.current.mode === 'inline') {
        targetInlineYaw = ((e.clientX - rect.left) / rect.width - 0.5) * 1.1;
        targetInlinePitch = ((e.clientY - rect.top) / rect.height - 0.5) * 0.35;
      }
    };

    const handlePointerLeave = () => {
      targetInlineYaw = 0;
      targetInlinePitch = 0;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (stateRef.current.mode !== 'fullscreen' || !renderer) return;
      const dist = Math.hypot(e.clientX - downX, e.clientY - downY);
      const elapsedMs = performance.now() - downTime;
      // Only treat crisp taps/clicks (not drags) as selection or teleport
      if (dist > 7 || elapsedMs > 420) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(scene.children, true);

      for (const hit of hits) {
        const { interactiveType, zoneId, personId, isWalkableFloor } = hit.object.userData || {};
        if (interactiveType === 'person' && personId) {
          onSelectRef.current?.({ type: 'person', id: personId });
          onInteractRef.current?.();
          return;
        }
        if (interactiveType === 'zone' && zoneId) {
          onSelectRef.current?.({ type: 'zone', id: zoneId });
          const z = BANK_ZONES.find((item) => item.id === zoneId);
          if (z) {
            flyToRef.current = {
              active: true,
              pos: new THREE.Vector3(...z.cameraPos),
              target: new THREE.Vector3(...z.cameraTarget),
            };
          }
          onInteractRef.current?.();
          return;
        }
        if (isWalkableFloor) {
          const tx = THREE.MathUtils.clamp(hit.point.x, -WALL_LIMIT_X, WALL_LIMIT_X);
          const tz = THREE.MathUtils.clamp(hit.point.z, -WALL_LIMIT_Z, WALL_LIMIT_Z);
          teleportRing.position.set(tx, 0.025, tz);
          ringLife = 1.0;

          // Glide smoothly along floor preserving user height & look direction
          const deltaX = tx - controls.target.x;
          const deltaZ = tz - controls.target.z;
          const eyeY = stateRef.current.navMode === 'walk' ? 1.62 : Math.max(1.5, camera.position.y);
          const newTarget = new THREE.Vector3(tx, stateRef.current.navMode === 'walk' ? 1.52 : 1.05, tz);
          const newPos =
            stateRef.current.navMode === 'walk'
              ? new THREE.Vector3(
                  THREE.MathUtils.clamp(camera.position.x + deltaX * 0.72, -WALL_LIMIT_X, WALL_LIMIT_X),
                  eyeY,
                  THREE.MathUtils.clamp(camera.position.z + deltaZ * 0.72, -WALL_LIMIT_Z, WALL_LIMIT_Z)
                )
              : new THREE.Vector3(
                  THREE.MathUtils.clamp(camera.position.x + deltaX * 0.85, -WALL_LIMIT_X, WALL_LIMIT_X),
                  eyeY,
                  THREE.MathUtils.clamp(camera.position.z + deltaZ * 0.85, -WALL_LIMIT_Z, WALL_LIMIT_Z)
                );
          flyToRef.current = { active: true, pos: newPos, target: newTarget };
          onInteractRef.current?.();
          return;
        }
      }
    };

    const domEl = renderer.domElement;
    domEl.addEventListener('pointerdown', handlePointerDown);
    domEl.addEventListener('pointermove', handlePointerMove);
    domEl.addEventListener('pointerleave', handlePointerLeave);
    domEl.addEventListener('pointerup', handlePointerUp);

    // Smooth WASD / Arrow free walking inside fullscreen hall
    const keysPressed = new Set<string>();
    const onKeyDown = (e: KeyboardEvent) => {
      if (stateRef.current.mode !== 'fullscreen') return;
      if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) {
        keysPressed.add(e.key.toLowerCase());
        flyToRef.current.active = false;
      }
    };
    const onKeyUp = (e: KeyboardEvent) => keysPressed.delete(e.key.toLowerCase());
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    // Resize observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(entry.contentRect.width, 200);
        const h = Math.max(entry.contentRect.height, 140);
        if (renderer) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(host);

    // Animation loop
    let animId = 0;
    let lastTime = performance.now();
    let simTime = 0;
    let doorOpen = 0;
    let appliedEvening = stateRef.current.isEvening;
    let appliedNavMode = stateRef.current.navMode;
    let boardTickAt = 0;
    let captionAt = 0;
    let visible = !document.hidden;

    const onVisibility = () => {
      visible = !document.hidden;
      lastTime = performance.now();
    };
    document.addEventListener('visibilitychange', onVisibility);

    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();

    const animate = (now: number) => {
      animId = requestAnimationFrame(animate);
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;
      if (!visible || !renderer) return;

      const { isEvening: eveningNow, isPlaying: playing, activeRole: role, navMode: nm } = stateRef.current;

      if (eveningNow !== appliedEvening) {
        appliedEvening = eveningNow;
        const newBg = eveningNow ? 0x0b1220 : 0xeef2f6;
        scene.background = new THREE.Color(newBg);
        scene.fog = new THREE.Fog(newBg, 12.5, 25);
        arch.applyTheme(eveningNow);
        hemi.color.setHex(eveningNow ? 0x93c5fd : 0xffffff);
        hemi.groundColor.setHex(eveningNow ? 0x0f172a : 0xd6d3d1);
        hemi.intensity = eveningNow ? 0.85 : 1.2;
        skylightDir.color.setHex(eveningNow ? 0xc7d2fe : 0xfff8eb);
        skylightDir.intensity = eveningNow ? 1.05 : 1.55;
        atriumWarm.intensity = eveningNow ? 2.4 : 1.35;
        deskGlow.intensity = eveningNow ? 2.0 : 1.15;
        atmGlow.intensity = eveningNow ? 1.8 : 0.85;
      }

      if (nm !== appliedNavMode) {
        appliedNavMode = nm;
        syncControlsMode(nm);
        if (nm === 'walk' && mode === 'fullscreen') {
          flyToRef.current = {
            active: true,
            pos: new THREE.Vector3(
              THREE.MathUtils.clamp(camera.position.x, -WALL_LIMIT_X, WALL_LIMIT_X),
              1.62,
              THREE.MathUtils.clamp(camera.position.z, -WALL_LIMIT_Z, WALL_LIMIT_Z)
            ),
            target: new THREE.Vector3(controls.target.x, 1.52, controls.target.z),
          };
        }
      }

      if (playing) simTime += dt;

      // Update live FX board softly every 1.2s
      if (now - boardTickAt > 1200) {
        boardTickAt = now;
        drawRateBoard(textures.rateBoardCanvas, textures.rateBoardTex, simTime);
      }

      // Chandelier subtle rotation
      arch.updateChandeliers(simTime);

      // Animate all 4 walking visitors & smooth entrance door trigger
      let someoneNearDoor = false;
      let statusLabel = 'Customer · Banker · Nurse · Older Parent';
      for (const h of visitors) {
        const isRoleVisible = role === 'all' || role === h.spec?.id;
        const s = sampleHumanPath(h, simTime + h.elapsed);
        const effOp = isRoleVisible ? s.opacity : 0;

        h.group.position.set(s.x, 0, s.z);
        h.group.rotation.y = s.yaw;
        h.group.visible = effOp > 0.015;
        h.currentStatus = s.status;
        h.currentOpacity = effOp;

        for (const m of h.materials) m.opacity = effOp;
        h.shadowMat.opacity = 0.24 * effOp;

        if (isRoleVisible && s.z < -3.4 && s.opacity > 0.08) {
          someoneNearDoor = true;
        }
        animateHumanPose(h, simTime, s.isWalking, false);

        if (role !== 'all' && role === h.spec?.id && h.spec) {
          statusLabel = `${h.spec.name} · ${s.status}`;
        }
      }
      // Subtle living Private Savings Teller behind counter
      animateHumanPose(teller, simTime, false, true);

      // Slide automatic brass glass doors open smoothly when anyone approaches
      const targetDoor = someoneNearDoor ? 0.98 : 0;
      doorOpen += (targetDoor - doorOpen) * Math.min(dt * 4.5, 1);
      arch.doorLeft.position.x = -0.56 - doorOpen * 0.92;
      arch.doorRight.position.x = 0.56 + doorOpen * 0.92;

      // Teleport ring fade pulse
      if (ringLife > 0.01) {
        ringLife = Math.max(0, ringLife - dt * 1.4);
        ringMat.opacity = ringLife * 0.85;
        const s = 1 + (1 - ringLife) * 0.7;
        teleportRing.scale.set(s, s, 1);
      } else {
        ringMat.opacity = 0;
      }

      if (mode === 'fullscreen') {
        // Keyboard WASD / Arrow smooth free walk
        if (keysPressed.size > 0) {
          camera.getWorldDirection(forwardVec);
          forwardVec.y = 0;
          forwardVec.normalize();
          rightVec.crossVectors(forwardVec, new THREE.Vector3(0, 1, 0)).normalize();

          const moveSpeed = 3.2 * dt;
          const move = new THREE.Vector3();
          if (keysPressed.has('w') || keysPressed.has('arrowup')) move.addScaledVector(forwardVec, moveSpeed);
          if (keysPressed.has('s') || keysPressed.has('arrowdown')) move.addScaledVector(forwardVec, -moveSpeed);
          if (keysPressed.has('d') || keysPressed.has('arrowright')) move.addScaledVector(rightVec, moveSpeed);
          if (keysPressed.has('a') || keysPressed.has('arrowleft')) move.addScaledVector(rightVec, -moveSpeed);

          camera.position.add(move);
          controls.target.add(move);
        }

        // Smooth camera fly-to zone/teleport target
        if (flyToRef.current.active) {
          const k = Math.min(dt * 4.6, 1);
          camera.position.lerp(flyToRef.current.pos, k);
          controls.target.lerp(flyToRef.current.target, k);
          if (
            camera.position.distanceTo(flyToRef.current.pos) < 0.04 &&
            controls.target.distanceTo(flyToRef.current.target) < 0.04
          ) {
            flyToRef.current.active = false;
          }
        }

        controls.update();

        // Keep user safely inside the 360° bank hall walls
        camera.position.x = THREE.MathUtils.clamp(camera.position.x, -WALL_LIMIT_X, WALL_LIMIT_X);
        camera.position.z = THREE.MathUtils.clamp(camera.position.z, -WALL_LIMIT_Z, WALL_LIMIT_Z);
        camera.position.y = THREE.MathUtils.clamp(camera.position.y, 0.72, 4.1);
        controls.target.x = THREE.MathUtils.clamp(controls.target.x, -WALL_LIMIT_X, WALL_LIMIT_X);
        controls.target.z = THREE.MathUtils.clamp(controls.target.z, -WALL_LIMIT_Z, WALL_LIMIT_Z);
        controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.4, 3.6);
      } else {
        // Gentle breathing & subtle pointer peek in frameless inline preview
        inlineYaw += (targetInlineYaw - inlineYaw) * Math.min(dt * 3.2, 1);
        inlinePitch += (targetInlinePitch - inlinePitch) * Math.min(dt * 3.2, 1);
        camera.position.x = 0.25 + inlineYaw + Math.sin(simTime * 0.22) * 0.35;
        camera.position.y = 2.65 - inlinePitch;
        camera.position.z = 5.9 + Math.cos(simTime * 0.16) * 0.18;
        camera.lookAt(0.15, 1.05, -1.05);
      }

      if (now - captionAt > 500) {
        captionAt = now;
        onStatusRef.current?.(statusLabel);
      }

      renderer.render(scene, camera);
    };

    animId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(animId);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      domEl.removeEventListener('pointerdown', handlePointerDown);
      domEl.removeEventListener('pointermove', handlePointerMove);
      domEl.removeEventListener('pointerleave', handlePointerLeave);
      domEl.removeEventListener('pointerup', handlePointerUp);
      controls.removeEventListener('start', stopFlyTo);
      controls.dispose();
      resizeObserver.disconnect();
      arch.dispose();
      textures.dispose();
      ringMat.dispose();
      visitors.forEach((v) => {
        v.materials.forEach((m) => m.dispose());
        v.shadowMat.dispose();
      });
      teller.materials.forEach((m) => m.dispose());
      teller.shadowMat.dispose();
      renderer?.dispose();
    };
  }, [mode, resetSeed]);

  return (
    <div
      ref={hostRef}
      className={`w-full h-full ${
        mode === 'fullscreen'
          ? navMode === 'hand'
            ? 'cursor-grab active:cursor-grabbing'
            : 'cursor-move active:cursor-grabbing'
          : 'cursor-pointer'
      } ${className}`}
    />
  );
};
