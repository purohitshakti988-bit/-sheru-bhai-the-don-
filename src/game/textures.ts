import * as THREE from 'three';

function makeCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function finalizeTexture(
  canvas: HTMLCanvasElement,
  maxAnisotropy: number,
  repeatX = 1,
  repeatY = 1,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

export interface CityTextures {
  asphalt: THREE.CanvasTexture;
  asphaltCross: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  plaza: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  water: THREE.CanvasTexture;
  shadow: THREE.CanvasTexture;
  facades: THREE.CanvasTexture[];
  shopSigns: THREE.CanvasTexture[];
  crate: THREE.CanvasTexture;
  dispose: () => void;
}

export function createCityTextures(renderer: THREE.WebGLRenderer): CityTextures {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const created: THREE.CanvasTexture[] = [];
  const track = (t: THREE.CanvasTexture) => {
    created.push(t);
    return t;
  };

  // Asphalt road with crisp Indian white/yellow markings
  const [ac, actx] = makeCanvas(512, 512);
  actx.fillStyle = '#33343a';
  actx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const v = 38 + Math.floor(Math.random() * 28);
    actx.fillStyle = `rgb(${v},${v},${v + 3})`;
    actx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Subtle wheel wear bands
  actx.fillStyle = 'rgba(20,20,24,0.22)';
  actx.fillRect(95, 0, 80, 512);
  actx.fillRect(337, 0, 80, 512);
  // Outer yellow curb stripes
  actx.fillStyle = '#e8b931';
  actx.fillRect(14, 0, 12, 512);
  actx.fillRect(486, 0, 12, 512);
  // Center dashed white line
  actx.fillStyle = '#f2efe9';
  for (let y = 16; y < 512; y += 96) {
    actx.fillRect(249, y, 14, 52);
  }
  const asphalt = track(finalizeTexture(ac, maxAniso, 1, 10));

  // Crosswalk / intersection texture
  const [ic, ictx] = makeCanvas(512, 512);
  ictx.fillStyle = '#34353c';
  ictx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 5000; i++) {
    const v = 40 + Math.floor(Math.random() * 24);
    ictx.fillStyle = `rgb(${v},${v},${v + 3})`;
    ictx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  ictx.fillStyle = '#f4f0e6';
  for (let x = 56; x <= 426; x += 52) {
    ictx.fillRect(x, 12, 28, 52);
    ictx.fillRect(x, 448, 28, 52);
  }
  ictx.strokeStyle = '#e8b931';
  ictx.lineWidth = 8;
  ictx.strokeRect(18, 18, 476, 476);
  const asphaltCross = track(finalizeTexture(ic, maxAniso, 1, 1));

  // Sidewalk terracotta/sandstone pavers
  const [sc, sctx] = makeCanvas(256, 256);
  sctx.fillStyle = '#c8b69b';
  sctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 64) {
    for (let x = 0; x < 256; x += 64) {
      const shade = Math.floor(Math.random() * 18) - 9;
      sctx.fillStyle = `rgb(${202 + shade},${180 + shade},${148 + shade})`;
      sctx.fillRect(x + 2, y + 2, 60, 60);
    }
  }
  const sidewalk = track(finalizeTexture(sc, maxAniso, 4, 4));

  // Grand Clock Tower Plaza geometric Indian marble tiles
  const [pc, pctx] = makeCanvas(512, 512);
  pctx.fillStyle = '#ead9ba';
  pctx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 64) {
    for (let x = 0; x < 512; x += 64) {
      const alt = ((x + y) / 64) % 2 === 0;
      pctx.fillStyle = alt ? '#e7d2ae' : '#cf9f68';
      pctx.fillRect(x + 2, y + 2, 60, 60);
    }
  }
  pctx.strokeStyle = '#8b5e34';
  pctx.lineWidth = 4;
  pctx.strokeRect(0, 0, 512, 512);
  const plaza = track(finalizeTexture(pc, maxAniso, 4, 4));

  // Warm lush park ground
  const [gc, gctx] = makeCanvas(256, 256);
  gctx.fillStyle = '#5c8441';
  gctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3600; i++) {
    const g = 110 + Math.floor(Math.random() * 44);
    const r = 74 + Math.floor(Math.random() * 34);
    gctx.fillStyle = `rgb(${r},${g},56)`;
    gctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }
  const grass = track(finalizeTexture(gc, maxAniso, 24, 24));

  // Arabian Sea horizon water
  const [wc, wctx] = makeCanvas(256, 256);
  wctx.fillStyle = '#1b6d88';
  wctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    wctx.fillStyle = 'rgba(255,244,210,0.09)';
    wctx.fillRect(Math.random() * 80, y, 90 + Math.random() * 80, 4);
  }
  const water = track(finalizeTexture(wc, maxAniso, 16, 16));

  // Soft radial contact shadow
  const [shc, shctx] = makeCanvas(128, 128);
  const grad = shctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(15,10,6,0.62)');
  grad.addColorStop(0.55, 'rgba(15,10,6,0.28)');
  grad.addColorStop(1, 'rgba(15,10,6,0)');
  shctx.fillStyle = grad;
  shctx.fillRect(0, 0, 128, 128);
  const shadow = track(finalizeTexture(shc, maxAniso, 1, 1));
  shadow.wrapS = THREE.ClampToEdgeWrapping;
  shadow.wrapT = THREE.ClampToEdgeWrapping;

  // Colorful Indian building facades
  const palette = [
    { wall: '#e8a87c', trim: '#7a3b2a', win: '#1d3247' }, // Terracotta coral
    { wall: '#f0cf86', trim: '#926020', win: '#233240' }, // Marigold ochre
    { wall: '#66a5ad', trim: '#29505a', win: '#172933' }, // Coastal teal
    { wall: '#e6d5c1', trim: '#85583f', win: '#273645' }, // Sandstone cream
    { wall: '#d9786c', trim: '#632928', win: '#1f2838' }, // Heritage pink-red
    { wall: '#b8c9a3', trim: '#4b6342', win: '#1f302c' }, // Mint pastel
  ];
  const facades = palette.map((p) => {
    const [fc, fctx] = makeCanvas(256, 512);
    fctx.fillStyle = p.wall;
    fctx.fillRect(0, 0, 256, 512);

    // Subtle plaster texture noise
    for (let i = 0; i < 1600; i++) {
      fctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      fctx.fillRect(Math.random() * 256, Math.random() * 512, 6, 4);
    }

    // Horizontal cornices
    fctx.fillStyle = p.trim;
    for (let y = 0; y < 512; y += 128) {
      fctx.fillRect(0, y, 256, 12);
      fctx.fillRect(0, y + 114, 256, 6);
    }

    // Arched windows with shutters & warm interior glow
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const wx = 26 + col * 78;
        const wy = row * 128 + 30;
        // Frame
        fctx.fillStyle = '#f8f0e2';
        fctx.fillRect(wx - 4, wy - 4, 52, 68);
        // Glass
        fctx.fillStyle = Math.random() > 0.72 ? '#f3b75b' : p.win;
        fctx.fillRect(wx, wy, 44, 60);
        // Mullions
        fctx.fillStyle = '#f8f0e2';
        fctx.fillRect(wx + 20, wy, 4, 60);
        fctx.fillRect(wx, wy + 28, 44, 4);
        // Balcony rail
        fctx.fillStyle = p.trim;
        fctx.fillRect(wx - 8, wy + 58, 60, 12);
      }
    }
    return track(finalizeTexture(fc, maxAniso, 1, 1));
  });

  // Indian Bazaar Devanagari shop signs
  const signDefs = [
    { bg: '#b91c1c', fg: '#fde047', text: 'शेरू चाय', sub: 'SPECIAL CHAI' },
    { bg: '#0f766e', fg: '#fef08a', text: 'राज स्वीट्स', sub: 'MITHAI & SAMOSA' },
    { bg: '#d97706', fg: '#1c1917', text: 'सुपर ऑटो', sub: 'REPAIR & TYRES' },
    { bg: '#1e3a8a', fg: '#fde68a', text: 'डॉन सिनेमा', sub: 'HOUSEFULL' },
    { bg: '#7c2d12', fg: '#ffedd5', text: 'बाज़ार पैलेस', sub: 'SILK & GOLD' },
  ];
  const shopSigns = signDefs.map((s) => {
    const [tc, tctx] = makeCanvas(512, 128);
    tctx.fillStyle = s.bg;
    tctx.fillRect(0, 0, 512, 128);
    tctx.strokeStyle = s.fg;
    tctx.lineWidth = 8;
    tctx.strokeRect(8, 8, 496, 112);
    tctx.fillStyle = s.fg;
    tctx.textAlign = 'center';
    tctx.font = 'bold 54px "Hind", sans-serif';
    tctx.fillText(s.text, 256, 66);
    tctx.font = 'bold 24px "Oswald", sans-serif';
    tctx.fillText(s.sub, 256, 102);
    const tex = track(finalizeTexture(tc, maxAniso, 1, 1));
    tex.wrapS = THREE.ClampToEdgeWrapping;
    tex.wrapT = THREE.ClampToEdgeWrapping;
    return tex;
  });

  // Wooden comedy contraband crate
  const [cc, cctx] = makeCanvas(256, 256);
  cctx.fillStyle = '#a86b35';
  cctx.fillRect(0, 0, 256, 256);
  cctx.strokeStyle = '#5c3614';
  cctx.lineWidth = 18;
  cctx.strokeRect(9, 9, 238, 238);
  cctx.beginPath();
  cctx.moveTo(16, 16);
  cctx.lineTo(240, 240);
  cctx.moveTo(240, 16);
  cctx.lineTo(16, 240);
  cctx.stroke();
  cctx.fillStyle = '#fde047';
  cctx.fillRect(72, 104, 112, 48);
  cctx.fillStyle = '#1c1917';
  cctx.font = 'bold 26px "Oswald", sans-serif';
  cctx.textAlign = 'center';
  cctx.fillText('DON BOX', 128, 138);
  const crate = track(finalizeTexture(cc, maxAniso, 1, 1));

  return {
    asphalt,
    asphaltCross,
    sidewalk,
    plaza,
    grass,
    water,
    shadow,
    facades,
    shopSigns,
    crate,
    dispose: () => {
      created.forEach((t) => t.dispose());
    },
  };
}
