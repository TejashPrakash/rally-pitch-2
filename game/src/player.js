import { CONFIG } from './config.js';

// Player entity with movement, stamina and AI chasing
export class Player {
  constructor(team, role, index, x, y, human) {
    this.team = team;
    this.role = role;
    this.index = index;
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = team === 'home' ? 0 : Math.PI;
    this.stamina = 100;
    this.kickCooldown = 0;
    this.human = human;
    this.homeSlot = { x, y };
  }

  // Reset player to a position at rest
  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.team === 'home' ? 0 : Math.PI;
    this.stamina = 100;
    this.kickCooldown = 0;
  }

  // Human-controlled movement with sprint and stamina
  move(dt, dirX, dirY, sprint, config = CONFIG) {
    const len = Math.hypot(dirX, dirY);
    if (len > 0) {
      dirX /= len;
      dirY /= len;
    }
    const wantSprint = sprint && this.stamina > 1;
    const speed = wantSprint ? config.sprintSpeed : config.walkSpeed;
    const targetVx = dirX * speed;
    const targetVy = dirY * speed;
    const lerp = 1 - Math.exp(-12 * dt);
    this.vx += (targetVx - this.vx) * lerp;
    this.vy += (targetVy - this.vy) * lerp;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    const moving = Math.hypot(this.vx, this.vy) > 1;
    if (moving) {
      this.facing = Math.atan2(this.vy, this.vx);
    }
    if (wantSprint && moving) {
      this.stamina -= config.staminaDrain * dt;
    } else {
      this.stamina += config.staminaRegen * dt;
    }
    if (this.stamina < 0) this.stamina = 0;
    if (this.stamina > 100) this.stamina = 100;
  }

  // AI chase toward a target point with optional sprint
  chase(dt, targetX, targetY, sprint, config = CONFIG) {
    const dirX = targetX - this.x;
    const dirY = targetY - this.y;
    const dist = Math.hypot(dirX, dirY);
    if (dist > 0) {
      const wantSprint = sprint && this.stamina > 1;
      const speed = wantSprint ? config.sprintSpeed : config.walkSpeed;
      const targetVx = (dirX / dist) * speed;
      const targetVy = (dirY / dist) * speed;
      const lerp = 1 - Math.exp(-12 * dt);
      this.vx += (targetVx - this.vx) * lerp;
      this.vy += (targetVy - this.vy) * lerp;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (Math.hypot(this.vx, this.vy) > 1) {
        this.facing = Math.atan2(this.vy, this.vx);
      }
      if (wantSprint && Math.hypot(this.vx, this.vy) > 1) {
        this.stamina -= config.staminaDrain * dt;
      } else {
        this.stamina += config.staminaRegen * dt;
      }
      if (this.stamina < 0) this.stamina = 0;
      if (this.stamina > 100) this.stamina = 100;
    }
    return dist;
  }

  // Whether the player has enough stamina to sprint
  canSprint() {
    return this.stamina > 20;
  }

  // Decrement kick cooldown
  tickCooldowns(dt) {
    if (this.kickCooldown > 0) {
      this.kickCooldown -= dt;
      if (this.kickCooldown < 0) this.kickCooldown = 0;
    }
  }

  // Current horizontal speed
  get speed() {
    return Math.hypot(this.vx, this.vy);
  }
}