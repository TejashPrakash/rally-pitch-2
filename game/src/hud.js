import { CONFIG, COLORS, TEAMS } from './config.js';
import { formatClock } from './match.js';
import { squadName } from './commentary.js';

// Draw the full HUD overlay: scoreboard, stamina, controls, commentary, banners, possession
export function drawHud(ctx, match, commentaryLine, t) {
  const w = CONFIG.width;
  const h = CONFIG.height;
  const pitch = CONFIG.pitch;

  drawScoreboard(ctx, match, t);
  drawStamina(ctx, match);
  drawControls(ctx);
  drawCommentaryTicker(ctx, commentaryLine);
  drawBanners(ctx, match, t);
  drawPossession(ctx, match);
}

// Top centre scoreboard with team names, score, clock, half, squad names
function drawScoreboard(ctx, match, t) {
  const w = CONFIG.width;
  const panelW = 520;
  const panelH = 96;
  const x = (w - panelW) / 2;
  const y = 16;

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.roundRect(x + 4, y + 4, panelW, panelH, 12);
  ctx.fill();

  // Panel background
  const grad = ctx.createLinearGradient(x, y, x, y + panelH);
  grad.addColorStop(0, COLORS.panelBg);
  grad.addColorStop(1, '#0d0d1a');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, panelW, panelH, 12);
  ctx.fill();

  // Border
  ctx.strokeStyle = COLORS.panelBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, panelW, panelH, 12);
  ctx.stroke();

  // Team short names
  const homeShort = TEAMS.home.short;
  const awayShort = TEAMS.away.short;
  const homeKit = TEAMS.home.kit;
  const awayKit = TEAMS.away.kit;

  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = homeKit;
  ctx.fillText(homeShort, x + 80, y + 10);
  ctx.fillStyle = awayKit;
  ctx.fillText(awayShort, x + panelW - 80, y + 10);

  // Squad names under short names
  ctx.font = '10px system-ui, sans-serif';
  for (let i = 0; i < 5; i++) {
    const name = squadName('home', i);
    const col = (i === 3) ? '#ffd700' : '#ffffff';
    ctx.fillStyle = col;
    ctx.fillText(name, x + 80, y + 30 + i * 11);
  }
  for (let i = 0; i < 5; i++) {
    const name = squadName('away', i);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(name, x + panelW - 80, y + 30 + i * 11);
  }

  // Score digits
  ctx.font = 'bold 48px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const scoreY = y + panelH / 2 + 4;
  ctx.fillStyle = homeKit;
  ctx.fillText(match.score.home.toString(), x + 140, scoreY);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('−', x + panelW / 2, scoreY);
  ctx.fillStyle = awayKit;
  ctx.fillText(match.score.away.toString(), x + panelW - 140, scoreY);

  // Clock box
  const clockX = x + panelW / 2 + 40;
  const clockW = 70;
  const clockH = 28;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.beginPath();
  ctx.roundRect(clockX, y + 10, clockW, clockH, 6);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 16px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(formatClock(match.clock), clockX + clockW / 2, y + 10 + clockH / 2);

  // Half pill
  const halfText = match.half === 1 ? '1ST HALF' : '2ND HALF';
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.beginPath();
  ctx.roundRect(clockX, y + 42, clockW, 20, 10);
  ctx.fill();
  ctx.fillStyle = '#cccccc';
  ctx.font = '10px system-ui, sans-serif';
  ctx.fillText(halfText, clockX + clockW / 2, y + 52);
}

// Stamina bar bottom left, clear of boards with dark backing panel
function drawStamina(ctx, match) {
  const human = match.players.find(p => p.human);
  if (!human) return;

  const pitch = CONFIG.pitch;
  const barW = 180;
  const barH = 18;
  const labelH = 16;
  const pad = 8;
  const panelW = barW + pad * 2;
  const panelH = labelH + barH + pad * 2;
  // Positioned up and right from bottom-left corner, clear of ad boards
  const x = pitch.x + 16;
  const y = pitch.y + pitch.h - panelH - 16;

  // Dark backing panel
  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.beginPath();
  ctx.roundRect(x, y, panelW, panelH, 6);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, panelW, panelH, 6);
  ctx.stroke();

  // Label
  ctx.fillStyle = '#ffffff';
  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'bottom';
  ctx.fillText('STAMINA', x + pad, y + pad + labelH - 2);

  // Bar background
  const barX = x + pad;
  const barY = y + pad + labelH;
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.fill();

  // Fill color by stamina
  const pct = human.stamina / 100;
  let fillColor;
  if (pct > 0.6) fillColor = '#4ade80';
  else if (pct > 0.3) fillColor = '#fbbf24';
  else fillColor = '#f87171';

  const fillW = Math.max(0, barW * pct);
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.roundRect(barX, barY, fillW, barH, 4);
  ctx.fill();

  // Border
  ctx.strokeStyle = 'rgba(255,255,255,0.3)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(barX, barY, barW, barH, 4);
  ctx.stroke();

  // Stamina pip under human player
  const pipR = 5;
  const pipX = human.x;
  const pipY = human.y + CONFIG.playerRadius + 14;
  const pipPct = human.stamina / 100;
  let pipColor;
  if (pipPct > 0.6) pipColor = '#4ade80';
  else if (pipPct > 0.3) pipColor = '#fbbf24';
  else pipColor = '#f87171';

  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.arc(pipX, pipY, pipR + 1, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = pipColor;
  ctx.beginPath();
  ctx.arc(pipX, pipY, pipR, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.arc(pipX, pipY, pipR, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pipPct);
  ctx.stroke();
}

// Controls legend bottom right
function drawControls(ctx) {
  const w = CONFIG.width;
  const h = CONFIG.height;
  const lines = [
    'WASD / Arrows  Move',
    'SPACE          Pass',
    'CLICK / J      Shoot',
    'SHIFT          Sprint',
    'M              Mute',
    'R              Restart'
  ];

  const lineH = 16;
  const pad = 10;
  const boxW = 180;
  const boxH = lines.length * lineH + pad * 2;
  const x = w - boxW - 16;
  const y = h - boxH - 16;

  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 8);
  ctx.fill();
  ctx.strokeStyle = COLORS.panelBorder;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, boxW, boxH, 8);
  ctx.stroke();

  ctx.font = '11px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillStyle = '#cccccc';
  for (let i = 0; i < lines.length; i++) {
    ctx.fillText(lines[i], x + pad, y + pad + i * lineH);
  }
}

// Commentary ticker along bottom centre
function drawCommentaryTicker(ctx, commentaryLine) {
  const w = CONFIG.width;
  const h = CONFIG.height;
  const pitch = CONFIG.pitch;
  const panelW = Math.min(700, w - 40);
  const panelH = 28;
  const x = (w - panelW) / 2;
  const y = h - panelH - 16;

  ctx.fillStyle = 'rgba(0,0,0,0.7)';
  ctx.beginPath();
  ctx.roundRect(x, y, panelW, panelH, 6);
  ctx.fill();

  // Team colour accent based on commentary (simplified: alternate)
  const accent = Math.floor(Date.now() / 3000) % 2 === 0 ? TEAMS.home.kit : TEAMS.away.kit;
  ctx.fillStyle = accent;
  ctx.fillRect(x, y, 4, panelH);

  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffffff';
  const text = commentaryLine || 'Welcome to the Rally Arena';
  const maxW = panelW - 20;
  ctx.fillText(ellipsis(ctx, text, maxW), x + 10, y + panelH / 2);
}

// Helper: ellipsis text to fit width
function ellipsis(ctx, text, maxW) {
  if (ctx.measureText(text).width <= maxW) return text;
  let lo = 0, hi = text.length;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (ctx.measureText(text.slice(0, mid) + '…').width <= maxW) lo = mid;
    else hi = mid - 1;
  }
  return text.slice(0, lo) + '…';
}

// Banners for big moments
function drawBanners(ctx, match, t) {
  const w = CONFIG.width;
  const pitch = CONFIG.pitch;
  const centreX = w / 2;
  const centreY = pitch.y + pitch.h / 2;

  // Kickoff banner
  if (match.state === 'kickoff') {
    drawBanner(ctx, centreX, centreY - 80, 400, 70, 0.8 + 0.2 * Math.sin(t * 4), () => {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('KICK OFF', 0, -10);
      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = '#cccccc';
      ctx.fillText(match.scoreLine, 0, 20);
    });
  }

  // Goal banner - opaque dark panel with large white GOAL!
  const lastGoal = [...match.events].reverse().find(e => e.type === 'goal');
  if (match.state === 'goal' && lastGoal) {
    const isHome = lastGoal.team === 'home';
    const kit = isHome ? TEAMS.home.kit : TEAMS.away.kit;
    const scorerName = isHome ? 'VALENTINE' : 'CALLAHAN'; // Human is #4 home, assume #4 away
    const flash = match.excitement;

    drawBanner(ctx, centreX, centreY - 100, 480, 100, 0.94, () => {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 42px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('GOAL!', 0, -20);
      ctx.font = '20px system-ui, sans-serif';
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`${scorerName}  ${match.scoreLine}`, 0, 20);
    });
  }

  // Half time banner
  if (match.state === 'halfTime') {
    drawBanner(ctx, centreX, centreY - 40, 380, 90, 1, () => {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 24px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('HALF TIME', 0, -20);
      ctx.font = '18px system-ui, sans-serif';
      ctx.fillStyle = '#cccccc';
      ctx.fillText(match.scoreLine, 0, 10);
      ctx.font = '13px system-ui, sans-serif';
      ctx.fillText('Second half coming up...', 0, 35);
    });
  }

  // Full time banner
  if (match.state === 'fullTime' || match.state === 'ended') {
    const winner = match.winner;
    const isDraw = !winner;
    const winnerName = winner === 'home' ? TEAMS.home.name : winner === 'away' ? TEAMS.away.name : null;
    const motm = 'VALENTINE'; // Human is #4

    drawBanner(ctx, centreX, centreY - 60, 420, 140, 1, () => {
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('FULL TIME', 0, -40);

      ctx.font = '22px system-ui, sans-serif';
      if (isDraw) {
        ctx.fillStyle = '#fbbf24';
        ctx.fillText('DRAW', 0, -10);
      } else {
        ctx.fillStyle = winner === 'home' ? TEAMS.home.kit : TEAMS.away.kit;
        ctx.fillText(`${winnerName.toUpperCase()} WIN!`, 0, -10);
      }

      ctx.font = '16px system-ui, sans-serif';
      ctx.fillStyle = '#cccccc';
      ctx.fillText(match.scoreLine, 0, 18);

      ctx.font = '13px system-ui, sans-serif';
      ctx.fillStyle = '#ffd700';
      ctx.fillText(`Man of the Match: ${motm}`, 0, 42);

      ctx.font = '12px system-ui, sans-serif';
      ctx.fillStyle = '#888888';
      ctx.fillText('Press R to play again', 0, 65);
    });
  }
}

// Generic banner drawer with rise and fade
function drawBanner(ctx, cx, cy, w, h, alpha, drawContent) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.translate(cx, cy);

  // Background - dark opaque panel
  const grad = ctx.createLinearGradient(-w / 2, -h / 2, -w / 2, h / 2);
  grad.addColorStop(0, 'rgba(15,15,30,0.95)');
  grad.addColorStop(1, 'rgba(5,5,15,0.98)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 16);
  ctx.fill();

  // Border
  ctx.strokeStyle = 'rgba(255,255,255,0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-w / 2, -h / 2, w, h, 16);
  ctx.stroke();

  // Content
  drawContent();

  ctx.restore();
}

// Possession strip on right of scoreboard
function drawPossession(ctx, match) {
  const w = CONFIG.width;
  const panelW = 520;
  const x = (w - panelW) / 2 + panelW + 16;
  const y = 16;
  const stripW = 120;
  const stripH = 96;

  // Ensure match has possession data
  if (!match.possession) match.possession = { home: 50, away: 50 };

  const homePct = match.possession.home / 100;
  const awayPct = match.possession.away / 100;

  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.roundRect(x, y, stripW, stripH, 8);
  ctx.fill();

  // Home bar (left)
  const barW = 16;
  const barH = 60;
  const barX = x + 14;
  const barY = y + (stripH - barH) / 2;

  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(barX, barY, barW, barH);
  ctx.fillStyle = TEAMS.home.kit;
  const homeFillH = barH * homePct;
  ctx.fillRect(barX, barY + barH - homeFillH, barW, homeFillH);

  // Away bar (right)
  const awayBarX = x + stripW - 14 - barW;
  ctx.fillStyle = 'rgba(0,0,0,0.4)';
  ctx.fillRect(awayBarX, barY, barW, barH);
  ctx.fillStyle = TEAMS.away.kit;
  const awayFillH = barH * awayPct;
  ctx.fillRect(awayBarX, barY + barH - awayFillH, barW, awayFillH);

  // Labels
  ctx.font = '10px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillStyle = TEAMS.home.kit;
  ctx.fillText(`${Math.round(homePct * 100)}%`, barX + barW / 2, y + 4);
  ctx.fillStyle = TEAMS.away.kit;
  ctx.fillText(`${Math.round(awayPct * 100)}%`, awayBarX + barW / 2, y + 4);

  ctx.fillStyle = '#ffffff';
  ctx.font = '9px system-ui, sans-serif';
  ctx.fillText('POSS', x + stripW / 2, y + stripH - 16);
}