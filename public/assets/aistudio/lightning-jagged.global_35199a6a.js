var LightningJagged = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // <stdin>
  var stdin_exports = {};
  __export(stdin_exports, {
    LightningBoltSystem: () => LightningBoltSystem,
    createLightningBolt: () => createLightningBolt,
    drawLightningBolt: () => drawLightningBolt
  });

  // lightning-jagged.ts
  var LIGHTNING_BOLT_THICKNESS_SCALE = 0.6;
  var GLOW_PASSES = [
    [5.6, 0.06],
    [3.9, 0.09],
    [2.5, 0.17]
  ];
  var BLUR_CIRCLE_CACHE = /* @__PURE__ */ new Map();
  var HALO_DOT_CACHE = /* @__PURE__ */ new Map();
  function clamp(v, min, max) {
    return v < min ? min : v > max ? max : v;
  }
  function createOffscreen(width, height) {
    if (typeof document === "undefined") return null;
    const c = document.createElement("canvas");
    c.width = width;
    c.height = height;
    return c;
  }
  function colorWithAlpha(color, alpha) {
    const aNum = Math.max(0, Math.min(1, Number.isFinite(alpha) ? alpha : 1));
    const a = aNum.toFixed(3);
    if (typeof color !== "string") return `rgba(255, 255, 255, ${a})`;
    const c = color.trim();
    if (c.startsWith("#")) {
      const hex = c.slice(1);
      if (hex.length === 3) {
        const r = parseInt(hex[0] + hex[0], 16);
        const g = parseInt(hex[1] + hex[1], 16);
        const b = parseInt(hex[2] + hex[2], 16);
        return `rgba(${r}, ${g}, ${b}, ${a})`;
      }
      if (hex.length >= 6) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        return `rgba(${r}, ${g}, ${b}, ${a})`;
      }
    }
    const m = c.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (m) {
      const srcA = m[4] !== void 0 ? Number(m[4]) : 1;
      const outA = Math.max(0, Math.min(1, srcA * aNum)).toFixed(3);
      return `rgba(${m[1]}, ${m[2]}, ${m[3]}, ${outA})`;
    }
    const h = c.match(/hsla?\(\s*([\d.]+)\s*,\s*([\d.]+%)\s*,\s*([\d.]+%)(?:\s*,\s*([\d.]+))?\s*\)/i);
    if (h) {
      const srcA = h[4] !== void 0 ? Number(h[4]) : 1;
      const outA = Math.max(0, Math.min(1, srcA * aNum)).toFixed(3);
      return `hsla(${h[1]}, ${h[2]}, ${h[3]}, ${outA})`;
    }
    return `rgba(255, 255, 255, ${a})`;
  }
  function drawLightningBlurredCircle(ctx, x, y, radius, color, peakAlpha = 0.9, coreStop = 0.22, innerHighlight = null) {
    if (!Number.isFinite(radius) || radius <= 0.05) return;
    const qAlpha = Math.round(clamp(peakAlpha, 0, 1) * 20) / 20;
    const qCore = Math.round(clamp(coreStop, 0.05, 0.5) * 20) / 20;
    const key = `${color}|${qAlpha}|${qCore}|${innerHighlight || ""}`;
    let sprite = BLUR_CIRCLE_CACHE.get(key);
    if (!sprite && typeof document !== "undefined") {
      const dim = 128;
      const off = createOffscreen(dim, dim);
      const octx = off ? off.getContext("2d") : null;
      if (off && octx) {
        const half = dim / 2;
        const grad2 = octx.createRadialGradient(half, half, 0, half, half, half);
        if (innerHighlight) {
          grad2.addColorStop(0, colorWithAlpha(innerHighlight, qAlpha));
          grad2.addColorStop(clamp(qCore, 0.08, 0.45), colorWithAlpha(color, qAlpha * 0.72));
        } else {
          grad2.addColorStop(0, colorWithAlpha(color, qAlpha));
          grad2.addColorStop(clamp(qCore, 0.05, 0.5), colorWithAlpha(color, qAlpha * 0.72));
        }
        grad2.addColorStop(0.62, colorWithAlpha(color, qAlpha * 0.24));
        grad2.addColorStop(1, colorWithAlpha(color, 0));
        octx.fillStyle = grad2;
        octx.beginPath();
        octx.arc(half, half, half, 0, Math.PI * 2);
        octx.fill();
        if (BLUR_CIRCLE_CACHE.size > 96) BLUR_CIRCLE_CACHE.clear();
        BLUR_CIRCLE_CACHE.set(key, off);
        sprite = off;
      }
    }
    if (sprite) {
      ctx.drawImage(sprite, x - radius, y - radius, radius * 2, radius * 2);
      return;
    }
    const grad = ctx.createRadialGradient(x, y, 0, x, y, radius);
    if (innerHighlight) {
      grad.addColorStop(0, colorWithAlpha(innerHighlight, peakAlpha));
      grad.addColorStop(clamp(coreStop, 0.08, 0.45), colorWithAlpha(color, peakAlpha * 0.72));
    } else {
      grad.addColorStop(0, colorWithAlpha(color, peakAlpha));
      grad.addColorStop(clamp(coreStop, 0.05, 0.5), colorWithAlpha(color, peakAlpha * 0.72));
    }
    grad.addColorStop(0.62, colorWithAlpha(color, peakAlpha * 0.24));
    grad.addColorStop(1, colorWithAlpha(color, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  function drawHaloDot(ctx, radius, color) {
    if (!Number.isFinite(radius) || radius <= 0.4) return;
    const col = color || "#ffffff";
    const key = `halo|${col}`;
    let sprite = HALO_DOT_CACHE.get(key);
    if (!sprite && typeof document !== "undefined") {
      const dim = 64;
      const off = createOffscreen(dim, dim);
      const octx = off ? off.getContext("2d") : null;
      if (off && octx) {
        const half = dim / 2;
        const g2 = octx.createRadialGradient(half, half, 0, half, half, half);
        g2.addColorStop(0, "rgba(255, 255, 255, 1)");
        g2.addColorStop(0.18, colorWithAlpha("#ffffff", 0.96));
        g2.addColorStop(0.32, colorWithAlpha(col, 0.88));
        g2.addColorStop(0.56, colorWithAlpha(col, 0.38));
        g2.addColorStop(0.82, colorWithAlpha(col, 0.1));
        g2.addColorStop(1, colorWithAlpha(col, 0));
        octx.fillStyle = g2;
        octx.beginPath();
        octx.arc(half, half, half, 0, Math.PI * 2);
        octx.fill();
        if (HALO_DOT_CACHE.size > 64) HALO_DOT_CACHE.clear();
        HALO_DOT_CACHE.set(key, off);
        sprite = off;
      }
    }
    if (sprite) {
      ctx.drawImage(sprite, -radius, -radius, radius * 2, radius * 2);
      return;
    }
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, radius);
    g.addColorStop(0, "rgba(255, 255, 255, 1)");
    g.addColorStop(0.18, colorWithAlpha("#ffffff", 0.96));
    g.addColorStop(0.32, colorWithAlpha(col, 0.88));
    g.addColorStop(0.56, colorWithAlpha(col, 0.38));
    g.addColorStop(0.82, colorWithAlpha(col, 0.1));
    g.addColorStop(1, colorWithAlpha(col, 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, radius, 0, Math.PI * 2);
    ctx.fill();
  }
  function boltNoiseHash(seed, step) {
    const n = Math.sin(seed * 127.1 + step * 311.7) * 43758.5453123;
    return (n - Math.floor(n)) * 2 - 1;
  }
  function createRainbowBoltGradient(ctx, x1, y1, x2, y2, hueBaseRaw, alphaRaw = 1, saturation = 100, lightness = 62) {
    const hueBase = ((Number.isFinite(hueBaseRaw) ? hueBaseRaw : 0) % 360 + 360) % 360;
    const alpha = clamp(Number.isFinite(alphaRaw) ? alphaRaw : 1, 0, 1);
    const fallback = `hsla(${hueBase.toFixed(1)}, ${saturation}%, ${lightness}%, ${alpha.toFixed(3)})`;
    if (!ctx || typeof ctx.createLinearGradient !== "function" || !Number.isFinite(x1) || !Number.isFinite(y1) || !Number.isFinite(x2) || !Number.isFinite(y2) || Math.hypot(x2 - x1, y2 - y1) < 1) {
      return fallback;
    }
    const grad = ctx.createLinearGradient(x1, y1, x2, y2);
    if (!grad || typeof grad.addColorStop !== "function") {
      return fallback;
    }
    const stops = [
      { pos: 0, shift: 0 },
      { pos: 0.25, shift: 58 },
      { pos: 0.5, shift: 118 },
      { pos: 0.75, shift: 182 },
      { pos: 1, shift: 246 }
    ];
    for (const st of stops) {
      const h = (hueBase + st.shift) % 360;
      grad.addColorStop(st.pos, `hsla(${h.toFixed(1)}, ${saturation}%, ${lightness}%, ${alpha.toFixed(3)})`);
    }
    return grad;
  }
  var LIGHTNING_RESTRIKE_SECONDS = 0.085;
  function restrikePhase(timeSec, seed) {
    const raw = timeSec / LIGHTNING_RESTRIKE_SECONDS + Math.abs(boltNoiseHash(seed, 0.37));
    const bucket = Math.floor(raw);
    const k = clamp((raw - bucket - 0.6) / 0.4, 0, 1);
    return { bucket, snap: k * k * (3 - 2 * k) };
  }
  function crackleNoise(seed, step, phase) {
    const a = boltNoiseHash(seed + phase.bucket % 997 * 0.619, step);
    if (phase.snap <= 0) return a;
    const b = boltNoiseHash(seed + (phase.bucket + 1) % 997 * 0.619, step);
    return a + (b - a) * phase.snap;
  }
  function buildElectricBoltPath(fromX, fromY, toX, toY, timeSec, radiusScale, seed, jitterScale = 1, forks = true) {
    const sfx = Number.isFinite(fromX) ? fromX : 0;
    const sfy = Number.isFinite(fromY) ? fromY : 0;
    const stx = Number.isFinite(toX) ? toX : sfx + 8;
    const sty = Number.isFinite(toY) ? toY : sfy;
    const sTime = Number.isFinite(timeSec) ? timeSec : 0;
    const sScale = Number.isFinite(radiusScale) && radiusScale > 0 ? radiusScale : 48;
    const sSeed = Number.isFinite(seed) ? seed : 1;
    const sJitter = Number.isFinite(jitterScale) ? Math.max(0, jitterScale) : 1;
    const dx = stx - sfx;
    const dy = sty - sfy;
    const dist = Math.max(8, Math.hypot(dx, dy));
    const ux = dx / dist;
    const uy = dy / dist;
    const px = -uy;
    const py = ux;
    const segCount = clamp(Math.round(dist / Math.max(9, sScale * 0.2)), 10, 28);
    const maxAmp = clamp(dist * 0.092, 5.5, sScale * 0.56) * sJitter;
    const phase = restrikePhase(sTime, sSeed);
    const bow = boltNoiseHash(sSeed * 0.91, 1.1) * 0.34;
    const octave = (t, knots, salt, live) => {
      const at = t * knots;
      const k = Math.min(knots - 1, Math.floor(at));
      const knot = (i) => live ? crackleNoise(sSeed * 1.73 + salt, i * 2.13, phase) : boltNoiseHash(sSeed * 2.41 + salt, i * 3.7) * 0.8 + Math.sin(sTime * 3.1 + sSeed + i * 2.4) * 0.2;
      const a = knot(k);
      return a + (knot(k + 1) - a) * (at - k);
    };
    const largeKnots = clamp(Math.round(dist / Math.max(20, sScale * 0.85)), 3, 7);
    const main = [{ x: sfx, y: sfy }];
    for (let i = 1; i < segCount; i++) {
      const t = i / segCount;
      const envelope = Math.min(1, Math.sin(t * Math.PI) * 1.7);
      const perpOffset = (bow * Math.sin(t * Math.PI) + octave(t, largeKnots, 0, false) * 0.62 + octave(t, largeKnots * 2 + 1, 5.1, true) * 0.38 + crackleNoise(sSeed * 3.17, i * 4.31, phase) * 0.24) * maxAmp * envelope;
      const along = crackleNoise(sSeed * 4.43, i * 1.91, phase) * 0.28 / segCount;
      main.push({
        x: sfx + dx * (t + along) + px * perpOffset,
        y: sfy + dy * (t + along) + py * perpOffset
      });
    }
    main.push({ x: stx, y: sty });
    const branches = [];
    if (forks) {
      const heading = Math.atan2(dy, dx);
      for (let bi = 0; bi < 2; bi++) {
        const origin = main[Math.round(segCount * (bi === 0 ? 0.34 : 0.62))];
        const side = (bi === 0 ? 1 : -1) * (bow >= 0 ? 1 : -1);
        const bLen = dist * (bi === 0 ? 0.24 : 0.18) * (0.85 + 0.3 * Math.abs(crackleNoise(sSeed * 2.4, bi * 7.1, phase)));
        const branch = [origin];
        let at = origin;
        for (let k = 0; k < 3; k++) {
          const angle = heading + side * ((k === 1 ? 0.2 : 0.82) + 0.24 * crackleNoise(sSeed * 3.1 + bi * 9.7, k * 4.2, phase));
          const len = bLen * (0.42 - k * 0.08);
          at = { x: at.x + Math.cos(angle) * len, y: at.y + Math.sin(angle) * len };
          branch.push(at);
        }
        branches.push(branch);
      }
    }
    return { main, branches };
  }
  function traceJaggedPolyline(ctx, pts, cornerRatio = 0.16) {
    if (!pts || pts.length < 2) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x, pts[0].y);
    for (let i = 1; i < pts.length - 1; i++) {
      const a = pts[i - 1];
      const v = pts[i];
      const b = pts[i + 1];
      ctx.lineTo(v.x + (a.x - v.x) * cornerRatio, v.y + (a.y - v.y) * cornerRatio);
      ctx.quadraticCurveTo(v.x, v.y, v.x + (b.x - v.x) * cornerRatio, v.y + (b.y - v.y) * cornerRatio);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x, last.y);
  }
  function fillTaperedBolt(ctx, pts, startWidth, endWidth) {
    if (!pts || pts.length < 2) return;
    const last = pts.length - 1;
    const left = [];
    const right = [];
    for (let i = 0; i <= last; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[Math.min(last, i + 1)];
      const len = Math.max(1e-3, Math.hypot(b.x - a.x, b.y - a.y));
      const half = (startWidth + (endWidth - startWidth) * (i / last)) * 0.5;
      const nx = -(b.y - a.y) / len * half;
      const ny = (b.x - a.x) / len * half;
      left.push({ x: pts[i].x + nx, y: pts[i].y + ny });
      right.push({ x: pts[i].x - nx, y: pts[i].y - ny });
    }
    ctx.beginPath();
    ctx.moveTo(left[0].x, left[0].y);
    for (let i = 1; i <= last; i++) ctx.lineTo(left[i].x, left[i].y);
    for (let i = last; i >= 0; i--) ctx.lineTo(right[i].x, right[i].y);
    ctx.closePath();
    ctx.fill();
  }
  function strokeElectricBolt(ctx, pts, color, lightColor, timeSec, baseWidth, alpha, boltPhase = 0) {
    if (!pts || pts.length < 2 || alpha <= 0.01) return;
    const sTime = Number.isFinite(timeSec) ? timeSec : 0;
    const sPhase = Number.isFinite(boltPhase) ? boltPhase : 0;
    const shimmer = 0.92 + 0.06 * Math.sin(sTime * 18 + sPhase * 3.4) + 0.04 * Math.cos(sTime * 37 - sPhase * 2.1);
    const w = Math.max(0.55, baseWidth * shimmer * LIGHTNING_BOLT_THICKNESS_SCALE);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    traceJaggedPolyline(ctx, pts);
    ctx.strokeStyle = color;
    ctx.globalAlpha = clamp(alpha * 0.34, 0, 1);
    ctx.lineWidth = w * 3.85;
    ctx.stroke();
    traceJaggedPolyline(ctx, pts);
    ctx.strokeStyle = lightColor;
    ctx.globalAlpha = clamp(alpha * 0.72, 0, 1);
    ctx.lineWidth = w * 1.62;
    ctx.stroke();
    traceJaggedPolyline(ctx, pts);
    ctx.strokeStyle = "#ffffff";
    ctx.globalAlpha = clamp(alpha * 0.96, 0, 1);
    ctx.lineWidth = Math.max(0.7, w * 0.52);
    ctx.stroke();
    ctx.restore();
  }
  function computeReturnStroke(secondsSinceContact) {
    if (!Number.isFinite(secondsSinceContact) || secondsSinceContact < 0) return 0;
    return Math.exp(-secondsSinceContact / 0.07);
  }
  function computeLightningBoltHeadProgress(elapsedRaw, flyDurationRaw = 0.5) {
    const flyDuration = Math.max(0.05, Number.isFinite(flyDurationRaw) ? flyDurationRaw : 0.5);
    const elapsed = Math.max(0, Number.isFinite(elapsedRaw) ? elapsedRaw : 0);
    const t = clamp(elapsed / flyDuration, 0, 1);
    const progress = 1 - Math.pow(1 - t, 1.85);
    return {
      t,
      progress,
      arrived: t >= 1,
      tipGlow: t < 1 ? 0.88 + 0.28 * Math.sin(t * Math.PI) : 0
    };
  }
  function computeLightningJumpOffset(progressRaw, distRaw = 160, seed = 1, arcScaleRaw = 0.32) {
    const p = clamp(Number.isFinite(progressRaw) ? progressRaw : 0, 0, 1);
    const dist = Math.max(12, Number.isFinite(distRaw) ? distRaw : 160);
    const arcScale = clamp(Number.isFinite(arcScaleRaw) ? arcScaleRaw : 0.32, 0, 2);
    const arcH = clamp(dist * 0.34, 24, 96) * arcScale;
    const peak = Math.sin(p * Math.PI);
    const sideSign = Math.sin((seed || 1) * 3.7) >= 0 ? 1 : -1;
    const dx = peak * sideSign * Math.min(26, dist * 0.08) * arcScale;
    const dy = -peak * arcH;
    return { dx, dy, jumpHeight: arcH * peak, peak };
  }
  function applyJumpArcToPolyline(pts, startPt, endPt, seed = 1, arcScaleRaw = 0.32) {
    if (!pts || pts.length === 0) return [];
    const arcScale = clamp(Number.isFinite(arcScaleRaw) ? arcScaleRaw : 0.32, 0, 2);
    if (arcScale <= 1e-3) return pts;
    const vx = endPt.x - startPt.x;
    const vy = endPt.y - startPt.y;
    const lenSq = Math.max(1, vx * vx + vy * vy);
    const dist = Math.sqrt(lenSq);
    return pts.map((pt) => {
      const p = clamp(((pt.x - startPt.x) * vx + (pt.y - startPt.y) * vy) / lenSq, 0, 1);
      const off = computeLightningJumpOffset(p, dist, seed, arcScale);
      return { x: pt.x + off.dx, y: pt.y + off.dy };
    });
  }
  function slicePolylineToProgress(pts, progressRaw) {
    if (!pts || pts.length === 0) return { points: [], tip: null };
    if (pts.length === 1) return { points: [pts[0]], tip: pts[0] };
    const progress = clamp(Number.isFinite(progressRaw) ? progressRaw : 1, 0, 1);
    if (progress >= 0.999) {
      return { points: pts, tip: pts[pts.length - 1] };
    }
    const exact = progress * (pts.length - 1);
    const idx = Math.min(pts.length - 2, Math.floor(exact));
    const frac = exact - idx;
    const a = pts[idx];
    const b = pts[idx + 1];
    const tip = {
      x: a.x + (b.x - a.x) * frac,
      y: a.y + (b.y - a.y) * frac
    };
    const points = pts.slice(0, idx + 1);
    points.push(tip);
    return { points, tip };
  }
  function computeElectricDischargeNeedles(originX, originY, radiusRaw, countRaw = 6, timeSec = 0, seed = 1) {
    const ox = Number.isFinite(originX) ? originX : 0;
    const oy = Number.isFinite(originY) ? originY : 0;
    const radius = clamp(Number.isFinite(radiusRaw) ? radiusRaw : 24, 4, 140);
    const count = Math.max(1, Math.min(12, Math.trunc(Number.isFinite(countRaw) ? countRaw : 6)));
    const sTime = Number.isFinite(timeSec) ? timeSec : 0;
    const sSeed = Number.isFinite(seed) ? seed : 1;
    const frameBucket = Math.floor(sTime * 10);
    const needles = [];
    for (let i = 0; i < count; i++) {
      const jitterAng = boltNoiseHash(sSeed + frameBucket * 0.13, i * 5.3) * 0.24;
      const ang = Math.PI * 2 * i / count + sSeed * 0.7 + jitterAng;
      const rOuter = radius * (0.72 + 0.34 * Math.abs(boltNoiseHash(sSeed * 2.1, i * 3.1 + frameBucket * 0.17)));
      const rInner = rOuter * 0.2;
      const rMid = rOuter * 0.56;
      const kink = boltNoiseHash(sSeed * 1.7 + i * 2.9, frameBucket * 0.29) * rOuter * 0.22;
      const ca = Math.cos(ang);
      const sa = Math.sin(ang);
      needles.push({
        p0: { x: ox + ca * rInner, y: oy + sa * rInner },
        p1: { x: ox + ca * rMid - sa * kink, y: oy + sa * rMid + ca * kink },
        p2: { x: ox + ca * rOuter, y: oy + sa * rOuter }
      });
    }
    return needles;
  }
  function computeElectricFlickerIntensity(uRaw, timeSecRaw = 0, seedRaw = 1) {
    const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
    const sTime = Number.isFinite(timeSecRaw) ? timeSecRaw : 0;
    const sSeed = Number.isFinite(seedRaw) ? seedRaw : 1;
    const initialFlash = u < 0.14 ? Math.sin((1 - u / 0.14) * Math.PI * 0.5) : 0;
    const restrikeDist = Math.abs(u - 0.36);
    const restrikePulse = restrikeDist < 0.1 ? Math.cos(restrikeDist / 0.1 * Math.PI * 0.5) : 0;
    const crackle = 0.9 + 0.1 * Math.sin(sTime * 20 + sSeed * 3.1);
    return {
      intensity: clamp(crackle + initialFlash * 0.26 + restrikePulse * 0.16, 0.55, 1.38),
      widthBoost: clamp(1 + initialFlash * 0.24 + restrikePulse * 0.14, 0.85, 1.35),
      flashAlpha: clamp(initialFlash * 0.72 + restrikePulse * 0.34, 0, 1)
    };
  }
  function computeTrunkArcSparks(mainPts, timeSecRaw = 0, seedRaw = 1, reachRaw = 16, countRaw = 3) {
    if (!mainPts || mainPts.length < 4) return [];
    const sTime = Number.isFinite(timeSecRaw) ? timeSecRaw : 0;
    const sSeed = Number.isFinite(seedRaw) ? seedRaw : 1;
    const reach = clamp(Number.isFinite(reachRaw) ? reachRaw : 16, 5, 48);
    const count = Math.max(1, Math.min(6, Math.trunc(Number.isFinite(countRaw) ? countRaw : 3)));
    const bucket = Math.floor(sTime * 9);
    const sparks = [];
    const usable = mainPts.length - 2;
    for (let i = 0; i < count; i++) {
      const frac = (i + 0.55) / (count + 0.1);
      const idx = clamp(1 + Math.floor(frac * usable), 1, mainPts.length - 2);
      const prev = mainPts[idx - 1];
      const curr = mainPts[idx];
      const next = mainPts[idx + 1];
      const tx = next.x - prev.x;
      const ty = next.y - prev.y;
      const tLen = Math.max(1e-3, Math.hypot(tx, ty));
      const baseAngle = Math.atan2(ty / tLen, tx / tLen);
      const side = boltNoiseHash(sSeed * 1.9 + bucket * 0.17, i * 4.7) >= 0 ? 1 : -1;
      const outAngle = baseAngle + side * (0.58 + 0.28 * Math.abs(boltNoiseHash(sSeed * 2.3, i * 6.1 + bucket * 0.13)));
      const len = reach * (0.64 + 0.4 * Math.abs(boltNoiseHash(sSeed * 3.3, i * 2.9 + bucket * 0.21)));
      const curveAngle = outAngle + side * (0.28 + 0.18 * boltNoiseHash(sSeed * 1.5 + i * 3.7, bucket * 0.19));
      const p1 = {
        x: curr.x + Math.cos(outAngle) * len * 0.52,
        y: curr.y + Math.sin(outAngle) * len * 0.52
      };
      const p2 = {
        x: p1.x + Math.cos(curveAngle) * len * 0.52,
        y: p1.y + Math.sin(curveAngle) * len * 0.52
      };
      sparks.push({ p0: { x: curr.x, y: curr.y }, p1, p2 });
    }
    return sparks;
  }
  function drawElectricStar(ctx, radius, color) {
    if (!Number.isFinite(radius) || radius <= 0.4) return;
    const inner = radius * 0.24;
    ctx.fillStyle = color;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 === 0 ? radius : inner;
      const ang = i * Math.PI / 4;
      const x = Math.cos(ang) * r;
      const y = Math.sin(ang) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  }
  function computeLightningBoltDotState(uRaw) {
    const u = clamp(Number.isFinite(uRaw) ? uRaw : 0, 0, 1);
    return {
      progress: clamp(u * 1.18, 0, 1),
      alpha: u < 0.12 ? u / 0.12 : Math.max(0, 1 - Math.pow((u - 0.12) / 0.88, 1.3)),
      radiusScale: 0.75 + Math.sin(u * Math.PI) * 0.55
    };
  }
  function createLightningBolt(x1, y1, x2, y2, options = {}) {
    const flyDuration = Math.max(0.05, Number.isFinite(options.flyDuration) ? options.flyDuration : 0.5);
    const requestedDuration = Number.isFinite(options.duration) ? options.duration : 1.08;
    const totalDuration = Math.max(requestedDuration, flyDuration + 0.36);
    const maxLife = Number.isFinite(options.maxLife) ? Math.max(0.05, options.maxLife) : totalDuration;
    const life = Number.isFinite(options.life) ? Math.max(0, options.life) : maxLife;
    const flyElapsed = Number.isFinite(options.flyElapsed) ? Math.max(0, options.flyElapsed) : 0;
    const jumpArcScale = clamp(Number.isFinite(options.jumpArcScale) ? options.jumpArcScale : 0.22, 0, 2);
    const widthScale = clamp(Number.isFinite(options.widthScale) ? options.widthScale : 1, 0.4, 2.5);
    return {
      points: [
        { x: x1, y: y1 },
        { x: x2, y: y2 }
      ],
      color: options.color || "#00f5ff",
      rainbow: options.rainbow !== void 0 ? Boolean(options.rainbow) : true,
      hueOffset: Number.isFinite(options.hueOffset) ? options.hueOffset : 0,
      seed: Number.isFinite(options.seed) ? options.seed : Math.random() * 100,
      flyDuration,
      flyElapsed,
      jumpArcScale,
      widthScale,
      impacted: flyElapsed >= flyDuration,
      onImpact: typeof options.onImpact === "function" ? options.onImpact : null,
      life,
      maxLife,
      calm: Boolean(options.calm)
    };
  }
  function drawLightningBolt(ctx, bolt, now = 0) {
    var _a;
    if (!ctx || !bolt || !bolt.points || bolt.points.length < 2) return;
    const maxLife = Math.max(1e-3, Number.isFinite(bolt.maxLife) ? bolt.maxLife : 0.6);
    const life = Math.max(0, Number.isFinite(bolt.life) ? bolt.life : 0);
    const rawAlpha = Math.max(0, life / maxLife);
    const u = clamp(1 - rawAlpha, 0, 1);
    const fade = Math.pow(rawAlpha, 0.56);
    if (fade <= 0.01) return;
    const startPt = bolt.points[0];
    const endPt = bolt.points[bolt.points.length - 1];
    if (!Number.isFinite(startPt.x) || !Number.isFinite(startPt.y) || !Number.isFinite(endPt.x) || !Number.isFinite(endPt.y)) {
      return;
    }
    const timeSec = now * 1e-3;
    const dist = Math.max(12, Math.hypot(endPt.x - startPt.x, endPt.y - startPt.y));
    const widthScale = Number.isFinite(bolt.widthScale) ? clamp(bolt.widthScale, 0.25, 3) : 1;
    const seed = Number.isFinite(bolt.seed) ? bolt.seed : 1;
    const hueBase = ((now * 0.22 + (bolt.hueOffset || 0) + seed * 17.3) % 360 + 360) % 360;
    const isRainbow = bolt.rainbow !== false;
    const boltColor = isRainbow ? `hsl(${hueBase.toFixed(1)}, 100%, 60%)` : bolt.color || "#ffe44d";
    const lightColor = isRainbow ? `hsl(${((hueBase + 52) % 360).toFixed(1)}, 100%, 82%)` : colorWithAlpha(boltColor, 0.95);
    const coronaColor = isRainbow ? `hsl(${((hueBase + 150) % 360).toFixed(1)}, 100%, 64%)` : lightColor;
    const tipColor = isRainbow ? `hsl(${((hueBase + 220) % 360).toFixed(1)}, 100%, 68%)` : boltColor;
    const flyDuration = Number.isFinite(bolt.flyDuration) ? Math.max(0, bolt.flyDuration) : 0;
    const flyElapsed = Number.isFinite(bolt.flyElapsed) ? Math.max(0, bolt.flyElapsed) : flyDuration;
    const head = bolt.impacted || flyDuration <= 1e-3 ? { progress: 1, arrived: true, tipGlow: 0 } : computeLightningBoltHeadProgress(flyElapsed, flyDuration);
    const arrived = bolt.impacted || head.arrived;
    const geom = buildElectricBoltPath(
      startPt.x,
      startPt.y,
      endPt.x,
      endPt.y,
      timeSec,
      Math.max(24, Math.min(68, dist * 0.24)),
      seed,
      0.92
    );
    const rawJumpScale = Number.isFinite(bolt.jumpArcScale) ? Math.max(0, bolt.jumpArcScale) : 0;
    const postArriveRelax = arrived ? Math.max(0.22, 1 - clamp((flyElapsed - flyDuration) / Math.max(0.18, maxLife * 0.45), 0, 1) * 0.78) : 1;
    const activeJumpScale = rawJumpScale * postArriveRelax;
    const arcedMain = activeJumpScale > 0.01 ? applyJumpArcToPolyline(geom.main, startPt, endPt, seed, activeJumpScale) : geom.main;
    const sliced = arrived ? { points: arcedMain, tip: endPt } : slicePolylineToProgress(arcedMain, Math.max(0.06, head.progress));
    const activeMain = sliced.points.length >= 2 ? sliced.points : arcedMain;
    const activeTip = (_a = sliced.tip) != null ? _a : endPt;
    const flicker = computeElectricFlickerIntensity(u, timeSec, seed);
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    const sinceContact = arrived ? Math.max(0, flyElapsed - flyDuration) : -1;
    const strike = bolt.calm ? 0 : computeReturnStroke(sinceContact);
    const mainW = Math.max(4.2, Math.min(7.4, dist * 0.033)) * widthScale * flicker.widthBoost * (arrived ? 1 + strike * 0.7 : 0.8);
    const rainbowOuterVeil = isRainbow ? createRainbowBoltGradient(ctx, startPt.x, startPt.y, activeTip.x, activeTip.y, hueBase, 1, 100, 54) : boltColor;
    const rainbowMidSheath = isRainbow ? createRainbowBoltGradient(ctx, startPt.x, startPt.y, activeTip.x, activeTip.y, (hueBase + 16) % 360, 1, 100, 58) : lightColor;
    const lineW = mainW * LIGHTNING_BOLT_THICKNESS_SCALE;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    traceJaggedPolyline(ctx, activeMain, 0.3);
    ctx.strokeStyle = rainbowOuterVeil;
    for (const [width, alpha] of GLOW_PASSES) {
      ctx.globalAlpha = clamp(fade * alpha * flicker.intensity * (1 + strike * 0.6), 0, 1);
      ctx.lineWidth = lineW * width;
      ctx.stroke();
    }
    ctx.restore();
    const { bucket } = restrikePhase(timeSec, seed);
    if (arrived && fade > 0.2 && (strike > 0.25 || boltNoiseHash(seed + 4.7, bucket % 997) > -0.1)) {
      const echo = buildElectricBoltPath(
        startPt.x,
        startPt.y,
        endPt.x,
        endPt.y,
        timeSec,
        Math.max(24, Math.min(68, dist * 0.24)),
        seed + 13.7,
        1.15,
        false
      );
      strokeElectricBolt(ctx, echo.main, coronaColor, "#ffffff", timeSec, mainW * 0.3, fade * 0.62, seed + 29.3);
    }
    const branchThresholds = [0.34, 0.62];
    for (let bi = 0; bi < geom.branches.length; bi++) {
      const grow = arrived ? 1 : clamp((head.progress - branchThresholds[bi]) / 0.16, 0, 1);
      if (grow <= 0.02) continue;
      const arced = activeJumpScale > 0.01 ? applyJumpArcToPolyline(geom.branches[bi], startPt, endPt, seed, activeJumpScale) : geom.branches[bi];
      const branchPts = slicePolylineToProgress(arced, grow).points;
      const bCol = isRainbow ? `hsl(${((hueBase + 95 + bi * 115) % 360).toFixed(1)}, 100%, 60%)` : boltColor;
      const forks = [[branchPts, 1]];
      if (grow >= 1 && arced.length === 4) {
        const [, a, b, c] = arced;
        const turn = 2 * (Math.atan2(b.y - a.y, b.x - a.x) - Math.atan2(c.y - b.y, c.x - b.x));
        const lx = (c.x - b.x) * 0.7;
        const ly = (c.y - b.y) * 0.7;
        const twigEnd = {
          x: b.x + lx * Math.cos(turn) - ly * Math.sin(turn),
          y: b.y + lx * Math.sin(turn) + ly * Math.cos(turn)
        };
        forks.push([[b, twigEnd], 0.55]);
      }
      ctx.save();
      for (const [pts, scale] of forks) {
        ctx.globalCompositeOperation = "lighter";
        ctx.fillStyle = bCol;
        ctx.globalAlpha = clamp(fade * 0.13 * (1 + strike), 0, 1);
        fillTaperedBolt(ctx, pts, lineW * 3 * scale, 0.5);
        fillTaperedBolt(ctx, pts, lineW * 1.9 * scale, 0.5);
        ctx.globalCompositeOperation = "source-over";
        ctx.globalAlpha = clamp(fade * 0.85, 0, 1);
        fillTaperedBolt(ctx, pts, lineW * 1.15 * scale, 0.5);
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha = clamp(fade * 0.95, 0, 1);
        fillTaperedBolt(ctx, pts, lineW * 0.5 * scale, 0.2);
      }
      ctx.restore();
    }
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    traceJaggedPolyline(ctx, activeMain);
    ctx.strokeStyle = rainbowMidSheath;
    ctx.globalAlpha = clamp(fade * 0.9 * flicker.intensity, 0, 1);
    ctx.lineWidth = lineW * 1.5;
    ctx.stroke();
    ctx.strokeStyle = lightColor;
    ctx.globalAlpha = clamp(fade * 0.7, 0, 1);
    ctx.lineWidth = lineW * 0.86;
    ctx.stroke();
    ctx.strokeStyle = "#ffffff";
    ctx.globalAlpha = clamp(fade * (0.96 + strike), 0, 1);
    ctx.lineWidth = Math.max(0.8, lineW * (0.46 + strike * 0.45));
    ctx.stroke();
    ctx.restore();
    if (activeMain.length >= 5 && fade > 0.16) {
      const trunkSparks = computeTrunkArcSparks(
        activeMain,
        timeSec,
        seed + 7.4,
        Math.max(8, Math.min(18, dist * 0.072)) * widthScale * (1 + strike * 0.6),
        dist > 140 ? 3 : 2
      );
      ctx.save();
      for (let si = 0; si < trunkSparks.length; si++) {
        const sp = trunkSparks[si];
        ctx.beginPath();
        ctx.moveTo(sp.p0.x, sp.p0.y);
        ctx.lineTo(sp.p1.x, sp.p1.y);
        ctx.lineTo(sp.p2.x, sp.p2.y);
        ctx.strokeStyle = isRainbow ? `hsl(${((hueBase + 60 + si * 92) % 360).toFixed(1)}, 100%, 62%)` : si % 2 === 0 ? coronaColor : boltColor;
        ctx.globalAlpha = clamp(fade * 0.72, 0, 1);
        ctx.lineWidth = Math.max(0.95, lineW * 0.42);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = clamp(fade * 0.88, 0, 1);
        ctx.lineWidth = Math.max(0.45, lineW * 0.16);
        ctx.stroke();
      }
      ctx.restore();
    }
    const dot = computeLightningBoltDotState(u);
    if (arrived && dot.alpha > 0.04 && activeMain.length > 2) {
      for (let pi = 0; pi < 2; pi++) {
        const surgeProgress = clamp(dot.progress - pi * 0.28, 0, 1);
        if (pi === 1 && surgeProgress <= 0.02) continue;
        const exactIdx = surgeProgress * (activeMain.length - 1);
        const idx0 = Math.min(activeMain.length - 2, Math.floor(exactIdx));
        const frac = exactIdx - idx0;
        const p0 = activeMain[idx0];
        const p1 = activeMain[idx0 + 1];
        const sx = p0.x + (p1.x - p0.x) * frac;
        const sy = p0.y + (p1.y - p0.y) * frac;
        const rad = (pi === 0 ? 10.5 : 7) * dot.radiusScale * widthScale;
        const beadHue = (hueBase + surgeProgress * 220) % 360;
        const beadCol = isRainbow ? `hsl(${beadHue.toFixed(1)}, 100%, 60%)` : boltColor;
        ctx.save();
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = dot.alpha * fade * (pi === 0 ? 0.62 : 0.44);
        drawLightningBlurredCircle(ctx, sx, sy, rad, beadCol, 0.82, 0.28, "#ffffff");
        ctx.restore();
      }
    }
    ctx.save();
    ctx.globalCompositeOperation = "source-over";
    if (fade > 0.18) {
      const originWisps = computeElectricDischargeNeedles(
        startPt.x,
        startPt.y,
        11 * widthScale,
        2,
        timeSec,
        seed + 3.1
      );
      for (let ni = 0; ni < originWisps.length; ni++) {
        const nd = originWisps[ni];
        const wCol = isRainbow ? `hsl(${((hueBase + ni * 120) % 360).toFixed(1)}, 100%, 60%)` : boltColor;
        ctx.beginPath();
        ctx.moveTo(nd.p0.x, nd.p0.y);
        ctx.quadraticCurveTo(nd.p1.x, nd.p1.y, nd.p2.x, nd.p2.y);
        ctx.strokeStyle = wCol;
        ctx.globalAlpha = clamp(fade * 0.42, 0, 1);
        ctx.lineWidth = Math.max(0.75, 1.5 * widthScale * LIGHTNING_BOLT_THICKNESS_SCALE);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = clamp(fade * 0.64, 0, 1);
        ctx.lineWidth = Math.max(0.4, 0.7 * widthScale * LIGHTNING_BOLT_THICKNESS_SCALE);
        ctx.stroke();
      }
    }
    ctx.translate(startPt.x, startPt.y);
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = fade * 0.2;
    drawLightningBlurredCircle(ctx, 0, 0, 8.5 * widthScale, boltColor, 0.75, 0.3, "#ffffff");
    drawHaloDot(ctx, 5.5 * (0.78 + 0.22 * fade) * widthScale, lightColor);
    ctx.restore();
    if (!arrived) {
      const tipBoost = 0.88 + 0.28 * head.tipGlow;
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      const tipWisps = computeElectricDischargeNeedles(
        activeTip.x,
        activeTip.y,
        12.5 * tipBoost * widthScale,
        3,
        timeSec * 1.15,
        seed + 19.4
      );
      for (let ni = 0; ni < tipWisps.length; ni++) {
        const nd = tipWisps[ni];
        const wCol = isRainbow ? `hsl(${((hueBase + 170 + ni * 85) % 360).toFixed(1)}, 100%, 58%)` : coronaColor;
        ctx.beginPath();
        ctx.moveTo(nd.p0.x, nd.p0.y);
        ctx.quadraticCurveTo(nd.p1.x, nd.p1.y, nd.p2.x, nd.p2.y);
        ctx.strokeStyle = wCol;
        ctx.globalAlpha = clamp(fade * 0.74, 0, 1);
        ctx.lineWidth = Math.max(0.8, 1.8 * widthScale * LIGHTNING_BOLT_THICKNESS_SCALE);
        ctx.stroke();
        ctx.strokeStyle = "#ffffff";
        ctx.globalAlpha = clamp(fade * 0.9, 0, 1);
        ctx.lineWidth = Math.max(0.45, 0.8 * widthScale * LIGHTNING_BOLT_THICKNESS_SCALE);
        ctx.stroke();
      }
      ctx.translate(activeTip.x, activeTip.y);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = clamp(fade * 0.84, 0, 1);
      drawLightningBlurredCircle(ctx, 0, 0, 12 * tipBoost * widthScale, tipColor, 0.85, 0.26, "#ffffff");
      drawHaloDot(ctx, 8.5 * tipBoost * widthScale, lightColor);
      ctx.rotate(timeSec * 5.2 + seed);
      drawElectricStar(ctx, 8 * tipBoost * widthScale, "#ffffff");
      ctx.restore();
    } else {
      ctx.save();
      ctx.globalCompositeOperation = "source-over";
      if (fade > 0.16) {
        const impactWisps = computeElectricDischargeNeedles(
          endPt.x,
          endPt.y,
          13 * (0.82 + 0.22 * (1 - u)) * (1 + strike * 1.1) * widthScale,
          3 + Math.round(strike * 4),
          timeSec * 1.05,
          seed + 41.2
        );
        for (let ni = 0; ni < impactWisps.length; ni++) {
          const nd = impactWisps[ni];
          const wCol = isRainbow ? `hsl(${((hueBase + 210 + ni * 90) % 360).toFixed(1)}, 100%, 58%)` : tipColor;
          ctx.beginPath();
          ctx.moveTo(nd.p0.x, nd.p0.y);
          ctx.quadraticCurveTo(nd.p1.x, nd.p1.y, nd.p2.x, nd.p2.y);
          ctx.strokeStyle = wCol;
          ctx.globalAlpha = clamp(fade * 0.72, 0, 1);
          ctx.lineWidth = Math.max(0.8, 1.8 * widthScale * LIGHTNING_BOLT_THICKNESS_SCALE);
          ctx.stroke();
          ctx.strokeStyle = "#ffffff";
          ctx.globalAlpha = clamp(fade * 0.9, 0, 1);
          ctx.lineWidth = Math.max(0.45, 0.8 * widthScale * LIGHTNING_BOLT_THICKNESS_SCALE);
          ctx.stroke();
        }
      }
      ctx.translate(endPt.x, endPt.y);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = fade * 0.78;
      drawLightningBlurredCircle(ctx, 0, 0, 11.5 * widthScale * flicker.widthBoost * (1 + strike * 1.3), tipColor, 0.82, 0.26, "#ffffff");
      drawHaloDot(ctx, 8 * (0.76 + 0.24 * (1 - u)) * widthScale, lightColor);
      ctx.rotate(timeSec * 4.2 + seed);
      drawElectricStar(ctx, 6.5 * (0.72 + 0.28 * (1 - u)) * (1 + strike) * widthScale, "#ffffff");
      ctx.restore();
    }
    ctx.restore();
  }
  var LightningBoltSystem = class {
    constructor() {
      __publicField(this, "bolts", []);
    }
    spawn(x1, y1, x2, y2, options = {}) {
      const bolt = createLightningBolt(x1, y1, x2, y2, options);
      this.bolts.push(bolt);
      return bolt;
    }
    update(dtSeconds) {
      const dt = Math.max(0, Number.isFinite(dtSeconds) ? dtSeconds : 0);
      for (let i = this.bolts.length - 1; i >= 0; i--) {
        const bolt = this.bolts[i];
        bolt.life -= dt;
        bolt.flyElapsed += dt;
        if (!bolt.impacted && bolt.flyElapsed >= bolt.flyDuration) {
          bolt.impacted = true;
          if (typeof bolt.onImpact === "function") {
            bolt.onImpact(bolt);
          }
        }
        if (bolt.life <= 0) {
          this.bolts.splice(i, 1);
        }
      }
      return this.bolts.length;
    }
    render(ctx, nowMs = typeof performance !== "undefined" ? performance.now() : Date.now()) {
      for (let i = 0; i < this.bolts.length; i++) {
        drawLightningBolt(ctx, this.bolts[i], nowMs);
      }
    }
    getActiveCount() {
      return this.bolts.length;
    }
    clear() {
      this.bolts.length = 0;
    }
  };
  return __toCommonJS(stdin_exports);
})();
