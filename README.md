# New Millenium Pinball

An authentic 1990s Amiga/DOS-era 2D pixel-art pinball game inspired by *Pinball Dreams* and *Pinball Fantasies*, featuring a full **Medieval Madness** Table 1 recreation and 3 expansion slots (`F2`–`F4`) built on a plug-in table architecture.

## Highlights

- **16-Bit Pixel-Art Aesthetic**: Custom offscreen 256-color VGA pixel-art bakery with 4×4 Bayer dithering, crisp integer scaling, optional CRT scanlines, and custom pixel-art **New Millenium Pinball** title logo & loading screen.
- **Pinball Fantasies Feature Parity**:
  - 4-table selector menu (`F1`–`F4`), `1–8` hot-seat players, `3`/`5` balls, selectable table angle/gravity (`5.5°` / `6.5°` / `7.5°`), and remappable controls.
  - Three live-switchable viewport modes (`V` / `F10`): **Classic Scroll (`320×240`)**, **Hi-Res Scroll (`360×350`)**, and **Full-Table View**.
  - Authentic `128×32` 4-shade amber Dot-Matrix Display (DMD), directional nudging with plumb-bob `TILT`, analog spring plunger, itemized End-of-Ball Bonus Tally, End-of-Game `00`–`90` Match Roulette with mechanical knocker, and persistent Hall of Fame + Royal Title Champions.
- **Table 1 — Medieval Madness**:
  - 3-stage interactive Castle (Drawbridge → Portcullis Gate → Interior Explosion across all 6 bosses up to the **King of Payne**).
  - Dual physical Pop-Up Trolls + Troll Bombs, Catapult + Barnyard Multiball (`MOO!`), Joust Orbits, Peasant & Damsel elevated ramps (`layer 1` wireform habitrails), Castle Multiball, Multiball Madness, Castle Hurry-Ups, Merlin's Magic saucer + Smack-a-Troll, `F-I-R-E` flipper-rotatable lanes, playable **Save the Children** DMD Video Mode, Royal Madness, and 4-ball **Battle for the Kingdom** wizard mode.
- **240 Hz Custom 2D Pinball Physics & 4-Channel Tracker Audio**: Swept tapered-capsule flippers (supporting cradling, backhands, and tip leverage), multi-layer ramp elevation, "living ball" micro-spin, and zero-dependency Web Audio API 4-channel Amiga-style music & mechanical solenoid SFX.

## Controls

| Action | Default Keys |
|---|---|
| Left Flipper | `Left Shift` / `Z` / `Left Arrow` |
| Right Flipper | `Right Shift` / `/` / `Right Arrow` |
| Analog Plunger | Hold `Down Arrow` or `Enter` |
| Nudge Table | `Space` (Up), `X` / `A` (Left), `.` / `D` (Right) |
| Troll Bomb | `B` |
| Cycle Camera Mode | `V` or `F10` |
| Toggle Audio Mode | `M` |
| Status Report | Hold either Flipper for 3 seconds |
| Pause / Quit | `P` (Pause), `Esc` (Quit Confirm) |

## Development & Deployment

```bash
npm install
npm run dev      # Start local Vite dev server
npm test         # Run physics, ruleset, and storage Vitest suite
npm run build    # Type-check & build production dist/
```
