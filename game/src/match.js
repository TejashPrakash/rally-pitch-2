import { CONFIG, TEAMS, FORMATION } from './config.js';
import { Ball } from './ball.js';
import { Player } from './player.js';
import { updateAI, pickPassTarget } from './ai.js';

// Main match state and simulation
export class Match {
  constructor(config = CONFIG, teams = TEAMS) {
    this.config = config;
    this.teams = teams;
    this.pitch = config.pitch;
    this.ball = new Ball(0, 0);
    this.players = [];
    this.score = { home: 0, away: 0 };
    this.clock = 0;
    this.half = 1;
    this.state = 'kickoff';
    this.pause = 0;
    this.events = [];
    this.commentary = '';
    this.excitement = 0;
    this.reset();
  }

  // Reset match to initial state
  reset() {
    this.score = { home: 0, away: 0 };
    this.half = 1;
    this.clock = 0;
    this.state = 'kickoff';
    this.pause = 0;
    this.events = [];
    this.commentary = '';
    this.excitement = 0;

    this.players = [];

    // Create home players (indices 0-4)
    for (let i = 0; i < FORMATION.home.length; i++) {
      const slot = FORMATION.home[i];
      const x = this.pitch.x + slot.x * this.pitch.w;
      const y = this.pitch.y + slot.y * this.pitch.h;
      const human = (i === 3); // CM is index 3
      this.players.push(new Player('home', slot.role, i, x, y, human));
    }

    // Create away players (indices 5-9)
    for (let i = 0; i < FORMATION.away.length; i++) {
      const slot = FORMATION.away[i];
      const x = this.pitch.x + slot.x * this.pitch.w;
      const y = this.pitch.y + slot.y * this.pitch.h;
      this.players.push(new Player('away', slot.role, i, x, y, false));
    }

    this.kickoff('home');
  }

  // Place players for kickoff, ball on centre spot
  kickoff(team) {
    const pitch = this.pitch;
    const centreX = pitch.x + pitch.w / 2;
    const centreY = pitch.y + pitch.h / 2;

    for (const p of this.players) {
      const slot = FORMATION[p.team][p.index];
      let x = pitch.x + slot.x * pitch.w;
      let y = pitch.y + slot.y * pitch.h;

      // Keep players in own half
      if (p.team === 'home') {
        x = Math.min(x, centreX - 20);
      } else {
        x = Math.max(x, centreX + 20);
      }
      p.reset(x, y);
    }

    this.ball.reset(centreX, centreY);

    // Kicking team's nearest outfield behind ball
    const kicker = this.players.find(p => p.team === team && p.role !== 'GK' && !p.human);
    if (kicker) {
      kicker.x = centreX + (team === 'home' ? -26 : 26);
      kicker.y = centreY;
    }

    this.state = 'kickoff';
    this.pause = this.config.kickoffPause;
  }

  // Advance simulation by dt seconds
  step(dt, input) {
    if (this.state === 'kickoff') {
      this.pause -= dt;
      if (this.pause <= 0) {
        this.state = 'playing';
        this.pause = 0;
      }
      return;
    }

    if (this.state === 'goal') {
      this.pause -= dt;
      if (this.pause <= 0) {
        this.pause = 0;
        const conceding = this.events[this.events.length - 1]?.team === 'home' ? 'away' : 'home';
        this.kickoff(conceding);
      }
      return;
    }

    if (this.state === 'halfTime') {
      this.pause -= dt;
      if (this.pause <= 0) {
        this.pause = 0;
        this.half = 2;
        this.clock = 0;
        this.state = 'kickoff';
        this.kickoff('away');
      }
      return;
    }

    if (this.state === 'fullTime') {
      this.state = 'ended';
      return;
    }

    // Playing state
    this.clock += dt;

    // Human input
    const human = this.players.find(p => p.human);
    if (human && this.state === 'playing') {
      human.move(dt, input.moveX || 0, input.moveY || 0, input.sprint, this.config);

      if ((input.pass || input.shoot) && human.kickCooldown <= 0) {
        let targetX = input.aimX || human.x + (human.team === 'home' ? 100 : -100);
        let targetY = input.aimY || human.y;

        if (input.pass) {
          const passTarget = pickPassTarget(this, human);
          if (passTarget) {
            targetX = passTarget.x;
            targetY = passTarget.y;
            const dx = targetX - this.ball.x;
            const dy = targetY - this.ball.y;
            this.ball.kick(dx, dy, this.config.passSpeed, 0);
          } else {
            // Short pass forward
            const dx = human.team === 'home' ? 1 : -1;
            this.ball.kick(dx, 0, this.config.passSpeed * 0.6, 0);
          }
        } else if (input.shoot) {
          const dx = targetX - this.ball.x;
          const dy = targetY - this.ball.y;
          const dist = Math.hypot(dx, dy);
          const lift = Math.min(dist / 8, this.config.shotSpeed * 0.25);
          this.ball.kick(dx, dy, this.config.shotSpeed, lift);
        }
        human.kickCooldown = input.shoot ? 0.5 : 0.35;
      }
    }

    // AI for all non-human players
    updateAI(this, dt);

    // Ball physics
    this.ball.update(dt, this.bounds);

    // Player-ball collisions
    for (const p of this.players) {
      if (p.kickCooldown > 0) continue;
      const dx = this.ball.x - p.x;
      const dy = this.ball.y - p.y;
      const dist = Math.hypot(dx, dy);
      const minDist = this.config.ballRadius + this.config.playerRadius;
      if (dist < minDist && dist > 0) {
        // Nudge ball away from player
        const push = (minDist - dist) / dist;
        this.ball.x += dx * push;
        this.ball.y += dy * push;
        // Bounce off player
        this.ball.vx += dx / dist * 200;
        this.ball.vy += dy / dist * 200;
        this.events.push({ type: 'tackle', team: p.team });
      }
    }

    // Goal check
    this.checkGoal();

    // Half time / full time
    if (this.clock >= this.config.halfSeconds) {
      if (this.half === 1) {
        this.events.push({ type: 'halfTime' });
        this.state = 'halfTime';
        this.pause = 3;
      } else {
        this.events.push({ type: 'fullTime' });
        this.state = 'fullTime';
      }
    }
  }

  // Check if ball crossed goal line inside the mouth
  checkGoal() {
    const pitch = this.pitch;
    const goalHeight = this.config.goalHeight;
    const goalDepth = this.config.goalDepth;
    const goalTop = pitch.y + (pitch.h - goalHeight) / 2;
    const goalBottom = pitch.y + (pitch.h + goalHeight) / 2;

    // Home goal (left side)
    if (this.ball.x <= pitch.x - goalDepth && this.ball.z < 60 && this.ball.y > goalTop && this.ball.y < goalBottom) {
      this.score.away++;
      this.events.push({ type: 'goal', team: 'away' });
      this.excitement = 1;
      this.state = 'goal';
      this.pause = this.config.goalPause;
      return;
    }

    // Away goal (right side)
    if (this.ball.x >= pitch.x + pitch.w + goalDepth && this.ball.z < 60 && this.ball.y > goalTop && this.ball.y < goalBottom) {
      this.score.home++;
      this.events.push({ type: 'goal', team: 'home' });
      this.excitement = 1;
      this.state = 'goal';
      this.pause = this.config.goalPause;
    }
  }

  // Bounds for ball: goal mouths open when ball is low
  get bounds() {
    const pitch = this.pitch;
    const goalHeight = this.config.goalHeight;
    const goalDepth = this.config.goalDepth;
    const goalTop = pitch.y + (pitch.h - goalHeight) / 2;
    const goalBottom = pitch.y + (pitch.h + goalHeight) / 2;

    let left = pitch.x;
    let right = pitch.x + pitch.w;

    // Open goal mouths when ball is inside and low
    if (this.ball.z < 60 && this.ball.y > goalTop && this.ball.y < goalBottom) {
      if (this.ball.x < pitch.x + goalDepth) left = pitch.x - goalDepth;
      if (this.ball.x > pitch.x + pitch.w - goalDepth) right = pitch.x + pitch.w + goalDepth;
    }

    return {
      left,
      right,
      top: pitch.y,
      bottom: pitch.y + pitch.h
    };
  }

  // Score line string
  get scoreLine() {
    return `${this.teams.home.short} ${this.score.home} - ${this.score.away} ${this.teams.away.short}`;
  }

  // Winner when match ends
  get winner() {
    if (this.score.home > this.score.away) return 'home';
    if (this.score.away > this.score.home) return 'away';
    return null;
  }

  get matchOver() {
    return this.state === 'ended';
  }

  // Crowd excitement decay
  decayExcitement(dt) {
    this.excitement = Math.max(0, this.excitement - 0.45 * dt);
  }
}

// Format seconds as M:SS
export function formatClock(seconds) {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, '0')}`;
}