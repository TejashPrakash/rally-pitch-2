// Ball physics and state for the 5-a-side game
import { CONFIG } from './config.js';

export class Ball {
  constructor(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.z = 0;
    this.vz = 0;
    this.spin = 0;
  }

  // Reset ball to a position at rest
  reset(x, y) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.z = 0;
    this.vz = 0;
    this.spin = 0;
  }

  // Kick the ball with direction, horizontal power and vertical lift
  kick(dx, dy, power, lift) {
    const len = Math.hypot(dx, dy);
    if (len > 0) {
      dx /= len;
      dy /= len;
    }
    this.vx = dx * power;
    this.vy = dy * power;
    this.vz = lift;
    this.spin = -dy * 0.3 + dx * 0.1;
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > CONFIG.ballMaxSpeed) {
      const scale = CONFIG.ballMaxSpeed / speed;
      this.vx *= scale;
      this.vy *= scale;
    }
  }

  // Step ball physics for dt seconds, bouncing off bounds
  update(dt, bounds) {
    // Air physics
    if (this.z > 0 || this.vz !== 0) {
      this.vz -= CONFIG.gravity * dt;
      this.z += this.vz * dt;
      if (this.z <= 0) {
        this.z = 0;
        this.vz *= -0.55;
        if (Math.abs(this.vz) < 40) {
          this.vz = 0;
        }
      }
    }

    // Horizontal movement
    this.x += this.vx * dt;
    this.y += this.vy * dt;

    // Rolling friction (exponential decay)
    const friction = Math.exp(-CONFIG.ballFriction * dt);
    this.vx *= friction;
    this.vy *= friction;

    // Clamp horizontal speed
    const speed = Math.hypot(this.vx, this.vy);
    if (speed > CONFIG.ballMaxSpeed) {
      const scale = CONFIG.ballMaxSpeed / speed;
      this.vx *= scale;
      this.vy *= scale;
    }

    // Stop very slow ball
    if (speed < 6) {
      this.vx = 0;
      this.vy = 0;
    }

    // Bounce off bounds (boards)
    if (this.x < bounds.left) {
      this.x = bounds.left;
      this.vx *= -0.82;
    } else if (this.x > bounds.right) {
      this.x = bounds.right;
      this.vx *= -0.82;
    }
    if (this.y < bounds.top) {
      this.y = bounds.top;
      this.vy *= -0.82;
    } else if (this.y > bounds.bottom) {
      this.y = bounds.bottom;
      this.vy *= -0.82;
    }
  }

  // Current horizontal speed
  get speed() {
    return Math.hypot(this.vx, this.vy);
  }

  // Shadow scale shrinks as ball rises (0.55 to 1)
  shadowScale() {
    return 1 - Math.min(this.z / 120, 0.45);
  }
}