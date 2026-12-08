import { CONFIG, COLORS } from './config.js';

// Draw soft shadows under players and ball
export function drawShadows(ctx, match) {
  const pitch = CONFIG.pitch;
  const playerR = CONFIG.playerRadius;
  const ballR = CONFIG.ballRadius;

  // Player shadows
  for (const p of match.players) {
    if (p.x < pitch.x - 50 || p.x > pitch.x + pitch.w + 50 ||
        p.y < pitch.y - 50 || p.y > pitch.y + pitch.h + 50) continue;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.beginPath();
    ctx.ellipse(p.x, p.y + playerR * 0.6, playerR * 0.7, playerR * 0.25, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ball shadow (shrinks with height)
  const b = match.ball;
  const scale = b.shadowScale();
  ctx.fillStyle = COLORS.ballShadow;
  ctx.beginPath();
  ctx.ellipse(b.x, b.y + ballR * 0.6, ballR * 0.7 * scale, ballR * 0.25 * scale, 0, 0, Math.PI * 2);
  ctx.fill();
}

// Draw all ten players with kits, facing, numbers and human highlight
// Players drawn larger than collision radius for readability
export function drawPlayers(ctx, match, t) {
  // Draw non-human players first, then human on top
  const nonHuman = match.players.filter(p => !p.human);
  const human = match.players.find(p => p.human);
  const drawOrder = [...nonHuman];
  if (human) drawOrder.push(human);

  // Visual size (collision radius stays 11 in config)
  const torsoW = 24;
  const torsoH = 34;
  const headR = 7;
  const outlineW = 2;

  for (const p of drawOrder) {
    const kit = p.team === 'home'
      ? (p.role === 'GK' ? COLORS.homeKeeper : COLORS.homeKit)
      : (p.role === 'GK' ? COLORS.awayKeeper : COLORS.awayKit);
    const trim = p.team === 'home' ? COLORS.homeTrim : COLORS.awayTrim;
    const shortsColor = p.team === 'home' ? COLORS.homeShorts : COLORS.awayShorts;
    const skinTone = '#e8c5a0';
    const hairColor = p.team === 'home' ? '#3a2e2e' : '#1a1a2e';

    // Bobbing from speed
    const bob = Math.sin(t * 12 + p.index) * Math.min(p.speed / 120, 1) * 1.5;
    // Lean into velocity
    const lean = Math.atan2(p.vy, p.vx);
    const leanX = Math.cos(lean) * Math.min(p.speed / 200, 1) * 2;
    const leanY = Math.sin(lean) * Math.min(p.speed / 200, 1) * 2;

    const cx = p.x + leanX;
    const cy = p.y + leanY + bob;

    // Soft shadow under player
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + torsoH * 0.45, torsoW * 0.5, torsoH * 0.15, 0, 0, Math.PI * 2);
    ctx.fill();

    // Torso (kit colour)
    ctx.fillStyle = kit;
    ctx.beginPath();
    ctx.roundRect(cx - torsoW / 2, cy - torsoH / 2, torsoW, torsoH, 4);
    ctx.fill();

    // Two-tone trim on sleeves
    ctx.fillStyle = trim;
    // Left sleeve
    ctx.beginPath();
    ctx.roundRect(cx - torsoW / 2, cy - torsoH / 2, 5, torsoH, 2);
    ctx.fill();
    // Right sleeve
    ctx.beginPath();
    ctx.roundRect(cx + torsoW / 2 - 5, cy - torsoH / 2, 5, torsoH, 2);
    ctx.fill();

    // Shorts
    ctx.fillStyle = shortsColor;
    ctx.beginPath();
    ctx.roundRect(cx - torsoW / 2 + 2, cy + torsoH * 0.15, torsoW - 4, torsoH * 0.3, 2);
    ctx.fill();

    // Dark outline
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = outlineW;
    ctx.beginPath();
    ctx.roundRect(cx - torsoW / 2, cy - torsoH / 2, torsoW, torsoH, 4);
    ctx.stroke();

    // Head
    const headY = cy - torsoH / 2 - headR * 0.6;
    ctx.fillStyle = skinTone;
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1a1a2e';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(cx, headY, headR, 0, Math.PI * 2);
    ctx.stroke();

    // Hair
    ctx.fillStyle = hairColor;
    ctx.beginPath();
    ctx.arc(cx, headY - headR * 0.2, headR * 0.9, 0, Math.PI);
    ctx.fill();

    // Arms suggested by two short strokes
    ctx.strokeStyle = kit;
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    // Left arm
    ctx.beginPath();
    ctx.moveTo(cx - torsoW / 2, cy - torsoH * 0.1);
    ctx.lineTo(cx - torsoW / 2 - 6, cy + torsoH * 0.15);
    ctx.stroke();
    // Right arm
    ctx.beginPath();
    ctx.moveTo(cx + torsoW / 2, cy - torsoH * 0.1);
    ctx.lineTo(cx + torsoW / 2 + 6, cy + torsoH * 0.15);
    ctx.stroke();

    // Facing marker (small triangle at feet)
    const faceR = 8;
    const fx = cx + Math.cos(p.facing) * (torsoW / 2 + faceR);
    const fy = cy + torsoH / 2 + Math.sin(p.facing) * faceR;
    ctx.fillStyle = trim;
    ctx.beginPath();
    ctx.moveTo(fx + Math.cos(p.facing) * 4, fy + Math.sin(p.facing) * 4);
    ctx.lineTo(fx + Math.cos(p.facing + 2.3) * 6, fy + Math.sin(p.facing + 2.3) * 6);
    ctx.lineTo(fx + Math.cos(p.facing - 2.3) * 6, fy + Math.sin(p.facing - 2.3) * 6);
    ctx.fill();

    // Shirt number (once, centred on torso)
    ctx.fillStyle = trim;
    ctx.font = 'bold 10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText((p.index + 1).toString(), cx, cy - 1);

    // Human highlight
    if (p.human) {
      // Thicker gold ring
      ctx.strokeStyle = '#ffd700';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, 24, 0, Math.PI * 2);
      ctx.stroke();
      // Chevron above
      ctx.fillStyle = '#ffd700';
      ctx.beginPath();
      ctx.moveTo(cx, headY - headR - 8);
      ctx.lineTo(cx - 8, headY - headR - 18);
      ctx.lineTo(cx + 8, headY - headR - 18);
      ctx.fill();
    }
  }
}

// Draw the ball with pentagon pattern, highlight and height offset
export function drawBall(ctx, match, t) {
  const b = match.ball;
  const ballR = CONFIG.ballRadius;
  // Vertical offset from height
  const zOffset = -b.z * 0.4;

  // Ball body
  ctx.fillStyle = COLORS.ballWhite;
  ctx.beginPath();
  ctx.arc(b.x, b.y + zOffset, ballR, 0, Math.PI * 2);
  ctx.fill();

  // Pentagon pattern (rotates with speed)
  const spinAngle = (b.spin || 0) * t * 50 + (b.vx + b.vy) * 0.002;
  ctx.strokeStyle = '#2a2a2a';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    const a = spinAngle + i * Math.PI * 0.4;
    const x1 = b.x + Math.cos(a) * ballR * 0.6;
    const y1 = b.y + zOffset + Math.sin(a) * ballR * 0.6;
    const x2 = b.x + Math.cos(a + Math.PI * 0.4) * ballR * 0.6;
    const y2 = b.y + zOffset + Math.sin(a + Math.PI * 0.4) * ballR * 0.6;
    ctx.beginPath();
    ctx.moveTo(b.x, b.y + zOffset);
    ctx.lineTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.closePath();
    ctx.stroke();
  }

  // Highlight
  const grad = ctx.createRadialGradient(
    b.x - ballR * 0.3, b.y + zOffset - ballR * 0.3, 0,
    b.x, b.y + zOffset, ballR
  );
  grad.addColorStop(0, 'rgba(255,255,255,0.6)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(b.x, b.y + zOffset, ballR, 0, Math.PI * 2);
  ctx.fill();
}

// Draw aim guide from human toward target
export function drawAimGuide(ctx, match, aimX, aimY) {
  const human = match.players.find(p => p.human);
  if (!human) return;

  const dx = aimX - human.x;
  const dy = aimY - human.y;
  const len = Math.hypot(dx, dy);
  if (len < 10) return;

  const normX = dx / len;
  const normY = dy / len;

  // Dashed line
  ctx.strokeStyle = 'rgba(255,255,255,0.6)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(human.x, human.y);
  ctx.lineTo(aimX, aimY);
  ctx.stroke();
  ctx.setLineDash([]);

  // Brackets at target
  const bsize = 12;
  ctx.strokeStyle = 'rgba(255,255,255,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(aimX - bsize, aimY - bsize);
  ctx.lineTo(aimX - bsize, aimY + bsize);
  ctx.moveTo(aimX + bsize, aimY - bsize);
  ctx.lineTo(aimX + bsize, aimY + bsize);
  ctx.moveTo(aimX - bsize, aimY - bsize);
  ctx.lineTo(aimX + bsize, aimY - bsize);
  ctx.moveTo(aimX - bsize, aimY + bsize);
  ctx.lineTo(aimX + bsize, aimY + bsize);
  ctx.stroke();

  // Power arc (grows with distance)
  const power = Math.min(len / 300, 1);
  if (power > 0.1) {
    ctx.strokeStyle = `rgba(255,215,0,${0.4 + power * 0.4})`;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(human.x, human.y, 30 + power * 40, -Math.PI / 2, -Math.PI / 2 + power * Math.PI * 1.5);
    ctx.stroke();
  }
}

// Draw goal burst confetti and streaks at scoring end
export function drawGoalBurst(ctx, match, t) {
  if (match.excitement <= 0) return;

  const pitch = CONFIG.pitch;
  const goalHeight = CONFIG.goalHeight;
  const goalTop = pitch.y + (pitch.h - goalHeight) / 2;
  const goalBottom = pitch.y + (pitch.h + goalHeight) / 2;
  const centreY = (goalTop + goalBottom) / 2;

  // Last goal event tells us which end
  const lastGoal = [...match.events].reverse().find(e => e.type === 'goal');
  if (!lastGoal) return;

  const isHomeGoal = lastGoal.team === 'home';
  const burstX = isHomeGoal ? pitch.x + pitch.w : pitch.x;
  const colours = isHomeGoal
    ? ['#d8352a', '#ffd700', '#f6efe2', '#ff6b35']
    : ['#2c50d6', '#f0c22e', '#eef2ff', '#1b9aaa'];

  for (let i = 0; i < 30; i++) {
    const angle = (i / 30) * Math.PI * 2;
    const speed = 80 + Math.random() * 120;
    const life = match.excitement * (0.5 + Math.random() * 0.5);
    const dist = speed * life * (1 - Math.exp(-t * 2));
    const x = burstX + Math.cos(angle) * dist * match.excitement;
    const y = centreY + Math.sin(angle) * dist * match.excitement * 0.7;

    if (x < 0 || x > CONFIG.width || y < 0 || y > CONFIG.height) continue;

    ctx.fillStyle = colours[i % colours.length];
    ctx.globalAlpha = match.excitement * 0.8;
    ctx.beginPath();
    ctx.arc(x, y, 3 + Math.random() * 3, 0, Math.PI * 2);
    ctx.fill();
  }

  // Light streaks
  ctx.globalAlpha = match.excitement * 0.3;
  for (let i = 0; i < 8; i++) {
    const streakX = burstX + (isHomeGoal ? -1 : 1) * (i * 40 + Math.sin(t * 10 + i) * 20);
    const grad = ctx.createLinearGradient(streakX, goalTop, streakX, goalBottom);
    grad.addColorStop(0, 'rgba(255,255,255,0)');
    grad.addColorStop(0.5, `rgba(255,255,255,${match.excitement * 0.4})`);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(streakX - 3, goalTop, 6, goalHeight);
  }
  ctx.globalAlpha = 1;
}

// Draw pulsing kickoff ring and countdown
export function drawKickoffRing(ctx, match) {
  if (match.state !== 'kickoff') return;

  const pitch = CONFIG.pitch;
  const centreX = pitch.x + pitch.w / 2;
  const centreY = pitch.y + pitch.h / 2;

  // Pulsing ring
  const pulse = 0.5 + 0.5 * Math.sin(Date.now() * 0.006);
  ctx.strokeStyle = `rgba(255,255,255,${0.5 + pulse * 0.3})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(centreX, centreY, 20 + pulse * 10, 0, Math.PI * 2);
  ctx.stroke();

  // Inner ring
  ctx.strokeStyle = `rgba(255,215,0,${0.6 + pulse * 0.3})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(centreX, centreY, 12 + pulse * 6, 0, Math.PI * 2);
  ctx.stroke();

  // Countdown number
  const count = Math.ceil(match.pause);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(count.toString(), centreX, centreY - 60);
}