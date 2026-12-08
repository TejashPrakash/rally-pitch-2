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

    case 'play':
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

    case 'goal':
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

    case 'fulltime':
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
}

// Start the loop
requestAnimationFrame(loop);