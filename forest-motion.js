(() => {
  const portal = document.querySelector(".portal");
  if (!portal) return;

  const canvas = portal.querySelector(".forest-canvas");
  const ctx = canvas?.getContext("2d");
  const lanternEl = portal.querySelector(".night-lantern");
  const dayLayer = portal.querySelector(".day-environment");
  const nightLayer = portal.querySelector(".fireflies");
  const welcomeEl = portal.querySelector(".welcome");
  const settingsEl = portal.querySelector(".settings");
  const dockEl = portal.querySelector(".dock");

  const IMAGE_RATIO = 1344 / 756;
  const TURN = 2 * Math.PI;
  const MAX_CLICK_EFFECTS = lowPower ? 4 : 8;
  const MAX_RIPPLES = lowPower ? 3 : 6;
  const MAX_DANDELIONS = lowPower ? 3 : 6;
  const MAX_DROPLETS = lowPower ? 4 : 10;
  const LONG_PRESS_MS = 720;
  const LONG_PRESS_MOVE_LIMIT = 14;
  const LANTERN_HALF = 150;

  const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
  const between = (lo, hi) => lo + (hi - lo) * Math.random();
  const smoothstep = (edge0, edge1, x) => {
    const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Stream water regions in normalized (u, v) image coordinates of forest-home-day-v02 / night-v04.
  const streamEllipses = [
    { cx: .602, cy: .728, rx: .056, ry: .025 },
    { cx: .646, cy: .794, rx: .118, ry: .050 },
    { cx: .542, cy: .822, rx: .068, ry: .028 },
  ];
  const streamShimmerSeeds = [
    { u: .588, v: .728, width: 22, period: 7.4, phase: 0.4 },
    { u: .626, v: .758, width: 28, period: 8.6, phase: 1.9 },
    { u: .662, v: .784, width: 34, period: 6.9, phase: 3.1 },
    { u: .614, v: .804, width: 30, period: 9.4, phase: 4.5 },
    { u: .692, v: .810, width: 25, period: 8.1, phase: 2.6 },
    { u: .556, v: .822, width: 24, period: 10.2, phase: 5.2 },
  ].slice(0, lowPower ? 3 : 6);

  // Cached layout & object-fit: cover mapping (updated on resize / dock toggle, never per frame).
  const layout = {
    w: 1440, h: 900, dpr: 1, drawW: 1600, drawH: 900, offsetX: -80, offsetY: 0,
    portalLeft: 0, portalTop: 0,
    safeRects: { welcome: null, dock: null, settings: null },
  };

  function relativeRect(el) {
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return {
      left: rect.left - layout.portalLeft,
      top: rect.top - layout.portalTop,
      right: rect.right - layout.portalLeft,
      bottom: rect.bottom - layout.portalTop,
    };
  }

  function updateLayout() {
    const portalRect = portal.getBoundingClientRect();
    const w = portal.clientWidth || 1440;
    const h = portal.clientHeight || 900;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const ox = w <= 650 ? .38 : .5;
    const oy = .52;
    const drawW = (w / h > IMAGE_RATIO) ? w : h * IMAGE_RATIO;
    const drawH = (w / h > IMAGE_RATIO) ? w / IMAGE_RATIO : h;

    layout.w = w;
    layout.h = h;
    layout.dpr = dpr;
    layout.drawW = drawW;
    layout.drawH = drawH;
    layout.offsetX = (w - drawW) * ox;
    layout.offsetY = (h - drawH) * oy;
    layout.portalLeft = portalRect.left;
    layout.portalTop = portalRect.top;
    layout.safeRects.welcome = relativeRect(welcomeEl);
    layout.safeRects.dock = relativeRect(dockEl);
    layout.safeRects.settings = relativeRect(settingsEl);

    if (canvas && ctx) {
      const targetW = Math.round(w * dpr);
      const targetH = Math.round(h * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }
    }
  }

  function uvToPx(u, v) {
    return {
      x: layout.offsetX + u * layout.drawW,
      y: layout.offsetY + v * layout.drawH,
    };
  }

  function pxToUv(x, y) {
    return {
      u: (x - layout.offsetX) / layout.drawW,
      v: (y - layout.offsetY) / layout.drawH,
    };
  }

  function isInStream(u, v) {
    for (const e of streamEllipses) {
      const du = (u - e.cx) / e.rx;
      const dv = (v - e.cy) / e.ry;
      if (du * du + dv * dv <= 1) return true;
    }
    return false;
  }

  function classifyZone(x, y) {
    const { u, v } = pxToUv(x, y);
    if (isInStream(u, v)) return "stream";
    if (u >= 0 && u <= .35 && v >= .65 && v <= 1) return "flowers";
    if ((u >= .36 && v <= .60) || (u <= .36 && v <= .32)) return "canopy";
    return "glade";
  }

  function distanceToRect(x, y, rect) {
    if (!rect) return Infinity;
    const dx = Math.max(rect.left - x, 0, x - rect.right);
    const dy = Math.max(rect.top - y, 0, y - rect.bottom);
    return Math.hypot(dx, dy);
  }

  // Hand-painted-feel soft botanical leaf silhouettes and muted watercolor greens.
  const leafShapes = [
    {
      blade: "M4 21 C5 12, 11 5, 20 3 C19 12, 14 19, 4 21 Z",
      vein: "M5.5 19.5 C10 14.5, 14 10, 18.5 5",
    },
    {
      blade: "M3 19 C7 10, 13 5, 21 6 C18 14, 12 20, 3 19 Z",
      vein: "M4.8 18 C10 14, 14.5 10.5, 19.2 7.5",
    },
  ];
  const leafPalettes = [
    ["#b7c27c", "#8ea76c"],
    ["#9eb471", "#76915c"],
    ["#c4cb8b", "#92aa6f"],
  ];

  let gradientId = 0;
  function createLeafElement(size) {
    const shape = leafShapes[Math.floor(Math.random() * leafShapes.length)];
    const [light, deep] = leafPalettes[Math.floor(Math.random() * leafPalettes.length)];
    const id = `leaf-grad-${++gradientId}`;
    const el = document.createElement("span");
    el.className = "forest-leaf";
    el.style.setProperty("--leaf-size", `${size.toFixed(1)}px`);
    el.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">
      <defs>
        <linearGradient id="${id}" x1="0%" y1="100%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="${deep}" stop-opacity=".76"/>
          <stop offset="58%" stop-color="${light}" stop-opacity=".68"/>
          <stop offset="100%" stop-color="${light}" stop-opacity=".38"/>
        </linearGradient>
      </defs>
      <path d="${shape.blade}" fill="url(#${id})"/>
      <path d="${shape.vein}" fill="none" stroke="${deep}" stroke-opacity=".34" stroke-width=".7" stroke-linecap="round"/>
    </svg>`;
    return el;
  }

  function createFireflyElement(size) {
    const el = document.createElement("i");
    el.className = "forest-firefly";
    el.style.setProperty("--size", `${size.toFixed(1)}px`);
    return el;
  }

  // Localized pointer breeze + global long-press woodland gust.
  const wind = {
    px: -999, py: -999, vx: 0, vy: 0, energy: 0,
    gx: 0, gy: 0, lastMoveTime: 0, lastHoverRippleTime: 0, lastRippleX: -999, lastRippleY: -999,
  };

  function sampleWindAt(x, y) {
    let wx = wind.gx;
    let wy = wind.gy;
    if (wind.energy > .01) {
      const dist = Math.hypot(x - wind.px, y - wind.py);
      if (dist < 200) {
        const falloff = (1 - dist / 200) ** 2 * wind.energy;
        wx += wind.vx * .20 * falloff;
        wy += wind.vy * .11 * falloff;
      }
    }
    return { wx, wy };
  }

  // Nighttime ultra-subtle firefly lantern cursor aura.
  const lantern = {
    active: false, targetX: 720, targetY: 450, x: 720, y: 450,
    opacity: 0, swell: 0,
  };

  updateLayout();

  // Daytime: 2-3 unhurried watercolor leaves drifting diagonally down from the upper canopy.
  const ambientLeafCount = lowPower ? 1 : 3;
  const ambientLeaves = Array.from({ length: ambientLeafCount }, (_, index) => {
    const el = createLeafElement(between(15, 22));
    dayLayer.append(el);
    const leaf = { el };
    resetAmbientLeaf(leaf, (index + Math.random() * .6) / ambientLeafCount);
    return leaf;
  });

  function resetAmbientLeaf(leaf, initialProgress = 0) {
    const width = layout.w;
    const height = layout.h;
    leaf.startX = width * between(.16, .78);
    leaf.startY = -28 - height * between(0, .06);
    leaf.driftX = width * between(.1, .22) * (Math.random() < .75 ? 1 : -1);
    leaf.fallY = height * between(.76, .96);
    leaf.swayAmp = between(18, 36);
    leaf.swayCycles = between(2.2, 3.6);
    leaf.phase = Math.random() * TURN;
    leaf.baseRot = between(-30, 30);
    leaf.rotAmp = between(22, 38);
    leaf.duration = between(20, 30);
    leaf.age = initialProgress * leaf.duration;
    leaf.maxOpacity = between(.36, .52);
    leaf.windOffX = 0;
    leaf.windOffY = 0;
    leaf.windVelX = 0;
    leaf.windVelY = 0;
    leaf.windRot = 0;
  }

  // Daytime: delicate warm-gold dust motes floating along the upper-left sunbeam shaft.
  const dustCount = lowPower ? 4 : 8;
  const dustMotes = Array.from({ length: dustCount }, () => {
    const mote = {};
    resetDustMote(mote, true);
    return mote;
  });

  function resetDustMote(mote, randomAge = false) {
    // Anchor along the diagonal sunlit corridor (top-left toward center clearing).
    const t = Math.random();
    const spread = between(-.13, .13);
    const u = clamp(.15 + t * .40 + spread, .06, .62);
    const v = clamp(.12 + t * .52 - spread * .55, .08, .72);
    const pos = uvToPx(u, v);
    mote.x = pos.x;
    mote.y = pos.y;
    mote.vx = between(2.2, 5.8);
    mote.vy = between(1.2, 4.0);
    mote.windVx = 0;
    mote.windVy = 0;
    mote.radius = between(1.1, 2.2);
    mote.phase = Math.random() * TURN;
    mote.twinkleSpeed = between(.42, .85);
    mote.maxAlpha = between(.20, .42);
    mote.duration = between(14, 24);
    mote.age = randomAge ? Math.random() * mote.duration : 0;
  }

  // Nighttime: autonomous wandering fireflies with layered depth and natural luminous breathing.
  const fireflyZones = [
    { u: [.50, .74], v: [.66, .82], size: [7.5, 10.5], peak: [.72, .94], speed: [13, 21] },
    { u: [.68, .90], v: [.52, .78], size: [7.0, 9.8], peak: [.66, .88], speed: [14, 22] },
    { u: [.12, .40], v: [.66, .84], size: [6.8, 9.2], peak: [.60, .82], speed: [12, 19] },
    { u: [.56, .78], v: [.58, .76], size: [6.0, 8.2], peak: [.64, .86], speed: [11, 18] },
    { u: [.62, .88], v: [.28, .54], size: [5.2, 7.2], peak: [.52, .74], speed: [10, 17] },
    { u: [.40, .64], v: [.34, .60], size: [4.8, 6.8], peak: [.48, .70], speed: [9, 15] },
    { u: [.44, .66], v: [.70, .86], size: [6.8, 9.5], peak: [.66, .88], speed: [12, 20] },
    { u: [.24, .48], v: [.58, .78], size: [5.5, 7.6], peak: [.54, .76], speed: [11, 18] },
    { u: [.48, .74], v: [.42, .64], size: [4.6, 6.4], peak: [.46, .68], speed: [9, 15] },
  ];
  const ambientFireflyCount = lowPower ? 4 : fireflyZones.length;
  const ambientFireflies = fireflyZones.slice(0, ambientFireflyCount).map((zone, index) => {
    const el = createFireflyElement(between(zone.size[0], zone.size[1]));
    nightLayer.append(el);
    const startPos = uvToPx(between(zone.u[0], zone.u[1]), between(zone.v[0], zone.v[1]));
    const startsLit = index % 3 !== 2;
    const glowDuration = between(3.4, 6.0);
    const darkDuration = between(1.4, 3.4);
    const firefly = {
      el,
      zone,
      x: startPos.x,
      y: startPos.y,
      heading: Math.random() * TURN,
      speed: between(zone.speed[0], zone.speed[1]),
      turnFreq: between(.35, .72),
      turnPhase: Math.random() * TURN,
      bobPhase: Math.random() * TURN,
      windVx: 0,
      windVy: 0,
      peak: between(zone.peak[0], zone.peak[1]),
      breaths: Math.random() < .5 ? 2 : 3,
      glowDuration,
      darkDuration,
      phase: startsLit ? "glow" : "dark",
      age: startsLit ? between(.12, .78) * glowDuration : between(.15, .85) * darkDuration,
    };
    el.style.transform = `translate3d(${firefly.x.toFixed(1)}px, ${firefly.y.toFixed(1)}px, 0)`;
    return firefly;
  });

  // Interactive pools: DOM leaves/fireflies + Canvas watercolor ripples, water sparkles & dandelion fluff.
  const clickEffects = [];
  const ripples = [];
  const droplets = [];
  const dandelions = [];

  function pruneClickEffects() {
    while (clickEffects.length > MAX_CLICK_EFFECTS) {
      clickEffects.shift().el.remove();
    }
  }

  function spawnClickLeaves(x, y, countOverride, spreadX = 10) {
    const count = countOverride ?? (lowPower ? 1 : (Math.random() < .35 ? 1 : 2));
    const baseDir = Math.random() < .5 ? -1 : 1;
    for (let i = 0; i < count; i++) {
      const el = createLeafElement(between(14, 20));
      dayLayer.append(el);
      const direction = i % 2 === 0 ? baseDir : -baseDir;
      clickEffects.push({
        type: "leaf",
        el,
        x: x + between(-spreadX, spreadX),
        y: y + between(-8, 8),
        vx: direction * between(10, 24),
        liftY: between(8, 18),
        fallY: between(58, 106),
        swayAmp: between(8, 18),
        phase: Math.random() * TURN,
        baseRot: between(-28, 28),
        rotAmp: between(18, 30),
        maxOpacity: between(.42, .58),
        duration: between(4.2, 5.6),
        age: -i * .22,
        windOffX: 0,
        windOffY: 0,
        windVelX: 0,
        windVelY: 0,
        windRot: 0,
      });
    }
    pruneClickEffects();
  }

  function spawnClickFireflies(x, y, countOverride, spread = 14) {
    const count = countOverride ?? (lowPower ? 1 : 2);
    for (let i = 0; i < count; i++) {
      const el = createFireflyElement(between(5.5, 8));
      nightLayer.append(el);
      clickEffects.push({
        type: "firefly",
        el,
        x: x + between(-spread, spread),
        y: y + between(-spread * .7, spread * .7),
        driftX: between(-26, 26),
        riseY: between(38, 72),
        swayAmp: between(6, 14),
        phase: Math.random() * TURN,
        peak: between(.66, .9),
        duration: between(2.7, 3.8),
        age: -i * .16,
      });
    }
    pruneClickEffects();
  }

  function spawnRipple(x, y, strong = false) {
    const rings = strong ? 2 : 1;
    for (let i = 0; i < rings; i++) {
      ripples.push({
        x, y,
        age: -i * .34,
        duration: strong ? between(2.3, 2.9) : between(1.9, 2.3),
        maxRadius: strong ? between(36, 52) - i * 8 : between(20, 30),
        alpha: strong ? .42 - i * .10 : .26,
        aspect: between(.31, .36),
      });
    }
    while (ripples.length > MAX_RIPPLES) ripples.shift();

    if (strong) {
      const count = lowPower ? 1 : 2;
      for (let i = 0; i < count; i++) {
        droplets.push({
          x: x + between(-12, 12),
          y: y + between(-4, 4),
          driftX: between(-7, 7),
          riseY: between(12, 22),
          radius: between(1.1, 1.9),
          age: -i * .12,
          duration: between(1.5, 2.2),
        });
      }
      while (droplets.length > MAX_DROPLETS) droplets.shift();
    }
  }

  function spawnDandelions(x, y, countOverride) {
    const count = countOverride ?? (lowPower ? 1 : 2);
    for (let i = 0; i < count; i++) {
      dandelions.push({
        x: x + between(-16, 16),
        y: y + between(-8, 8),
        vx: between(5, 13),
        vy: -between(10, 18),
        windVx: 0,
        windVy: 0,
        swayAmp: between(4, 10),
        phase: Math.random() * TURN,
        scale: between(.82, 1.12),
        tilt: between(-.22, .22),
        age: -i * .24,
        duration: between(5.6, 7.4),
      });
    }
    while (dandelions.length > MAX_DANDELIONS) dandelions.shift();
  }

  function triggerWoodlandBreeze(x, y) {
    const dir = x > layout.w * .68 ? -1 : 1;
    wind.gx = clamp(wind.gx + dir * 85, -120, 120);
    wind.gy = clamp(wind.gy + 8, -28, 28);

    const poolPos = uvToPx(.642, .792);
    spawnRipple(poolPos.x, poolPos.y, true);

    if (document.documentElement.dataset.theme === "night") {
      const count = lowPower ? 2 : 3;
      for (let i = 0; i < count; i++) {
        const pt = uvToPx(between(.24, .78), between(.44, .78));
        spawnClickFireflies(pt.x, pt.y, 1, 8);
      }
      lantern.swell = .65;
    } else {
      const leafCount = lowPower ? 1 : 3;
      for (let i = 0; i < leafCount; i++) {
        const pt = uvToPx(between(.22, .82), between(.06, .34));
        spawnClickLeaves(pt.x, pt.y, 1, 14);
      }
      const flowerPos = uvToPx(between(.09, .24), between(.74, .88));
      spawnDandelions(flowerPos.x, flowerPos.y, 1);
    }
  }

  function clearInteractiveEffects() {
    while (clickEffects.length) clickEffects.pop().el.remove();
    ripples.length = 0;
    droplets.length = 0;
    dandelions.length = 0;
    wind.vx = wind.vy = wind.gx = wind.gy = wind.energy = 0;
    lantern.opacity = 0;
    lantern.swell = 0;
    if (lanternEl) lanternEl.style.opacity = "0";
    if (ctx && canvas) ctx.clearRect(0, 0, canvas.width, canvas.height);
  }

  function drawDandelionSeed(c, seed, alpha, isNight) {
    const stroke = isNight ? `rgba(240, 244, 224, ${(alpha * .68).toFixed(3)})` : `rgba(255, 255, 248, ${(alpha * .88).toFixed(3)})`;
    const shadow = isNight ? `rgba(14, 34, 28, ${(alpha * .18).toFixed(3)})` : `rgba(68, 100, 72, ${(alpha * .20).toFixed(3)})`;
    const core = isNight ? `rgba(228, 222, 174, ${(alpha * .74).toFixed(3)})` : `rgba(74, 104, 72, ${(alpha * .72).toFixed(3)})`;
    c.save();
    c.translate(seed.x, seed.y);
    c.rotate(seed.tilt);
    c.scale(seed.scale, seed.scale);

    // Subtle soft halo behind the feathery crown.
    const halo = c.createRadialGradient(0, -1, 0, 0, -1, 8.5);
    halo.addColorStop(0, isNight ? `rgba(248, 244, 214, ${(alpha * .22).toFixed(3)})` : `rgba(255, 255, 248, ${(alpha * .34).toFixed(3)})`);
    halo.addColorStop(1, "rgba(255, 255, 248, 0)");
    c.fillStyle = halo;
    c.beginPath();
    c.arc(0, -1, 8.5, 0, TURN);
    c.fill();

    // Soft botanical shadow pass for daylight contrast, then crisp silk pass.
    const drawFilaments = (color, width, offsetY) => {
      c.strokeStyle = color;
      c.lineWidth = width;
      c.beginPath();
      c.moveTo(0, offsetY);
      c.quadraticCurveTo(1.4, 5.2 + offsetY, 0.2, 10 + offsetY);
      for (let i = -3; i <= 3; i++) {
        const angle = -Math.PI / 2 + i * .34;
        const len = 6.2 - Math.abs(i) * .42;
        c.moveTo(0, offsetY);
        c.lineTo(Math.cos(angle) * len, Math.sin(angle) * len + offsetY);
      }
      c.stroke();
    };
    drawFilaments(shadow, 1.15, .5);
    drawFilaments(stroke, .7, 0);

    // Seed achene dot.
    c.beginPath();
    c.ellipse(.2, 10.9, 1.1, 1.9, .15, 0, TURN);
    c.fillStyle = core;
    c.fill();
    c.restore();
  }

  function stepLeafWind(leaf, baseX, baseY, dt, velDamp, gain) {
    const { wx, wy } = sampleWindAt(baseX + leaf.windOffX, baseY + leaf.windOffY);
    leaf.windVelX = leaf.windVelX * velDamp + wx * dt * gain;
    leaf.windVelY = leaf.windVelY * velDamp + wy * dt * (gain * .5);
    leaf.windOffX += leaf.windVelX * dt;
    leaf.windOffY += leaf.windVelY * dt;
    leaf.windRot += (clamp(leaf.windVelX * .16, -20, 20) - leaf.windRot) * (1 - Math.exp(-dt * 4.5));
    return { x: baseX + leaf.windOffX, y: baseY + leaf.windOffY };
  }

  let dayBlend = document.documentElement.dataset.theme === "night" ? 0 : 1;
  let ambienceFrame;
  let lastTick;

  function animateAmbience(now) {
    ambienceFrame = requestAnimationFrame(animateAmbience);
    const delta = now - (lastTick ?? now);
    lastTick = now;
    const dt = Math.min(delta, 100) / 1000;
    const isNight = document.documentElement.dataset.theme === "night";

    // Smoothly blend canvas daytime elements during day/night transitions.
    const targetDay = isNight ? 0 : 1;
    dayBlend += (targetDay - dayBlend) * (1 - Math.exp(-dt * 5));

    // Decay pointer breeze & woodland gust smoothly.
    const localDecay = Math.exp(-dt * 3.8);
    wind.energy *= localDecay;
    wind.vx *= localDecay;
    wind.vy *= localDecay;
    const gustDecay = Math.exp(-dt * 1.15);
    wind.gx *= gustDecay;
    wind.gy *= gustDecay;
    if (Math.abs(wind.gx) < .2) wind.gx = 0;
    if (Math.abs(wind.gy) < .2) wind.gy = 0;

    // 1. Update DOM leaves (day) or ambient fireflies (night).
    if (!isNight) {
      const velDamp = Math.exp(-dt * 2.5);
      for (const leaf of ambientLeaves) {
        leaf.age += dt;
        if (leaf.age >= leaf.duration) resetAmbientLeaf(leaf, 0);
        const p = leaf.age / leaf.duration;
        const swayAngle = p * leaf.swayCycles * TURN + leaf.phase;
        const baseX = leaf.startX + leaf.driftX * p + Math.sin(swayAngle) * leaf.swayAmp;
        const baseY = leaf.startY + leaf.fallY * p;
        const { x, y } = stepLeafWind(leaf, baseX, baseY, dt, velDamp, 1.85);
        const rot = leaf.baseRot + Math.cos(swayAngle) * leaf.rotAmp + leaf.windRot;
        const tilt = .76 + .24 * Math.sin(swayAngle * 1.15 + leaf.windRot * .04);
        const fadeIn = Math.min(1, p / .14);
        const fadeOut = Math.min(1, (1 - p) / .24);
        leaf.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scaleY(${tilt.toFixed(2)})`;
        leaf.el.style.opacity = (leaf.maxOpacity * fadeIn * fadeOut).toFixed(3);
      }
    } else {
      const secNow = now * .001;
      const ffWindDamp = Math.exp(-dt * 2.8);
      for (const f of ambientFireflies) {
        f.age += dt;
        // Organic curved wandering flight (continues gently even during brief dim rests).
        const wanderTurn = Math.sin(secNow * f.turnFreq + f.turnPhase) * .75
          + Math.cos(secNow * f.turnFreq * .43 + f.turnPhase * 1.7) * .45;
        f.heading += wanderTurn * dt;

        // Soft steering pull back when drifting outside the firefly's forest habitat.
        const uv = pxToUv(f.x, f.y);
        if (uv.u < f.zone.u[0] || uv.u > f.zone.u[1] || uv.v < f.zone.v[0] || uv.v > f.zone.v[1]) {
          const home = uvToPx((f.zone.u[0] + f.zone.u[1]) * .5, (f.zone.v[0] + f.zone.v[1]) * .5);
          const desired = Math.atan2(home.y - f.y, home.x - f.x);
          let diff = desired - f.heading;
          while (diff > Math.PI) diff -= TURN;
          while (diff < -Math.PI) diff += TURN;
          f.heading += diff * Math.min(1, dt * 1.5);
        }

        const speedScale = f.phase === "glow" ? 1 : .45;
        const { wx, wy } = sampleWindAt(f.x, f.y);
        f.windVx = f.windVx * ffWindDamp + wx * dt * 1.4;
        f.windVy = f.windVy * ffWindDamp + wy * dt * 1.1;
        f.x += (Math.cos(f.heading) * f.speed * speedScale + f.windVx) * dt;
        f.y += (Math.sin(f.heading) * f.speed * .72 * speedScale + Math.sin(secNow * 1.25 + f.bobPhase) * 4.5 + f.windVy) * dt;

        if (f.phase === "glow") {
          if (f.age >= f.glowDuration) {
            f.phase = "dark";
            f.age = 0;
            f.darkDuration = between(1.4, 3.4);
            f.el.style.opacity = "0";
          } else {
            const u = f.age / f.glowDuration;
            const env = Math.pow(Math.sin(Math.PI * u), 1.15);
            const shimmer = .72 + .28 * Math.sin(u * Math.PI * f.breaths);
            const pulse = env * shimmer;
            const dWelcome = distanceToRect(f.x, f.y, layout.safeRects.welcome);
            const textDim = .22 + .78 * smoothstep(20, 110, dWelcome);
            const scale = .80 + .34 * pulse;
            f.el.style.transform = `translate3d(${f.x.toFixed(1)}px, ${f.y.toFixed(1)}px, 0) scale(${scale.toFixed(2)})`;
            f.el.style.opacity = (f.peak * pulse * textDim).toFixed(3);
          }
        } else if (f.age >= f.darkDuration) {
          f.phase = "glow";
          f.age = 0;
          f.glowDuration = between(3.4, 6.0);
          f.breaths = Math.random() < .5 ? 2 : 3;
          f.peak = between(f.zone.peak[0], f.zone.peak[1]);
        }
      }
    }

    // 2. Update interactive DOM leaves & fireflies.
    const clickVelDamp = Math.exp(-dt * 2.6);
    for (let i = clickEffects.length - 1; i >= 0; i--) {
      const item = clickEffects[i];
      item.age += dt;
      if (item.age < 0) continue;
      if (item.age >= item.duration) {
        item.el.remove();
        clickEffects.splice(i, 1);
        continue;
      }
      const p = item.age / item.duration;
      if (item.type === "leaf") {
        const sway = p * 2.1 * TURN + item.phase;
        const baseX = item.x + item.vx * Math.pow(p, .82) + Math.sin(sway) * item.swayAmp;
        const baseY = item.y - item.liftY * Math.sin(Math.min(1, p * 2.4) * Math.PI) + item.fallY * Math.pow(p, 1.35);
        const { x, y } = stepLeafWind(item, baseX, baseY, dt, clickVelDamp, 2.0);
        const rot = item.baseRot + Math.cos(sway) * item.rotAmp + item.windRot;
        const tilt = .74 + .26 * Math.sin(sway * 1.2);
        const fade = Math.min(1, p / .12) * Math.min(1, (1 - p) / .38);
        item.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(1)}deg) scaleY(${tilt.toFixed(2)})`;
        item.el.style.opacity = (item.maxOpacity * fade).toFixed(3);
      } else {
        const ease = 1 - Math.pow(1 - p, 2);
        const x = item.x + item.driftX * ease + Math.sin(p * TURN * 1.2 + item.phase) * item.swayAmp;
        const y = item.y - item.riseY * ease;
        const glow = Math.pow(Math.sin(Math.PI * p), 1.15) * (.76 + .24 * Math.sin(p * TURN * 1.5));
        const scale = .8 + .3 * glow;
        item.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) scale(${scale.toFixed(2)})`;
        item.el.style.opacity = (item.peak * glow).toFixed(3);
      }
    }

    // 3. Update nighttime ultra-subtle firefly lantern cursor glow (fades out early near welcome text & Dock).
    if (lanternEl) {
      lantern.swell *= Math.exp(-dt * 1.8);
      let targetOpacity = 0;
      if (isNight && lantern.active) {
        const dWelcome = distanceToRect(lantern.targetX, lantern.targetY, layout.safeRects.welcome);
        const dDock = distanceToRect(lantern.targetX, lantern.targetY, layout.safeRects.dock);
        const dSettings = distanceToRect(lantern.targetX, lantern.targetY, layout.safeRects.settings);
        const safeFactor = Math.min(
          smoothstep(60, 200, dWelcome),
          smoothstep(42, 160, dDock),
          smoothstep(32, 130, dSettings),
        );
        const breath = .92 + .08 * Math.sin(now * .0016);
        const baseMax = lowPower ? .45 : .62;
        targetOpacity = clamp(baseMax * safeFactor * breath + lantern.swell * .12 * safeFactor, 0, .75);
      }
      const follow = 1 - Math.exp(-dt * 4.2);
      lantern.x += (lantern.targetX - lantern.x) * follow;
      lantern.y += (lantern.targetY - lantern.y) * follow;
      lantern.opacity += (targetOpacity - lantern.opacity) * (1 - Math.exp(-dt * 5.2));
      if (lantern.opacity < .004 && targetOpacity === 0) lantern.opacity = 0;

      lanternEl.style.transform = `translate3d(${(lantern.x - LANTERN_HALF).toFixed(1)}px, ${(lantern.y - LANTERN_HALF).toFixed(1)}px, 0)`;
      lanternEl.style.opacity = lantern.opacity.toFixed(3);
    }

    // 4. Render Canvas scene layer (sunbeam golden dust, stream shimmer, watercolor ripples, dandelion fluff).
    if (!ctx || !canvas) return;
    ctx.setTransform(layout.dpr, 0, 0, layout.dpr, 0, 0);
    ctx.clearRect(0, 0, layout.w, layout.h);

    // 4a. Ambient stream shimmer breathing (Day & Night).
    const sec = now * .001;
    for (const s of streamShimmerSeeds) {
      const pos = uvToPx(s.u, s.v);
      const pulse = .5 + .5 * Math.sin((sec / s.period) * TURN + s.phase);
      const w = s.width * (.85 + .25 * pulse) * (layout.drawW / 1440);
      const h = w * .2;
      ctx.save();
      ctx.translate(pos.x, pos.y);
      ctx.scale(1, h / w);
      const grad = ctx.createRadialGradient(0, 0, 0, 0, 0, w);
      if (isNight) {
        const a = .04 + .11 * pulse;
        grad.addColorStop(0, `rgba(244, 224, 152, ${(a * .82).toFixed(3)})`);
        grad.addColorStop(.5, `rgba(192, 228, 214, ${(a * .42).toFixed(3)})`);
        grad.addColorStop(1, "rgba(192, 228, 214, 0)");
      } else {
        const a = .05 + .14 * pulse;
        grad.addColorStop(0, `rgba(255, 252, 234, ${a.toFixed(3)})`);
        grad.addColorStop(.55, `rgba(242, 250, 236, ${(a * .40).toFixed(3)})`);
        grad.addColorStop(1, "rgba(242, 250, 236, 0)");
      }
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, w, 0, TURN);
      ctx.fill();
      ctx.restore();
    }

    // 4b. Daytime warm-gold sunbeam dust motes (with subtle mouse wind swirl).
    if (dayBlend > .01) {
      const dustDamp = Math.exp(-dt * 2.4);
      for (const m of dustMotes) {
        m.age += dt;
        if (m.age >= m.duration || m.x > layout.w + 20 || m.y > layout.h + 20) {
          resetDustMote(m, false);
        }
        const { wx, wy } = sampleWindAt(m.x, m.y);
        m.windVx = m.windVx * dustDamp + wx * dt * 1.6;
        m.windVy = m.windVy * dustDamp + wy * dt * 1.1;
        m.x += (m.vx + m.windVx) * dt;
        m.y += (m.vy + m.windVy + Math.sin(m.age * .65 + m.phase) * 2.2) * dt;

        const p = m.age / m.duration;
        const env = Math.min(1, p / .22) * Math.min(1, (1 - p) / .28);
        const twinkle = .74 + .26 * Math.sin(m.age * m.twinkleSpeed * TURN + m.phase);
        const dWelcome = distanceToRect(m.x, m.y, layout.safeRects.welcome);
        const textDim = .25 + .75 * smoothstep(20, 110, dWelcome);
        const alpha = m.maxAlpha * env * twinkle * dayBlend * textDim;
        if (alpha <= .005) continue;

        const r = m.radius * 3.2;
        const g = ctx.createRadialGradient(m.x, m.y, 0, m.x, m.y, r);
        g.addColorStop(0, `rgba(255, 252, 226, ${alpha.toFixed(3)})`);
        g.addColorStop(.38, `rgba(250, 234, 174, ${(alpha * .50).toFixed(3)})`);
        g.addColorStop(1, "rgba(250, 232, 162, 0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(m.x, m.y, r, 0, TURN);
        ctx.fill();
      }
    }

    // 4c. Perspective watercolor stream ripples.
    for (let i = ripples.length - 1; i >= 0; i--) {
      const r = ripples[i];
      r.age += dt;
      if (r.age < 0) continue;
      if (r.age >= r.duration) {
        ripples.splice(i, 1);
        continue;
      }
      const p = r.age / r.duration;
      const ease = 1 - Math.pow(1 - p, 2.3);
      const radius = 5 + r.maxRadius * ease;
      const alpha = r.alpha * Math.min(1, p / .14) * Math.pow(1 - p, 1.35);
      if (alpha <= .004) continue;

      ctx.save();
      ctx.translate(r.x, r.y);
      ctx.scale(1, r.aspect);

      // Soft watercolor halo band.
      ctx.beginPath();
      ctx.arc(0, 0, radius, 0, TURN);
      ctx.strokeStyle = isNight
        ? `rgba(194, 232, 216, ${(alpha * .38).toFixed(3)})`
        : `rgba(255, 255, 246, ${(alpha * .60).toFixed(3)})`;
      ctx.lineWidth = 2.8 * (1 - p * .45);
      ctx.stroke();

      // Delicate crisp inner water rim.
      ctx.beginPath();
      ctx.arc(0, 0, Math.max(1, radius - 1.1), 0, TURN);
      ctx.strokeStyle = isNight
        ? `rgba(246, 224, 146, ${(alpha * .40).toFixed(3)})`
        : `rgba(90, 136, 114, ${(alpha * .42).toFixed(3)})`;
      ctx.lineWidth = .9;
      ctx.stroke();
      ctx.restore();
    }

    // 4d. Tiny rising water mist / specular droplets off clicked stream.
    for (let i = droplets.length - 1; i >= 0; i--) {
      const d = droplets[i];
      d.age += dt;
      if (d.age < 0) continue;
      if (d.age >= d.duration) {
        droplets.splice(i, 1);
        continue;
      }
      const p = d.age / d.duration;
      const ease = 1 - Math.pow(1 - p, 2);
      const x = d.x + d.driftX * ease;
      const y = d.y - d.riseY * ease;
      const alpha = .38 * Math.sin(Math.PI * p);
      ctx.fillStyle = isNight
        ? `rgba(246, 228, 156, ${alpha.toFixed(3)})`
        : `rgba(255, 254, 242, ${alpha.toFixed(3)})`;
      ctx.beginPath();
      ctx.arc(x, y, d.radius, 0, TURN);
      ctx.fill();
    }

    // 4e. Dandelion fluff seeds from bottom-left wildflowers (carried by breeze).
    const seedDamp = Math.exp(-dt * 2.2);
    for (let i = dandelions.length - 1; i >= 0; i--) {
      const seed = dandelions[i];
      seed.age += dt;
      if (seed.age < 0) continue;
      if (seed.age >= seed.duration) {
        dandelions.splice(i, 1);
        continue;
      }
      const { wx, wy } = sampleWindAt(seed.x, seed.y);
      seed.windVx = seed.windVx * seedDamp + wx * dt * 2.5;
      seed.windVy = seed.windVy * seedDamp + wy * dt * 1.4;
      const sway = Math.sin(seed.age * 1.8 + seed.phase) * seed.swayAmp;
      seed.x += (seed.vx + seed.windVx + sway) * dt;
      seed.y += (seed.vy + seed.windVy) * dt;
      seed.tilt = clamp((seed.vx + seed.windVx) * .006 + Math.cos(seed.age * 1.6 + seed.phase) * .16, -.55, .55);

      const p = seed.age / seed.duration;
      const alpha = Math.min(1, p / .18) * Math.min(1, (1 - p) / .38) * .72;
      if (alpha > .008) drawDandelionSeed(ctx, seed, alpha, isNight);
    }
  }

  function syncVisibility() {
    cancelAnimationFrame(ambienceFrame);
    lastTick = undefined;
    if (!document.hidden && !reducedMotion.matches) ambienceFrame = requestAnimationFrame(animateAmbience);
  }

  function clearEntry() {
    delete document.documentElement.dataset.pageEnter;
  }

  // Pointer wind, stream hover ripple, night lantern tracking & long-press woodland breeze.
  let longPressTimer;
  let longPressOrigin = null;
  let suppressNextClick = false;
  let suppressClickTimer;

  function cancelLongPress() {
    clearTimeout(longPressTimer);
    longPressTimer = undefined;
    longPressOrigin = null;
  }

  portal.addEventListener("pointermove", (event) => {
    if (reducedMotion.matches) return;
    const x = event.clientX - layout.portalLeft;
    const y = event.clientY - layout.portalTop;

    if (longPressOrigin && Math.hypot(x - longPressOrigin.x, y - longPressOrigin.y) > LONG_PRESS_MOVE_LIMIT) {
      cancelLongPress();
    }

    if (event.pointerType === "mouse" || event.pointerType === "pen") {
      lantern.active = true;
      lantern.targetX = x;
      lantern.targetY = y;

      const now = performance.now();
      const dtMove = Math.max(8, now - (wind.lastMoveTime || now - 16)) / 1000;
      if (wind.lastMoveTime) {
        const ivx = clamp((x - wind.px) / dtMove, -320, 320);
        const ivy = clamp((y - wind.py) / dtMove, -220, 220);
        wind.vx = wind.vx * .65 + ivx * .35;
        wind.vy = wind.vy * .65 + ivy * .35;
        wind.energy = 1;
      }
      wind.px = x;
      wind.py = y;
      wind.lastMoveTime = now;

      // Quiet water ripple when gliding across the stream.
      const { u, v } = pxToUv(x, y);
      if (isInStream(u, v) && now - wind.lastHoverRippleTime > 460 &&
          Math.hypot(x - wind.lastRippleX, y - wind.lastRippleY) > 44) {
        wind.lastHoverRippleTime = now;
        wind.lastRippleX = x;
        wind.lastRippleY = y;
        spawnRipple(x, y, false);
      }
    }
  }, { passive: true });

  portal.addEventListener("pointerleave", () => {
    lantern.active = false;
    wind.lastMoveTime = 0;
    cancelLongPress();
  });

  portal.addEventListener("pointerdown", (event) => {
    if (event.target !== portal || reducedMotion.matches || (event.pointerType === "mouse" && event.button !== 0)) return;
    const x = event.clientX - layout.portalLeft;
    const y = event.clientY - layout.portalTop;
    cancelLongPress();
    longPressOrigin = { x, y };
    longPressTimer = setTimeout(() => {
      longPressTimer = undefined;
      longPressOrigin = null;
      suppressNextClick = true;
      clearTimeout(suppressClickTimer);
      suppressClickTimer = setTimeout(() => { suppressNextClick = false; }, 500);
      triggerWoodlandBreeze(x, y);
    }, LONG_PRESS_MS);
  }, { passive: true });

  window.addEventListener("pointerup", cancelLongPress, { passive: true });
  window.addEventListener("pointercancel", cancelLongPress, { passive: true });
  window.addEventListener("blur", () => {
    lantern.active = false;
    cancelLongPress();
  });

  portal.addEventListener("click", (event) => {
    if (suppressNextClick) {
      suppressNextClick = false;
      return;
    }
    if (event.target !== portal || event.detail === 0 || reducedMotion.matches) return;
    const x = event.clientX - layout.portalLeft;
    const y = event.clientY - layout.portalTop;
    const zone = classifyZone(x, y);
    const isNight = document.documentElement.dataset.theme === "night";

    if (zone === "stream") {
      spawnRipple(x, y, true);
    } else if (zone === "flowers") {
      spawnDandelions(x, y);
    } else if (zone === "canopy") {
      if (isNight) {
        spawnClickFireflies(x, y, lowPower ? 1 : 2, 16);
      } else {
        spawnClickLeaves(x, y, lowPower ? 1 : 2, 20);
      }
    } else if (isNight) {
      spawnClickFireflies(x, y);
    } else {
      spawnClickLeaves(x, y);
    }
  });

  window.addEventListener("resize", updateLayout, { passive: true });
  if ("ResizeObserver" in window) {
    const observer = new ResizeObserver(updateLayout);
    observer.observe(portal);
    if (dockEl) observer.observe(dockEl);
  }

  document.addEventListener("visibilitychange", () => {
    cancelLongPress();
    syncVisibility();
  });
  reducedMotion.addEventListener("change", () => {
    cancelLongPress();
    clearInteractiveEffects();
    clearEntry();
    syncVisibility();
  });
  welcomeEl?.addEventListener("animationend", clearEntry, { once: true });
  if (reducedMotion.matches) clearEntry();
  syncVisibility();
})();
