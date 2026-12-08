// Keyboard and mouse input handler for the human player
export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pointer = { x: 0, y: 0 };
    this.pointerMoved = false;
    this.lastMoveDir = { x: 1, y: 0 };
    this.passPressed = false;
    this.shootPressed = false;
    this.restartPressed = false;
    this.mutePressed = false;
    this.passConsumed = false;
    this.shootConsumed = false;
    this.restartConsumed = false;
    this.muteConsumed = false;

    this.boundKeyDown = this.onKeyDown.bind(this);
    this.boundKeyUp = this.onKeyUp.bind(this);
    this.boundMouseMove = this.onMouseMove.bind(this);
    this.boundMouseDown = this.onMouseDown.bind(this);
    this.boundBlur = this.clear.bind(this);
    this.boundTouchMove = this.onTouchMove.bind(this);
    this.boundTouchStart = this.onTouchStart.bind(this);

    window.addEventListener('keydown', this.boundKeyDown);
    window.addEventListener('keyup', this.boundKeyUp);
    window.addEventListener('mousemove', this.boundMouseMove);
    window.addEventListener('mousedown', this.boundMouseDown);
    window.addEventListener('blur', this.boundBlur);
    canvas.addEventListener('touchmove', this.boundTouchMove, { passive: false });
    canvas.addEventListener('touchstart', this.boundTouchStart, { passive: false });
  }

  // Keydown: track held keys, fire one-shots, prevent scrolling
  onKeyDown(e) {
    const code = e.code;
    this.keys.add(code);

    // One-shot flags (only on first press, not repeat)
    if (!e.repeat) {
      if (code === 'Space') {
        this.passPressed = true;
        this.passConsumed = false;
        e.preventDefault();
      } else if (code === 'KeyJ') {
        this.shootPressed = true;
        this.shootConsumed = false;
        e.preventDefault();
      } else if (code === 'KeyR') {
        this.restartPressed = true;
        this.restartConsumed = false;
      } else if (code === 'KeyM') {
        this.mutePressed = true;
        this.muteConsumed = false;
      }
    }

    // Prevent arrow keys and space from scrolling
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code)) {
      e.preventDefault();
    }
  }

  // Keyup: release held keys
  onKeyUp(e) {
    this.keys.delete(e.code);
  }

  // Mousemove: update pointer in canvas pixels
  onMouseMove(e) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = e.clientX - rect.left;
    this.pointer.y = e.clientY - rect.top;
    this.pointerMoved = true;
  }

  // Mousedown: fire shoot one-shot
  onMouseDown(e) {
    if (e.button === 0) {
      this.shootPressed = true;
      this.shootConsumed = false;
    }
  }

  // Touchmove: update pointer from touch
  onTouchMove(e) {
    e.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const touch = e.touches[0];
    if (touch) {
      this.pointer.x = touch.clientX - rect.left;
      this.pointer.y = touch.clientY - rect.top;
      this.pointerMoved = true;
    }
  }

  // Touchstart: fire shoot one-shot
  onTouchStart(e) {
    this.shootPressed = true;
    this.shootConsumed = false;
  }

  // Horizontal movement from keys (-1, 0, 1)
  get moveX() {
    let x = 0;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (x !== 0) this.lastMoveDir.x = x;
    return x;
  }

  // Vertical movement from keys (-1, 0, 1)
  get moveY() {
    let y = 0;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (y !== 0) this.lastMoveDir.y = y;
    return y;
  }

  // Sprint while Shift held
  get sprint() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }

  // Whether the pointer has moved at least once
  get hasMoved() {
    return this.pointerMoved;
  }

  // Aim point: pointer or ahead of facing direction
  get aim() {
    if (this.pointerMoved) {
      return { x: this.pointer.x, y: this.pointer.y };
    }
    // Fallback: 140px ahead of facing direction
    return {
      x: this.pointer.x + this.lastMoveDir.x * 140,
      y: this.pointer.y + this.lastMoveDir.y * 140
    };
  }

  // Consume pass press once
  takePass() {
    if (this.passPressed && !this.passConsumed) {
      this.passConsumed = true;
      return true;
    }
    return false;
  }

  // Consume shoot press once
  takeShoot() {
    if (this.shootPressed && !this.shootConsumed) {
      this.shootConsumed = true;
      return true;
    }
    return false;
  }

  // Consume restart press once
  takeRestart() {
    if (this.restartPressed && !this.restartConsumed) {
      this.restartConsumed = true;
      return true;
    }
    return false;
  }

  // Consume mute press once
  takeMute() {
    if (this.mutePressed && !this.muteConsumed) {
      this.muteConsumed = true;
      return true;
    }
    return false;
  }

  // Clear all held keys and pending flags
  clear() {
    this.keys.clear();
    this.passPressed = false;
    this.shootPressed = false;
    this.restartPressed = false;
    this.mutePressed = false;
    this.passConsumed = false;
    this.shootConsumed = false;
    this.restartConsumed = false;
    this.muteConsumed = false;
  }

  // Remove all listeners
  destroy() {
    window.removeEventListener('keydown', this.boundKeyDown);
    window.removeEventListener('keyup', this.boundKeyUp);
    window.removeEventListener('mousemove', this.boundMouseMove);
    window.removeEventListener('mousedown', this.boundMouseDown);
    window.removeEventListener('blur', this.boundBlur);
    this.canvas.removeEventListener('touchmove', this.boundTouchMove);
    this.canvas.removeEventListener('touchstart', this.boundTouchStart);
  }
}