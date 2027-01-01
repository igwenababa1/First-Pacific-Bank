import * as THREE from 'three';

export interface BankHallTextureSet {
  marbleLight: THREE.CanvasTexture;
  marbleDark: THREE.CanvasTexture;
  marbleRoughness: THREE.CanvasTexture;
  medallionLight: THREE.CanvasTexture;
  medallionDark: THREE.CanvasTexture;
  woodLight: THREE.CanvasTexture;
  woodDark: THREE.CanvasTexture;
  cityDay: THREE.CanvasTexture;
  cityEvening: THREE.CanvasTexture;
  signMain: THREE.CanvasTexture;
  signSavings: THREE.CanvasTexture;
  signVault: THREE.CanvasTexture;
  signLounge: THREE.CanvasTexture;
  signAtm: THREE.CanvasTexture;
  atmScreen: THREE.CanvasTexture;
  rateBoardCanvas: HTMLCanvasElement;
  rateBoardTex: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function createMarbleTexture(isDark: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 1024);
  if (ctx) {
    ctx.fillStyle = isDark ? '#141c2b' : '#f4f3ef';
    ctx.fillRect(0, 0, 1024, 1024);

    // Subtle tonal variation per slab
    const step = 256;
    for (let gx = 0; gx < 1024; gx += step) {
      for (let gy = 0; gy < 1024; gy += step) {
        const shade = ((gx * 13 + gy * 7) % 5) - 2;
        ctx.fillStyle = isDark
          ? `rgba(${28 + shade * 3}, ${37 + shade * 3}, ${54 + shade * 4}, 0.25)`
          : `rgba(${235 + shade * 3}, ${232 + shade * 3}, ${226 + shade * 2}, 0.35)`;
        ctx.fillRect(gx + 1, gy + 1, step - 2, step - 2);
      }
    }

    // Organic Carrara / Nero Marquina veining
    for (let v = 0; v < 42; v++) {
      ctx.beginPath();
      const startX = (v * 173) % 1024;
      const startY = (v * 97) % 1024;
      const warm = v % 3 === 0;
      ctx.strokeStyle = isDark
        ? warm
          ? 'rgba(200, 169, 81, 0.08)'
          : 'rgba(148, 163, 184, 0.09)'
        : warm
        ? 'rgba(180, 160, 125, 0.14)'
        : 'rgba(100, 116, 139, 0.11)';
      ctx.lineWidth = 0.8 + (v % 4) * 0.8;
      ctx.moveTo(startX, startY);
      let cx = startX;
      let cy = startY;
      for (let s = 0; s < 5; s++) {
        const nx = cx + 60 + ((v * 31 + s * 47) % 90);
        const ny = cy + ((v * 19 + s * 71) % 80) - 40;
        ctx.quadraticCurveTo(cx + 35, cy + ((s % 2 === 0 ? 1 : -1) * 28), nx, ny);
        cx = nx;
        cy = ny;
      }
      ctx.stroke();
    }

    // Crisp micro-grout slab grid
    ctx.strokeStyle = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(148,163,184,0.22)';
    ctx.lineWidth = 2;
    for (let i = 0; i <= 1024; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 1024);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(1024, i);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 4.5);
  tex.anisotropy = 4;
  return tex;
}

function createMarbleRoughnessMap(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  if (ctx) {
    ctx.fillStyle = '#2e2e2e';
    ctx.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 60; i++) {
      ctx.strokeStyle = `rgba(110,110,110,${0.08 + (i % 4) * 0.04})`;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      const sx = (i * 83) % 512;
      const sy = (i * 47) % 512;
      ctx.moveTo(sx, sy);
      ctx.bezierCurveTo(sx + 40, sy + 20, sx + 90, sy - 20, sx + 140, sy + 18);
      ctx.stroke();
    }
    ctx.strokeStyle = '#999999';
    ctx.lineWidth = 2;
    for (let p = 0; p <= 512; p += 128) {
      ctx.beginPath();
      ctx.moveTo(p, 0);
      ctx.lineTo(p, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, p);
      ctx.lineTo(512, p);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4.5, 4.5);
  return tex;
}

function createMedallionTexture(isDark: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const cx = 256;
    const cy = 256;

    // Outer marble ring
    ctx.beginPath();
    ctx.arc(cx, cy, 240, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#0f172a' : '#f8f6f1';
    ctx.fill();
    ctx.lineWidth = 10;
    ctx.strokeStyle = '#c8a951';
    ctx.stroke();

    // Navy inner band
    ctx.beginPath();
    ctx.arc(cx, cy, 212, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#1e3a8a' : '#012169';
    ctx.fill();

    // Inner cream ring
    ctx.beginPath();
    ctx.arc(cx, cy, 168, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#111827' : '#f4f2ec';
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#d4b45c';
    ctx.stroke();

    // Compass star points
    for (let i = 0; i < 8; i++) {
      const ang = (i * Math.PI) / 4;
      const len = i % 2 === 0 ? 152 : 96;
      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, -len);
      ctx.lineTo(18, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.fillStyle = i % 2 === 0 ? '#c8a951' : isDark ? '#334155' : '#012169';
      ctx.fill();
      ctx.restore();
    }

    // Center crest circle
    ctx.beginPath();
    ctx.arc(cx, cy, 42, 0, Math.PI * 2);
    ctx.fillStyle = isDark ? '#0f172a' : '#012169';
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = '#e2c574';
    ctx.stroke();

    ctx.fillStyle = '#f8fafc';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('FP', cx, cy + 2);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createWoodTexture(isDark: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 512);
  if (ctx) {
    ctx.fillStyle = isDark ? '#2b1e16' : '#5e3c24';
    ctx.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 3) {
      const delta = Math.sin(y * 0.08) * 8 + Math.cos(y * 0.21) * 5;
      ctx.strokeStyle = isDark
        ? `rgba(${56 + delta}, ${38 + delta * 0.6}, ${25 + delta * 0.4}, 0.55)`
        : `rgba(${112 + delta}, ${72 + delta * 0.7}, ${44 + delta * 0.5}, 0.48)`;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(170, y + Math.sin(y * 0.03) * 6, 340, y - Math.cos(y * 0.025) * 6, 512, y);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createCityWindowTexture(isDark: boolean): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(1024, 512);
  if (ctx) {
    const sky = ctx.createLinearGradient(0, 0, 0, 512);
    if (isDark) {
      sky.addColorStop(0, '#070f24');
      sky.addColorStop(0.55, '#132752');
      sky.addColorStop(1, '#1e293b');
    } else {
      sky.addColorStop(0, '#7eb4e8');
      sky.addColorStop(0.52, '#cbe3f7');
      sky.addColorStop(1, '#eef4f8');
    }
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 1024, 512);

    // Distant skyline silhouettes
    const buildings = [
      [0, 180, 105], [95, 110, 95], [185, 160, 110], [290, 95, 85],
      [375, 145, 120], [490, 80, 90], [575, 130, 115], [685, 175, 95],
      [775, 105, 105], [875, 150, 150],
    ];
    buildings.forEach(([x, top, w], idx) => {
      ctx.fillStyle = isDark
        ? idx % 2 === 0 ? '#0d182d' : '#14233f'
        : idx % 2 === 0 ? '#9ab4cc' : '#85a2bd';
      ctx.fillRect(x, top, w, 512 - top);

      // Subtle architectural window grid
      ctx.fillStyle = isDark ? 'rgba(254, 240, 138, 0.32)' : 'rgba(255, 255, 255, 0.28)';
      for (let wy = top + 18; wy < 395; wy += 24) {
        for (let wx = x + 12; wx < x + w - 16; wx += 18) {
          if (!isDark || (wx * 7 + wy * 13) % 5 !== 0) {
            ctx.fillRect(wx, wy, 9, 13);
          }
        }
      }
    });

    // Soft tree boulevard along bottom
    ctx.fillStyle = isDark ? '#0f2218' : '#4a6b48';
    ctx.fillRect(0, 392, 1024, 120);
    for (let tx = 40; tx < 1024; tx += 92) {
      ctx.beginPath();
      ctx.arc(tx, 398, 44, Math.PI, 0);
      ctx.fillStyle = isDark ? '#153122' : '#5f8459';
      ctx.fill();
    }

    // Soft avenue sidewalk
    ctx.fillStyle = isDark ? '#1f2937' : '#d8dde3';
    ctx.fillRect(0, 446, 1024, 66);

    // Warm streetlights at evening
    if (isDark) {
      for (let lx = 110; lx < 1000; lx += 210) {
        const g = ctx.createRadialGradient(lx, 360, 4, lx, 360, 68);
        g.addColorStop(0, 'rgba(253, 224, 71, 0.65)');
        g.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(lx, 360, 68, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSignTexture(title: string, subtitle?: string): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(512, 112);
  if (ctx) {
    ctx.fillStyle = '#012169';
    ctx.fillRect(0, 0, 512, 112);
    ctx.strokeStyle = '#d4b45c';
    ctx.lineWidth = 4;
    ctx.strokeRect(8, 8, 496, 96);

    ctx.fillStyle = '#f8f6ef';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, subtitle ? 44 : 56);

    if (subtitle) {
      ctx.fillStyle = '#e5c976';
      ctx.font = '600 16px system-ui, -apple-system, sans-serif';
      ctx.fillText(subtitle, 256, 78);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function createAtmScreenTexture(): THREE.CanvasTexture {
  const [c, ctx] = makeCanvas(256, 192);
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, 192);
    grad.addColorStop(0, '#012169');
    grad.addColorStop(1, '#0b3a8c');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 192);

    ctx.fillStyle = '#e5c976';
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText('FIRST PACIFIC ATM', 18, 28);

    ctx.fillStyle = '#93c5fd';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('Select banking service', 18, 48);

    const buttons = ['Quick Cash', 'Deposit', 'Wire Transfer', 'Balances'];
    buttons.forEach((label, i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const bx = 18 + col * 114;
      const by = 68 + row * 50;
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(bx, by, 104, 38);
      ctx.strokeStyle = 'rgba(229,201,118,0.5)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(bx, by, 104, 38);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.fillText(label, bx + 12, by + 23);
    });
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function drawRateBoard(
  canvas: HTMLCanvasElement,
  tex: THREE.CanvasTexture,
  tick: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = '#071120';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.strokeStyle = '#c8a951';
  ctx.lineWidth = 4;
  ctx.strokeRect(6, 6, canvas.width - 12, canvas.height - 12);

  ctx.fillStyle = '#e5c976';
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.fillText('LIVE MARKET & FX BOARD', 26, 40);

  ctx.fillStyle = '#34d399';
  ctx.beginPath();
  ctx.arc(canvas.width - 88, 33, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#94a3b8';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('LIVE', canvas.width - 74, 38);

  const drift = (seed: number, amp: number) => Math.sin(tick * 0.45 + seed) * amp;
  const rows: Array<[string, string, string, boolean]> = [
    ['EUR / USD', (1.0842 + drift(0, 0.0018)).toFixed(4), '+0.14%', true],
    ['GBP / USD', (1.2695 + drift(1.4, 0.0022)).toFixed(4), '+0.09%', true],
    ['USD / JPY', (153.42 + drift(2.1, 0.14)).toFixed(2), '-0.06%', false],
    ['GOLD SPOT', `$${(2648.5 + drift(3.2, 4.2)).toFixed(2)}`, '+0.42%', true],
    ['PRIV. SAV APY', '4.85%', 'FIXED', true],
  ];

  rows.forEach(([sym, val, chg, up], idx) => {
    const ry = 78 + idx * 36;
    if (idx % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.04)';
      ctx.fillRect(18, ry - 22, canvas.width - 36, 32);
    }
    ctx.fillStyle = '#e2e8f0';
    ctx.font = 'bold 17px ui-monospace, monospace';
    ctx.fillText(sym, 28, ry);
    ctx.fillStyle = '#ffffff';
    ctx.textAlign = 'right';
    ctx.fillText(val, 355, ry);
    ctx.fillStyle = up ? '#34d399' : '#f87171';
    ctx.fillText(chg, canvas.width - 28, ry);
    ctx.textAlign = 'left';
  });

  tex.needsUpdate = true;
}

export function createBankHallTextures(): BankHallTextureSet {
  const marbleLight = createMarbleTexture(false);
  const marbleDark = createMarbleTexture(true);
  const marbleRoughness = createMarbleRoughnessMap();
  const medallionLight = createMedallionTexture(false);
  const medallionDark = createMedallionTexture(true);
  const woodLight = createWoodTexture(false);
  const woodDark = createWoodTexture(true);
  const cityDay = createCityWindowTexture(false);
  const cityEvening = createCityWindowTexture(true);
  const signMain = createSignTexture('FIRST PACIFIC BANK', 'PRIVATE BANKING HALL');
  const signSavings = createSignTexture('PRIVATE SAVINGS', 'DEDICATED DESK');
  const signVault = createSignTexture('SECURITY VAULT', 'RESTRICTED ACCESS');
  const signLounge = createSignTexture('ADVISORY LOUNGE', 'WEALTH CONSULTATION');
  const signAtm = createSignTexture('SELF-SERVICE', '24 / 7 ATM & FX');
  const atmScreen = createAtmScreenTexture();

  const [rateBoardCanvas] = makeCanvas(512, 256);
  const rateBoardTex = new THREE.CanvasTexture(rateBoardCanvas);
  rateBoardTex.colorSpace = THREE.SRGBColorSpace;
  drawRateBoard(rateBoardCanvas, rateBoardTex, 0);

  const all: THREE.Texture[] = [
    marbleLight, marbleDark, marbleRoughness,
    medallionLight, medallionDark, woodLight, woodDark,
    cityDay, cityEvening, signMain, signSavings, signVault,
    signLounge, signAtm, atmScreen, rateBoardTex,
  ];

  return {
    marbleLight, marbleDark, marbleRoughness,
    medallionLight, medallionDark, woodLight, woodDark,
    cityDay, cityEvening, signMain, signSavings, signVault,
    signLounge, signAtm, atmScreen, rateBoardCanvas, rateBoardTex,
    dispose: () => all.forEach((t) => t.dispose()),
  };
}
