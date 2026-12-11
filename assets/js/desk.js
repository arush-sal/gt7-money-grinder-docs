// Home page desk: the setup sheet on a workbench, three.js r187 (MIT, ./vendor, scripts/build-three.sh).
// Procedural only: no textures or models are downloaded. Built by Hugo (js.Build, minified; 'three' comes from
// the import map) and loaded by the script in baseof.html only once the window is wide enough and WebGL works
// (html.desk-ok); it calls the default export. The plain sheet shows until the desk's first frame with the sheet
// painted; then html.desk-ready (desk controls) and, unless the URL has a #fragment, the desk fades in (html.desk).
// The sheet on the bench is an unlit paper plane whose texture is painted from the live page layout.
// The monitor shows a canvas-drawn road, or plays the clip in #desk[data-video] (the author's Daytona replay,
// cropped, blurred; fingerprinted by Hugo) when that is set.
// LAYOUT_EDITOR is set by the build: false in production, so the layout editor is not shipped there.
import * as THREE from 'three';

const root = document.documentElement;

// late: the window grew wide after the page loaded; the desk then starts with the sheet up (Put down)
export default function init(late) {
  const host = document.getElementById('desk');
  const MONITOR_VIDEO = host.dataset.video || null; // null = the canvas road
  const openBtn = document.getElementById('desk-open');
  const downBtn = document.getElementById('desk-down');
  const toastEl = document.getElementById('desk-toast');
  const sheetEl = document.querySelector('.sheet');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const dark = () => root.dataset.theme === 'dark';
  const css = (v) => getComputedStyle(root).getPropertyValue(v).trim(); // breakpoint and sheet width live in site.css
  const wide = matchMedia(`(min-width: ${css('--desk-min')})`);
  const SHEET_MAX = parseFloat(css('--sheet-max')); // the lifted sheet's width, css px
  const CROP = 960 / SHEET_MAX; // the first screen of the sheet: 1320 x 960 css px at full width
  // layout edit mode (?layout) and saved layouts: a maintainer tool, in development builds (hugo server) on a
  // local server only; production builds leave it out and always show DEFAULT_LAYOUT
  const LOCAL = LAYOUT_EDITOR && ['localhost', '127.0.0.1', '::1', '[::1]'].includes(location.hostname);
  const EDIT = LOCAL && new URLSearchParams(location.search).has('layout');

  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false; // updated once per frame for the main pass, not for the background pass
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.05, 50);
  const camBase = new THREE.Vector3(0, 1.9, 2.4);
  const look0 = new THREE.Vector3(0, 0.17, -0.3), look = look0.clone(); // look: re-aimed by size() to frame the props
  camera.position.copy(camBase);
  camera.lookAt(look);

  // lights: soft sky fill, a warm key that casts the shadows, a lamp off to one side
  const BG = 1; // layer of the out-of-focus background objects
  const hemi = new THREE.HemisphereLight(0xfff4e2, 0x3b2b1c, 1);
  const sun = new THREE.DirectionalLight(0xfff0d8, 2);
  sun.position.set(-2.2, 4.2, 1.8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -2.6, right: 2.6, top: 2.2, bottom: -2.2, near: 0.5, far: 10 });
  sun.shadow.radius = 5;
  sun.shadow.bias = -0.0004;
  sun.shadow.normalBias = 0.01;
  const lamp = new THREE.PointLight(0xffd49a, 5, 6, 2);
  lamp.position.set(1.8, 1.3, -1.3);
  for (const l of [hemi, sun, lamp]) l.layers.enable(BG);
  scene.add(hemi, sun, lamp);

  // seeded random so every visit gets the same wood
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
  const canvasTex = (c, srgb = true) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };

  // workbench: planks of procedural wood, a steel edge strip at the front
  const wood = (() => {
    const c = canvas(1024, 1024), g = c.getContext('2d');
    g.fillStyle = '#93623a'; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 320; i++) {
      const y = rnd() * 1024, a = 0.05 + rnd() * 0.16, ph = rnd() * 6;
      g.strokeStyle = rnd() < 0.55 ? `rgba(58,30,12,${a})` : `rgba(190,140,88,${a})`;
      g.lineWidth = 1 + rnd() * 5;
      g.beginPath();
      for (let x = 0; x <= 1024; x += 16) g.lineTo(x, y + Math.sin(x / 170 + ph) * 7 + Math.sin(x / 41 + ph) * 1.5);
      g.stroke();
    }
    g.fillStyle = 'rgba(30,16,6,.55)';
    for (let y = 0; y < 1024; y += 256) g.fillRect(0, y, 1024, 3); // plank seams
    const t = canvasTex(c);
    t.anisotropy = renderer.capabilities.getMaxAnisotropy();
    t.repeat.set(1.5, 1);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    return t;
  })();
  const benchMat = new THREE.MeshStandardMaterial({ map: wood, roughness: 0.72, metalness: 0 });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(7, 0.1, 4.4), benchMat);
  bench.position.y = -0.05;
  bench.receiveShadow = true;
  const edge = new THREE.Mesh(new THREE.BoxGeometry(7, 0.12, 0.06), new THREE.MeshStandardMaterial({ color: 0x8d949a, metalness: 0.85, roughness: 0.35 }));
  edge.position.set(0, -0.05, 2.2);
  scene.add(bench, edge);

  // a soft black blob (alpha texture) for contact shadows
  const blobTex = (() => {
    const c = canvas(256, 256), g = c.getContext('2d');
    g.shadowColor = '#000'; g.shadowBlur = 28; g.shadowOffsetX = 1000;
    g.fillRect(36 - 1000, 36, 184, 184);
    return canvasTex(c, false);
  })();
  const blob = (w, d, opacity) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ color: 0, map: blobTex, transparent: true, depthWrite: false, opacity }));
    m.rotation.x = -Math.PI / 2;
    return m;
  };

  // the setup sheet: unlit, so the paper is the page's own --paper color; on the bench it is only
  // dimmed a touch (pose) and takes prop shadows from a ShadowMaterial layer just above it
  const SW = 1.7, SH = SW * CROP;
  const texW = Math.min(renderer.capabilities.maxTextureSize, 2048 * Math.ceil(Math.min(devicePixelRatio, 2)));
  const sheetCanvas = canvas(texW, Math.round(texW * CROP));
  const sheetTex = canvasTex(sheetCanvas); // mipmapped (default minFilter)
  sheetTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const sheetMat = new THREE.MeshBasicMaterial({ map: sheetTex, toneMapped: false });
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(SW, SH), sheetMat);
  sheet.castShadow = true;
  sheet.renderOrder = 2;
  // hover glow: a warm, soft halo under the sheet (the lit version's emissive glow, which an unlit sheet lacks)
  const hoverTex = (() => {
    const c = canvas(256, 256), g = c.getContext('2d');
    const r = g.createRadialGradient(128, 128, 40, 128, 128, 128);
    r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
    return canvasTex(c, false);
  })();
  const sheetGlow = new THREE.Mesh(new THREE.PlaneGeometry(SW * 1.28, SH * 1.34), new THREE.MeshBasicMaterial({
    color: 0xffc860, map: hoverTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false }));
  sheetGlow.rotation.x = -Math.PI / 2;
  sheetGlow.renderOrder = 2;
  scene.add(sheetGlow);
  const sheetShade = new THREE.Mesh(sheet.geometry, new THREE.ShadowMaterial({ opacity: 0.22, depthWrite: false }));
  sheetShade.position.z = 0.0008;
  sheetShade.receiveShadow = true;
  sheetShade.renderOrder = 3;
  sheet.add(sheetShade);
  sheetShade.userData.prop = sheet; // the shadow layer sits on top of the sheet: a hit on it is a hit on the sheet
  sheet.userData.name = 'Setup sheet';
  let SROT = 0.03, sScale = 1; // the sheet's slight turn on the bench; its size there (layout edit)
  const flatPos = new THREE.Vector3(0.12, 0.003, -0.42); // center of the bench, the focal point
  const flatQuat = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, SROT));
  sheet.position.copy(flatPos);
  sheet.quaternion.copy(flatQuat);
  scene.add(sheet);

  // --- paint variant: redraw the sheet's first screen from the live layout ---------------------
  // Measures the page as it sits when lifted (html.desk off for one synchronous task, so nothing is
  // painted in between), then draws boxes, borders, pseudo-element boxes, words and SVGs at their
  // measured places. ponytail: covers the CSS the home page uses (solid fills, borders, rounded and
  // striped pseudo boxes, rotations); a new effect (shadows, gradients at an angle) needs a line here.
  const px = parseFloat;
  const angleOf = (t) => (t && t !== 'none' ? ((m) => Math.atan2(m.b, m.a))(new DOMMatrix(t)) : 0);
  const shown = (c) => c && c !== 'transparent' && !/,\s*0\)$/.test(c);
  const at = (g, x, y, a, fn) => { g.save(); g.translate(x, y); if (a) g.rotate(a); fn(); g.restore(); };
  const classCss = () => [...document.styleSheets]
    .flatMap((s) => { try { return [...s.cssRules]; } catch { return []; } })
    .filter((r) => r.selectorText && /^\.[\w-]+$/.test(r.selectorText)).map((r) => r.cssText).join('');
  let paintJob = 0, fontsReady = !document.fonts, revealed = false;

  async function paint() {
    const fontsDone = fontsReady, job = ++paintJob, ops = [], late = [], loads = [];
    const wasDesk = root.classList.contains('desk');
    root.classList.add('measuring');
    root.classList.remove('desk');
    let W;
    try { W = measure(ops, late, loads); } finally {
      if (wasDesk) root.classList.add('desk');
      root.classList.remove('measuring');
    }
    await Promise.all(loads);
    if (job !== paintJob) return;
    const g = sheetCanvas.getContext('2d'), s = sheetCanvas.width / W;
    g.setTransform(s, 0, 0, s, 0, 0);
    for (const op of ops) op(g);
    for (const op of late) op(g);
    sheetTex.needsUpdate = true;
    render();
    if (fontsDone) reveal();
  }

  function measure(ops, late, loads) {
    const R = sheetEl.getBoundingClientRect(), W = R.width, H = W * CROP;
    const rootCs = getComputedStyle(root);
    const vars = [...rootCs].filter((p) => p.startsWith('--')).map((p) => `${p}:${rootCs.getPropertyValue(p)}`).join(';');
    const svgCss = `svg{${vars}}${classCss()}`;
    const mid = (r) => [(r.left + r.right) / 2 - R.left, (r.top + r.bottom) / 2 - R.top];
    const font = (cs) => `${cs.fontStyle} ${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const spacing = (cs) => (cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing);

    // the paper and its drafting grid
    const cs0 = getComputedStyle(sheetEl), paper = cs0.backgroundColor, grid = rootCs.getPropertyValue('--grid'), step = px(cs0.backgroundSize) || 24;
    ops.push((g) => {
      g.fillStyle = paper; g.fillRect(0, 0, W, H);
      g.fillStyle = grid;
      for (let x = 0; x < W; x += step) g.fillRect(x, 0, 1, H);
      for (let y = 0; y < H; y += step) g.fillRect(0, y, W, 1);
    });

    function box(cs, cx, cy, w, h, a) {
      const bg = cs.backgroundColor;
      const sides = ['Top', 'Right', 'Bottom', 'Left'].map((k) => [px(cs[`border${k}Width`]), cs[`border${k}Style`], cs[`border${k}Color`]]);
      const has = ([bw, st]) => bw > 0 && st !== 'none';
      if (!shown(bg) && !sides.some(has)) return;
      ops.push((g) => at(g, cx, cy, a, () => {
        const x = -w / 2, y = -h / 2, [t, r, b, l] = sides;
        if (shown(bg)) { g.fillStyle = bg; g.fillRect(x, y, w, h); }
        const side = (sd, sx, sy, sw, sh) => { if (has(sd)) { g.fillStyle = sd[2]; g.fillRect(sx, sy, sw, sh); } };
        side(t, x, y, w, t[0]); side(b, x, y + h - b[0], w, b[0]); side(l, x, y, l[0], h); side(r, x + w - r[0], y, r[0], h);
      }));
    }

    function pseudo(n, which, ncs, cx, cy, w, h, a) {
      const s = getComputedStyle(n, which), content = s.content;
      if (!content || content === 'none' || content === 'normal' || s.display === 'none') return;
      if (s.position !== 'absolute') {
        if (!content.includes('counter(')) return;
        const li = n.closest('li'); if (!li) return; // list counter before the text, e.g. the chapter numbers
        const num = String([...li.parentNode.children].indexOf(li) + 1), r = n.getBoundingClientRect();
        const pf = font(s), nf = font(ncs), col = s.color, ls = spacing(s), x = r.left - R.left, y = r.top - R.top;
        ops.push((g) => {
          g.font = nf; const asc = g.measureText(num).fontBoundingBoxAscent;
          g.font = pf; g.letterSpacing = ls; g.fillStyle = col; g.textAlign = 'left'; g.textBaseline = 'alphabetic';
          g.fillText(num, x, y + asc);
        });
        return;
      }
      const pw = px(s.width) + px(s.paddingLeft) + px(s.paddingRight) + px(s.borderLeftWidth) + px(s.borderRightWidth);
      const ph = px(s.height) + px(s.paddingTop) + px(s.paddingBottom) + px(s.borderTopWidth) + px(s.borderBottomWidth);
      const x = -w / 2 + px(ncs.borderLeftWidth) + px(s.left) + pw / 2, y = -h / 2 + px(ncs.borderTopWidth) + px(s.top) + ph / 2;
      const pa = angleOf(s.transform), rad = s.borderTopLeftRadius, bg = s.backgroundColor;
      const r = Math.min(pw / 2, ph / 2, rad.endsWith('%') ? (Math.min(pw, ph) * px(rad)) / 100 : px(rad) || 0);
      const bands = s.backgroundImage.startsWith('repeating-linear-gradient')
        ? [...s.backgroundImage.matchAll(/(rgba?\([^)]*\))\s+(-?[\d.]+)px/g)].map((m) => [m[1], px(m[2])]) : null;
      const shadows = s.boxShadow === 'none' ? [] : s.boxShadow.split(/,(?![^(]*\))/).filter((v) => !v.includes('inset')).map((v) => {
        const col = v.match(/rgba?\([^)]*\)/)?.[0] || '#000', [dx, dy] = v.replace(col, '').match(/-?[\d.]+px/g).map(px);
        return [col, dx, dy];
      });
      const bw = px(s.borderTopWidth), bst = s.borderTopStyle, bcol = s.borderTopColor;
      const ow = px(s.outlineWidth), ost = s.outlineStyle, ocol = s.outlineColor, ooff = px(s.outlineOffset);
      const op = (g) => at(g, cx, cy, a, () => at(g, x, y, pa, () => {
        const shape = (dx = 0, dy = 0) => { g.beginPath(); g.roundRect(-pw / 2 + dx, -ph / 2 + dy, pw, ph, r); };
        for (const [col, dx, dy] of shadows) { shape(dx, dy); g.fillStyle = col; g.fill(); } // e.g. the punch holes
        if (bands && bands.length > 1) {
          const period = bands[bands.length - 1][1];
          g.save(); shape(); g.clip();
          for (let y0 = 0; y0 < ph; y0 += period) {
            for (let i = 0; i + 1 < bands.length; i += 2) { g.fillStyle = bands[i][0]; g.fillRect(-pw / 2, -ph / 2 + y0 + bands[i][1], pw, bands[i + 1][1] - bands[i][1]); }
          }
          g.restore();
        } else if (shown(bg)) { shape(); g.fillStyle = bg; g.fill(); }
        if (bw > 0 && bst !== 'none') {
          g.lineWidth = bw; g.strokeStyle = bcol; g.beginPath();
          g.roundRect(-pw / 2 + bw / 2, -ph / 2 + bw / 2, pw - bw, ph - bw, Math.max(0, r - bw / 2)); g.stroke();
        }
        if (ow > 0 && ost !== 'none') {
          const o = ooff + ow / 2;
          g.lineWidth = ow; g.strokeStyle = ocol; g.strokeRect(-pw / 2 - o, -ph / 2 - o, pw + 2 * o, ph + 2 * o);
        }
      }));
      ((parseInt(s.zIndex, 10) || 0) > 0 ? late : ops).push(op);
    }

    function text(n, a) {
      if (!n.data.trim()) return;
      const cs = getComputedStyle(n.parentElement), f = font(cs), ls = spacing(cs), col = cs.color, up = cs.textTransform === 'uppercase';
      const deco = cs.textDecorationLine.includes('underline') ? [cs.textDecorationColor, px(cs.textDecorationThickness) || 1, px(cs.textUnderlineOffset) || 2] : null;
      const range = document.createRange();
      for (const m of n.data.matchAll(/\S+/g)) {
        range.setStart(n, m.index); range.setEnd(n, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        if (!r.width || r.top - R.top > H) continue;
        const [cx, cy] = mid(r), word = up ? m[0].toUpperCase() : m[0];
        ops.push((g) => at(g, cx, cy, a, () => {
          g.font = f; g.letterSpacing = ls; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
          const mt = g.measureText(word), by = (mt.fontBoundingBoxAscent - mt.fontBoundingBoxDescent) / 2;
          g.fillText(word, 0, by);
          if (deco) { g.fillStyle = deco[0]; g.fillRect(-mt.width / 2, by + deco[2], mt.width, deco[1]); }
        }));
      }
    }

    function svg(n, cs, cx, cy, a) {
      const w = px(cs.width), h = px(cs.height), NS = 'http://www.w3.org/2000/svg', c = n.cloneNode(true);
      c.setAttribute('xmlns', NS);
      if (!c.hasAttribute('viewBox')) c.setAttribute('viewBox', `0 0 ${w} ${h}`);
      c.setAttribute('width', w * 3); c.setAttribute('height', h * 3);
      c.removeAttribute('class');
      c.setAttribute('style', `color:${cs.color}`);
      const defs = document.createElementNS(NS, 'defs'), style = document.createElementNS(NS, 'style');
      style.textContent = svgCss;
      for (const u of c.querySelectorAll('use')) {
        const ref = document.getElementById((u.getAttribute('href') || '').slice(1));
        if (ref) defs.append(ref.cloneNode(true));
      }
      c.prepend(style, defs);
      const img = new Image();
      loads.push(new Promise((ok) => { img.onload = img.onerror = ok; }));
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(c));
      ops.push((g) => at(g, cx, cy, a, () => { if (img.naturalWidth) g.drawImage(img, -w / 2, -h / 2, w, h); }));
    }

    function walk(node, ang) {
      for (const n of node.childNodes) {
        if (n.nodeType === 3) { text(n, ang); continue; }
        if (n.nodeType !== 1) continue;
        const r = n.getBoundingClientRect();
        if ((!r.width && !r.height) || r.top - R.top > H) continue;
        const cs = getComputedStyle(n), a = ang + angleOf(cs.transform), [cx, cy] = mid(r);
        if (n instanceof SVGSVGElement) { svg(n, cs, cx, cy, a); continue; }
        if (n instanceof HTMLImageElement) {
          const w = n.offsetWidth, h = n.offsetHeight;
          if (n.complete && n.naturalWidth) ops.push((g) => at(g, cx, cy, a, () => g.drawImage(n, -w / 2, -h / 2, w, h)));
          continue;
        }
        const w = n.offsetWidth || r.width, h = n.offsetHeight || r.height;
        pseudo(n, '::before', cs, cx, cy, w, h, a);
        box(cs, cx, cy, w, h, a);
        walk(n, a);
        pseudo(n, '::after', cs, cx, cy, w, h, a);
      }
    }

    pseudo(sheetEl, '::before', cs0, W / 2, sheetEl.offsetHeight / 2, W, sheetEl.offsetHeight, 0);
    walk(sheetEl, 0);
    return W;
  }

  const contact = blob(SW * 1.1, SH * 1.12, 0.5);
  contact.renderOrder = 1;
  scene.add(contact);

  // --- props: primitives only; each prop gets its own materials so hover can tint it
  const props = [];
  const mat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, ...o });
  function prop(name, x, z, ry, ...meshes) {
    const grp = new THREE.Group();
    grp.add(...meshes);
    grp.position.set(x, 0, z);
    grp.rotation.y = ry;
    grp.traverse((m) => { if (m.isMesh) { m.material = m.material.clone(); m.castShadow = m.receiveShadow = true; m.renderOrder = 2; m.userData.prop = grp; } });
    grp.userData.name = name;
    scene.add(grp);
    props.push(grp);
    return grp;
  }
  const at3 = (mesh, x, y, z, rx = 0, ry = 0, rz = 0) => { mesh.position.set(x, y, z); mesh.rotation.set(rx, ry, rz); return mesh; };

  // stopwatch: case, face (canvas: ticks and a digital readout), crown, two hands pivoted at the center.
  // Clicked, it times a Daytona lap: counts up at real speed to a random 45.000-46.999 s and holds it (watch()).
  const steel = mat(0xb9bec4, { metalness: 0.9, roughness: 0.28 });
  const swC = canvas(256, 256), swG = swC.getContext('2d'), swTex = canvasTex(swC);
  swTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const hand = (len, w, color, y) => { const p = new THREE.Group(); p.add(at3(new THREE.Mesh(new THREE.BoxGeometry(w, 0.004, len), mat(color)), 0, y, -len / 2 + 0.015)); return p; };
  const secHand = hand(0.12, 0.006, 0xb0281e, 0.058), minHand = hand(0.075, 0.008, 0x1c2024, 0.056);
  prop('Stopwatch', 1.47, -0.42, 0.4,
    at3(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 48), steel), 0, 0.025, 0),
    at3(new THREE.Mesh(new THREE.CylinderGeometry(0.135, 0.135, 0.004, 48), mat(0xf4f1e8, { roughness: 0.4 })), 0, 0.052, 0),
    at3(new THREE.Mesh(new THREE.PlaneGeometry(0.27, 0.27), mat(0xffffff, { map: swTex, roughness: 0.4, alphaTest: 0.5 })), 0, 0.0543, 0, -Math.PI / 2), // round: the canvas is clear outside the dial
    at3(new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.012, 12, 48), steel), 0, 0.05, 0, Math.PI / 2),
    at3(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.05, 16), steel), 0, 0.025, -0.19, Math.PI / 2),
    at3(new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.008, 8, 24), steel), 0, 0.03, -0.235, Math.PI / 2),
    secHand, minHand);
  // at rest it reads 0.000; a click (startLap) times one lap and holds the final time until the next click
  let lapT0 = null, lapMs = 0, swShown = '', swDrawn = -1e9, announced = true;
  function startLap() {
    lapMs = 45000 + Math.floor(Math.random() * 2000);
    lapT0 = performance.now() - (reduce.matches ? lapMs : 0); // reduced motion: the final time at once
    announced = false;
    wake();
  }
  function watch(now) {
    const ms = lapT0 === null ? 0 : Math.min(now - lapT0, lapMs), txt = (ms / 1000).toFixed(3), running = lapT0 !== null && ms < lapMs;
    secHand.rotation.y = -(ms / 60000) * 2 * Math.PI; // one turn a minute, clockwise from 12 (the crown, -z)
    minHand.rotation.y = -(ms / 1800000) * 2 * Math.PI; // 30-minute register
    if (lapT0 !== null && ms === lapMs && !announced) { announced = true; toast(`Lap: ${txt}`); } // for screen readers too
    if (txt === swShown || (now - swDrawn < 50 && ms < lapMs)) return running; // the readout redraws at about 20 Hz
    swShown = txt; swDrawn = now;
    const g = swG;
    g.clearRect(0, 0, 256, 256); g.fillStyle = '#f4f1e8'; g.beginPath(); g.arc(128, 128, 127, 0, 2 * Math.PI); g.fill();
    g.strokeStyle = '#1c2024'; g.lineCap = 'round';
    for (let i = 0; i < 60; i++) {
      const a = (i / 60) * 2 * Math.PI, r0 = i % 5 ? 112 : 102;
      g.lineWidth = i % 5 ? 2 : 4;
      g.beginPath(); g.moveTo(128 + Math.sin(a) * r0, 128 - Math.cos(a) * r0); g.lineTo(128 + Math.sin(a) * 122, 128 - Math.cos(a) * 122); g.stroke();
    }
    g.fillStyle = '#aab79a'; g.fillRect(52, 150, 152, 50); // the LCD, under the hands' pivot
    g.fillStyle = '#1c2024'; g.font = '700 40px "Courier Prime", ui-monospace, monospace';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 128, 177);
    swTex.needsUpdate = true;
    return running;
  }
  watch(performance.now());

  // clipboard with a steel clip and a page of handwritten race notes: the lines come from the page
  // (#desk[data-notes], built from data/beat.yaml by baseof.html), so the facts have one source.
  // Fixed ink on fixed paper, so no redraw on theme change; redrawn once Caveat has loaded.
  const noteC = canvas(560, 740), noteTex = canvasTex(noteC);
  noteTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // [text, x, ink, mark]; mark: u = underline, x = cross out the second word, o = circle the last word
  const NOTES = JSON.parse(host.dataset.notes || '[]');
  function drawNotes() {
    let s = 11;
    const r = () => { s = (s * 16807) % 2147483647; return s / 2147483647; }, j = (a) => (r() - 0.5) * a; // seeded: same scribble every redraw
    const g = noteC.getContext('2d'), ink = { pen: '#1f3f8f', pencil: '#55585c' };
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = '#f6f3ea'; g.fillRect(0, 0, 560, 740);
    g.fillStyle = 'rgba(80,110,160,.18)';
    for (let y = 120; y < 740; y += 56) g.fillRect(0, y, 560, 2); // faint ruled lines
    g.lineCap = 'round'; g.textBaseline = 'alphabetic';
    NOTES.forEach(([txt, x, k, mark], i) => {
      const y = 108 + i * 56 + j(10), size = 38 + j(6);
      g.save(); g.translate(x + j(14), y); g.rotate(j(0.06));
      g.font = `700 ${size}px Caveat, cursive`; g.fillStyle = g.strokeStyle = ink[k]; g.globalAlpha = k === 'pencil' ? 0.85 : 1;
      let cx = 0; // word by word with a wobbly baseline
      for (const [wi, w] of txt.split(' ').entries()) {
        const dy = j(5), ww = g.measureText(w).width;
        g.fillText(w, cx, dy);
        if (mark === 'x' && wi === 1) { g.lineWidth = 3; g.beginPath(); g.moveTo(cx - 4, dy - size * 0.28); g.lineTo(cx + ww + 4, dy - size * 0.36 + j(6)); g.stroke(); }
        if (mark === 'o' && w === txt.split(' ').at(-1)) { g.lineWidth = 2.5; g.beginPath(); g.ellipse(cx + ww / 2, dy - size * 0.3, ww / 2 + 12, size * 0.45, j(0.3), 0.2, 2 * Math.PI + 0.5); g.stroke(); }
        cx += ww + g.measureText(' ').width;
      }
      if (mark === 'u') { g.lineWidth = 2.5; g.beginPath(); g.moveTo(-4, 9 + j(3)); g.quadraticCurveTo(cx / 2, 13 + j(6), cx - 6, 8 + j(4)); g.stroke(); }
      g.restore();
    });
    noteTex.needsUpdate = true;
  }
  drawNotes();
  document.fonts?.load('700 40px Caveat').then(() => { drawNotes(); render(); }, () => {});
  const clipboard = prop('Clipboard', -1.62, 0.08, -0.14,
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.016, 0.86), mat(0x6b4a2b, { roughness: 0.8 })), 0, 0.008, 0),
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.004, 0.74), mat(0xf6f3ea, { roughness: 0.95 })), 0, 0.018, 0.04),
    at3(new THREE.Mesh(new THREE.PlaneGeometry(0.56, 0.74), mat(0xffffff, { map: noteTex, roughness: 0.95 })), 0, 0.0205, 0.04, -Math.PI / 2),
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.08), steel), 0, 0.03, -0.37));
  props.splice(props.indexOf(clipboard), 1); // decorative for now: not pickable, no button (layout edit still moves it)

  // mug: lathe body (open cup), torus handle, dark coffee
  const mugMat = mat(0x2f5d8a, { roughness: 0.35 });
  const cup = [[0, 0], [0.11, 0], [0.12, 0.01], [0.12, 0.2], [0.11, 0.2], [0.11, 0.015], [0, 0.015]].map(([a, b]) => new THREE.Vector2(a, b));
  prop('Mug', 1.46, 0.36, 0.6, // swapped with the controller (user)
    new THREE.Mesh(new THREE.LatheGeometry(cup, 48), mugMat),
    at3(new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 12, 32, Math.PI), mugMat), 0.12, 0.1, 0, 0, 0, -Math.PI / 2),
    at3(new THREE.Mesh(new THREE.CylinderGeometry(0.108, 0.108, 0.005, 32), mat(0x2a170c, { roughness: 0.2 })), 0, 0.16, 0));

  // controller, a generic gamepad: an extruded body with grips, raised touchpad, light bars, a black center
  // with two sticks, four separate d-pad keys, four plain round face buttons, create/options, L1/R1.
  // Two-tone by theme (materials tagged with userData.tone, recolored in theme()). No logo, no symbols.
  const tone = (t, o) => { const m = mat(0, o); m.userData.tone = t; return m; };
  const shellM = tone('shell', { roughness: 0.45 }), centerM = tone('center', { roughness: 0.5 });
  const keyM = tone('key', { roughness: 0.4 }), faceM = tone('face', { roughness: 0.3 }), stickM = tone('stick', { roughness: 0.7 });
  const barM = new THREE.MeshBasicMaterial({ color: 0x3d8bff, toneMapped: false }); // no emissive: hover leaves it lit
  const V2 = (pts) => pts.map(([x, y]) => new THREE.Vector2(x, y));
  // closed smooth outline through the right half's points and their mirror (shape y = away from the player)
  const smooth = (half) => new THREE.CatmullRomCurve3([...half, ...half.slice(1, -1).reverse().map(([x, y]) => [-x, y])]
    .map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal').getPoints(120).map((v) => new THREE.Vector2(v.x, v.y));
  const slab = (pts, h, b, y0 = 0) => {
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth: h, bevelThickness: b, bevelSize: b, bevelSegments: 3, curveSegments: 8 });
    g.rotateX(-Math.PI / 2); g.translate(0, y0 + b, 0); return g;
  };
  const TOP = 0.054; // top face of the body
  // top view (shape y = away from the player): wide upper body, long grips swept down and out, deep cut-out
  const body = slab(smooth([[0, 0.14], [0.13, 0.142], [0.195, 0.132], [0.218, 0.1], [0.226, 0.03], [0.232, -0.06], [0.23, -0.14],
    [0.214, -0.196], [0.182, -0.218], [0.152, -0.204], [0.13, -0.145], [0.104, -0.088], [0.06, -0.058], [0, -0.05]]), 0.03, 0.012);
  const center = slab(smooth([[0, 0.032], [0.112, 0.032], [0.124, 0], [0.112, -0.04], [0.085, -0.06], [0.04, -0.046], [0, -0.035]]), 0.002, 0.002, TOP - 0.003);
  const pad = slab(smooth([[0, 0.128], [0.082, 0.128], [0.09, 0.12], [0.074, 0.036], [0.066, 0.03], [0, 0.03]]), 0.005, 0.003, TOP - 0.002);
  const cyl = (r, h, m, x, y, z) => at3(new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 28), m), x, y, z);
  const stick = (x) => [cyl(0.03, 0.006, centerM, x, TOP + 0.003, 0.016), cyl(0.011, 0.02, stickM, x, TOP + 0.012, 0.016),
    at3(new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.023, 0.012, 32), stickM), x, TOP + 0.026, 0.016)];
  const arrow = new THREE.ExtrudeGeometry(new THREE.Shape(V2([[-0.01, 0.012], [0.01, 0.012], [0.01, -0.004], [0, -0.013], [-0.01, -0.004]])),
    { depth: 0.006, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 }).rotateX(-Math.PI / 2); // tip toward the pad's center
  const dpad = new THREE.Group();
  for (let k = 0; k < 4; k++) dpad.add(at3(new THREE.Group(), 0, 0, 0, 0, (k * Math.PI) / 2).add(at3(new THREE.Mesh(arrow, keyM), 0, 0, -0.025)));
  at3(dpad, -0.155, TOP + 0.002, -0.04);
  // light bars: curved strips down both sides of the touchpad
  const bar = (sx) => new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0.093, -0.122], [0.088, -0.078], [0.077, -0.034]]
    .map(([x, z]) => new THREE.Vector3(sx * x, TOP + 0.005, z))), 16, 0.0035, 6), barM);
  const round = (w, l, m, x, z, ry = 0) => at3(new THREE.Mesh(new THREE.CapsuleGeometry(w, l, 4, 10), m), x, TOP + 0.003, z, Math.PI / 2, 0, ry);
  const bumper = (sx) => [ // L1/R1 on the top edge, L2/R2 triggers behind and below them
    at3(new THREE.Mesh(new THREE.CapsuleGeometry(0.009, 0.06, 4, 10), centerM), sx * 0.155, 0.05, -0.15, 0, sx * 0.12, Math.PI / 2),
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.066, 0.03, 0.04), centerM), sx * 0.158, 0.03, -0.168, 0.5, sx * 0.12)];
  const dots = []; // speaker grille below the touchpad
  for (let i = -3; i <= 3; i++) for (let j = 0; j < 2; j++) if (j === 0 || Math.abs(i) < 3) dots.push(cyl(0.0016, 0.002, stickM, i * 0.0055, TOP + 0.0012, -0.02 + j * 0.006));
  const ctl = prop('Controller', -0.98, 0.6, 0.35,
    new THREE.Mesh(body, shellM), new THREE.Mesh(center, centerM), new THREE.Mesh(pad, shellM), bar(-1), bar(1),
    ...stick(-0.075), ...stick(0.075), dpad, ...dots,
    ...[[0, -0.027], [0, 0.027], [-0.027, 0], [0.027, 0]].map(([dx, dz]) => cyl(0.0115, 0.012, faceM, 0.155 + dx, TOP + 0.004, -0.04 + dz)),
    cyl(0.009, 0.006, faceM, 0, TOP + 0.002, 0.004), // plain round home button
    round(0.0035, 0.012, keyM, 0, 0.022, Math.PI / 2), // mute
    round(0.004, 0.012, centerM, -0.104, -0.112, 0.5), round(0.004, 0.012, centerM, 0.104, -0.112, -0.5), // create, options
    ...bumper(-1), ...bumper(1));
  ctl.scale.setScalar(0.85); // about the real size next to the mug and the keyboard
  const ctlTones = { // [dark theme: classic white, light theme: all-black midnight]
    shell: [0xeeeff1, 0x1e2024], center: [0x16171a, 0x3a3c41], key: [0xc4c8ce, 0x2b2d31], face: [0x44474d, 0x2b2d31], stick: [0x1b1c1f, 0x151618],
  };

  // --- background, out of focus: monitor, console, keyboard, mouse. Not pickable, not in any list.
  // Drawn on layer BG into a half-size target, blurred lightly, then laid over the bench before the props.
  function far(x, z, ry, ...meshes) {
    const grp = new THREE.Group();
    grp.add(...meshes);
    grp.position.set(x, 0, z);
    grp.rotation.y = ry;
    grp.traverse((m) => { m.layers.set(BG); m.userData.prop = grp; });
    scene.add(grp);
    return grp;
  }
  const dull = (color, o = {}) => mat(color, { roughness: 0.7, ...o });

  // monitor: an animated canvas road, or MONITOR_VIDEO once it loads (the road again if it fails)
  const vid = canvas(256, 144), vg = vid.getContext('2d'), vidTex = canvasTex(vid);
  function drawVideo(now) {
    const t = now / 1000, W = 256, H = 144, hy = 56, vx = 128 + Math.sin(t * 0.37) * 22;
    let sky = vg.createLinearGradient(0, 0, 0, hy);
    sky.addColorStop(0, '#1c2a4c'); sky.addColorStop(1, '#e48b5c');
    vg.fillStyle = sky; vg.fillRect(0, 0, W, hy);
    vg.fillStyle = '#3a3e66'; vg.beginPath(); vg.moveTo(0, hy);
    for (let x = 0; x <= W; x += 16) vg.lineTo(x, hy - 7 - 6 * Math.sin(x * 0.045 + 1.3) - 3 * Math.sin(x * 0.13));
    vg.lineTo(W, hy); vg.fill();
    vg.fillStyle = '#34452f'; vg.fillRect(0, hy, W, H - hy);
    const P = (z) => 1 / z; // simple perspective: depth z (1 = bottom of the screen) to 0..1 down from the horizon
    const pt = (z, off) => [vx + (W / 2 - vx) * P(z) + off * P(z), hy + (H - hy) * P(z)];
    const quad = (z0, z1, a0, a1, col) => {
      const p = [pt(z0, a0), pt(z0, a1), pt(z1, a1), pt(z1, a0)];
      vg.fillStyle = col; vg.beginPath(); p.forEach(([x, y]) => vg.lineTo(x, y)); vg.fill();
    };
    quad(1, 60, -150, 150, '#45474e'); // road
    quad(1, 60, -150, -142, '#d9d6cc'); quad(1, 60, 142, 150, '#d9d6cc'); // edge lines
    const run = (t * 9) % 4;
    for (let z = 1 + 4 - run; z < 60; z += 4) {
      quad(z, z + 1.6, -4, 4, '#f2efe4'); // center dashes
      quad(z, z + 0.4, -215, -205, '#c8423a'); quad(z, z + 0.4, 205, 215, '#c8423a'); // roadside posts
    }
    const v = 0.62 + 0.22 * Math.sin(t * 0.6) + 0.06 * Math.sin(t * 2.3);
    vg.fillStyle = 'rgba(0,0,0,.35)'; vg.fillRect(12, H - 16, 76, 8);
    vg.fillStyle = '#f5c542'; vg.fillRect(14, H - 14, 72 * v, 4);
    vidTex.needsUpdate = true;
  }
  drawVideo(0);
  const screenMat = new THREE.MeshBasicMaterial({ map: vidTex, toneMapped: false });
  let useVideo = false, video = null;
  if (MONITOR_VIDEO) {
    video = Object.assign(document.createElement('video'), { muted: true, loop: true, playsInline: true, preload: 'auto' });
    video.setAttribute('muted', '');
    // r187 VideoTexture re-uploads only on new video frames (requestVideoFrameCallback) where the browser has it
    const videoTex = new THREE.VideoTexture(video);
    videoTex.colorSpace = THREE.SRGBColorSpace;
    video.addEventListener('loadeddata', () => { useVideo = true; screenMat.map = videoTex; syncVideo(); });
    video.addEventListener('error', () => { useVideo = false; screenMat.map = vidTex; });
  }
  // reduced motion: the clip never plays, so it is not downloaded (the canvas road stands still instead)
  const loadVideo = () => { if (video && !video.getAttribute('src') && !reduce.matches) video.src = MONITOR_VIDEO; };
  loadVideo();
  // plays only while the desk is shown, the tab is visible and motion is welcome; else a still frame
  function syncVideo() {
    if (!video) return;
    const want = useVideo && root.classList.contains('desk') && !document.hidden && !reduce.matches;
    if (want && video.paused) video.play().catch(() => {});
    else if (!want && !video.paused) video.pause();
  }
  document.addEventListener('visibilitychange', syncVideo);
  reduce.addEventListener?.('change', () => { loadVideo(); syncVideo(); wake(); });

  const glowTex = (() => {
    const c = canvas(128, 128), g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    r.addColorStop(0, '#fff'); r.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = r; g.fillRect(0, 0, 128, 128);
    return canvasTex(c);
  })();
  const glow = (w, h, opacity) => new THREE.Mesh(new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color: 0xa8c8ff, map: glowTex, transparent: true, opacity, depthWrite: false, toneMapped: false }));
  const black = dull(0x18191b, { roughness: 0.45 }), stand = dull(0x2c2e32, { metalness: 0.5, roughness: 0.4 });
  const SCW = 1.85, SCH = SCW * 9 / 16; // screen, 16:9 (user: bigger, same place)
  const head = new THREE.Group();
  head.add(new THREE.Mesh(new THREE.BoxGeometry(SCW + 0.05, SCH + 0.07, 0.035), black), // bezel, deeper chin
    at3(new THREE.Mesh(new THREE.PlaneGeometry(SCW, SCH), screenMat), 0, 0.01, 0.0178),
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.58, 0.05), black), 0, 0.02, -0.04), // back housing
    at3(glow(SCW * 1.7, SCH * 1.9, 0.14), 0, 0.01, -0.07)); // faint halo
  at3(head, 0, 0.04 + SCH / 2, 0.0, -0.05); // lower (user)
  const monitor = far(-1.62, -1.32, 0.36, // left-back corner, turned toward the middle of the bench
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.016, 0.32), stand), 0, 0.008, 0.01),
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.36, 0.035), stand), 0, 0.18, -0.06, -0.08),
    head,
    at3(glow(SCW * 1.2, 0.5, 0.18), 0, 0.002, 0.3, -Math.PI / 2), // screen light on the bench
    at3(blob(0.54, 0.36, 0.55), 0, 0.001, 0));

  // console, upright (no logos): a slim black core between two
  // curved white fins that stand taller than it and flare out at top and bottom; front vents, tiny ports,
  // blue light strips down the core's front edges, a round stand
  const white = dull(0xeceef0, { roughness: 0.38 }), core = dull(0x141517, { roughness: 0.4 }), slot = dull(0x050506);
  const fin = (sx) => {
    // side outline (shape x = depth, toward the front; y = height); the front edge is waisted and sweeps up
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(new THREE.CatmullRomCurve3([[0.19, 0.04], [0.172, 0.3], [0.2, 0.6], [0.13, 0.672],
      [-0.08, 0.668], [-0.2, 0.63], [-0.18, 0.3], [-0.195, 0.04], [0, 0.032]].map(([x, y]) => new THREE.Vector3(x, y, 0)), true, 'centripetal')
      .getPoints(80).map((v) => new THREE.Vector2(v.x, v.y))), { depth: 0.008, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2, curveSegments: 4 });
    g.rotateY(-Math.PI / 2); // shape x -> world z, extrusion -> world -x
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const f = (p.getY(i) - 0.35) / 0.32; p.setX(i, sx * (0.034 + 0.018 * f * f) + p.getX(i) * -sx); } // flare
    g.computeVertexNormals();
    return new THREE.Mesh(g, white);
  };
  const ps = [fin(-1), fin(1),
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.58, 0.36), core), 0, 0.345, 0),
    at3(new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.135, 0.018, 40), core), 0, 0.009, 0), // stand
    at3(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.04, 16), core), 0, 0.035, 0),
    ...Array.from({ length: 7 }, (_, i) => at3(new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.005, 0.004), dull(0x2e3034)), 0, 0.5 + i * 0.014, 0.181)), // vents
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.008, 0.004), slot), 0, 0.15, 0.181), // usb
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.008, 0.004), slot), 0, 0.125, 0.181), // usb-c
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.004, 0.004), dull(0x3a3c40)), 0, 0.2, 0.181), // power
    ...[-1, 1].map((sx) => at3(new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.5, 0.004), new THREE.MeshBasicMaterial({ color: 0x3d8bff, toneMapped: false })), sx * 0.03, 0.36, 0.181)),
    at3(blob(0.42, 0.42, 0.6), 0, 0.001, 0)];
  const consoleGrp = far(1.36, -1.22, 0.5, ...ps); // turned so a fin and the front strip both show

  // keyboard: a slab and real key caps (one instanced mesh), a wide space bar
  const kb = new THREE.InstancedMesh(new THREE.BoxGeometry(0.048, 0.018, 0.046), dull(0x5b6069, { roughness: 0.55 }), 70);
  const km = new THREE.Matrix4();
  let kn = 0;
  for (let r = 0; r < 5; r++) {
    for (let k = 0; k < 15; k++) {
      if (r === 4 && k > 3 && k < 11) continue;
      kb.setMatrixAt(kn++, km.makeTranslation(-0.406 + k * 0.058 + (r % 2) * 0.012, 0.036, -0.116 + r * 0.058));
    }
  }
  kb.count = kn;
  const keyboard = far(-1.42, -0.7, 0.3,
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.028, 0.32), dull(0x232529)), 0, 0.014, 0),
    kb,
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.018, 0.046), kb.material), 0.0, 0.036, -0.116 + 4 * 0.058),
    at3(blob(1.08, 0.48, 0.5), 0, 0.001, 0));

  // mouse: a flattened egg with a seam between the buttons
  const mouse = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 16), dull(0x2c2f33, { roughness: 0.4 }));
  mouse.scale.set(0.062, 0.034, 0.1);
  const mouseGrp = far(-0.93, -0.46, 0.3, at3(mouse, 0, 0.02, 0),
    at3(new THREE.Mesh(new THREE.BoxGeometry(0.003, 0.004, 0.06), dull(0x0e0f10)), 0, 0.053, -0.05),
    at3(blob(0.17, 0.24, 0.6), 0, 0.001, 0));

  // background pass: render layer BG to a half-size target, blur it once (separable), lay it over the bench
  const tri = new THREE.BufferGeometry();
  tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const vert = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
  const rtOpt = { type: THREE.HalfFloatType };
  const rtA = new THREE.WebGLRenderTarget(1, 1, rtOpt), rtB = new THREE.WebGLRenderTarget(1, 1, { ...rtOpt, depthBuffer: false });
  const blurMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: null }, dir: { value: new THREE.Vector2() } },
    vertexShader: vert,
    fragmentShader: `uniform sampler2D tex; uniform vec2 dir; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(tex, vUv) * .2270270;
        c += (texture2D(tex, vUv + dir * 1.3846154) + texture2D(tex, vUv - dir * 1.3846154)) * .3162162;
        c += (texture2D(tex, vUv + dir * 3.2307692) + texture2D(tex, vUv - dir * 3.2307692)) * .0702703;
        gl_FragColor = c;
      }`,
    depthTest: false, depthWrite: false,
  });
  const blurScene = new THREE.Scene(), flat = new THREE.OrthographicCamera();
  const blurQuad = new THREE.Mesh(tri, blurMat);
  blurQuad.frustumCulled = false;
  blurScene.add(blurQuad);
  // premultiplied composite; also darkens the far end of the bench a little (cheap depth falloff)
  const bgMat = new THREE.ShaderMaterial({
    uniforms: { tex: { value: rtA.texture }, fall: { value: 0.3 } },
    vertexShader: vert,
    fragmentShader: `uniform sampler2D tex; uniform float fall; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(tex, vUv);
        vec3 col = c.a > .001 ? c.rgb / c.a : vec3(0.);
        col = linearToOutputTexel(vec4(col, 1.)).rgb * c.a;
        float f = smoothstep(.6, 1., vUv.y) * fall;
        gl_FragColor = vec4(col * (1. - f), c.a + (1. - c.a) * f);
      }`,
    depthTest: false, depthWrite: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  });
  const bgQuad = new THREE.Mesh(tri, bgMat);
  bgQuad.frustumCulled = false;
  bgQuad.renderOrder = 1; // after the bench, before the props and the sheet
  scene.add(bgQuad);
  const BLUR = 1.2; // texel spread of the blur pass; one H+V round at half size (a light depth of field)
  function blur(src, dst, x, y) {
    blurMat.uniforms.tex.value = src.texture;
    blurMat.uniforms.dir.value.set((x * BLUR) / src.width, (y * BLUR) / src.height);
    renderer.setRenderTarget(dst);
    renderer.render(blurScene, flat);
  }
  function renderBg() {
    const back = scene.background;
    scene.background = null;
    renderer.setClearColor(0, 0);
    camera.layers.set(BG);
    renderer.setRenderTarget(rtA);
    renderer.render(scene, camera);
    camera.layers.set(0);
    scene.background = back;
    blur(rtA, rtB, 1, 0); blur(rtB, rtA, 0, 1);
    renderer.setRenderTarget(null);
  }

  // theme: darker room with the lights off; the sheet repaints from the CSS tokens
  function theme() {
    const d = dark();
    scene.background = new THREE.Color(d ? 0x0d0d0e : 0x3b3027);
    hemi.intensity = d ? 0.25 : 1;
    sun.intensity = d ? 0.55 : 2;
    lamp.intensity = d ? 3.2 : 4;
    benchMat.color.set(d ? 0x7a7068 : 0xffffff);
    bgMat.uniforms.fall.value = d ? 0.3 : 0.15;
    contact.userData.base = d ? 0.75 : 0.5;
    sheetGlow.userData.base = d ? 1.0 : 0.75; // a warmer pool of lamp light at night
    sheet.userData.shade = d ? 0.88 : 0.95; // paper color on the bench, as a fraction of the page's
    ctl.traverse((m) => { const k = m.material?.userData.tone; if (k) m.material.color.setHex(ctlTones[k][d ? 0 : 1]); });
    paint();
    pose();
    render();
  }
  new MutationObserver(theme).observe(root, { attributes: true, attributeFilter: ['data-theme'] });
  document.fonts?.ready.then(() => { fontsReady = true; paint(); });
  document.querySelector('.brand img')?.addEventListener('load', paint);
  document.fonts?.addEventListener?.('loadingdone', paint);

  // sizing and the lifted pose: square to the camera, where the HTML sheet will sit
  // (1320 px wide, or the window width, 40 px from the top) so the hand-off lines up
  const liftPos = new THREE.Vector3(), liftQuat = new THREE.Quaternion(), buf = new THREE.Vector2(), corner = new THREE.Vector3(), restM = new THREE.Matrix4();
  // the props' and background objects' extent in the view, as tangents [left, right, bottom, top] (rest camera)
  function extent() {
    const e = [Infinity, -Infinity, Infinity, -Infinity];
    const add = () => {
      corner.applyMatrix4(camera.matrixWorldInverse);
      const x = corner.x / -corner.z, y = corner.y / -corner.z;
      e[0] = Math.min(e[0], x); e[1] = Math.max(e[1], x); e[2] = Math.min(e[2], y); e[3] = Math.max(e[3], y);
    };
    scene.updateMatrixWorld();
    restM.compose(flatPos, flatQuat, corner.setScalar(sScale)); // the sheet where it rests (it may be lifted now)
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { corner.set(sx * SW / 2, sy * SH / 2, 0).applyMatrix4(restM); add(); }
    for (const g of [...props, clipboard, monitor, consoleGrp, keyboard, mouseGrp]) {
      g.traverse((m) => {
        if (!m.isMesh || m.material.transparent) return; // glows and contact shadows may run off screen
        if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
        const { min, max } = m.geometry.boundingBox;
        for (let i = 0; i < 8; i++) {
          corner.set(i & 1 ? max.x : min.x, i & 2 ? max.y : min.y, i & 4 ? max.z : min.z).applyMatrix4(m.matrixWorld);
          add();
        }
      });
    }
    return e;
  }
  function size() {
    const w = innerWidth, h = innerHeight;
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(buf);
    rtA.setSize(Math.max(1, buf.x >> 1), Math.max(1, buf.y >> 1));
    rtB.setSize(Math.max(1, buf.x >> 1), Math.max(1, buf.y >> 1));
    camera.aspect = w / h;
    const restCam = camera.position.clone();
    // aim at the middle of the props and background objects, then a fov (38 deg or wider) that keeps them all in
    // frame at this aspect, with room for the idle drift (DESIGN.md, Desk: every prop on screen at any desk width)
    camera.position.copy(camBase); camera.lookAt(look0); camera.updateMatrixWorld();
    const T19 = Math.tan(THREE.MathUtils.degToRad(19)), M = 1.03; // the base half-fov; margin for the drift
    const fit = ([x0, x1, y0, y1]) => M * Math.max(-y0, y1, -x0 / camera.aspect, x1 / camera.aspect);
    let need = fit(extent());
    look.copy(look0);
    if (need > T19) { // something is out of frame at 38 deg: center on everything, then widen as needed
      const [x0, x1, y0, y1] = extent();
      look.set((x0 + x1) / 2, (y0 + y1) / 2, -1).transformDirection(camera.matrixWorld).add(camera.position);
      camera.lookAt(look); camera.updateMatrixWorld();
      need = fit(extent());
    }
    camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(Math.max(T19, need)));
    camera.updateProjectionMatrix();
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), sw = Math.min(SHEET_MAX, w);
    const d = SW / ((sw / w) * 2 * tan * camera.aspect), visH = 2 * d * tan;
    const up = ((h / 2 - (40 + (sw * CROP) / 2)) / h) * visH;
    liftPos.copy(camera.position)
      .addScaledVector(camera.getWorldDirection(new THREE.Vector3()), d)
      .addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), up);
    liftQuat.copy(camera.quaternion);
    camera.position.copy(restCam); camera.lookAt(look);
  }

  // hover and click
  const ray = new THREE.Raycaster(), ptr = new THREE.Vector2();
  let hovered = null;
  const pickables = [sheet, ...props];
  function pick(e) {
    const r = renderer.domElement.getBoundingClientRect();
    ptr.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ptr, camera);
    const hit = EDIT ? ray.intersectObjects(pickables, true).find((x) => !x.object.material.transparent) // skip glows and blobs
      : ray.intersectObjects(pickables, true)[0];
    return hit ? (hit.object.userData.prop || hit.object) : null;
  }
  function tint(obj, on) {
    obj?.traverse?.((m) => { if (m.isMesh && m.material.emissive) m.material.emissive.setHex(on ? 0x3a2a08 : 0); });
  }
  renderer.domElement.addEventListener('pointermove', (e) => {
    if (drag || anim || !root.classList.contains('desk')) return;
    const h = pick(e);
    hover(h);
    renderer.domElement.style.cursor = h ? (EDIT ? 'grab' : 'pointer') : '';
    renderer.domElement.title = h ? h.userData.name : '';
  });
  renderer.domElement.addEventListener('click', (e) => {
    if (anim || EDIT) return;
    const h = pick(e);
    if (h) activate(h);
  });
  // what the sheet or a prop does when clicked or its HTML button pressed
  const raceSetup = host.dataset.raceSetup; // the race setup page, from the layout (respects baseURL)
  const ACTIONS = {
    Stopwatch: startLap,
    Mug: () => note("You won't need it, the grinder will do all the work for you."),
    Controller: () => { location.href = raceSetup; },
  };
  const activate = (h) => (h === sheet ? open() : ACTIONS[h.userData.name]?.());
  const hover = (h) => { if (h !== hovered) { tint(hovered, false); tint(h, true); hovered = h; wake(); } };
  // keyboard: each prop as a real button (visually hidden until focused); focus highlights the prop
  const propList = document.getElementById('desk-props');
  for (const p of props) {
    const name = p.userData.name, li = document.createElement('li');
    const label = { Stopwatch: 'Stopwatch: time a Daytona lap', Mug: 'Mug: show a note', Controller: 'Controller: race setup' }[name] || name;
    const b = name === 'Controller' // a real link: it goes to the race setup page
      ? Object.assign(document.createElement('a'), { href: raceSetup, className: 'desk-btn', textContent: label })
      : Object.assign(document.createElement('button'), { type: 'button', className: 'desk-btn', textContent: label });
    if (b.tagName === 'BUTTON') b.addEventListener('click', () => activate(p));
    b.addEventListener('focus', () => { if (!anim) hover(p); });
    b.addEventListener('blur', () => { if (hovered === p) hover(null); });
    li.append(b);
    propList.append(li);
  }
  // --- layout: every placeable item as [x, z, rotation deg, scale]. On a local server only: edits persist in
  // localStorage and apply in both modes; ?layout turns on the editor, ?layout=<json> also loads a layout
  const KEY = 'desk-layout-v3', DEG = 180 / Math.PI, r3 = (v) => Math.round(v * 1000) / 1000;
  const groupItem = (g) => {
    const s0 = g.scale.x;
    return { obj: g, get: () => [g.position.x, g.position.z, g.rotation.y * DEG, g.scale.x / s0],
      set: ([x, z, a, s]) => { g.position.x = x; g.position.z = z; g.rotation.y = a / DEG; g.scale.setScalar(s0 * s); } };
  };
  // the built-in layout (user's final arrangement, 2026-12-08): what everyone sees and Reset returns to
  const DEFAULT_LAYOUT = { Monitor: [-1.356, -0.672, 25.626, 1.07], Console: [-0.152, -1.486, 28.648, 1],
    Keyboard: [-0.989, -0.15, 27.189, 1], Mouse: [-0.157, -0.42, 17.189, 1], Sheet: [1, -0.293, -8.281, 1.04],
    Stopwatch: [0.613, -1.704, 22.918, 1], Clipboard: [-1.491, 0.546, -8.021, 0.85], Mug: [1.651, -1.447, 34.377, 1],
    Controller: [-0.395, 0.386, 45.054, 1], _tilt: [45, 18] };
  const tilt = [45, 18]; // degrees: [hover, lift] sheet tilt; persisted with the layout as _tilt
  let previewUntil = 0; // layout mode: show the hover pose until this time (ms)
  const items = {
    Monitor: groupItem(monitor), Console: groupItem(consoleGrp), Keyboard: groupItem(keyboard), Mouse: groupItem(mouseGrp),
    Sheet: { obj: sheet, get: () => [flatPos.x, flatPos.z, SROT * DEG, sScale],
      set: ([x, z, a, s]) => { flatPos.x = x; flatPos.z = z; SROT = a / DEG; sScale = s; flatQuat.setFromEuler(new THREE.Euler(-Math.PI / 2, 0, SROT)); } },
  };
  for (const p of [...props, clipboard]) items[p.userData.name] = groupItem(p);
  const layoutNow = () => ({ ...Object.fromEntries(Object.entries(items).map(([n, it]) => [n, it.get().map(r3)])), _tilt: [...tilt] });
  const clampS = (s) => Math.min(3, Math.max(0.3, s));
  function applyLayout(L) {
    if (!L || typeof L !== 'object') return;
    if (Array.isArray(L._tilt)) L._tilt.slice(0, 2).forEach((v, i) => { if (Number.isFinite(v)) tilt[i] = Math.min(60, Math.max(0, v)); });
    for (const [n, v] of Object.entries(L)) {
      const it = Object.hasOwn(items, n) && items[n];
      if (!it || !Array.isArray(v)) continue; // unknown names are ignored
      const cur = it.get(), nv = cur.map((c, i) => (Number.isFinite(v[i]) ? v[i] : c));
      nv[3] = clampS(nv[3]);
      it.set(nv);
    }
  }
  const parse = (str) => { try { return JSON.parse(str); } catch { return null; } };
  const fromUrl = new URLSearchParams(location.search).get('layout');
  applyLayout(DEFAULT_LAYOUT);
  if (LAYOUT_EDITOR && LOCAL) applyLayout(parse(localStorage.getItem(KEY)));
  if (LAYOUT_EDITOR && LOCAL && fromUrl) { const L = parse(fromUrl); if (L) { applyLayout(L); localStorage.setItem(KEY, JSON.stringify(layoutNow())); } }

  let drag = null;
  if (LAYOUT_EDITOR && EDIT) {
    pickables.unshift(monitor, consoleGrp, keyboard, mouseGrp, clipboard);
    ray.layers.enableAll();
    camera.layers.enable(BG);
    bgQuad.visible = false;
    const names = new Map(Object.entries(items).map(([n, it]) => [it.obj, n]));
    const panel = document.createElement('div'), PKEY = 'desk-layout-panel';
    panel.style.cssText = 'position:fixed;z-index:8;left:16px;top:16px;background:var(--paper);color:var(--ink);border:1px solid var(--ink);'
      + 'font:11px/1.3 ui-monospace,monospace;padding:0 6px 5px;box-shadow:0 8px 20px -12px rgba(0,0,0,.6);width:max-content';
    panel.className = 'desk-layout';
    const num = 'width:5.6em;font:inherit;padding:0 2px;background:transparent;color:inherit;border:1px solid color-mix(in srgb,var(--ink) 35%,transparent)';
    panel.innerHTML = '<style>.desk-layout :is(th,td){padding:0 0 0 3px;border:0;font:inherit;text-transform:none;letter-spacing:0;line-height:1.25}'
      + '.desk-layout th{font-weight:700;opacity:.7}.desk-layout :is(input,button){font:inherit;margin:0;box-sizing:border-box}'
      + '.desk-layout input[type=number]{height:17px;padding:0 1px}.desk-layout button{padding:1px 5px;line-height:1.2}</style>'
      + '<div data-h style="display:flex;align-items:center;gap:6px;cursor:move;user-select:none;padding:3px 0;margin:0 -6px 0;padding-inline:6px;border-bottom:1px solid color-mix(in srgb,var(--ink) 25%,transparent)">'
      + '<b style="flex:1">Layout edit</b><button type=button data-a=fold title="Collapse" style="font:inherit;line-height:1;padding:0 4px;cursor:pointer">–</button></div>'
      + '<div data-b><div style="opacity:.75;margin-top:3px">drag = move, wheel = rotate, shift+wheel = scale</div>'
      + '<table style="border-collapse:collapse;margin:3px 0"><thead><tr><th align=left>item</th><th>x</th><th>z</th><th>rot</th><th>scale</th></tr></thead><tbody></tbody></table>'
      + [0, 1].map((i) => `<label style="display:flex;align-items:center;gap:4px">${i ? 'Lift' : 'Hover'} tilt <input type=range min=0 max=60 step=1 data-t=${i} style="flex:1">`
        + `<input type=number min=0 max=60 step=1 data-t=${i} style="${num};width:3.6em">°</label>`).join('')
      + '<div style="margin-top:3px"><button type=button data-a=preview>Preview lift</button> <button type=button data-a=copy>Copy layout</button> <button type=button data-a=reset>Reset</button></div>'
      + '<textarea readonly rows=4 style="display:none;width:100%;margin-top:4px;font:inherit"></textarea></div>';
    const tbody = panel.querySelector('tbody'), area = panel.querySelector('textarea'), rows = {}, body = panel.querySelector('[data-b]');
    const STEP = ['0.01', '0.01', '1', '0.01'];
    for (const n of Object.keys(items)) {
      const tr = tbody.insertRow();
      tr.insertCell().textContent = n;
      rows[n] = STEP.map((step, i) => {
        const inp = Object.assign(document.createElement('input'), { type: 'number', step });
        inp.style.cssText = num;
        inp.dataset.n = n; inp.dataset.i = i;
        tr.insertCell().append(inp);
        return inp;
      });
    }
    const tiltIn = [...panel.querySelectorAll('input[data-t]')];
    const refresh = () => {
      for (const inp of tiltIn) if (inp !== document.activeElement) inp.value = tilt[inp.dataset.t];
      for (const [n, it] of Object.entries(items)) {
        const v = it.get();
        rows[n].forEach((inp, i) => { if (inp !== document.activeElement) inp.value = i === 2 ? v[i].toFixed(1) : i === 3 ? v[i].toFixed(2) : v[i].toFixed(3); });
      }
    };
    // movable by the title bar, kept inside the viewport; collapsible to the title bar; both remembered
    const ps0 = parse(localStorage.getItem(PKEY)) || {};
    const place = (x, y) => {
      x = Math.max(0, Math.min(innerWidth - panel.offsetWidth, x)); y = Math.max(0, Math.min(innerHeight - panel.offsetHeight, y));
      panel.style.left = x + 'px'; panel.style.top = y + 'px';
      return [x, y];
    };
    const savePanel = () => localStorage.setItem(PKEY, JSON.stringify({ x: panel.offsetLeft, y: panel.offsetTop, folded: body.hidden }));
    const fold = (f) => { body.hidden = f; const b = panel.querySelector('[data-a=fold]'); b.textContent = f ? '+' : '–'; b.title = f ? 'Expand' : 'Collapse'; };
    const bar = panel.querySelector('[data-h]');
    bar.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      e.preventDefault();
      bar.setPointerCapture(e.pointerId);
      const ox = e.clientX - panel.offsetLeft, oy = e.clientY - panel.offsetTop;
      const mv = (ev) => place(ev.clientX - ox, ev.clientY - oy);
      const up = () => { bar.removeEventListener('pointermove', mv); bar.removeEventListener('pointerup', up); bar.removeEventListener('pointercancel', up); savePanel(); };
      bar.addEventListener('pointermove', mv); bar.addEventListener('pointerup', up); bar.addEventListener('pointercancel', up);
    });
    addEventListener('resize', () => place(panel.offsetLeft, panel.offsetTop));
    const save = () => { localStorage.setItem(KEY, JSON.stringify(layoutNow())); refresh(); };
    panel.addEventListener('input', (e) => {
      const d = e.target.dataset, val = parseFloat(e.target.value);
      if (!Number.isFinite(val)) return; // half-typed number: wait
      if (d.t !== undefined) {
        tilt[d.t] = Math.min(60, Math.max(0, val));
        if (d.t === '0') previewUntil = performance.now() + 1500;
      } else if (d.n) {
        const it = items[d.n], v = it.get();
        v[d.i] = d.i === '3' ? clampS(val) : val;
        it.set(v);
      } else return;
      save();
    });
    panel.addEventListener('focusout', refresh); // tidy the typed value once the field is left
    panel.addEventListener('click', (e) => {
      const a = e.target.dataset?.a;
      if (a === 'fold') { fold(!body.hidden); place(panel.offsetLeft, panel.offsetTop); savePanel(); }
      if (a === 'reset') { localStorage.removeItem(KEY); applyLayout(DEFAULT_LAYOUT); refresh(); area.style.display = 'none'; }
      if (a === 'preview' && !anim) animate(0.5, () => setTimeout(() => animate(0, () => {}), 500)); // mid-lift (peak tilt) and back
      if (a === 'copy') {
        const json = JSON.stringify(layoutNow());
        const fallback = () => { area.value = json; area.style.display = 'block'; area.select(); };
        navigator.clipboard?.writeText(json).then(() => toast('Layout copied'), fallback) ?? fallback();
      }
    });
    document.body.append(panel);
    fold(!!ps0.folded);
    if (Number.isFinite(ps0.x)) place(ps0.x, ps0.y);
    refresh();

    const bench0 = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitP = new THREE.Vector3();
    const onBench = (e) => { pick(e); return ray.ray.intersectPlane(bench0, hitP) && hitP; }; // pick() aims the ray
    const el = renderer.domElement;
    el.addEventListener('pointerdown', (e) => {
      const h = pick(e);
      if (!h || anim || !onBench(e)) return;
      e.preventDefault();
      el.setPointerCapture(e.pointerId);
      const [x, z] = items[names.get(h)].get();
      drag = { it: items[names.get(h)], dx: x - hitP.x, dz: z - hitP.z };
      if (h !== hovered) { tint(hovered, false); tint(h, true); hovered = h; }
      el.style.cursor = 'grabbing';
    });
    el.addEventListener('pointermove', (e) => {
      if (!drag || !onBench(e)) return;
      const v = drag.it.get();
      v[0] = hitP.x + drag.dx; v[1] = hitP.z + drag.dz;
      drag.it.set(v);
      refresh();
    });
    const drop = () => { if (drag) { drag = null; el.style.cursor = 'grab'; save(); } };
    el.addEventListener('pointerup', drop);
    el.addEventListener('pointercancel', drop);
    el.addEventListener('wheel', (e) => {
      const h = pick(e);
      if (!h) return;
      e.preventDefault();
      const it = items[names.get(h)], v = it.get(), d = Math.sign(e.deltaY || e.deltaX); // shift+wheel may arrive as deltaX
      if (e.shiftKey) v[3] = clampS(v[3] * (d < 0 ? 1.05 : 1 / 1.05));
      else v[2] -= d * 5;
      it.set(v);
      save();
    }, { passive: false });
  }

  let toastT;
  function toast(msg, quiet) { // quiet: announced by the live region, not shown
    toastEl.textContent = msg;
    toastEl.classList.toggle('show', !quiet);
    clearTimeout(toastT);
    toastT = setTimeout(() => { toastEl.classList.remove('show'); setTimeout(() => { toastEl.textContent = ''; }, 250); }, 1800);
  }

  // the mug's note: a slip in the middle of the screen that fades in and away by itself (CSS); a click restarts it
  const noteEl = document.getElementById('desk-note');
  function note(msg) {
    noteEl.textContent = msg;
    noteEl.classList.remove('show');
    void noteEl.offsetWidth; // restart the animation
    noteEl.classList.add('show');
    toast(msg, true);
  }

  // lift / put down. t: 0 = flat on the bench, 1 = in front of the camera
  let t = location.hash || late ? 1 : 0, anim = null, animTo = 0, pushed = false, downing = false, hv = 0;
  const tip = new THREE.Quaternion(), X_AXIS = new THREE.Vector3(1, 0, 0), D2R = Math.PI / 180; // hover tilt: the far (top) edge lifts toward the viewer
  const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
  function pose() {
    // hv eases toward 1 while the sheet is hovered (about 180 ms), so it rises and glows smoothly
    // reduced motion: the glow comes on at once and the sheet neither rises nor tilts
    const want = (sheet === hovered || performance.now() < previewUntil) && !anim && t === 0 ? 1 : 0, still = reduce.matches;
    hv = still || Math.abs(want - hv) < 0.002 ? want : hv + (want - hv) * 0.18;
    const k = ease(t), rise = EDIT || still ? 0 : hv * 0.06, sc = sScale + (1 - sScale) * k;
    sheet.scale.setScalar(sc);
    sheet.position.lerpVectors(flatPos, liftPos, k).y += rise + Math.sin(k * Math.PI) * 0.25;
    // the hover tilt hinges on the near edge: without this the tilt (about the sheet's center) sank the near half
    // into the bench and hid it (user, 2026-12-08)
    const ht = still ? 0 : tilt[0] * D2R * hv * (1 - k), TILT = tilt[1] * D2R;
    sheet.position.y += (sc * SH / 2) * Math.sin(ht);
    sheet.position.z += (sc * SH / 2) * (1 - Math.cos(ht)); // the center swings toward the hinge
    // on the way up the top edge tips toward the viewer (TILT at mid-flight), flat to the camera at the end
    sheet.quaternion.slerpQuaternions(flatQuat, liftQuat, k).multiply(tip.setFromAxisAngle(X_AXIS, TILT * Math.sin(k * Math.PI) + ht));
    const base = sheet.userData.shade ?? 0.95;
    sheetMat.color.setScalar(Math.min(1, base + (1 - base) * Math.max(k, hv))); // full page color when hovered or lifted
    sheetShade.material.opacity = 0.22 * (1 - k);
    contact.position.set(sheet.position.x + 0.012, 0.0015, sheet.position.z - 0.01);
    contact.rotation.z = SROT;
    contact.material.opacity = (contact.userData.base ?? 0.5) * (1 - k) * (1 - k) * (1 - 0.35 * hv); // lifted paper: softer shadow
    contact.scale.setScalar((1 + 0.08 * hv) * sc);
    sheetGlow.position.set(sheet.position.x, 0.001, sheet.position.z);
    sheetGlow.rotation.z = sheet.rotation.z;
    sheetGlow.scale.setScalar(sc);
    sheetGlow.material.opacity = (sheetGlow.userData.base ?? 0.35) * hv * (1 - k);
    return hv !== want; // still easing: more frames wanted
  }
  function animate(to, done) {
    wake(); // frame() stops the loop again once the sheet is up and nothing moves
    camera.position.copy(camBase); camera.lookAt(look); // the lifted pose is computed from the rest camera
    if (reduce.matches) { t = to; pose(); render(); done(); return; }
    const from = t, t0 = performance.now(), dur = 600 * Math.abs(to - from);
    tint(hovered, false); hovered = null;
    renderer.domElement.style.cursor = '';
    renderer.domElement.title = '';
    animTo = to;
    anim = (now) => {
      const p = Math.min(1, (now - t0) / Math.max(dur, 1));
      t = from + (to - from) * p;
      if (p === 1) { anim = null; pose(); render(); done(); }
    };
  }
  function lift() {
    animate(1, () => {
      root.classList.remove('desk'); // the desk fades out over the page (.12 s)
      const to = location.hash !== '#sheet' && document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (to) to.scrollIntoView(); else scrollTo(0, 0);
      document.getElementById('main').focus({ preventScroll: true });
    });
  }
  function lower() {
    scrollTo(0, 0);
    root.classList.add('desk');
    pose();
    render();
    animate(0, () => openBtn.focus({ preventScroll: true }));
  }
  function open() { pushed = true; location.hash = 'sheet'; } // hashchange does the lift
  function putDown() {
    if (pushed) { downing = true; history.back(); return; } // hashchange does the lowering
    // landed on /#sheet (or the sheet came up with a resize): replace the entry, so Back leaves like on any page
    history.replaceState(null, '', location.pathname + location.search);
    lower();
  }
  const ready = () => root.classList.contains('desk-ready');
  // the sheet follows the URL: any #fragment (#sheet, #overnight, #main, ...) = up, none = on the desk;
  // a change mid-flight turns the sheet around
  function sync() {
    if (!ready() || root.classList.contains('desk-in')) return; // the fade-in calls this when it ends
    const want = location.hash ? 1 : 0;
    if (anim ? animTo === want : want === +!root.classList.contains('desk')) return;
    if (want) lift(); else { pushed = false; lower(); }
  }
  addEventListener('hashchange', () => {
    if (downing && location.hash) { history.back(); return; } // Put down: back past the places visited on the sheet
    downing = false;
    sync();
  });
  document.addEventListener('visibilitychange', () => (document.hidden ? sleep() : wake()));
  openBtn.addEventListener('click', open);
  downBtn.addEventListener('click', putDown);
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && ready() && !root.classList.contains('desk') && !anim) putDown(); });

  // narrow window: the plain sheet; wide again: the desk controls come back with the sheet up (Put down)
  let resizeQueued = false;
  addEventListener('resize', () => {
    if (!wide.matches) {
      if (ready()) { root.classList.remove('desk', 'desk-in', 'desk-ready'); sleep(); syncVideo(); anim = null; t = 1; }
      return;
    }
    if (revealed && !ready()) { root.classList.add('desk-ready'); wake(); }
    size(); pose(); render();
    if (!resizeQueued) { resizeQueued = true; requestAnimationFrame(() => { resizeQueued = false; paint(); }); }
  });

  function render(shadows = true) {
    if (!EDIT) renderBg(); // edit mode: the background objects are drawn sharp in the main pass
    renderer.shadowMap.needsUpdate = shadows; // the shadows only change when something on the bench moves
    renderer.render(scene, camera);
  }
  // the loop runs only while something moves: the lift, the hover easing, a running lap, and (unless reduced
  // motion is asked for) the idle camera drift and the monitor. Anything that starts a change calls wake().
  let looping = false, tick = 0, last = 0;
  function wake() {
    if (looping || document.hidden || !ready()) return;
    looping = true;
    renderer.setAnimationLoop(frame);
  }
  function sleep() { looping = false; renderer.setAnimationLoop(null); }
  function frame(now) {
    if (anim) anim(now);
    syncVideo();
    if (!root.classList.contains('desk') && !root.classList.contains('desk-in') && !anim) { sleep(); return; } // sheet up
    const ambient = !reduce.matches;
    const lap = watch(now), easing = pose(), busy = anim || lap || easing || EDIT;
    if (!busy && !ambient) { render(false); sleep(); return; } // settled: one last frame, then the loop sleeps
    if (!busy && now - last < 30) return; // only the drift and the monitor move: about 30 fps is plenty
    last = now;
    if (ambient) {
      if (!useVideo && tick++ % 2 === 0) drawVideo(now); // the canvas road runs at half that
      if (t === 0 && !EDIT) { // idle: the camera breathes
        camera.position.set(camBase.x + Math.sin(now / 3100) * 0.03, camBase.y + Math.sin(now / 2300) * 0.02, camBase.z);
        camera.lookAt(look);
      }
    }
    render(busy);
  }

  // first frame with the sheet painted (web fonts in): desk controls on, then the desk fades in over the
  // plain sheet unless the URL asks for a place on the sheet (#sheet, #overnight, ...)
  function reveal() {
    if (revealed || !wide.matches) return;
    revealed = true;
    root.classList.add('desk-ready');
    wake();
    if (location.hash || late) return; // the sheet starts up
    if (reduce.matches) { root.classList.add('desk'); return; }
    root.classList.add('desk-in');
    setTimeout(() => { if (root.classList.contains('desk-in')) { root.classList.add('desk'); root.classList.remove('desk-in'); sync(); } }, 400); // the CSS fade is .4 s
  }

  size();
  theme();
}
