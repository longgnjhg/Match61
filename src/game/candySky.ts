// Static scenery is painted once into the world backdrop cache on resize or theme change.
const TAU = Math.PI * 2;

function cloud(
  ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, underside: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const icing = ctx.createLinearGradient(0, -60, 0, 24);
  icing.addColorStop(0, '#fffef5');
  icing.addColorStop(0.42, '#fff4fc');
  icing.addColorStop(1, underside);
  ctx.fillStyle = icing;
  ctx.beginPath();
  ctx.moveTo(-108, 0);
  ctx.bezierCurveTo(-109, -17, -91, -27, -76, -23);
  ctx.bezierCurveTo(-73, -45, -50, -50, -34, -40);
  ctx.bezierCurveTo(-18, -78, 42, -72, 45, -30);
  ctx.bezierCurveTo(67, -42, 89, -25, 87, -10);
  ctx.bezierCurveTo(122, -10, 117, 18, 88, 20);
  ctx.bezierCurveTo(20, 26, -109, 32, -108, 0);
  ctx.fill();
  ctx.strokeStyle = '#fffdf8aa';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.restore();
}

function lollipop(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number, angle: number, color: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(r, r);
  ctx.fillStyle = '#e9c3eb';
  ctx.fillRect(-0.095, 0, 0.19, 5);
  ctx.fillStyle = '#fff9ef';
  ctx.fillRect(-0.08, 0, 0.1, 5);
  ctx.beginPath();
  ctx.arc(0, 0, 1, 0, TAU);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = '#fff1f4';
  ctx.lineWidth = 0.06;
  ctx.stroke();
  ctx.clip();
  ctx.beginPath();
  ctx.lineCap = 'round';
  for (let i = 0; i <= 120; i++) {
    const a = i * 0.15;
    const d = a * 0.065;
    ctx.lineTo(Math.cos(a) * d, Math.sin(a) * d);
  }
  ctx.strokeStyle = '#fff8ec';
  ctx.lineWidth = 0.19;
  ctx.stroke();
  const gloss = ctx.createRadialGradient(-0.3, -0.36, 0, 0, 0, 1);
  gloss.addColorStop(0, '#ffffff80');
  gloss.addColorStop(0.7, '#ffffff00');
  gloss.addColorStop(1, '#a4218740');
  ctx.fillStyle = gloss;
  ctx.fillRect(-1, -1, 2, 2);
  ctx.beginPath();
  ctx.arc(0, 0, 0.82, 3.77, 4.42);
  ctx.strokeStyle = '#ffffffd9';
  ctx.lineWidth = 0.1;
  ctx.stroke();
  ctx.restore();
}

// Vanilla wafer towers with scalloped icing and spiral candy roofs.
function turret(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number, plum: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  const wall = ctx.createLinearGradient(-23, 0, 23, 0);
  wall.addColorStop(0, '#eb9dba');
  wall.addColorStop(0.22, '#fff4d1');
  wall.addColorStop(0.5, '#fff0d9');
  wall.addColorStop(1, '#efa2b5');
  ctx.fillStyle = wall;
  ctx.fillRect(-23, -76, 46, 108);
  ctx.fillStyle = '#dc709877';
  ctx.fillRect(-23, -76, 46, 14);
  ctx.fillStyle = '#9661cb';
  ctx.strokeStyle = '#fff9da';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-8, -25);
  ctx.lineTo(-8, -42);
  ctx.bezierCurveTo(-8, -55, 8, -55, 8, -42);
  ctx.lineTo(8, -25);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  const roof = ctx.createLinearGradient(-30, -98, 30, -98);
  roof.addColorStop(0, plum ? '#9055cd' : '#e94a85');
  roof.addColorStop(0.38, plum ? '#dc98ff' : '#ff9eaf');
  roof.addColorStop(1, plum ? '#6948c5' : '#d72b72');
  ctx.fillStyle = roof;
  ctx.beginPath();
  ctx.moveTo(-30, -76);
  ctx.quadraticCurveTo(-13, -93, -3, -135);
  ctx.quadraticCurveTo(0, -142, 3, -135);
  ctx.quadraticCurveTo(13, -93, 30, -76);
  ctx.closePath();
  ctx.fill();
  ctx.save();
  ctx.clip();
  ctx.strokeStyle = '#fff6dfbb';
  ctx.lineWidth = 7;
  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    ctx.moveTo(-32, -73 - i * 17);
    ctx.quadraticCurveTo(0, -72 - i * 17, 32, -107 - i * 17);
  }
  ctx.stroke();
  ctx.restore();
  ctx.strokeStyle = '#fff8ee';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(-28, -76);
  for (let i = -28; i < 28; i += 14) ctx.quadraticCurveTo(i + 7, -64, i + 14, -76);
  ctx.stroke();
  ctx.fillStyle = '#ffce42';
  ctx.beginPath();
  ctx.arc(0, -137, 6, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function candyPalace(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#ffdaaf';
  ctx.fillRect(-58, -60, 116, 66);
  ctx.fillStyle = '#f33379';
  ctx.beginPath();
  ctx.moveTo(0, -207);
  ctx.bezierCurveTo(18, -219, 26, -192, 50, -202);
  ctx.bezierCurveTo(28, -170, 17, -201, 0, -185);
  ctx.fill();
  ctx.fillStyle = '#df894a';
  ctx.fillRect(-1, -210, 3, 48);
  turret(ctx, 0, -22, 1.08, false);
  turret(ctx, -54, 0, 0.78, true);
  turret(ctx, 54, 0, 0.78, true);
  ctx.fillStyle = '#f584af';
  ctx.fillRect(-34, -33, 68, 53);
  ctx.fillStyle = '#a755ae';
  ctx.beginPath();
  ctx.arc(0, -4, 14, Math.PI, TAU);
  ctx.lineTo(14, 24);
  ctx.lineTo(-14, 24);
  ctx.fill();
  ctx.strokeStyle = '#ffebb5';
  ctx.lineWidth = 5;
  ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    ctx.fillStyle = '#fff6e6';
    ctx.fillRect(14 * i - 5, -42, 10, 12);
  }
  ctx.restore();
}

// The icing follows the tangent of the hill. Place sugar sprinkles below it.
function frostedHill(ctx: CanvasRenderingContext2D, x: number, y: number, radius: number, mint: boolean) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(radius, radius);
  const cake = ctx.createRadialGradient(-0.25, -0.62, 0, 0, -0.45, 1.18);
  cake.addColorStop(0, mint ? '#90ffe6' : '#ffb6d2');
  cake.addColorStop(1, mint ? '#28a8d8' : '#e252ad');
  ctx.fillStyle = cake;
  ctx.beginPath();
  ctx.arc(0, 0, 1, Math.PI, TAU);
  ctx.fill();
  ctx.strokeStyle = '#fff8f0';
  ctx.lineCap = 'round';
  ctx.lineWidth = 0.145;
  ctx.beginPath();
  ctx.arc(0, 0, 0.94, Math.PI, TAU);
  ctx.stroke();
  for (let i = 1; i < 16; i++) {
    const a = Math.PI * (1 + i / 16);
    const dx = Math.cos(a);
    const dy = Math.sin(a);
    ctx.lineWidth = 0.125;
    ctx.strokeStyle = '#fff8f0';
    ctx.beginPath();
    ctx.moveTo(0.92 * dx, 0.92 * dy);
    ctx.lineTo(0.92 * dx, 0.92 * dy + 0.05 * (1 + Math.sin(i * 4)));
    ctx.stroke();
    ctx.strokeStyle = ['#ffec86', '#fff2ec', '#ff6894', '#9467db'][i % 4];
    ctx.lineWidth = 0.023;
    ctx.beginPath();
    const d = 0.63 + 0.09 * Math.sin(i * 5.6);
    ctx.moveTo(d * dx, d * dy);
    ctx.lineTo(d * dx + 0.044 * Math.cos(i * 2), d * dy + 0.044 * Math.sin(i * 2));
    ctx.stroke();
  }
  ctx.restore();
}

export function drawCandySky(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const unit = Math.min(w, h);
  const s = unit / 420;
  ctx.save();
  // Keep the illustrated valley visible through the haze. Anchor the arch to the
  // short side so it stays round on phones and doesn't grow to cover a wide screen.
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, '#3899f8e6');
  sky.addColorStop(0.25, '#70e5ffe0');
  sky.addColorStop(0.56, '#fff2d998');
  sky.addColorStop(0.8, '#ffb0dfda');
  sky.addColorStop(1, '#bd81f9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);

  const radius = unit * 0.56;
  const cy = h * 0.14 + radius;
  const bands = ['#ff88ab', '#ffbc83', '#ffef93', '#91f5ca', '#85ceff', '#ce9dff'];
  ctx.lineWidth = unit * 0.018 + 0.5;

  bands.forEach((color, i) => {
    const mist = ctx.createLinearGradient(0, cy - radius, 0, cy);
    mist.addColorStop(0, color + 'e0');
    mist.addColorStop(0.48, color + 'a0');
    mist.addColorStop(0.86, color + '00');
    ctx.strokeStyle = mist;
    ctx.beginPath();
    ctx.arc(w / 2, cy, radius - i * unit * 0.018, Math.PI, TAU);
    ctx.stroke();
  });

  ctx.globalAlpha = 0.96;
  cloud(ctx, w / 2 - unit * 0.48, cy - unit * 0.18, s, '#a7d8ff');
  cloud(ctx, w / 2 + unit * 0.48, cy - unit * 0.23, s * 0.83, '#bfcaff');
  cloud(ctx, w * 0.07, h * 0.21, s * 0.58, '#bedbff');
  cloud(ctx, w * 0.96, h * 0.16, s * 0.42, '#c8d8ff');

  // A distant bank of mist fills the gap below the controls.
  const bank = ctx.createLinearGradient(0, h - unit * 0.28, 0, h);
  bank.addColorStop(0, '#ffe0fb');
  bank.addColorStop(1, '#d792f6');
  ctx.fillStyle = bank;
  ctx.beginPath();
  ctx.moveTo(0, h - unit * 0.27);
  ctx.quadraticCurveTo(w * 0.5, h + unit * 0.15, w, h - unit * 0.27);
  ctx.lineTo(w, h);
  ctx.lineTo(0, h);
  ctx.fill();

  // The scenery frames the play area and recedes behind narrow boards.
  if (w > h) {
    const palaceScale = Math.min(unit / 675, w / 860);
    ctx.globalAlpha = 0.88;
    candyPalace(ctx, w * 0.135, h - unit * 0.441, palaceScale);
    cloud(ctx, w * 0.135, h - unit * 0.338, s * 0.86, '#e599f2');
    ctx.globalAlpha = 1;
    lollipop(ctx, w - unit * 0.205, h - unit * 0.5, unit * 0.085, -0.2, '#a574ef');
    lollipop(ctx, w - unit * 0.085, h - unit * 0.56, unit * 0.06, 0.32, '#ff9b5b');
  }

  // Two depths of candy trees emerge from the banks of cotton candy.
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.translate(side === 1 ? 0 : w, h);
    ctx.scale(side, 1);
    const offset = side === 1 ? 0 : unit * 0.06;
    if (w <= h) {
      ctx.globalAlpha = 0.56;
      lollipop(ctx, 0.23 * unit, -unit * 0.42 - offset, unit * 0.057, 0.15, '#b08aff');
    }
    ctx.globalAlpha = 1;
    cloud(ctx, 0.16 * unit, -unit * 0.22, s * 1.36, '#f8a8d9');
    lollipop(ctx, 0.071 * unit, -unit * 0.34 + offset, unit * 0.093, -0.25, '#ff598f');
    frostedHill(ctx, 0, 0, unit * 0.255, side === 1);
    frostedHill(ctx, 0.23 * unit, 0, unit * 0.165, side !== 1);
    cloud(ctx, unit * 0.28, unit * 0.062, s * 1.17, '#efb4ff');
    ctx.restore();
  }
  ctx.restore();
}

function lotus(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = '#459fa2';
  ctx.beginPath();
  ctx.ellipse(0, 7, 54, 8, 0, 0, TAU);
  ctx.fill();
  ctx.fillStyle = '#73deb4';
  ctx.beginPath();
  ctx.ellipse(0, 4, 54, 8, 0, 0, TAU);
  ctx.fill();
  for (const i of [0, -1, 1, -2, 2, -3, 3]) {
    ctx.save();
    ctx.rotate(i * 0.42);
    const petal = ctx.createLinearGradient(0, 0, 0, -45);
    petal.addColorStop(0, '#ff4279');
    petal.addColorStop(0.65, '#ff94be');
    petal.addColorStop(1, '#fff6c8');
    ctx.fillStyle = petal;
    ctx.beginPath();
    ctx.moveTo(0, 1);
    ctx.quadraticCurveTo(-25, -13, 0, -48);
    ctx.quadraticCurveTo(23, -15, 0, 1);
    ctx.fill();
    ctx.strokeStyle = '#fff4d9b3';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.restore();
  }
  ctx.fillStyle = '#ffe177';
  ctx.beginPath();
  ctx.ellipse(0, -5, 12, 6, 0, 0, TAU);
  ctx.fill();
  ctx.restore();
}

function iceSpire(ctx: CanvasRenderingContext2D, x: number, y: number, height: number, tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(height, height);
  ctx.beginPath();
  ctx.moveTo(-0.16, 0);
  ctx.lineTo(-0.16, -0.78);
  ctx.lineTo(0, -1);
  ctx.lineTo(0.16, -0.78);
  ctx.lineTo(0.16, 0);
  ctx.closePath();
  const prism = ctx.createLinearGradient(-0.16, 0, 0.16, 0);
  prism.addColorStop(0, '#78b7fc');
  prism.addColorStop(0.4, '#9ef4ff');
  prism.addColorStop(0.41, '#cbfaff');
  prism.addColorStop(0.72, '#e0ecff');
  prism.addColorStop(0.73, '#9792fd');
  prism.addColorStop(1, '#94c5ff');
  ctx.fillStyle = prism;
  ctx.fill();
  ctx.strokeStyle = '#efffff';
  ctx.lineWidth = 0.016;
  ctx.stroke();
  ctx.fillStyle = '#ffffffab';
  ctx.beginPath();
  ctx.moveTo(-0.16, -0.78);
  ctx.lineTo(0, -1);
  ctx.lineTo(0.16, -0.78);
  ctx.lineTo(0.07, -0.61);
  ctx.fill();
  ctx.restore();
}

// Compose the two later worlds from the horizon outwards. The bright detail
// lives at the edges, leaving an even field behind the translucent board.
export function drawCandyLake(ctx: CanvasRenderingContext2D, w: number, h: number, frost: boolean) {
  const unit = Math.min(w, h);
  const horizon = h * 0.68;
  const sunsetX = w * 0.24;
  const sunsetY = h * 0.28;
  ctx.save();
  const sky = ctx.createLinearGradient(0, 0, 0, h);
  sky.addColorStop(0, frost ? '#5442b8' : '#f4808c');
  sky.addColorStop(0.32, frost ? '#699cfa' : '#ffb473');
  sky.addColorStop(0.6, frost ? '#acf3ff' : '#ffecac');
  sky.addColorStop(1, frost ? '#978bed' : '#ea87a7');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h);
  const halo = ctx.createRadialGradient(sunsetX, sunsetY, 0, sunsetX, sunsetY, unit * 0.38);
  halo.addColorStop(0, '#ffffef');
  halo.addColorStop(0.27, frost ? '#e1fffb' : '#fff8bf');
  halo.addColorStop(0.28, frost ? '#dbfcff88' : '#fff185b0');
  halo.addColorStop(1, '#fff9ee00');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, w, h);
  if (frost) {
    // Soft ribbon of northern aurora across the upper frost sky so Boss & frost chapters feel crisp and atmospheric
    ctx.save();
    const aurora = ctx.createLinearGradient(w * 0.08, h * 0.04, w * 0.92, h * 0.34);
    aurora.addColorStop(0, 'rgba(103, 232, 249, 0)');
    aurora.addColorStop(0.28, 'rgba(110, 231, 183, 0.24)');
    aurora.addColorStop(0.54, 'rgba(165, 243, 252, 0.28)');
    aurora.addColorStop(0.78, 'rgba(216, 180, 254, 0.22)');
    aurora.addColorStop(1, 'rgba(192, 132, 252, 0)');
    ctx.strokeStyle = aurora;
    ctx.lineWidth = Math.max(18, unit * 0.065);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.04, h * 0.22);
    ctx.bezierCurveTo(w * 0.32, h * 0.05, w * 0.64, h * 0.27, w * 0.96, h * 0.11);
    ctx.stroke();

    // Subtle crisp starlight glints high in the frost sky
    const starCoords = [
      [0.12, 0.09, 2.2],
      [0.36, 0.07, 1.7],
      [0.58, 0.12, 2.4],
      [0.74, 0.08, 1.8],
      [0.86, 0.16, 2.1],
      [0.64, 0.21, 1.5],
      [0.18, 0.19, 1.6],
    ];
    for (const [sx, sy, sr] of starCoords) {
      ctx.fillStyle = 'rgba(240, 253, 255, 0.78)';
      ctx.beginPath();
      ctx.arc(w * sx, h * sy, sr, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  const shade = frost ? '#adc4fe' : '#ffae8f';
  cloud(ctx, w * 0.05, h * 0.31, unit / 470, shade);
  cloud(ctx, w * 0.9, h * 0.29, unit / 388, shade);
  cloud(ctx, w * 0.67, h * 0.36, unit / 690, shade);
  // Receding scoops with a pale sugar cap.
  for (let layer = 0; layer < 2; layer++) {
    const radius = unit * (layer ? 0.19 : 0.15);
    const base = frost ? ['#a5a4fd', '#726ad6'] : ['#ffac7d', '#e87889'];
    for (let i = 0; i * radius * 1.55 < w + radius; i++) {
      const cx = radius * (i * 1.55 + layer * 0.5);
      const ry = unit * (0.15 + 0.055 * Math.cos(4 * i + layer) - layer * 0.064);
      const top = horizon - ry;
      const hill = ctx.createLinearGradient(0, top, 0, horizon);
      hill.addColorStop(0, frost ? '#eeffff' : '#fff6ce');
      hill.addColorStop(0.15, frost ? '#adf4ff' : '#ffda85');
      hill.addColorStop(0.17, base[layer]);
      hill.addColorStop(1, frost ? '#8b8be3' : '#f99e9c');
      ctx.fillStyle = hill;
      ctx.beginPath();
      ctx.ellipse(cx, horizon, radius, ry, 0, Math.PI, TAU);
      ctx.fill();
    }
  }
  const water = ctx.createLinearGradient(0, horizon, 0, h);
  water.addColorStop(0, frost ? '#c2f8ff' : '#ffe4a7');
  water.addColorStop(0.4, frost ? '#81cefa' : '#ffaba1');
  water.addColorStop(1, frost ? '#8c82eb' : '#bc75c1');
  ctx.fillStyle = water;
  ctx.fillRect(0, horizon, w, h - horizon);
  ctx.fillStyle = '#fffbe699';
  for (let i = 0; i < 34; i++) {
    ctx.beginPath();
    ctx.ellipse(w * ((i * 0.382) % 1), horizon + (h - horizon) * (i / 34) ** 1.25,
      unit * (0.023 + (i % 4) * 0.016), unit * 0.002, 0, 0, TAU);
    ctx.fill();
  }
  for (const side of [-1, 1]) {
    const edge = side < 0 ? 0 : w;
    if (frost) {
      for (let n = 0; n < 3; n++) {
        iceSpire(ctx, edge - side * unit * 0.07, h * 0.88, unit * (0.34 - n * 0.06), side * (0.31 * n - 0.13));
      }
      cloud(ctx, edge - side * unit * 0.05, h * 0.9, unit / 390, '#b5aaff');
    } else {
      lotus(ctx, edge - side * w * 0.18, h * 0.735, unit / 880);
      lotus(ctx, edge - side * unit * 0.075, h * (side < 0 ? 0.9 : 0.86), unit / 395);
    }
  }
  ctx.restore();
}
