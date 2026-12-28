type Paint = CanvasRenderingContext2D;

// Local coordinates, with the origin at the moving head.
export function drawComet(ctx: Paint, dx: number, dy: number, width: number, color: string) {
  const length = Math.hypot(dx, dy);
  if (length < 1) return;
  const x = -dy * width / length;
  const y = dx * width / length;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(dx * 0.35, dy * 0.35, dx, dy);
  ctx.lineTo(-x, -y);
  ctx.closePath();
  ctx.fill();
}

/**
 * Translucent iridescent soap/gum bubble with tinted rim refraction, lower
 * bounce crescent, and crisp dual window-reflection specular highlights.
 */
export function drawIridescentBubble(
  ctx: Paint,
  radius: number,
  color: string,
  rimColor = '#f9a8d4',
) {
  if (!Number.isFinite(radius) || radius <= 0.4) return;
  const r = radius * 0.92;

  // Translucent glass body with luminous rim concentration
  const body = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.08, 0, 0, r);
  body.addColorStop(0, 'rgba(255, 255, 255, 0.26)');
  body.addColorStop(0.6, 'rgba(255, 255, 255, 0.06)');
  body.addColorStop(0.86, rimColor);
  body.addColorStop(1, color);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Crisp iridescent outer rim (delicate glass thickness)
  ctx.lineCap = 'round';
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = Math.max(0.9, r * 0.085);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0, Math.PI * 2);
  ctx.stroke();

  // Lower-right iridescent cyan bounce arc
  ctx.strokeStyle = 'rgba(103, 232, 249, 0.76)';
  ctx.lineWidth = Math.max(0.85, r * 0.095);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.78, Math.PI * 0.14, Math.PI * 0.56);
  ctx.stroke();

  // Subtle upper-right warm rainbow rim kiss
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.62)';
  ctx.lineWidth = Math.max(0.7, r * 0.07);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.84, -Math.PI * 0.35, -Math.PI * 0.05);
  ctx.stroke();

  // Lower-left violet refraction kiss for true iridescent soap film
  ctx.strokeStyle = 'rgba(216, 180, 254, 0.72)';
  ctx.lineWidth = Math.max(0.75, r * 0.08);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, Math.PI * 0.62, Math.PI * 0.96);
  ctx.stroke();

  // Primary curved window highlight (upper-left)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
  ctx.beginPath();
  ctx.ellipse(-r * 0.34, -r * 0.36, r * 0.28, r * 0.15, -Math.PI * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Secondary pinpoint gleam
  ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.beginPath();
  ctx.arc(-r * 0.1, -r * 0.56, Math.max(0.6, r * 0.095), 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Crisp soap-bubble rupture mist: iridescent rainbow arcs + flying glistening droplets + pinpoint pop spark.
 */
export function drawBubblePopBurst(
  ctx: Paint,
  radius: number,
  progress: number,
  color: string,
  rimColor = '#f9a8d4',
) {
  if (!Number.isFinite(radius) || radius <= 0.4) return;
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const ease = 1 - Math.pow(1 - p, 2);
  const r = radius * (1.0 + ease * 0.88);
  const arcColors = [rimColor, '#67e8f9', '#fef08a', '#ffffff'];

  // Iridescent fractured film arcs
  ctx.lineCap = 'round';
  ctx.lineWidth = Math.max(1.0, radius * 0.19 * (1 - p * 0.55));
  for (let i = 0; i < 4; i++) {
    const a0 = i * (Math.PI * 0.5) + 0.18 + p * 0.4;
    ctx.strokeStyle = arcColors[i % arcColors.length];
    ctx.beginPath();
    ctx.arc(0, 0, r, a0, a0 + 0.58 * (1 - p * 0.36));
    ctx.stroke();
  }

  // Crisp inner white pop twinkle star early in rupture
  if (p < 0.65) {
    const sr = radius * (0.68 - p * 0.65);
    const sw = Math.max(0.5, sr * 0.22);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -sr); ctx.lineTo(sw, -sw);
    ctx.lineTo(sr, 0); ctx.lineTo(sw, sw);
    ctx.lineTo(0, sr); ctx.lineTo(-sw, sw);
    ctx.lineTo(-sr, 0); ctx.lineTo(-sw, -sw);
    ctx.closePath();
    ctx.fill();
  }

  // 7 glistening dewdrop specks scattering radially from the popped skin
  const beadR = Math.max(0.75, radius * 0.18 * (1 - p * 0.48));
  const beadDist = r * (1.08 + p * 0.34);
  for (let i = 0; i < 7; i++) {
    const ang = (Math.PI * 2 * i) / 7 + 0.25 + p * 0.18;
    const dist = beadDist * (i % 2 === 0 ? 1.05 : 0.86);
    const bx = Math.cos(ang) * dist;
    const by = Math.sin(ang) * dist;
    ctx.fillStyle = i % 3 === 0 ? '#ffffff' : i % 3 === 1 ? rimColor : color;
    ctx.beginPath();
    ctx.arc(bx, by, beadR * (i % 2 === 0 ? 1.05 : 0.72), 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Glossy translucent jelly/syrup droplet pointing along +X (caller rotates to heading).
 * Features velocity-driven teardrop taper, crisp saturated outline for light/dark readability,
 * and a curved specular sugar-glaze meniscus highlight.
 */
export function drawGlossyJellyDroplet(
  ctx: Paint,
  radius: number,
  elongation: number,
  tailRatio: number,
  color: string,
  highlightColor = '#ffffff',
  meniscusAlpha = 0.85,
) {
  if (!Number.isFinite(radius) || radius <= 0.35) return;
  const stretch = Math.max(1, Math.min(2.6, Number.isFinite(elongation) ? elongation : 1.2));
  const taper = Math.max(0.35, Math.min(0.9, Number.isFinite(tailRatio) ? tailRatio : 0.65));
  const headR = radius * 0.78;
  const tailLen = headR + radius * (stretch - 1) * 1.85;
  const bulgeY = headR / Math.sqrt(stretch);
  const tailWidth = bulgeY * taper * 1.65;

  // A round bead at the apex of the flight stretches to a thin jet at speed.
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-tailLen, 0);
  const shoulder = -headR * taper;
  ctx.bezierCurveTo(shoulder, -tailWidth, headR, -bulgeY * 1.36, headR, 0);
  ctx.bezierCurveTo(headR, bulgeY * 1.36, shoulder, tailWidth, -tailLen, 0);
  ctx.closePath();
  ctx.fill();

  // Crisp subtle edge rim so pale jelly beads stay legible against bright pastel tiles
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = Math.max(0.65, radius * 0.12);
  ctx.stroke();

  // Inner luminous highlight ribbon along the upper meniscus
  const mAlpha = Math.max(0, Math.min(1, Number.isFinite(meniscusAlpha) ? meniscusAlpha : 0.85));
  if (mAlpha > 0.05) {
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = Math.max(0, Math.min(1, prevAlpha * mAlpha));
    ctx.fillStyle = highlightColor;
    ctx.beginPath();
    ctx.ellipse(
      headR * 0.04,
      -bulgeY * 0.36,
      Math.max(0.4, headR * 0.56),
      Math.max(0.3, bulgeY * 0.24),
      -0.18,
      0,
      Math.PI * 2,
    );
    ctx.fill();

    // Pinpoint specular sparkle near the leading nose
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(headR * 0.38, -bulgeY * 0.22, Math.max(0.35, headR * 0.18), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = prevAlpha;
  }
}

/**
 * Local -Y points away from the surface. Beads arc back toward the widening ring.
 */
export function drawDropletBounceSplat(
  ctx: Paint,
  radius: number,
  progress: number,
  color: string,
  highlightColor = '#ffffff',
) {
  if (!Number.isFinite(radius) || radius <= 0.35) return;
  const p = Math.max(0, Math.min(1, Number.isFinite(progress) ? progress : 0));
  const rx = radius * (1.1 + p * 1.45);
  const ry = Math.max(0.6, radius * (0.42 + p * 0.28));

  ctx.strokeStyle = highlightColor;
  ctx.lineWidth = Math.max(0.75, radius * 0.22 * (1 - p * 0.65));
  ctx.beginPath();
  ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();

  const beadR = Math.max(0.55, radius * 0.22 * (1 - p * 0.55));
  for (let i = -1; i <= 1; i++) {
    const bx = i * radius * (0.42 + 1.65 * p);
    const by = -radius * (0.3 + (2.1 - Math.abs(i) * 0.6) * 4 * p * (1 - p));
    ctx.fillStyle = i === 0 ? highlightColor : color;
    ctx.beginPath();
    ctx.arc(bx, by, beadR, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Multi-faceted cut sugar-crystal gem with shaded lower facet, bright prism bevel,
 * crisp edge rim, and optional grazing-angle 4-point sparkle glint.
 */
export function drawFacetedSugarCrystal(
  ctx: Paint,
  radius: number,
  facetScaleX: number,
  color: string,
  edgeColor = '#ffffff',
  glintAlpha = 0,
) {
  if (!Number.isFinite(radius) || radius <= 0.35) return;
  const sx = Math.max(0.45, Math.min(1, Number.isFinite(facetScaleX) ? facetScaleX : 1));
  const rx = radius * 0.82 * sx;
  const ry = radius * 1.18;

  // Base gem silhouette
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.lineTo(rx, -ry * 0.12);
  ctx.lineTo(rx * 0.62, ry * 0.76);
  ctx.lineTo(0, ry);
  ctx.lineTo(-rx * 0.62, ry * 0.76);
  ctx.lineTo(-rx, -ry * 0.12);
  ctx.closePath();
  ctx.fill();

  // Lower-right shadowed facet for crystal depth
  ctx.fillStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(rx, -ry * 0.12);
  ctx.lineTo(rx * 0.62, ry * 0.76);
  ctx.lineTo(0, ry);
  ctx.closePath();
  ctx.fill();

  // Upper-left bright prism highlight facet
  ctx.fillStyle = 'rgba(255, 255, 255, 0.62)';
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.lineTo(0, -ry * 0.05);
  ctx.lineTo(-rx, -ry * 0.12);
  ctx.closePath();
  ctx.fill();

  // Crisp inner table gleam
  ctx.fillStyle = edgeColor;
  ctx.beginPath();
  ctx.moveTo(0, -ry * 0.54);
  ctx.lineTo(rx * 0.32, -ry * 0.08);
  ctx.lineTo(0, ry * 0.24);
  ctx.lineTo(-rx * 0.32, -ry * 0.08);
  ctx.closePath();
  ctx.fill();

  // Delicate outer crystal outline so pale sugar gems stay crisp on bright backgrounds
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = Math.max(0.65, radius * 0.11);
  ctx.beginPath();
  ctx.moveTo(0, -ry);
  ctx.lineTo(rx, -ry * 0.12);
  ctx.lineTo(rx * 0.62, ry * 0.76);
  ctx.lineTo(0, ry);
  ctx.lineTo(-rx * 0.62, ry * 0.76);
  ctx.lineTo(-rx, -ry * 0.12);
  ctx.closePath();
  ctx.stroke();

  // Grazing-angle specular diamond glint
  const gAlpha = Math.max(0, Math.min(1, Number.isFinite(glintAlpha) ? glintAlpha : 0));
  if (gAlpha > 0.12) {
    const prevAlpha = ctx.globalAlpha;
    ctx.globalAlpha = Math.max(0, Math.min(1, prevAlpha * gAlpha));
    const gr = radius * (1.2 + gAlpha * 0.55);
    const gw = Math.max(0.65, radius * 0.18);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.moveTo(0, -gr);
    ctx.lineTo(gw, -gw);
    ctx.lineTo(gr * 0.85, 0);
    ctx.lineTo(gw, gw);
    ctx.lineTo(0, gr);
    ctx.lineTo(-gw, gw);
    ctx.lineTo(-gr * 0.85, 0);
    ctx.lineTo(-gw, -gw);
    ctx.closePath();
    ctx.fill();
    ctx.globalAlpha = prevAlpha;
  }
}

/**
 * Translucent hard-candy angular shard with beveled sugar glaze & crisp fracture outline.
 */
export function drawGlazedCandyShard(
  ctx: Paint,
  radius: number,
  seed: number,
  color: string,
  glazeColor = '#ffffff',
  glintAlpha = 0,
) {
  if (!Number.isFinite(radius) || radius <= 0.35) return;
  const s = Number.isFinite(seed) ? seed : 0;
  // Deterministic 5-corner irregular fractured candy shard silhouette
  const pts: Array<[number, number]> = [
    [-radius * (0.95 + 0.18 * Math.sin(s * 3.1)), -radius * 0.36],
    [radius * 0.12, -radius * (0.86 + 0.16 * Math.cos(s * 2.3))],
    [radius * (1.02 + 0.14 * Math.sin(s * 4.7)), -radius * 0.14],
    [radius * 0.54, radius * (0.74 + 0.14 * Math.cos(s * 1.9))],
    [-radius * 0.62, radius * (0.58 + 0.16 * Math.sin(s * 2.7))],
  ];

  // Candy body fill
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.fill();

  // Translucent inner sugar-glaze bevel
  ctx.fillStyle = glazeColor;
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = Math.max(0, Math.min(1, prevAlpha * 0.48));
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * 0.56, pts[0][1] * 0.62);
  ctx.lineTo(pts[1][0] * 0.72, pts[1][1] * 0.68);
  ctx.lineTo(pts[2][0] * 0.58, pts[2][1] * 0.5);
  ctx.lineTo(0, radius * 0.06);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = prevAlpha;

  // Sharp dark-tinted fracture rim for clear separation against both light & dark boards
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.28)';
  ctx.lineWidth = Math.max(0.7, radius * 0.13);
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  ctx.stroke();

  // Bright fractured top edge gleam
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = Math.max(0.65, radius * 0.12);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(pts[0][0] * 0.84, pts[0][1] * 0.84);
  ctx.lineTo(pts[1][0] * 0.88, pts[1][1] * 0.88);
  ctx.lineTo(pts[2][0] * 0.78, pts[2][1] * 0.78);
  ctx.stroke();

  const gAlpha = Math.max(0, Math.min(1, Number.isFinite(glintAlpha) ? glintAlpha : 0));
  if (gAlpha > 0.25) {
    ctx.globalAlpha = Math.max(0, Math.min(1, prevAlpha * gAlpha * 0.85));
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(pts[1][0] * 0.65, pts[1][1] * 0.65, Math.max(0.6, radius * 0.22), 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = prevAlpha;
  }
}

/**
 * Fluttering S-curved metallic candy-foil confetti ribbon with 3D helical foreshortening
 * and specular sheen sweep.
 */
export function drawFoilConfettiRibbon(
  ctx: Paint,
  length: number,
  width: number,
  flipScaleY: number,
  waveAmp: number,
  color: string,
  edgeColor = '#ffffff',
  sheenAlpha = 0.4,
) {
  if (!Number.isFinite(length) || !Number.isFinite(width) || length <= 0.8 || width <= 0.4) return;
  const sy = Math.max(0.32, Math.min(1, Number.isFinite(flipScaleY) ? flipScaleY : 0.82));
  const wave = Math.max(-1, Math.min(1, Number.isFinite(waveAmp) ? waveAmp : 0)) * width * 0.92;
  const halfL = length * 0.62;
  const halfW = Math.max(1.1, width * 0.64 * sy);

  // Subtle drop shadow band under the curving fold for crisp 3D twist depth
  ctx.fillStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.beginPath();
  ctx.moveTo(-halfL, -halfW + wave * 0.35 + halfW * 0.32);
  ctx.bezierCurveTo(-halfL * 0.35, -halfW - wave + halfW * 0.32, halfL * 0.35, -halfW + wave + halfW * 0.32, halfL, -halfW - wave * 0.35 + halfW * 0.32);
  ctx.lineTo(halfL, halfW - wave * 0.35 + halfW * 0.32);
  ctx.bezierCurveTo(halfL * 0.35, halfW + wave + halfW * 0.32, -halfL * 0.35, halfW - wave + halfW * 0.32, -halfL, halfW + wave * 0.35 + halfW * 0.32);
  ctx.closePath();
  ctx.fill();

  // Lush S-curved metallic foil ribbon strip
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-halfL, -halfW + wave * 0.35);
  ctx.bezierCurveTo(-halfL * 0.35, -halfW - wave, halfL * 0.35, -halfW + wave, halfL, -halfW - wave * 0.35);
  ctx.lineTo(halfL, halfW - wave * 0.35);
  ctx.bezierCurveTo(halfL * 0.35, halfW + wave, -halfL * 0.35, halfW - wave, -halfL, halfW + wave * 0.35);
  ctx.closePath();
  ctx.fill();

  // Bright diagonal metallic sheen band across the crest of the curve
  const sAlpha = Math.max(0.26, Math.min(1, Number.isFinite(sheenAlpha) ? sheenAlpha + 0.2 : 0.6));
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = Math.max(0, Math.min(1, prevAlpha * sAlpha));
  ctx.fillStyle = edgeColor;
  ctx.beginPath();
  ctx.moveTo(-halfL * 0.32, -halfW * 0.92);
  ctx.lineTo(halfL * 0.16, -halfW * 0.92);
  ctx.lineTo(halfL * 0.02, halfW * 0.92);
  ctx.lineTo(-halfL * 0.46, halfW * 0.92);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = prevAlpha;

  // Crisp light edge trim so confetti sparkles over dark & pastel boards alike
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.82)';
  ctx.lineWidth = Math.max(0.7, width * 0.16);
  ctx.beginPath();
  ctx.moveTo(-halfL, -halfW + wave * 0.35);
  ctx.bezierCurveTo(-halfL * 0.35, -halfW - wave, halfL * 0.35, -halfW + wave, halfL, -halfW - wave * 0.35);
  ctx.stroke();

  // Tiny trailing glitter fleck off the ribbon tip
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(halfL + Math.max(1.8, width * 0.45), -wave * 0.35, Math.max(0.8, width * 0.2), 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Delicate velvety blossom petal with soft tinted gradient wash, subtle notch,
 * silky center vein, and glistening dew-tip sparkle.
 */
export function drawBlossomPetalSpark(
  ctx: Paint,
  radius: number,
  tiltScaleY: number,
  color: string,
  edgeColor = '#ffffff',
  shimmerAlpha = 0.6,
) {
  if (!Number.isFinite(radius) || radius <= 0.35) return;
  const sy = Math.max(0.45, Math.min(1, Number.isFinite(tiltScaleY) ? tiltScaleY : 0.82));
  const rx = radius * 1.18;
  const ry = radius * 0.72 * sy;

  // Velvety linear gradient from saturated base to luminous pearlescent tip
  const grad = ctx.createLinearGradient(-rx, 0, rx, 0);
  grad.addColorStop(0, color);
  grad.addColorStop(0.62, color);
  grad.addColorStop(1, edgeColor);

  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-rx, 0);
  ctx.bezierCurveTo(-rx * 0.42, -ry * 1.38, rx * 0.56, -ry * 1.28, rx, -ry * 0.16);
  ctx.quadraticCurveTo(rx * 0.76, 0, rx, ry * 0.16);
  ctx.bezierCurveTo(rx * 0.56, ry * 1.28, -rx * 0.42, ry * 1.38, -rx, 0);
  ctx.closePath();
  ctx.fill();

  // Delicate silky center vein & soft inner blush instead of a flat oval hole
  const sAlpha = Math.max(0, Math.min(1, Number.isFinite(shimmerAlpha) ? shimmerAlpha : 0.6));
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = Math.max(0, Math.min(1, prevAlpha * Math.max(0.35, sAlpha)));
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.lineWidth = Math.max(0.6, radius * 0.09);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-rx * 0.78, 0);
  ctx.quadraticCurveTo(-rx * 0.1, -ry * 0.08, rx * 0.64, 0);
  ctx.stroke();

  // Fine upper highlight rim
  ctx.beginPath();
  ctx.moveTo(-rx * 0.6, -ry * 0.42);
  ctx.quadraticCurveTo(rx * 0.05, -ry * 0.85, rx * 0.65, -ry * 0.34);
  ctx.strokeStyle = edgeColor;
  ctx.lineWidth = Math.max(0.5, radius * 0.08);
  ctx.stroke();
  ctx.globalAlpha = prevAlpha;

  // Soft outer rim + glistening dewdrop glint on tip
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.66)';
  ctx.lineWidth = Math.max(0.55, radius * 0.09);
  ctx.beginPath();
  ctx.moveTo(-rx, 0);
  ctx.bezierCurveTo(-rx * 0.42, -ry * 1.38, rx * 0.56, -ry * 1.28, rx, -ry * 0.16);
  ctx.quadraticCurveTo(rx * 0.76, 0, rx, ry * 0.16);
  ctx.bezierCurveTo(rx * 0.56, ry * 1.28, -rx * 0.42, ry * 1.38, -rx, 0);
  ctx.closePath();
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(rx * 0.46, -ry * 0.24, Math.max(0.65, radius * 0.13), 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Multi-faceted irregular baked pastry/cookie/icing crumb cluster with toasted rim shading,
 * crisp sugar-crust ridge, and scattered micro-flake companions.
 */
export function drawPastryCrumb(
  ctx: Paint,
  radius: number,
  seed: number,
  color: string,
  highlightColor = '#fff7ed',
) {
  if (!Number.isFinite(radius) || radius <= 0.35) return;
  const s = Number.isFinite(seed) ? seed : 0;

  // Deterministic jagged 6-corner irregular cookie/icing crumb silhouette
  const pts: Array<[number, number]> = [];
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + s * 0.35;
    const rad = radius * (0.76 + 0.26 * Math.abs(Math.sin(s * 3.7 + i * 2.13)));
    pts.push([Math.cos(ang) * rad, Math.sin(ang) * rad * 0.86]);
  }
  const traceCrumb = () => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  };

  // Base crumb body
  ctx.fillStyle = color;
  traceCrumb();
  ctx.fill();

  // Warm toasted lower-right shadow facet for tactile 3D thickness
  ctx.fillStyle = 'rgba(28, 12, 4, 0.26)';
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(pts[0][0], pts[0][1]);
  ctx.lineTo(pts[1][0], pts[1][1]);
  ctx.lineTo(pts[2][0], pts[2][1]);
  ctx.closePath();
  ctx.fill();

  // Crispy upper-left sugar-crust highlight facet
  const prevAlpha = ctx.globalAlpha;
  ctx.globalAlpha = Math.max(0, Math.min(1, prevAlpha * 0.68));
  ctx.fillStyle = highlightColor;
  ctx.beginPath();
  ctx.moveTo(pts[3][0] * 0.85, pts[3][1] * 0.85);
  ctx.lineTo(pts[4][0] * 0.9, pts[4][1] * 0.9);
  ctx.lineTo(pts[5][0] * 0.85, pts[5][1] * 0.85);
  ctx.lineTo(0, -radius * 0.08);
  ctx.closePath();
  ctx.fill();
  ctx.globalAlpha = prevAlpha;

  // Fine baked speck grain texture across crumb face
  ctx.fillStyle = 'rgba(28, 12, 4, 0.3)';
  ctx.beginPath();
  ctx.arc(radius * 0.16, radius * 0.2, Math.max(0.45, radius * 0.12), 0, Math.PI * 2);
  ctx.arc(-radius * 0.22, radius * 0.12, Math.max(0.35, radius * 0.09), 0, Math.PI * 2);
  ctx.fill();

  // Crisp subtle edge rim
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.26)';
  ctx.lineWidth = Math.max(0.6, radius * 0.11);
  ctx.lineJoin = 'round';
  traceCrumb();
  ctx.stroke();

  // 3 scattered micro-crumb flakes trailing around the hero piece
  for (let fi = 0; fi < 3; fi++) {
    const fAng = s * 1.9 + fi * 2.15 + 0.4;
    const fDist = radius * (1.18 + (fi % 2) * 0.36);
    const fr = Math.max(0.55, radius * (0.28 - fi * 0.05));
    ctx.fillStyle = fi === 1 ? highlightColor : color;
    ctx.beginPath();
    ctx.arc(Math.cos(fAng) * fDist, Math.sin(fAng) * fDist, fr, 0, Math.PI * 2);
    ctx.fill();
  }
}

/**
 * Crisp 3-segment crackling electric micro-arc aligned from (-length, 0) to (0, 0).
 */
export function drawElectricMicroArc(
  ctx: Paint,
  length: number,
  width: number,
  seed: number,
  color: string,
  coreColor = '#ffffff',
) {
  if (!Number.isFinite(length) || length <= 1) return;
  const w = Math.max(0.7, Number.isFinite(width) ? width : 1.5);
  const s = Number.isFinite(seed) ? seed : 0;
  const j1 = Math.sin(s * 7.3) * Math.min(length * 0.26, w * 2.2);
  const j2 = Math.cos(s * 11.7) * Math.min(length * 0.24, w * 2.0);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Outer electric aura stroke
  ctx.strokeStyle = color;
  ctx.lineWidth = w * 1.45;
  ctx.beginPath();
  ctx.moveTo(-length, 0);
  ctx.lineTo(-length * 0.64, j1);
  ctx.lineTo(-length * 0.3, j2);
  ctx.lineTo(0, 0);
  ctx.stroke();

  // Crisp white-hot core filament
  ctx.strokeStyle = coreColor;
  ctx.lineWidth = Math.max(0.6, w * 0.52);
  ctx.beginPath();
  ctx.moveTo(-length * 0.92, 0);
  ctx.lineTo(-length * 0.64, j1);
  ctx.lineTo(-length * 0.3, j2);
  ctx.lineTo(0, 0);
  ctx.stroke();
}

/** Concave sugar glint with longer vertical points and a bright, inset heart. */
function fillGlint(ctx: Paint, x: number, y: number, r: number, color: string) {
  const w = r * 0.76;
  const pinch = r * 0.08;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x + pinch, y - pinch, x + w, y);
  ctx.quadraticCurveTo(x + pinch, y + pinch, x, y + r);
  ctx.quadraticCurveTo(x - pinch, y + pinch, x - w, y);
  ctx.quadraticCurveTo(x - pinch, y - pinch, x, y - r);
  ctx.fill();
}

export function drawSugarStar(ctx: Paint, radius: number, color: string, core: string, echo = 0) {
  if (radius <= 0.35) return;
  fillGlint(ctx, 0, 0, radius, color);
  fillGlint(ctx, 0, 0, radius * 0.74, core);
  if (echo > 0.05) fillGlint(ctx, radius * 0.63, -radius * 0.54, radius * 0.35 * echo, '#fff');
}

/** A rounded bulb narrows into a curved neck, then pulls free as a bead.
 * Local +X is the direction of travel. */
export function drawSyrupJet(
  ctx: Paint, reach: number, length: number, r: number, bend: number, color: string, light: string,
) {
  const tip = reach + r;
  const tail = reach - length - r;
  const shoulder = reach - r * 0.55;
  ctx.beginPath();
  ctx.moveTo(tail, bend);
  ctx.bezierCurveTo(tail + length * 0.55, bend - r * 0.22, shoulder, -r * 1.25, reach, -r);
  ctx.bezierCurveTo(tip + r * 0.34, -r, tip + r * 0.34, r, reach, r);
  ctx.bezierCurveTo(shoulder, r, tail + length * 0.45, bend + r * 0.16, tail, bend);
  ctx.fillStyle = color;
  ctx.fill();

  // A shaded lip and a thin reflection on the other shoulder.
  ctx.beginPath();
  ctx.moveTo(tip, 0);
  ctx.quadraticCurveTo(reach, r * 0.9, shoulder - length * 0.4, r * 0.38 + bend * 0.35);
  ctx.quadraticCurveTo(tip, r * 1.72, tip, 0);
  ctx.fillStyle = 'rgba(48, 13, 72, 0.21)';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(reach - length * 0.64, bend * 0.54 - r * 0.26);
  ctx.quadraticCurveTo(shoulder, -r * 1.15, reach + r * 0.48, -r * 0.36);
  ctx.quadraticCurveTo(shoulder, -r * 0.3, reach - length * 0.64, bend * 0.54 - r * 0.26);
  ctx.fillStyle = light;
  ctx.fill();
  ctx.beginPath();
  ctx.arc(reach + r * 0.25, -r * 0.43, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = '#fff';
  ctx.fill();
}
