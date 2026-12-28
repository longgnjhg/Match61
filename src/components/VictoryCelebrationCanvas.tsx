import { drawRoyalShockwave } from '../game/royalEffects';
import { drawSkyBlast, drawSkyCrystal, drawSkyDebris, drawSkyFireWave, drawSkyGlow, drawSkyStar, drawSkyTrail } from '../game/skyVfx';
import React, { useEffect, useRef } from 'react';
import {
  computeVictorySparkleVisual,
  createVictoryCannonBurst,
  createVictoryFireworkRocket,
  createVictoryGoldSparkles,
  createVictoryMuzzleFlash,
  detonateVictoryFirework,
  stepVictoryConfettiPiece,
  stepVictoryFireworkRocket,
  stepVictoryFireworkSpark,
  type VictoryCelebrationTier,
  type VictoryConfettiPiece,
  type VictoryFireworkBurstRing,
  type VictoryFireworkRocket,
  type VictoryFireworkSpark,
  type VictoryGoldSparkle,
  type VictoryMuzzleFlash,
} from '../game/animation';
import { soundEngine } from '../game/sound';

interface VictoryCelebrationCanvasProps {
  active: boolean;
  seed?: number;
  tier?: VictoryCelebrationTier;
}

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  size: number,
): void {
  const inner = size * 0.24;
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.quadraticCurveTo(inner * 0.4, -inner * 0.4, size, 0);
  ctx.quadraticCurveTo(inner * 0.4, inner * 0.4, 0, size);
  ctx.quadraticCurveTo(-inner * 0.4, inner * 0.4, -size, 0);
  ctx.quadraticCurveTo(-inner * 0.4, -inner * 0.4, 0, -size);
  ctx.closePath();
}

function drawCandyWrap(
  ctx: CanvasRenderingContext2D,
  piece: VictoryConfettiPiece,
  baseColor: string,
): void {
  const hw = piece.width * 0.52;
  const hh = piece.height * 0.56;
  const coreRx = hw * 0.56;
  const coreRy = hh * 0.92;

  // Twisted foil wrapper wings (left & right crimped ends)
  ctx.fillStyle = piece.secondaryColor;
  ctx.beginPath();
  ctx.moveTo(-coreRx * 0.8, 0);
  ctx.lineTo(-hw * 1.12, -hh * 0.85);
  ctx.lineTo(-hw * 0.96, 0);
  ctx.lineTo(-hw * 1.12, hh * 0.85);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(coreRx * 0.8, 0);
  ctx.lineTo(hw * 1.12, -hh * 0.85);
  ctx.lineTo(hw * 0.96, 0);
  ctx.lineTo(hw * 1.12, hh * 0.85);
  ctx.closePath();
  ctx.fill();

  // Plump glazed candy center
  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, coreRx, coreRy, 0, 0, Math.PI * 2);
  ctx.fill();

  // Crisp diagonal candy stripe & specular sugar gloss
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(0, 0, coreRx, coreRy, 0, 0, Math.PI * 2);
  ctx.clip();
  ctx.strokeStyle = 'rgba(255,255,255,0.72)';
  ctx.lineWidth = Math.max(1, piece.height * 0.22);
  ctx.beginPath();
  ctx.moveTo(-coreRx * 0.35, -coreRy);
  ctx.lineTo(coreRx * 0.35, coreRy);
  ctx.stroke();
  ctx.restore();

  ctx.fillStyle = 'rgba(255,255,255,0.82)';
  ctx.beginPath();
  ctx.ellipse(-coreRx * 0.28, -coreRy * 0.34, coreRx * 0.24, coreRy * 0.16, -0.35, 0, Math.PI * 2);
  ctx.fill();
}

function drawGummyHeart(
  ctx: CanvasRenderingContext2D,
  piece: VictoryConfettiPiece,
  baseColor: string,
): void {
  const s = piece.width * 0.56;
  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.moveTo(0, s * 0.86);
  ctx.bezierCurveTo(-s * 1.15, s * 0.15, -s * 1.05, -s * 0.88, 0, -s * 0.32);
  ctx.bezierCurveTo(s * 1.05, -s * 0.88, s * 1.15, s * 0.15, 0, s * 0.86);
  ctx.closePath();
  ctx.fill();

  // Soft translucent gummy highlight arc
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.beginPath();
  ctx.ellipse(-s * 0.34, -s * 0.24, s * 0.24, s * 0.13, -0.55, 0, Math.PI * 2);
  ctx.fill();
}

function drawSugarSprinkle(
  ctx: CanvasRenderingContext2D,
  piece: VictoryConfettiPiece,
  baseColor: string,
): void {
  const hw = piece.width * 0.5;
  const r = Math.max(1.2, piece.height * 0.48);
  const bodyHalf = Math.max(0.4, hw - r);

  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.arc(-bodyHalf, 0, r, Math.PI * 0.5, Math.PI * 1.5);
  ctx.arc(bodyHalf, 0, r, -Math.PI * 0.5, Math.PI * 0.5);
  ctx.closePath();
  ctx.fill();

  // Sugar glaze ridge highlight
  ctx.strokeStyle = 'rgba(255,255,255,0.78)';
  ctx.lineWidth = Math.max(0.8, r * 0.42);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-bodyHalf * 0.72, -r * 0.32);
  ctx.lineTo(bodyHalf * 0.72, -r * 0.32);
  ctx.stroke();
}

function drawLollipopSwirl(
  ctx: CanvasRenderingContext2D,
  piece: VictoryConfettiPiece,
  baseColor: string,
): void {
  const r = piece.width * 0.48;
  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fill();

  // Frosted white candy swirl spiral
  ctx.strokeStyle = 'rgba(255,255,255,0.88)';
  ctx.lineWidth = Math.max(1, r * 0.26);
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let step = 0; step <= 14; step++) {
    const t = step / 14;
    const angle = t * Math.PI * 2.6;
    const sr = t * r * 0.76;
    const sx = Math.cos(angle) * sr;
    const sy = Math.sin(angle) * sr;
    if (step === 0) ctx.moveTo(sx, sy);
    else ctx.lineTo(sx, sy);
  }
  ctx.stroke();

  // Crisp glossy rim glint
  ctx.fillStyle = 'rgba(255,255,255,0.85)';
  ctx.beginPath();
  ctx.arc(-r * 0.34, -r * 0.34, Math.max(0.8, r * 0.16), 0, Math.PI * 2);
  ctx.fill();
}

function drawConfettiShape(
  ctx: CanvasRenderingContext2D,
  piece: VictoryConfettiPiece,
  baseColor: string,
): void {
  if (piece.shape === 'candy-wrap') {
    drawCandyWrap(ctx, piece, baseColor);
    return;
  }

  if (piece.shape === 'gummy-heart') {
    drawGummyHeart(ctx, piece, baseColor);
    ctx.strokeStyle = 'rgba(20, 8, 36, 0.32)';
    ctx.lineWidth = 0.75;
    ctx.stroke();
    return;
  }

  if (piece.shape === 'sprinkle') {
    drawSugarSprinkle(ctx, piece, baseColor);
    return;
  }

  if (piece.shape === 'lollipop-swirl') {
    drawLollipopSwirl(ctx, piece, baseColor);
    ctx.strokeStyle = 'rgba(20, 8, 36, 0.28)';
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.arc(0, 0, piece.width * 0.48, 0, Math.PI * 2);
    ctx.stroke();
    return;
  }

  const hw = piece.width * 0.5;
  const hh = piece.height * 0.5;
  ctx.fillStyle = baseColor;

  if (piece.shape === 'foil-circle') {
    ctx.beginPath();
    ctx.arc(0, 0, hw * 0.85, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (piece.shape === 'diamond') {
    ctx.beginPath();
    ctx.moveTo(0, -hh * 1.15);
    ctx.lineTo(hw, 0);
    ctx.lineTo(0, hh * 1.15);
    ctx.lineTo(-hw, 0);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (piece.shape === 'star') {
    drawFourPointStar(ctx, hw * 1.15);
    ctx.fill();
    return;
  }

  if (piece.shape === 'ribbon') {
    drawSkyDebris(ctx, piece.height * 0.7, piece.tiltAngle / 1.9, baseColor, piece.isGoldFoil ? '#fffbeb' : piece.secondaryColor);
    return;
  }

  ctx.fillRect(-hw, -hh, piece.width, piece.height);
}

export const VictoryCelebrationCanvas: React.FC<VictoryCelebrationCanvasProps> = ({
  active,
  seed = 1,
  tier = 'standard',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!active) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const isHighTier = tier === 'high-tier' || tier === 'boss';
    const isBoss = tier === 'boss';

    let width = window.innerWidth || 1280;
    let height = window.innerHeight || 800;
    let dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth || 1280;
      height = window.innerHeight || 800;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
    };
    resize();

    const pieces: VictoryConfettiPiece[] = [];
    const flashes: VictoryMuzzleFlash[] = [];
    const fireworkRockets: VictoryFireworkRocket[] = [];
    const fireworkSparks: VictoryFireworkSpark[] = [];
    const fireworkRings: VictoryFireworkBurstRing[] = [];
    const sparkles: VictoryGoldSparkle[] = createVictoryGoldSparkles(
      width,
      height,
      isBoss ? 30 : isHighTier ? 26 : 22,
      seed + 19,
    );

    const maxPieces = isBoss ? 155 : isHighTier ? 140 : 120;
    const maxFireworkSparks = isBoss ? 260 : 185;

    const fireTwinCannons = (volleyIdx: number, countPerSide = 22) => {
      pieces.push(
        ...createVictoryCannonBurst(width, height, 'left', volleyIdx, countPerSide, seed, tier),
        ...createVictoryCannonBurst(width, height, 'right', volleyIdx, countPerSide, seed, tier),
      );
      flashes.push(
        createVictoryMuzzleFlash(width, height, 'left', volleyIdx),
        createVictoryMuzzleFlash(width, height, 'right', volleyIdx),
      );
      if (pieces.length > maxPieces) {
        pieces.splice(0, pieces.length - maxPieces);
      }
    };

    const launchFirework = (side: 'left' | 'right', salvoIdx: number) => {
      fireworkRockets.push(
        createVictoryFireworkRocket(width, height, side, salvoIdx, tier, seed + 53),
      );
    };

    const triggerDetonation = (rocket: VictoryFireworkRocket, playSound: boolean) => {
      const burst = detonateVictoryFirework(rocket, tier, seed + 89);
      fireworkSparks.push(...burst.sparks);
      fireworkRings.push(burst.ring);
      if (fireworkSparks.length > maxFireworkSparks) {
        fireworkSparks.splice(0, fireworkSparks.length - maxFireworkSparks);
      }
      if (playSound) {
        const pan = rocket.side === 'left' ? -0.45 : 0.45;
        soundEngine.playVictoryFireworkBurst(isBoss ? 1.05 : 0.85, pan);
      }
    };

    const renderFrame = (timeSec: number) => {
      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // 1. Celebratory warm golden aura halo + soft rotating sunrays (enriched for high-tier/boss)
      const auraAlpha = (isBoss ? 0.32 : isHighTier ? 0.28 : 0.24) + 0.06 * Math.sin(timeSec * 2.4);
      const auraGrad = ctx.createRadialGradient(
        width * 0.5,
        height * 0.48,
        24,
        width * 0.5,
        height * 0.48,
        Math.max(width, height) * 0.58,
      );
      auraGrad.addColorStop(0, 'rgba(253, 224, 71, 0.03)');
      auraGrad.addColorStop(0.32, `rgba(253, 224, 71, ${(auraAlpha * 0.92).toFixed(3)})`);
      auraGrad.addColorStop(
        0.58,
        isHighTier
          ? `rgba(232, 121, 249, ${(auraAlpha * 0.46).toFixed(3)})`
          : `rgba(245, 158, 11, ${(auraAlpha * 0.42).toFixed(3)})`,
      );
      auraGrad.addColorStop(1, 'rgba(245, 158, 11, 0)');
      ctx.fillStyle = auraGrad;
      ctx.fillRect(0, 0, width, height);

      if (!prefersReducedMotion) {
        const rayCount = isBoss ? 14 : 10;
        const maxRay = Math.max(width, height) * 0.62;
        const raySpin = timeSec * 0.18;
        ctx.save();
        ctx.translate(width * 0.5, height * 0.48);
        ctx.globalCompositeOperation = 'lighter';
        const rayGrad = ctx.createRadialGradient(0, 0, 28, 0, 0, maxRay);
        rayGrad.addColorStop(0, 'rgba(255, 251, 235, 0)');
        rayGrad.addColorStop(0.26, `rgba(254, 240, 138, ${(auraAlpha * 0.42).toFixed(3)})`);
        rayGrad.addColorStop(0.68, `rgba(251, 191, 36, ${(auraAlpha * 0.14).toFixed(3)})`);
        rayGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
        ctx.fillStyle = rayGrad;
        for (let ri = 0; ri < rayCount; ri++) {
          const a0 = raySpin + (ri * Math.PI * 2) / rayCount;
          const halfSpread = Math.PI / (rayCount * 2.5);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, maxRay, a0 - halfSpread, a0 + halfSpread);
          ctx.closePath();
          ctx.fill();
        }
        ctx.restore();
      }

      // 2. Cannon muzzle shockwave cones & golden ignition flashes
      if (flashes.length > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (const f of flashes) {
          const u = Math.min(1, f.life / Math.max(0.01, f.maxLife));
          const fade = Math.max(0, 1 - Math.pow(u, 1.35));
          const radius = f.maxRadius * (0.28 + (1 - Math.pow(1 - u, 2.2)) * 0.72);

          ctx.save();
          ctx.translate(f.x, f.y);
          ctx.rotate(f.angle);
          const coneGrad = ctx.createRadialGradient(0, 0, 2, radius * 0.45, 0, radius);
          coneGrad.addColorStop(0, `rgba(255, 255, 255, ${(fade * 0.92).toFixed(3)})`);
          coneGrad.addColorStop(0.35, `rgba(253, 224, 71, ${(fade * 0.72).toFixed(3)})`);
          coneGrad.addColorStop(0.75, `rgba(251, 146, 60, ${(fade * 0.34).toFixed(3)})`);
          coneGrad.addColorStop(1, 'rgba(251, 191, 36, 0)');
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.arc(0, 0, radius, -0.48, 0.48);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = `rgba(254, 240, 138, ${(fade * 0.78).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.5, 4 * (1 - u));
          ctx.beginPath();
          ctx.arc(0, 0, radius * 0.62, -0.65, 0.65);
          ctx.stroke();
          ctx.restore();
        }
        ctx.restore();
      }

      // 3. Glowing Particle Fireworks (ascending rockets, shockwave bloom rings, additive luminous sparks)
      if (
        fireworkRockets.length > 0 ||
        fireworkRings.length > 0 ||
        fireworkSparks.length > 0
      ) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';

        // 3a. Expanding glowing detonation rings & central bloom flash
        for (const ring of fireworkRings) {
          const u = Math.min(1, ring.life / Math.max(0.01, ring.maxLife));
          const fade = Math.max(0, 1 - Math.pow(u, 1.4));
          drawSkyFireWave(ctx, ring.x, ring.y, ring.maxRadius * (0.2 + (1 - Math.pow(1 - u, 2.4)) * 0.8), 1 - u, ring.color);
          drawSkyBlast(ctx, ring.x, ring.y, ring.maxRadius * 0.95, u, ring.color, ring.secondaryColor, true, true, true);

          drawRoyalShockwave(ctx, {
            x: ring.x, y: ring.y, size: ring.maxRadius * 0.9,
            color: ring.color, secondaryColor: ring.secondaryColor,
            rotation: ring.x * 0.06, alpha: fade * 0.8,
          }, u);
        }

        // 3b. Ascending comet rockets with glowing trails
        for (const r of fireworkRockets) {
          const tail = r.trail[0];
          if (tail) {
            drawSkyTrail(ctx, r.x, r.y, Math.atan2(r.y - tail.y, r.x - tail.x), Math.hypot(r.x - tail.x, r.y - tail.y), 5, r.color);
          }

          // Luminous rocket head glow + crisp twinkling 4-point star cap
          drawSkyGlow(ctx, r.x, r.y, 22, r.color);
          drawSkyStar(ctx, r.x, r.y, 14 + 3 * Math.sin(r.y * 0.14), r.y * 0.01, r.coreColor);
        }

        // 3c. Glowing velocity-aligned firework sparks with halo + twinkling glitter tips
        for (let i = 0; i < fireworkSparks.length; i++) {
          const sp = fireworkSparks[i];
          const lifeU = Math.min(1, sp.life / Math.max(0.05, sp.maxLife));
          const baseFade = lifeU < 0.14 ? lifeU / 0.14 : Math.max(0, 1 - Math.pow((lifeU - 0.14) / 0.86, 1.45));
          const twinkle = sp.hasGlitterTip
            ? 0.64 + 0.36 * Math.sin(timeSec * sp.twinkleFreq + sp.twinklePhase)
            : 1;

          // Keep central Victory Modal typography effortlessly crisp
          const dxCenter = Math.abs(sp.x - width * 0.5);
          const dyCenter = Math.abs(sp.y - height * 0.5);
          const insideCard = dxCenter < 210 && dyCenter < 235;
          const alpha = baseFade * twinkle * (insideCard ? 0.38 : 0.96);
          if (alpha <= 0.02) continue;

          // Velocity-aligned filament tail
          const tailScale = sp.isInnerCore ? 0.055 : 0.095;
          const tailX = sp.x - sp.vx * tailScale;
          const tailY = sp.y - sp.vy * tailScale;

          ctx.save();
          ctx.globalAlpha = alpha;
          drawSkyTrail(
            ctx, sp.x, sp.y, Math.atan2(sp.vy, sp.vx), Math.hypot(sp.x - tailX, sp.y - tailY) + sp.size,
            sp.size * 1.6 * (1 - lifeU * 0.38), sp.color,
          );
          // The shell glitters as it falls and fades
          if (sp.hasGlitterTip && lifeU > 0.35) {
            ctx.globalAlpha = alpha;
            drawSkyStar(ctx, sp.x, sp.y, sp.size * 3.4 * (1.2 - lifeU * 0.5), sp.twinklePhase + lifeU * 2.2, sp.coreColor);
          }
          ctx.restore();
        }

        ctx.restore();
      }

      // 4. Shimmering full-screen celebratory gold sparkles (background bokeh + star glints)
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < sparkles.length; i++) {
        const sp = computeVictorySparkleVisual(sparkles[i], timeSec, width, height);
        const dxCenter = Math.abs(sp.x - width * 0.5);
        const dyCenter = Math.abs(sp.y - height * 0.5);
        const insideCard = dxCenter < 215 && dyCenter < 240;
        const finalAlpha = insideCard ? sp.alpha * 0.46 : sp.alpha;

        ctx.save();
        ctx.translate(sp.x, sp.y);
        ctx.rotate(sp.rotation);

        ctx.globalAlpha = finalAlpha;
        if (sp.kind === 'mote') {
          drawSkyGlow(ctx, 0, 0, sp.size * 2.4, '#fde047');
          drawSkyGlow(ctx, 0, 0, sp.size * 1.3, '#fffbeb');
        } else {
          if (sp.kind === 'diamond') {
            drawSkyGlow(ctx, 0, 0, sp.size * 1.8, '#fde047');
            drawSkyCrystal(ctx, sp.size, sp.color);
          } else {
            drawSkyStar(ctx, 0, 0, sp.size * 1.3, 0, sp.color);
          }
        }
        ctx.restore();
      }
      ctx.restore();

      // 5. Ballistic sweet & foil confetti pieces tumbling across the screen
      for (let i = 0; i < pieces.length; i++) {
        const p = pieces[i];
        const lifeU = Math.min(1, p.life / Math.max(0.1, p.maxLife));
        const fadeOut = lifeU > 0.72 ? Math.max(0, 1 - (lifeU - 0.72) / 0.28) : 1;
        const dxCenter = Math.abs(p.x - width * 0.5);
        const dyCenter = Math.abs(p.y - height * 0.5);
        const insideCard = dxCenter < 205 && dyCenter < 230;
        const alpha = fadeOut * (insideCard ? 0.34 : 0.96);
        if (alpha <= 0.02) continue;

        const tiltCos = Math.cos(p.tiltAngle);
        const isSweetShape =
          p.shape === 'candy-wrap' ||
          p.shape === 'gummy-heart' ||
          p.shape === 'sprinkle' ||
          p.shape === 'lollipop-swirl';
        const edgeShimmer = !isSweetShape && Math.abs(tiltCos) < 0.32 && p.isGoldFoil;
        const baseColor = edgeShimmer ? p.secondaryColor : p.color;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.max(isSweetShape ? 0.36 : 0.16, Math.abs(tiltCos)));
        ctx.globalAlpha = alpha;
        drawConfettiShape(ctx, p, baseColor);

        if (!isSweetShape && p.isGoldFoil && !edgeShimmer && Math.abs(tiltCos) > 0.45) {
          ctx.globalAlpha = alpha * 0.48;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(-p.width * 0.35, -p.height * 0.18, p.width * 0.7, p.height * 0.22);
        }
        ctx.restore();
      }

      ctx.restore();
    };

    if (prefersReducedMotion) {
      fireTwinCannons(0, isHighTier ? 18 : 14);
      for (const p of pieces) {
        stepVictoryConfettiPiece(p, 0.34, 0.35);
      }
      if (isHighTier) {
        // Render frozen celebratory firework blossoms flanking the modal for reduced-motion users
        const leftRocket = createVictoryFireworkRocket(width, height, 'left', 0, tier, seed + 53);
        const rightRocket = createVictoryFireworkRocket(width, height, 'right', 1, tier, seed + 53);
        leftRocket.x = leftRocket.targetX;
        leftRocket.y = leftRocket.targetY;
        rightRocket.x = rightRocket.targetX;
        rightRocket.y = rightRocket.targetY;
        triggerDetonation(leftRocket, false);
        triggerDetonation(rightRocket, false);
        for (const sp of fireworkSparks) {
          stepVictoryFireworkSpark(sp, 0.22);
        }
        for (const ring of fireworkRings) {
          ring.life = ring.maxLife * 0.38;
        }
      }
      renderFrame(0.45);
      window.addEventListener('resize', resize);
      return () => window.removeEventListener('resize', resize);
    }

    // Launch balanced opening confetti volley + choreographed high-tier firework salvos
    fireTwinCannons(0, isBoss ? 28 : isHighTier ? 25 : 24);
    let volley1Fired = false;
    let nextEncoreSec = isBoss ? 4.4 : isHighTier ? 4.8 : 5.4;
    let encoreVolley = 2;

    interface ScheduledRocket {
      atSec: number;
      side: 'left' | 'right';
      salvo: number;
      fired: boolean;
    }

    const scheduledRockets: ScheduledRocket[] = isBoss
      ? [
          { atSec: 0.04, side: 'left', salvo: 0, fired: false },
          { atSec: 0.16, side: 'right', salvo: 1, fired: false },
          { atSec: 0.56, side: 'left', salvo: 2, fired: false },
          { atSec: 0.72, side: 'right', salvo: 3, fired: false },
          { atSec: 1.45, side: 'left', salvo: 4, fired: false },
          { atSec: 1.52, side: 'right', salvo: 5, fired: false },
        ]
      : isHighTier
        ? [
            { atSec: 0.06, side: 'left', salvo: 0, fired: false },
            { atSec: 0.26, side: 'right', salvo: 1, fired: false },
            { atSec: 1.25, side: 'left', salvo: 2, fired: false },
            { atSec: 1.52, side: 'right', salvo: 3, fired: false },
          ]
        : [];
    let nextEncoreFireworkSec = isBoss ? 2.5 : 2.9;
    let encoreFireworkSalvo = scheduledRockets.length;

    let elapsed = 0;
    let lastTs = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTs) / 1000));
      lastTs = now;
      elapsed += dt;

      if (!volley1Fired && elapsed >= 0.36) {
        volley1Fired = true;
        fireTwinCannons(1, isBoss ? 24 : isHighTier ? 22 : 20);
      }
      if (elapsed >= nextEncoreSec) {
        nextEncoreSec += isBoss ? 4.4 : isHighTier ? 4.8 : 5.4;
        fireTwinCannons(encoreVolley++, isBoss ? 18 : 14);
      }

      if (isHighTier) {
        for (const item of scheduledRockets) {
          if (!item.fired && elapsed >= item.atSec) {
            item.fired = true;
            launchFirework(item.side, item.salvo);
          }
        }
        if (elapsed >= nextEncoreFireworkSec) {
          nextEncoreFireworkSec += isBoss ? 2.15 : 2.75;
          if (isBoss) {
            launchFirework('left', encoreFireworkSalvo++);
            launchFirework('right', encoreFireworkSalvo++);
          } else {
            const side: 'left' | 'right' = encoreFireworkSalvo % 2 === 0 ? 'left' : 'right';
            launchFirework(side, encoreFireworkSalvo++);
          }
        }
      }

      for (let i = flashes.length - 1; i >= 0; i--) {
        flashes[i].life += dt;
        if (flashes[i].life >= flashes[i].maxLife) {
          flashes.splice(i, 1);
        }
      }

      for (let i = fireworkRockets.length - 1; i >= 0; i--) {
        const r = fireworkRockets[i];
        const detonated = stepVictoryFireworkRocket(r, dt);
        if (detonated) {
          triggerDetonation(r, true);
          fireworkRockets.splice(i, 1);
        }
      }

      for (let i = fireworkRings.length - 1; i >= 0; i--) {
        fireworkRings[i].life += dt;
        if (fireworkRings[i].life >= fireworkRings[i].maxLife) {
          fireworkRings.splice(i, 1);
        }
      }

      for (let i = fireworkSparks.length - 1; i >= 0; i--) {
        const sp = fireworkSparks[i];
        stepVictoryFireworkSpark(sp, dt);
        if (sp.life >= sp.maxLife || sp.y > height + 80) {
          fireworkSparks.splice(i, 1);
        }
      }

      for (let i = pieces.length - 1; i >= 0; i--) {
        const p = pieces[i];
        stepVictoryConfettiPiece(p, dt, elapsed);
        if (p.life >= p.maxLife || p.y > height + 60) {
          pieces.splice(i, 1);
        }
      }

      renderFrame(elapsed);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    window.addEventListener('resize', resize);
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [active, seed, tier]);

  if (!active) return null;

  return (
    <canvas
      ref={canvasRef}
      data-testid="victory-celebration-canvas"
      data-celebration-tier={tier}
      aria-hidden="true"
      className="victory-confetti pointer-events-none fixed inset-0 z-20 h-full w-full"
    />
  );
};
