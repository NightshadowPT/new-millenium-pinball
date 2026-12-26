import type { DmdBannerRequest } from '../../types/table';

function setDot(buf: Uint8Array, w: number, h: number, x: number, y: number, shade: number): void {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix >= 0 && ix < w && iy >= 0 && iy < h) {
    buf[iy * w + ix] = shade;
  }
}

function fillRect(
  buf: Uint8Array,
  w: number,
  h: number,
  x: number,
  y: number,
  rw: number,
  rh: number,
  shade: number
): void {
  for (let py = y; py < y + rh; py++) {
    for (let px = x; px < x + rw; px++) {
      setDot(buf, w, h, px, py, shade);
    }
  }
}

export function drawDmdAnimationBackdrop(
  buf: Uint8Array,
  w: number,
  h: number,
  anim: NonNullable<DmdBannerRequest['animation']>,
  elapsed: number
): void {
  const t = elapsed;
  switch (anim) {
    case 'castle': {
      // Twin flanking silhouettes on left and right edges of DMD
      for (const bx of [2, w - 18]) {
        fillRect(buf, w, h, bx, 10, 14, 22, 1);
        fillRect(buf, w, h, bx, 6, 4, 4, 2);
        fillRect(buf, w, h, bx + 5, 6, 4, 4, 2);
        fillRect(buf, w, h, bx + 10, 6, 4, 4, 2);
        fillRect(buf, w, h, bx + 5, 16, 4, 6, 0);
      }
      break;
    }
    case 'explosion': {
      // Expanding pixel sparks + shaking shockwave
      const cx = w / 2;
      const cy = h / 2;
      for (let i = 0; i < 28; i++) {
        const ang = (i / 28) * Math.PI * 2 + Math.floor(t * 10) * 0.1;
        const dist = ((t * 58 + i * 7) % 62);
        const px = cx + Math.cos(ang) * dist;
        const py = cy + Math.sin(ang) * (dist * 0.48);
        const shade = dist < 24 ? 3 : dist < 44 ? 2 : 1;
        fillRect(buf, w, h, px, py, 2, 2, shade);
      }
      break;
    }
    case 'joust': {
      // Galloping knight & lance sweeping across bottom strip
      const lx = Math.floor((t * 90) % (w + 30)) - 20;
      fillRect(buf, w, h, lx, 24, 16, 2, 3); // lance
      fillRect(buf, w, h, lx - 6, 21, 7, 7, 2); // knight
      const rx = w - Math.floor((t * 90) % (w + 30));
      fillRect(buf, w, h, rx, 24, 16, 2, 3);
      fillRect(buf, w, h, rx + 15, 21, 7, 7, 2);
      break;
    }
    case 'trolls': {
      // Two bobbing pixel troll heads popping up at left & right edges
      const bob = Math.floor(Math.sin(t * 10) * 3);
      for (const tx of [6, w - 18]) {
        const ty = 12 + bob;
        fillRect(buf, w, h, tx, ty, 12, 12, 2);
        fillRect(buf, w, h, tx - 2, ty + 3, 2, 4, 1); // ears
        fillRect(buf, w, h, tx + 12, ty + 3, 2, 4, 1);
        setDot(buf, w, h, tx + 3, ty + 4, 3); // eyes
        setDot(buf, w, h, tx + 8, ty + 4, 3);
        fillRect(buf, w, h, tx + 3, ty + 8, 6, 2, 0); // grin
      }
      break;
    }
    case 'cow': {
      // Flying pixel cow arcing across the DMD!
      const p = (t * 0.9) % 1;
      const cx = Math.floor(8 + p * (w - 24));
      const cy = Math.floor(24 - Math.sin(p * Math.PI) * 18);
      fillRect(buf, w, h, cx, cy, 10, 6, 3);
      fillRect(buf, w, h, cx + 2, cy + 1, 3, 2, 1); // spot
      fillRect(buf, w, h, cx + 9, cy - 2, 4, 4, 3); // head
      fillRect(buf, w, h, cx + 1, cy + 6, 2, 3, 2); // legs
      fillRect(buf, w, h, cx + 7, cy + 6, 2, 3, 2);
      break;
    }
    case 'dragon': {
      // Sweeping dragon wings & flame puffs
      const wing = Math.sin(t * 14) > 0 ? -4 : 3;
      for (const dx of [6, w - 20]) {
        fillRect(buf, w, h, dx + 4, 13, 6, 8, 2);
        fillRect(buf, w, h, dx, 12 + wing, 5, 4, 3);
        fillRect(buf, w, h, dx + 9, 12 + wing, 5, 4, 3);
      }
      break;
    }
    case 'crown': {
      // Flashing royal crowns flanking text
      const shade = Math.floor(t * 8) % 2 === 0 ? 3 : 2;
      for (const cx of [5, w - 18]) {
        fillRect(buf, w, h, cx, 18, 13, 6, shade);
        fillRect(buf, w, h, cx, 12, 3, 6, shade);
        fillRect(buf, w, h, cx + 5, 10, 3, 8, 3);
        fillRect(buf, w, h, cx + 10, 12, 3, 6, shade);
      }
      break;
    }
    case 'multiball': {
      // Three bouncing chrome LED balls
      for (let i = 0; i < 3; i++) {
        const bx = Math.floor(((t * 75 + i * 42) % (w - 8)) + 4);
        const by = Math.floor(Math.abs(Math.sin(t * 6 + i * 2.1)) * 22 + 4);
        fillRect(buf, w, h, bx - 2, by - 2, 5, 5, 2);
        fillRect(buf, w, h, bx - 1, by - 1, 3, 3, 3);
      }
      break;
    }
    case 'merlin': {
      // Sparkling magic stars around borders
      for (let i = 0; i < 16; i++) {
        const sx = (i * 19 + Math.floor(t * 25)) % w;
        const sy = (i * 11) % h;
        const on = (Math.floor(t * 10) + i) % 3 === 0;
        if (on) {
          setDot(buf, w, h, sx, sy, 3);
          setDot(buf, w, h, sx - 1, sy, 2);
          setDot(buf, w, h, sx + 1, sy, 2);
          setDot(buf, w, h, sx, sy - 1, 2);
          setDot(buf, w, h, sx, sy + 1, 2);
        }
      }
      break;
    }
    case 'extraball': {
      // Pulsing starburst border
      const phase = Math.floor(t * 12) % 2;
      for (let x = 0; x < w; x += 4) {
        setDot(buf, w, h, x + phase * 2, 1, 3);
        setDot(buf, w, h, x + (1 - phase) * 2, h - 2, 3);
      }
      break;
    }
    case 'tilt': {
      // Harsh horizontal warning stripes
      if (Math.floor(t * 12) % 2 === 0) {
        fillRect(buf, w, h, 0, 0, w, 3, 3);
        fillRect(buf, w, h, 0, h - 3, w, 3, 3);
      }
      break;
    }
  }
}
