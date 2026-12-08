import { CONFIG, COLORS, TEAMS } from './config.js';
import { Match } from './match.js';
import { Input } from './input.js';
import { Sound } from './audio.js';
import { commentaryFor } from './commentary.js';
import { drawStands, drawAdvertisingBoards, drawPitch, drawGoals } from './pitch.js';
import { drawShadows, drawPlayers, drawBall, drawAimGuide, drawGoalBurst, drawKickoffRing } from './render.js';
import { drawHud } from './hud.js';

// Canvas setup
const canvas = document.getElementById('pitch');
canvas.width = CONFIG.width * devicePixelRatio;
canvas.height = CONFIG.height * devicePixelRatio;
canvas.style.width = CONFIG.width + 'px';
canvas.style.height = CONFIG.height + 'px';
const ctx = canvas.getContext('2d');
ctx.scale(devicePixelRatio, devicePixelRatio);

// Game objects
const match = new Match();
const input = new Input(canvas);
const sound = new Sound();
let lastTime = 0;
let accumulator = 0;
const fixedDt = 1 / 120;
let maxSubsteps = 8;
let eventIndex = 0;
let commentaryLine = 'Welcome to the Rally Arena';
let frameCount = 0;

// Staging from URL for screenshots
const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) stageMatch(shot);

// Unlock audio on first user gesture
function unlockAudio() {
  sound.unlock();
  window.removeEventListener('pointerdown', unlockAudio);
  window.removeEventListener('keydown', unlockAudio);
}
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);

// Main loop
function loop(time) {
  if (lastTime === 0) lastTime = time;
  const delta = Math.min((time - lastTime) / 1000, 0.1);
  lastTime = time;

  // Fixed timestep
  maxSubsteps = 8;
  accumulator += delta;
  while (accumulator >= fixedDt && maxSubsteps-- > 0) {
    stepMatch(fixedDt);
    accumulator -= fixedDt;
  }

  // Render
  render(time / 1000);

  // Staging ready signal
  if (shot) {
    frameCount++;
    if (frameCount >= 2) {
      window.__rallyReady = true;
    }
  }

  requestAnimationFrame(loop);
}

// Step match simulation
function stepMatch(dt) {
  // Build input object for match.step
  const inputData = {
    moveX: input.moveX,
    moveY: input.moveY,
    sprint: input.sprint,
    pass: input.takePass(),
    shoot: input.takeShoot(),
    aimX: input.aim.x,
    aimY: input.aim.y
  };

  match.step(dt, inputData);

  // Handle restart and mute
  if (input.takeRestart()) {
    match.reset();
    eventIndex = 0;
    commentaryLine = 'Welcome to the Rally Arena';
    sound.whistle('short');
  }
  if (input.takeMute()) {
    sound.setMuted(!sound.muted);
  }

  // Process new events for commentary and sound
  while (eventIndex < match.events.length) {
    const event = match.events[eventIndex];
    commentaryLine = commentaryFor(event.type, eventIndex);
    match.commentary = commentaryLine;
    playEventSound(event);
    eventIndex++;
  }

  // Decay excitement and update crowd
  match.decayExcitement(dt);
  updateCrowd(dt);
}

// Render everything
function render(t) {
  // Clear
  ctx.fillStyle = COLORS.crowdDark;
  ctx.fillRect(0, 0, CONFIG.width, CONFIG.height);

  // Pitch layers
  drawStands(ctx, match.excitement, t);
  drawAdvertisingBoards(ctx, t);
  drawPitch(ctx, t);

  // Goal flash
  const goalFlash = { home: 0, away: 0 };
  const lastGoal = [...match.events].reverse().find(e => e.type === 'goal');
  if (lastGoal && match.excitement > 0) {
    goalFlash[lastGoal.team] = match.excitement;
  }
  drawGoals(ctx, goalFlash);

  // Entities
  drawShadows(ctx, match);
  drawPlayers(ctx, match, t);
  drawBall(ctx, match, t);

  // Aim guide when human near ball and pointer has moved
  const human = match.players.find(p => p.human);
  if (human && input.hasMoved && Math.hypot(human.x - match.ball.x, human.y - match.ball.y) < 90) {
    drawAimGuide(ctx, match, input.aim.x, input.aim.y);
  }

  // Kickoff ring
  drawKickoffRing(ctx, match);

  // Goal burst
  drawGoalBurst(ctx, match, t);

  // HUD overlay
  drawHud(ctx, match, commentaryLine, t);
}

// Play sound for event
function playEventSound(event) {
  switch (event.type) {
    case 'goal':
      sound.goal();
      break;
    case 'pass':
      sound.kick(0.6);
      break;
    case 'shot':
      sound.kick(1.0);
      break;
    case 'save':
      sound.save();
      break;
    case 'kickoff':
    case 'halfTime':
    case 'fullTime':
      sound.whistle(event.type === 'kickoff' ? 'short' : 'long');
      break;
  }
}

// Update continuous crowd noise
function updateCrowd(dt) {
  const human = match.players.find(p => p.human);
  let level = match.excitement * 0.3;

  // Crowd rises when ball near goal
  const pitch = CONFIG.pitch;
  const goalHeight = CONFIG.goalHeight;
  const goalTop = pitch.y + (pitch.h - goalHeight) / 2;
  const goalBottom = pitch.y + (pitch.h + goalHeight) / 2;
  const ball = match.ball;

  if (ball.y > goalTop && ball.y < goalBottom) {
    const distLeft = ball.x - pitch.x;
    const distRight = pitch.x + pitch.w - ball.x;
    const nearGoal = Math.min(distLeft, distRight) < 200;
    if (nearGoal && ball.z < 60) level += 0.5;
  }

  // Base crowd during play
  if (match.state === 'playing') level += 0.15;

  sound.crowd(level);
}

// Staging for screenshots
function stageMatch(mode) {
  match.reset();

  switch (mode) {
    case 'kickoff':
      // Fresh match, just started
      match.state = 'playing';
      match.pause = 0;
      break;

    case 'play': {
      // Underway, midfield set piece
      match.clock = 74;
      match.state = 'playing';
      match.pause = 0;
      match.score = { home: 1, away: 1 };
      // Ball to home CM (human)
      const human = match.players.find(p => p.human);
      if (human) {
        match.ball.reset(human.x + 15, human.y);
      }
      break;
    }

    case 'goal': {
      // Goal just scored
      match.state = 'goal';
      match.pause = CONFIG.goalPause;
      match.score = { home: 2, away: 1 };
      match.excitement = 1;
      match.events.push({ type: 'goal', team: 'home' });
      eventIndex = match.events.length;
      commentaryLine = commentaryFor('goal', 0);
      match.commentary = commentaryLine;
      break;
    }

    case 'fulltime': {
      // End of match
      match.half = 2;
      match.clock = CONFIG.halfSeconds - 1;
      match.state = 'fullTime';
      match.pause = 0;
      match.score = { home: 3, away: 2 };
      match.events.push({ type: 'fullTime' });
      eventIndex = match.events.length;
      commentaryLine = commentaryFor('fullTime', 0);
      match.commentary = commentaryLine;
      break;
    }

    case 'attack': {
      // Live attacking moment: 1:47 of second half, 1-1
      match.half = 2;
      match.clock = 107;
      match.state = 'playing';
      match.pause = 0;
      match.score = { home: 1, away: 1 };
      match.excitement = 0.3;
      match.commentary = 'Valentine drives into the box, the shot is on';

      // Exact positions as specified
      const human = match.players.find(p => p.human); // home index 3
      if (human) {
        human.x = 930;
        human.y = 432;
        human.vx = 0;
        human.vy = 0;
        human.facing = 0;
      }

      // Ball just in front of human's right foot, pinned to his position
      if (human) {
        match.ball.reset(human.x + 18, human.y);
      } else {
        match.ball.reset(948, 432);
      }
      match.ball.vx = 0;
      match.ball.vy = 0;
      match.ball.z = 0;
      match.ball.vz = 0;

      // Away keeper at x 1148 y 412
      const awayGk = match.players.find(p => p.team === 'away' && p.role === 'GK');
      if (awayGk) {
        awayGk.x = 1148;
        awayGk.y = 412;
        awayGk.vx = 0;
        awayGk.vy = 0;
        awayGk.facing = Math.PI;
      }

      // Away defender 0 at x 996 y 430
      const awayDef0 = match.players.find(p => p.team === 'away' && p.index === 0);
      if (awayDef0) {
        awayDef0.x = 996;
        awayDef0.y = 430;
        awayDef0.vx = 0;
        awayDef0.vy = 0;
        awayDef0.facing = Math.PI;
      }

      // Away defender 1 at x 880 y 398
      const awayDef1 = match.players.find(p => p.team === 'away' && p.index === 1);
      if (awayDef1) {
        awayDef1.x = 880;
        awayDef1.y = 398;
        awayDef1.vx = 0;
        awayDef1.vy = 0;
        awayDef1.facing = Math.PI;
      }

      // Away midfielder 2 at x 720 y 300
      const awayMid2 = match.players.find(p => p.team === 'away' && p.index === 2);
      if (awayMid2) {
        awayMid2.x = 720;
        awayMid2.y = 300;
        awayMid2.vx = 0;
        awayMid2.vy = 0;
        awayMid2.facing = Math.PI;
      }

      // Away midfielder 3 at x 760 y 520
      const awayMid3 = match.players.find(p => p.team === 'away' && p.index === 3);
      if (awayMid3) {
        awayMid3.x = 760;
        awayMid3.y = 520;
        awayMid3.vx = 0;
        awayMid3.vy = 0;
        awayMid3.facing = Math.PI;
      }

      // Home striker 4 at x 1016 y 372
      const homeStriker = match.players.find(p => p.team === 'home' && p.index === 4);
      if (homeStriker) {
        homeStriker.x = 1016;
        homeStriker.y = 372;
        homeStriker.vx = 0;
        homeStriker.vy = 0;
        homeStriker.facing = 0;
      }

      // Home defender 1 at x 560 y 320
      const homeDef1 = match.players.find(p => p.team === 'home' && p.index === 1);
      if (homeDef1) {
        homeDef1.x = 560;
        homeDef1.y = 320;
        homeDef1.vx = 0;
        homeDef1.vy = 0;
        homeDef1.facing = 0;
      }

      // Home defender 2 at x 540 y 540
      const homeDef2 = match.players.find(p => p.team === 'home' && p.index === 2);
      if (homeDef2) {
        homeDef2.x = 540;
        homeDef2.y = 540;
        homeDef2.vx = 0;
        homeDef2.vy = 0;
        homeDef2.facing = 0;
      }

      // Home keeper 0 at x 168 y 408
      const homeGk = match.players.find(p => p.team === 'home' && p.index === 0);
      if (homeGk) {
        homeGk.x = 168;
        homeGk.y = 408;
        homeGk.vx = 0;
        homeGk.vy = 0;
        homeGk.facing = 0;
      }

      // Push shot event so commentary ticker reads a shot line
      match.events.push({ type: 'shot', team: 'home' });

      break;
    }
  }
}

// Start the loop
requestAnimationFrame(loop);