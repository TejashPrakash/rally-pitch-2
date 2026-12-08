import { CONFIG, FORMATION, SQUAD_ROLES } from './config.js';

// Role to formation slot index lookup
const ROLE_TO_INDEX = { GK: 0, LB: 1, RB: 2, CM: 3, ST: 4 };

// Formation target for a role, shifted toward ball with team offset
export function formationTarget(team, role, ball, config = CONFIG) {
  const pitch = config.pitch;
  const slot = FORMATION[team][ROLE_TO_INDEX[role]];
  let x = slot.x;
  let y = slot.y;

  const ballRelX = (ball.x - pitch.x) / pitch.w;
  const ballRelY = (ball.y - pitch.y) / pitch.h;

  if (role === 'GK') {
    x = team === 'home' ? 0.04 : 0.96;
    y = Math.max(0.2, Math.min(0.8, ballRelY));
  } else {
    x += team === 'home'
      ? Math.max(-0.22, Math.min(0.22, ballRelX - slot.x))
      : Math.max(-0.22, Math.min(0.22, slot.x - ballRelX));
    y += Math.max(-0.3, Math.min(0.3, ballRelY - slot.y));
  }

  // Small team offset so home and away do not overlap
  const offset = team === 'home' ? 0.008 : -0.008;
  return {
    x: pitch.x + Math.max(0.02, Math.min(0.98, x + offset)) * pitch.w,
    y: pitch.y + Math.max(0.08, Math.min(0.92, y)) * pitch.h
  };
}

// Nearest outfield player of a team to the ball
export function nearestToBall(match, team) {
  let best = null;
  let bestDist = Infinity;
  for (const p of match.players) {
    if (p.team !== team || p.role === 'GK' || p.human) continue;
    const d = Math.hypot(p.x - match.ball.x, p.y - match.ball.y);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  return best;
}

// Score a pass target: reward forward progress and space, penalise opponents in lane
export function pickPassTarget(match, player) {
  const config = CONFIG;
  const pitch = config.pitch;
  const opponents = match.players.filter(p => p.team !== player.team);
  const teammates = match.players.filter(p => p.team === player.team && p !== player && p.role !== 'GK');

  let best = null;
  let bestScore = 0;

  for (const target of teammates) {
    const dx = target.x - player.x;
    const dy = target.y - player.y;
    const dist = Math.hypot(dx, dy);
    if (dist > config.passRange || dist < 40) continue;

    // Must be ahead toward opponent goal
    const forward = player.team === 'home' ? dx > -20 : dx < 20;
    if (!forward) continue;

    // Base score: forward progress
    const forwardProgress = player.team === 'home'
      ? (target.x - player.x) / pitch.w
      : (player.x - target.x) / pitch.w;

    // Space: distance to nearest opponent
    let minOppDist = Infinity;
    for (const opp of opponents) {
      const d = Math.hypot(opp.x - target.x, opp.y - target.y);
      if (d < minOppDist) minOppDist = d;
    }
    const spaceScore = Math.min(minOppDist / 120, 1);

    // Lane penalty: opponents near the passing line
    let lanePenalty = 0;
    const lx = target.x - player.x;
    const ly = target.y - player.y;
    const laneLen = Math.hypot(lx, ly);
    if (laneLen > 0) {
      for (const opp of opponents) {
        const t = ((opp.x - player.x) * lx + (opp.y - player.y) * ly) / (laneLen * laneLen);
        if (t > 0 && t < 1) {
          const projX = player.x + t * lx;
          const projY = player.y + t * ly;
          const d = Math.hypot(opp.x - projX, opp.y - projY);
          if (d < 70) lanePenalty += (70 - d) / 70;
        }
      }
    }

    const score = forwardProgress * 1.5 + spaceScore * 0.8 - lanePenalty * 0.6;
    if (score > bestScore) {
      bestScore = score;
      best = target;
    }
  }
  return best;
}

// Main AI update for all non-human players
export function updateAI(match, dt) {
  const config = CONFIG;
  const pitch = config.pitch;
  const ball = match.ball;
  const goalHeight = config.goalHeight;

  // Goal mouth y bounds
  const goalTop = pitch.y + (pitch.h - goalHeight) / 2;
  const goalBottom = pitch.y + (pitch.h + goalHeight) / 2;

  // Find nearest outfield for each team
  const nearestHome = nearestToBall(match, 'home');
  const nearestAway = nearestToBall(match, 'away');

  // Second nearest for support
  let secondHome = null, secondAway = null;
  let secondDistHome = Infinity, secondDistAway = Infinity;
  for (const p of match.players) {
    if (p.human || p.role === 'GK') continue;
    const d = Math.hypot(p.x - ball.x, p.y - ball.y);
    if (p.team === 'home' && p !== nearestHome && d < secondDistHome) {
      secondDistHome = d; secondHome = p;
    }
    if (p.team === 'away' && p !== nearestAway && d < secondDistAway) {
      secondDistAway = d; secondAway = p;
    }
  }

  for (const p of match.players) {
    if (p.human) continue;
    p.tickCooldowns(dt);

    if (p.role === 'GK') {
      // Keeper tracks ball along his line
      const onHomeLine = p.team === 'home';
      const gkX = onHomeLine ? pitch.x + config.goalDepth + 20 : pitch.x + pitch.w - config.goalDepth - 20;
      let targetY = Math.max(goalTop + 10, Math.min(goalBottom - 10, ball.y));

      // Come out when ball is near goal mouth
      const distToMouth = onHomeLine
        ? ball.x - pitch.x
        : pitch.x + pitch.w - ball.x;
      if (distToMouth < 110 && ball.y > goalTop && ball.y < goalBottom) {
        targetY = ball.y;
        const dx = ball.x - gkX;
        const dy = ball.y - targetY;
        const dist = Math.hypot(dx, dy);
        if (dist < 34 && p.kickCooldown <= 0) {
          // Clear upfield
          const kickDirX = onHomeLine ? 1 : -1;
          const kickDirY = (Math.random() - 0.5) * 0.3;
          ball.kick(kickDirX, kickDirY, config.passSpeed * 0.9, 0);
          p.kickCooldown = 0.4;
        }
      }

      const sprint = distToMouth < 110 && p.canSprint();
      p.chase(dt, gkX, targetY, sprint, config);
      continue;
    }

    // Outfield players
    const isNearest = (p === nearestHome) || (p === nearestAway);
    const isSecond = (p === secondHome) || (p === secondAway);

    if (isNearest) {
      // Chase ball
      const dist = p.chase(dt, ball.x, ball.y, p.canSprint(), config);
      if (dist < 34 && p.kickCooldown <= 0) {
        // Decide: shoot, pass, or dribble
        const distToOppGoal = p.team === 'home'
          ? pitch.x + pitch.w - ball.x
          : ball.x - pitch.x;
        const ballYInGoal = ball.y > goalTop && ball.y < goalBottom;

        if (distToOppGoal < 340 && ballYInGoal) {
          // Shot
          const dirX = p.team === 'home' ? 1 : -1;
          const dirY = (goalTop + goalBottom) / 2 - ball.y;
          ball.kick(dirX, dirY, config.shotSpeed, config.shotSpeed * 0.15);
          p.kickCooldown = 0.5;
        } else {
          // Try pass
          const target = pickPassTarget(match, p);
          if (target) {
            const dx = target.x - ball.x;
            const dy = target.y - ball.y;
            ball.kick(dx, dy, config.passSpeed, 0);
            p.kickCooldown = 0.35;
          } else {
            // Dribble forward
            const dirX = p.team === 'home' ? 1 : -1;
            ball.kick(dirX, 0, config.passSpeed * 0.5, 0);
            p.kickCooldown = 0.25;
          }
        }
      }
    } else if (isSecond) {
      // Support: goal-side of ball or space ahead
      const ballRelX = (ball.x - pitch.x) / pitch.w;
      const hasBall = (p.team === 'home' && ballRelX > 0.5) || (p.team === 'away' && ballRelX < 0.5);
      let supportX, supportY;
      if (hasBall) {
        // Space ahead
        supportX = ball.x + (p.team === 'home' ? 150 : -150);
        supportY = ball.y;
      } else {
        // Goal-side
        supportX = ball.x - (p.team === 'home' ? 150 : -150);
        supportY = ball.y;
      }
      supportX = Math.max(pitch.x + 20, Math.min(pitch.x + pitch.w - 20, supportX));
      supportY = Math.max(pitch.y + 20, Math.min(pitch.y + pitch.h - 20, supportY));
      const dist = Math.hypot(supportX - p.x, supportY - p.y);
      p.chase(dt, supportX, supportY, dist > 110 && p.canSprint(), config);
    } else {
      // Formation with separation
      const target = formationTarget(p.team, p.role, ball, config);
      let pushX = 0, pushY = 0;
      for (const other of match.players) {
        if (other === p || other.team !== p.team || other.human) continue;
        const dx = p.x - other.x;
        const dy = p.y - other.y;
        const d = Math.hypot(dx, dy);
        if (d < 60 && d > 0) {
          pushX += (dx / d) * (60 - d) * 0.5;
          pushY += (dy / d) * (60 - d) * 0.5;
        }
      }
      const finalX = target.x + pushX;
      const finalY = target.y + pushY;
      const dist = Math.hypot(finalX - p.x, finalY - p.y);
      p.chase(dt, finalX, finalY, dist > 110 && p.canSprint(), config);
    }
  }
}