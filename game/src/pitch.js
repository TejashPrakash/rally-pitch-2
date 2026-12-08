import { CONFIG, COLORS } from './config.js';

// Draw the stands, crowd and floodlights around the pitch
export function drawStands(ctx, excitement, t) {
  const pitch = CONFIG.pitch;
  const w = CONFIG.width;
  const h = CONFIG.height;

  // Dark bowl background
  ctx.fillStyle = COLORS.crowdDark;
  ctx.fillRect(0, 0, w, h);

  // Stand base colors (darker than crowd dots)
  const standBaseDark = '#0a0a12';
  const standBaseMid = '#12121e';

  // Crowd dot colors - three tints mixed toward white
  function mixColor(base, amount) {
    const r = parseInt(base.slice(1, 3), 16);
    const g = parseInt(base.slice(3, 5), 16);
    const b = parseInt(base.slice(5, 7), 16);
    return `rgb(${Math.min(255, r + (255 - r) * amount)},${Math.min(255, g + (255 - g) * amount)},${Math.min(255, b + (255 - b) * amount)})`;
  }
  const crowdTint1 = mixColor(COLORS.crowdLight, 0.25);
  const crowdTint2 = mixColor(COLORS.crowdLight, 0.5);
  const crowdTint3 = mixColor(COLORS.crowdDark, 0.25);
  const crowdColors = [crowdTint1, crowdTint2, crowdTint3];

  // Deterministic hash for stable colors and positions
  function dotHash(r, c, band) {
    return ((r * 73856093) ^ (c * 19349663) ^ (band * 83492791)) >>> 0;
  }

  // Draw a terrace band with base, dots, handrail and step lines
  function drawTerrace(x1, x2, y1, y2, horizontal, bandIndex) {
    const rows = horizontal ? Math.floor((y2 - y1) / 6) : Math.floor((x2 - x1) / 6);
    const cols = horizontal ? Math.floor((x2 - x1) / 7) : Math.floor((y2 - y1) / 7);

    // Stand base
    ctx.fillStyle = bandIndex % 2 === 0 ? standBaseDark : standBaseMid;
    if (horizontal) {
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    } else {
      ctx.fillRect(x1, y1, x2 - x1, y2 - y1);
    }

    // Crowd dots
    const dotSize = 3.5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        // Skip 1 in 8
        if ((dotHash(r, c, bandIndex) & 7) === 0) continue;

        let x, y;
        if (horizontal) {
          x = x1 + c * 7 + (dotHash(r, c, bandIndex) & 3) - 1;
          y = y1 + r * 6;
        } else {
          x = x1 + r * 6;
          y = y1 + c * 7 + (dotHash(r, c, bandIndex) & 3) - 1;
        }

        // Excitement lift
        const jitter = excitement * 6 * Math.sin(t * 8 + dotHash(r, c, bandIndex) * 0.001);
        if (horizontal) y -= jitter; else x += jitter;

        // Color from hash
        const h = dotHash(r, c, bandIndex);
        const color = crowdColors[h % 3];
        const bright = 0.5 + excitement * 0.4 + Math.sin(t * 4 + h * 0.002) * 0.15;
        const rVal = parseInt(color.slice(4, color.indexOf(',')), 10);
        const gVal = parseInt(color.slice(color.indexOf(',') + 1, color.lastIndexOf(',')), 10);
        const bVal = parseInt(color.slice(color.lastIndexOf(',') + 1, color.indexOf(')')), 10);
        ctx.fillStyle = `rgba(${rVal},${gVal},${bVal},${bright})`;

        ctx.fillRect(x, y, dotSize, dotSize);
      }
    }

    // Handrail and step lines (top and bottom bands only)
    if (horizontal) {
      // Handrail at back of terrace
      const railY = bandIndex < 2 ? y2 - 4 : y1 + 4;
      ctx.strokeStyle = 'rgba(80,80,100,0.6)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x1, railY);
      ctx.lineTo(x2, railY);
      ctx.stroke();

      // Two step lines
      const step1 = bandIndex < 2 ? y2 - 18 : y1 + 18;
      const step2 = bandIndex < 2 ? y2 - 32 : y1 + 32;
      ctx.strokeStyle = 'rgba(60,60,80,0.4)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(x1 + 10, step1);
      ctx.lineTo(x2 - 10, step1);
      ctx.moveTo(x1 + 10, step2);
      ctx.lineTo(x2 - 10, step2);
      ctx.stroke();
    }
  }

  // Top terrace (band 0)
  drawTerrace(8, w - 8, 70, pitch.y - 26, true, 0);
  // Bottom terrace (band 1)
  drawTerrace(8, w - 8, pitch.y + pitch.h + 26, 780, true, 1);
  // Left terrace (band 2)
  drawTerrace(8, pitch.x - 34, pitch.y - 26, pitch.y + pitch.h + 26, false, 2);
  // Right terrace (band 3)
  drawTerrace(pitch.x + pitch.w + 34, w - 8, pitch.y - 26, pitch.y + pitch.h + 26, false, 3);

  // Floodlight housings at top and bottom edges
  const lightCount = 6;
  for (let i = 0; i < lightCount; i++) {
    const lx = pitch.x + (i / (lightCount - 1)) * pitch.w;
    // Top floodlights
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(lx - 12, 10, 24, 18);
    // Soft light cone onto pitch
    const grad = ctx.createRadialGradient(lx, pitch.y, 0, lx, pitch.y, pitch.h * 0.6);
    grad.addColorStop(0, 'rgba(255,255,240,0.08)');
    grad.addColorStop(1, 'rgba(255,255,240,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(lx - pitch.w * 0.3, pitch.y);
    ctx.lineTo(lx + pitch.w * 0.3, pitch.y);
    ctx.lineTo(lx + pitch.w * 0.15, pitch.y + pitch.h * 0.6);
    ctx.lineTo(lx - pitch.w * 0.15, pitch.y + pitch.h * 0.6);
    ctx.fill();

    // Bottom floodlights
    ctx.fillStyle = '#1a1a2e';
    ctx.fillRect(lx - 12, h - 28, 24, 18);
    const grad2 = ctx.createRadialGradient(lx, pitch.y + pitch.h, 0, lx, pitch.y + pitch.h, pitch.h * 0.6);
    grad2.addColorStop(0, 'rgba(255,255,240,0.08)');
    grad2.addColorStop(1, 'rgba(255,255,240,0)');
    ctx.fillStyle = grad2;
    ctx.beginPath();
    ctx.moveTo(lx - pitch.w * 0.3, pitch.y + pitch.h);
    ctx.lineTo(lx + pitch.w * 0.3, pitch.y + pitch.h);
    ctx.lineTo(lx + pitch.w * 0.15, pitch.y + pitch.h * 0.4);
    ctx.lineTo(lx - pitch.w * 0.15, pitch.y + pitch.h * 0.4);
    ctx.fill();
  }
}

// Draw advertising boards around the pitch (horizontal only)
export function drawAdvertisingBoards(ctx, t) {
  const pitch = CONFIG.pitch;
  const boardH = 32;
  const gap = 8;
  const sponsors = ['RALLY COLA', 'HALFWAY BREW', 'VOLT KIT', 'PIXEL PIE', 'NINE IRON', 'TERRACE FM'];
  const boardColors = [COLORS.adBoard1, COLORS.adBoard2, COLORS.adBoard3, COLORS.adBoard4];

  // Top and bottom boards only
  for (let side = 0; side < 2; side++) {
    const y = side === 0 ? pitch.y - boardH - gap : pitch.y + pitch.h + gap;
    const count = Math.floor(pitch.w / 180);
    for (let i = 0; i < count; i++) {
      const x = pitch.x + (i / count) * pitch.w;
      const w = pitch.w / count - 4;
      const colorIdx = (i + side * count) % boardColors.length;
      ctx.fillStyle = boardColors[colorIdx];
      ctx.fillRect(x, y, w, boardH);

      // Sheen
      const sheen = (Math.sin(t * 1.5 + i * 0.8) + 1) * 0.5;
      ctx.fillStyle = `rgba(255,255,255,${sheen * 0.12})`;
      ctx.fillRect(x, y, w, boardH);

      // Sponsor text
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const sponsor = sponsors[(i + side * count) % sponsors.length];
      ctx.fillText(sponsor, x + w / 2, y + boardH / 2);
    }
  }
}

// Draw the pitch grass, markings and mow pattern
export function drawPitch(ctx, t) {
  const pitch = CONFIG.pitch;

  // Grass stripes
  const stripeW = 22;
  const stripeCount = Math.ceil(pitch.w / stripeW);
  for (let i = 0; i < stripeCount; i++) {
    const x = pitch.x + i * stripeW;
    const w = Math.min(stripeW, pitch.x + pitch.w - x);
    ctx.fillStyle = i % 2 === 0 ? COLORS.pitchLight : COLORS.pitchDark;
    ctx.fillRect(x, pitch.y, w, pitch.h);
  }

  // Light diagonal mow pattern
  ctx.save();
  ctx.globalAlpha = 0.04;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  for (let i = -pitch.h; i < pitch.w + pitch.h; i += 40) {
    ctx.beginPath();
    ctx.moveTo(pitch.x + i, pitch.y);
    ctx.lineTo(pitch.x + i - pitch.h, pitch.y + pitch.h);
    ctx.stroke();
  }
  ctx.restore();

  // Touchlines and goal lines
  ctx.strokeStyle = COLORS.lineWhite;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.rect(pitch.x, pitch.y, pitch.w, pitch.h);
  ctx.stroke();

  // Halfway line
  const centreX = pitch.x + pitch.w / 2;
  ctx.beginPath();
  ctx.moveTo(centreX, pitch.y);
  ctx.lineTo(centreX, pitch.y + pitch.h);
  ctx.stroke();

  // Centre circle
  const centreY = pitch.y + pitch.h / 2;
  const centreR = 60;
  ctx.beginPath();
  ctx.arc(centreX, centreY, centreR, 0, Math.PI * 2);
  ctx.stroke();

  // Centre spot
  ctx.fillStyle = COLORS.lineWhite;
  ctx.beginPath();
  ctx.arc(centreX, centreY, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty areas (16m equivalent scaled)
  const penW = 180;
  const penH = 280;
  const sixW = 72;
  const sixH = 120;

  // Home penalty area (left)
  ctx.beginPath();
  ctx.rect(pitch.x, centreY - penH / 2, penW, penH);
  ctx.stroke();
  // Home six-yard box
  ctx.beginPath();
  ctx.rect(pitch.x, centreY - sixH / 2, sixW, sixH);
  ctx.stroke();

  // Away penalty area (right)
  ctx.beginPath();
  ctx.rect(pitch.x + pitch.w - penW, centreY - penH / 2, penW, penH);
  ctx.stroke();
  // Away six-yard box
  ctx.beginPath();
  ctx.rect(pitch.x + pitch.w - sixW, centreY - sixH / 2, sixW, sixH);
  ctx.stroke();

  // Penalty spots
  const penSpotDist = 90;
  ctx.fillStyle = COLORS.lineWhite;
  ctx.beginPath();
  ctx.arc(pitch.x + penSpotDist, centreY, 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(pitch.x + pitch.w - penSpotDist, centreY, 4, 0, Math.PI * 2);
  ctx.fill();

  // Penalty D arcs (radius 9m from spot, outside box)
  const dRadius = 78;
  ctx.beginPath();
  ctx.arc(pitch.x + penSpotDist, centreY, dRadius, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(pitch.x + pitch.w - penSpotDist, centreY, dRadius, Math.PI / 2, Math.PI * 1.5);
  ctx.stroke();

  // Corner arcs
  const cornerR = 14;
  const corners = [
    { x: pitch.x, y: pitch.y, start: 0, end: Math.PI / 2 },
    { x: pitch.x + pitch.w, y: pitch.y, start: Math.PI / 2, end: Math.PI },
    { x: pitch.x, y: pitch.y + pitch.h, start: -Math.PI / 2, end: 0 },
    { x: pitch.x + pitch.w, y: pitch.y + pitch.h, start: Math.PI, end: Math.PI * 1.5 }
  ];
  for (const c of corners) {
    ctx.beginPath();
    ctx.arc(c.x, c.y, cornerR, c.start, c.end);
    ctx.stroke();
  }

  // Technical area marks (bottom touchline)
  const taY = pitch.y + pitch.h + 6;
  const taX = [pitch.x + 100, pitch.x + 200, pitch.x + pitch.w - 200, pitch.x + pitch.w - 100];
  ctx.fillStyle = COLORS.lineWhite;
  for (const tx of taX) {
    ctx.fillRect(tx, taY, 16, 3);
  }
}

// Draw both goals with nets
export function drawGoals(ctx, goalFlash) {
  const pitch = CONFIG.pitch;
  const goalHeight = CONFIG.goalHeight;
  const goalDepth = CONFIG.goalDepth;
  const goalTop = pitch.y + (pitch.h - goalHeight) / 2;
  const goalBottom = pitch.y + (pitch.h + goalHeight) / 2;
  const postW = 6;

  // Home goal (left)
  drawGoal(ctx, pitch.x - goalDepth, goalTop, goalBottom, goalHeight, goalDepth, postW, goalFlash?.home || 0, true);
  // Away goal (right)
  drawGoal(ctx, pitch.x + pitch.w, goalTop, goalBottom, goalHeight, goalDepth, postW, goalFlash?.away || 0, false);
}

function drawGoal(ctx, x, top, bottom, height, depth, postW, flash, isHome) {
  const pitch = CONFIG.pitch;
  const postsX = isHome ? x + depth : x;
  const backX = isHome ? x : x + depth;
  const postColor = COLORS.lineWhite;

  // Clamp all coordinates to canvas bounds to prevent stray rectangles
  const minX = Math.max(0, isHome ? x : pitch.x + pitch.w - depth);
  const maxX = Math.min(CONFIG.width, isHome ? pitch.x : x + depth);

  // Net mesh
  const netColor = flash > 0 ? `rgba(255,255,255,${0.6 + flash * 0.4})` : 'rgba(255,255,255,0.35)';
  ctx.strokeStyle = netColor;
  ctx.lineWidth = 1;

  // Vertical net lines
  const vCount = 10;
  for (let i = 0; i <= vCount; i++) {
    const nx = isHome ? backX + (postsX - backX) * (i / vCount) : backX - (backX - postsX) * (i / vCount);
    const clampedNx = Math.max(minX, Math.min(maxX, nx));
    const sag = Math.sin((i / vCount) * Math.PI) * 8;
    ctx.beginPath();
    ctx.moveTo(clampedNx, Math.max(0, top - sag));
    ctx.lineTo(clampedNx, Math.min(CONFIG.height, bottom + sag));
    ctx.stroke();
  }

  // Horizontal net lines
  const hCount = 8;
  for (let i = 0; i <= hCount; i++) {
    const ny = top + (height * i / hCount);
    const clampedNy = Math.max(0, Math.min(CONFIG.height, ny));
    const sag = Math.sin((i / hCount) * Math.PI) * 6;
    ctx.beginPath();
    if (isHome) {
      ctx.moveTo(Math.max(minX, backX - sag), clampedNy);
      ctx.lineTo(Math.min(maxX, postsX + sag), clampedNy);
    } else {
      ctx.moveTo(Math.max(minX, backX + sag), clampedNy);
      ctx.lineTo(Math.min(maxX, postsX - sag), clampedNy);
    }
    ctx.stroke();
  }

  // Side nets (top and bottom) - clamped
  ctx.beginPath();
  if (isHome) {
    ctx.moveTo(Math.max(minX, backX), Math.max(0, top));
    ctx.lineTo(Math.min(maxX, postsX), Math.max(0, top));
    ctx.lineTo(Math.min(maxX, postsX), Math.min(CONFIG.height, bottom));
    ctx.lineTo(Math.max(minX, backX), Math.min(CONFIG.height, bottom));
    ctx.closePath();
  } else {
    ctx.moveTo(Math.max(minX, backX), Math.max(0, top));
    ctx.lineTo(Math.min(maxX, postsX), Math.max(0, top));
    ctx.lineTo(Math.min(maxX, postsX), Math.min(CONFIG.height, bottom));
    ctx.lineTo(Math.max(minX, backX), Math.min(CONFIG.height, bottom));
    ctx.closePath();
  }
  ctx.stroke();

  // Posts and crossbar (rounded) - clamped
  ctx.fillStyle = postColor;
  // Left post (at goal line)
  const postX = Math.max(minX, Math.min(maxX, postsX - postW));
  ctx.beginPath();
  ctx.roundRect(postX, Math.max(0, top - postW), postW * 2, height + postW * 2, postW);
  ctx.fill();
  // Crossbar
  ctx.beginPath();
  ctx.roundRect(postX, Math.max(0, top - postW), postW * 2, postW * 2, postW);
  ctx.fill();

  // Back stanchions (small) - clamped
  const backStanchionX = Math.max(minX, Math.min(maxX, backX - postW / 2));
  ctx.fillRect(backStanchionX, Math.max(0, top - postW), postW, Math.min(CONFIG.height, height + postW * 2));
}

// Tiny shadow for scoreboard area (top-left corner)
export function drawScoreboardShadow(ctx) {
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(16, 16, 280, 80);
}