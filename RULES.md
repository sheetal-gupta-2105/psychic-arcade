# RULES.md: Project rules for the AI agent

Read this file fully before every task. These rules override your defaults. If a request conflicts with a rule, stop and ask me instead of choosing silently.

---

## 1. Project summary

A single-device, pass-and-play party guessing game. Two teams compete to read each other's minds along a sliding spectrum between two opposing concepts (for example, "Cold <-> Hot"). One player (the Psychic) sees a hidden target on a dial and gives a clue. Teammates drag the needle to guess where the target is. The opposing team then guesses whether the target is left or right of that guess.

- **Platform:** browser, deployed as an HTML5 game on itch.io.
- **Players:** 2 to 8+, in the same room, sharing one device (phone, tablet, or laptop).
- **No backend, no accounts, no network calls** at runtime.
- **Originality:** the game has its own name, art, and card text (see section 10). The working title is `Psychic Arcade`. Use a single constant for it so it is easy to change.

---

## 2. Tech stack (strict)

**Allowed**
- Vite (latest stable) with the **vanilla JavaScript** template
- Plain JavaScript, ES modules (`import` / `export`)
- HTML, plain CSS (custom properties, flexbox, grid)
- Canvas 2D API for the dial and reveal scene (see section 6)
- Web Audio API for sound effects
- Git

**Forbidden (do not add, suggest, or scaffold)**
- TypeScript, `.ts` / `.tsx` files, `tsconfig.json`
- React, Vue, Svelte, Angular, or any UI framework
- Tailwind, Bootstrap, or any CSS framework or preprocessor
- Game engines or libraries (Phaser, PixiJS, Three.js, etc.)
- State management libraries (Redux, XState, etc.)
- Any new dependency without my explicit approval

**Dependency check:** `package.json` should list **only `vite`** under `devDependencies` and nothing under `dependencies`. If a task seems to need a new package, stop and ask first, and explain why.

---

## 3. Code style

- Use `const` and `let`. Never `var`.
- ES modules only. No globals on `window`, no CommonJS.
- Small modules with one job each. Prefer files under about 200 lines.
- Descriptive names. No single-letter variables except loop counters and short math (`x`, `y`, `dx`, `dy`).
- Define all phase names, event names, and magic numbers **once** as exported constants. Examples: `PHASE`, `SCORE`, `DIAL`.
- Comment the **why**, not the **what**. Comment all non-obvious math (angles, coordinate conversion) in plain language.
- No dead code, no commented-out code, no `console.log` left behind.
- Use `===`. Use early returns instead of deep nesting.
- Optional: JSDoc comments on exported functions.

---

## 4. Architecture

Keep **game logic** completely separate from **rendering and input**. Logic modules must not touch the DOM, canvas, or audio.

```
/
├── index.html
├── vite.config.js          # must set base: './'
├── RULES.md
├── package.json
├── public/
│   ├── fonts/              # self-hosted pixel fonts
│   ├── img/                # scanline tile, cabinet art, sprites
│   └── sfx/                # sound effects (if using files)
└── src/
    ├── main.js             # entry point: wires modules together
    ├── constants.js        # PHASE, SCORE, DIAL, PALETTE keys, GAME_NAME
    ├── logic/              # PURE JS: no DOM, no canvas, no audio
    │   ├── state.js        # game state + phase transitions (state machine)
    │   ├── scoring.js      # angle -> points
    │   ├── cards.js        # spectrum deck, shuffle, draw without repeats
    │   └── random.js       # target angle generation
    ├── ui/                 # everything the player sees or touches
    │   ├── dial.js         # canvas drawing of dial, bands, needle, cover
    │   ├── input.js        # pointer/touch dragging -> angle
    │   ├── audio.js        # sound effects + mute
    │   ├── effects.js      # screen shake, flash, score pop-ups
    │   └── screens/        # one file per screen
    │       ├── title.js
    │       ├── setup.js
    │       ├── handoff.js
    │       ├── clue.js
    │       ├── guess.js
    │       ├── leftright.js
    │       ├── reveal.js
    │       ├── scoreboard.js
    │       └── gameover.js
    ├── data/
    │   └── spectrums.js    # original spectrum pairs
    └── styles/
        ├── tokens.css      # palette, spacing, font variables
        ├── cabinet.css     # marquee / screen / control panel layout
        └── screens.css     # per-screen styles
```

**State rules**
- One state object holds everything: teams, scores, current team, current card, target angle, guess angle, left/right guess, phase.
- The game is an explicit **state machine**. Allowed transitions are defined in one place in `state.js`. Invalid transitions throw an error.
- UI renders **from state** (`render(state)`). Do not store game truth in the DOM.
- Logic functions are **pure** where possible: same input gives same output, easy to test in the console.

---

## 5. Game rules to implement

**Setup**
- 2 teams. Team names default to "PLAYER 1" and "PLAYER 2" and can be renamed.
- Target score to win: default 10 points, configurable.
- Deck: spectrum cards drawn randomly **without repeats** until the deck is empty, then reshuffle.

**A round**
1. **Handoff screen** ("GET READY, PLAYER 1!"): tells everyone to pass the device to the Psychic. Nobody else should look.
2. **Psychic screen:** the card (left concept, right concept) and the **target** on the dial are shown. A "hold to peek" or "tap to reveal" control prevents accidental shows.
3. **Clue:** the Psychic gives a **spoken** clue to their team. The app does not collect text. Show a "CLUE GIVEN" button to continue.
4. **Handoff** back to the team. The target is hidden by the cover.
5. **Guess:** the team drags the needle, then locks it in.
6. **Left/Right:** the **opposing team** guesses whether the real target is left or right of the locked-in needle.
7. **Reveal:** the cover lifts, the target is shown, points are awarded.
8. Next round alternates teams. First to the target score wins.

**Scoring** (constants in `SCORE`, never hard-coded elsewhere)
- Needle inside the **4-point band** of the target: **4**
- Inside the **3-point band**: **3**
- Inside the **2-point band**: **2**
- Outside all bands: **0**
- Opposing team's correct left/right guess: **+1** to that team.
- Edge case: if the guess is inside a scoring band, the left/right bonus is **not** offered, because left/right is meaningless there. Document the exact rule you implement in a comment.
- Bands are centered on the target and clamped at the dial's edges. Note how clamping works in a comment.

**Dial geometry**
- Semicircle spanning 180 degrees. Define angle conventions **once** in `constants.js` and in a comment (for example, 0 = far left, 180 = far right).
- Pointer position converts to angle using `Math.atan2`, then clamps to the semicircle.

---

## 6. Rendering approach

- **Dial and reveal scene:** low-resolution `<canvas>`, **320 x 180** logical pixels, scaled up with CSS using `image-rendering: pixelated`.
- **Context setting:** set `ctx.imageSmoothingEnabled = false`.
- **Integer scaling only:** compute the largest integer scale (1x, 2x, 3x, 4x...) that fits the screen. Center it. Letterbox the rest. Never use fractional scaling.
- Draw arcs and bands with pixel-stepped methods (per-pixel or small filled rectangles). Do **not** use anti-aliased strokes for the dial. If a primitive produces blurry edges, use another method.
- **Menus, text, and buttons:** regular HTML and CSS layered over or around the canvas. This keeps text crisp, accessible, and easy to lay out.
- Pointer coordinates must convert from CSS pixels to canvas logical pixels, accounting for the scale.

*(If I later choose SVG instead of canvas, I will tell you: use `shape-rendering: crispEdges`, and keep all other rules the same.)*

---

## 7. Visual style: pixel art, arcade cabinet

### 7.1 Palette (only these 8 colors)

Define as CSS custom properties in `tokens.css` and as a matching JS object for canvas drawing. **Never write a raw hex value anywhere else.**

| Token | Hex | Role |
|---|---|---|
| `--c-indigo` | `#5003c0` | Screen background |
| `--c-magenta` | `#ab03a9` | Panels, fills, 2-point band |
| `--c-pink` | `#ff467a` | Buttons, accents, 3-point band, wrong |
| `--c-yellow` | `#ffd51e` | Headings, scores, clue, 4-point band |
| `--c-green` | `#2ee66b` | Success only (correct guess) |
| `--c-black` | `#0d0221` | Outlines, cabinet body, target cover |
| `--c-white` | `#fff4e0` | Body text on dark, needle |
| `--c-dark` | `#2a0a5e` | Disabled, inactive dial area |

**Color rules**
- **No other colors.** No pure black, pure white, red, blue, orange, or grey.
- **Magenta is never used for text.**
- Pink on indigo is only for large text and buttons.
- Body text is off-white or yellow.
- **Green means success and nothing else.**
- Wrong or missed results use pink, not red.
- Shades are not allowed. If you need a "lighter" or "darker" tone, use the nearest palette color or a dither pattern.

### 7.2 Hard visual bans
- No gradients (CSS or canvas)
- No blur, no `filter: blur`, no soft drop shadows
- No smooth anti-aliased shapes or rounded `border-radius` (use notched corners via `clip-path` or stacked boxes)
- No emoji. Use pixel icons or text.
- No smooth easing. Motion uses `steps()` or frame-by-frame updates.

### 7.3 Typography
- **Headings, scores, buttons:** Press Start 2P
- **Body and small text:** Silkscreen (or VT323 if more readable)
- Self-host fonts from `public/fonts/` with `@font-face`. Never load from Google Fonts or any CDN.
- Use `font-smooth: never` / `-webkit-font-smoothing: none` where supported. Keep sizes at multiples of the font's native pixel size (8px for Press Start 2P: use 8, 16, 24, 32).
- Keep Press Start 2P text short. Never use it for paragraphs.

### 7.4 Borders and depth
- Chunky borders, minimum 4px at 1x, built with `outline`, stacked `box-shadow`, or nested elements with **hard offsets and no blur**.
- Buttons look like **arcade buttons**: big, chunky, with a hard "pressed" state (shift down 4px, remove the offset shadow).
- Panels have a near-black outline plus a hard-edged inner highlight in a palette color.

### 7.5 Motion
- All CSS animations use `animation-timing-function: steps(n)`.
- Blinking text ("PRESS START"): `steps(1)`.
- Reveal: flash (2 to 3 frames), short stepped screen shake, then score pop-ups ("+4!") that rise in stepped increments.
- Respect `prefers-reduced-motion`: disable shake and flashing, and show results instantly.

---

## 8. Arcade cabinet layout and language

**Layout**
- **Marquee** (top): game title in Press Start 2P, yellow text with a pink hard shadow.
- **Screen** (middle): the canvas and the game UI inside a thick bezel (near-black outline, notched corners).
- **Control panel** (bottom): big arcade buttons for actions (pink, yellow, green).
- **Desktop:** show a cabinet silhouette around the screen.
- **Phone (narrow viewport):** simplify. Marquee and screen on top, control panel below, and **hide the side art** so the screen gets maximum space. The game must be fully playable on a 360px-wide portrait screen.

**Scanlines**
- A **tiled PNG** overlay (2 to 4px tile) at low opacity, with `pointer-events: none`. Not a CSS gradient.
- Provide a toggle to turn it off.

**Arcade vocabulary** (use consistently)

| Moment | Text |
|---|---|
| Title screen | `INSERT COIN` / `PRESS START` (blinking) |
| Teams | `PLAYER 1` / `PLAYER 2`, `1UP` / `2UP` |
| Pass device | `GET READY, PLAYER 1!` |
| Scoreboard | `HIGH SCORE`, score counters |
| Reveal | flash, then `+4!` pop-ups |
| Perfect hit | `PERFECT!` |
| Game end | `GAME OVER`, then `CONTINUE? 9 8 7...` |

---

## 9. Audio

- Short chiptune-style sound effects only (blips, confirms, a reveal sting, a win jingle). Generate with a tool like jsfxr, or synthesize with Web Audio oscillators. Do **not** add music files or audio libraries unless I ask.
- Create/resume the `AudioContext` **only after the first user tap** (browsers block autoplay).
- Provide a visible **mute button** that persists for the session.
- All audio code lives in `ui/audio.js`. Logic modules never play sounds.

---

## 10. Originality and content

- This is **not** an official copy of any existing game. Do not use the name "Wavelength", its logo, its art, or its card text.
- Do not copy spectrum cards from any existing game or website.
- Write original spectrum pairs in `data/spectrums.js` as an array of objects: `{ id, left, right }`. Start with 40 and keep them family-friendly, clear, and genuinely opposite (for example, "Underrated <-> Overrated", "Useless <-> Useful", "Guilty pleasure <-> Proud moment").
- Use the single `GAME_NAME` constant everywhere the title appears.

---

## 11. Input and mobile

- Use **Pointer Events** (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) so mouse, touch, and pen share one code path.
- Set `touch-action: none` on the dial area. Use `setPointerCapture` while dragging.
- Touch targets at least 48 x 48 CSS pixels.
- The needle must remain draggable and visible with a finger covering part of the dial: add a large invisible hit area, and show the angle clearly.
- Disable text selection and long-press menus on game controls (`user-select: none`).
- Lock layout to portrait or landscape gracefully. Do not rely on orientation lock APIs.

---

## 12. Accessibility (within the pixel style)

- Text contrast: yellow or off-white on indigo or near-black only.
- Don't rely on color alone. Pair color with icons, text, or pattern (for example, label the scoring bands "4", "3", "2").
- Keyboard support: arrow keys move the needle, Enter locks in. All buttons are real `<button>` elements, focusable, with a visible focus outline in yellow.
- Add `aria-label` text to icon-only buttons.

---

## 13. Build and deploy (itch.io)

- `vite.config.js` must set `base: './'` so assets load from relative paths.
- Output must be a folder with `index.html` at the root. I zip **the contents of `dist/`**, not the folder itself.
- All assets are local. No CDN links, no remote fonts, no analytics, no external requests. The game must work offline and inside itch.io's iframe.
- No `localStorage` dependence for core gameplay. If you use it for settings (mute, scanlines), wrap it in `try/catch` and keep working if it fails.
- Keep total build size small (target under 5 MB).
- Test the production build with `npm run build` and `npm run preview` before I upload.

---

## 14. Working agreement

**How to work**
1. **Plan first.** Before writing code for any task, show a short plan: files to create or change, and anything that might touch these rules. Wait for my approval on anything non-trivial.
2. **One milestone at a time.** Do only what I asked. Don't build ahead.
3. **Small diffs.** Prefer minimal changes. Don't refactor unrelated files.
4. **Explain after each step:** what changed, why, and how to test it. When there's math (angles, scaling), explain it in plain language.
5. **Tell me how to verify.** Give the exact steps to run and what I should see.
6. **Ask when unsure** instead of guessing a stack, library, or design decision.
7. **Don't fake it.** If something doesn't work or you couldn't test it, say so.

**Git:** I will commit after each working milestone. Suggest a commit message when a step is complete. Don't rewrite history.

**Milestones**
- **M0:** Art direction (palette, fonts, three sketched screens). *Done by me.*
- **M1:** Static pixel dial with scoring bands on the low-res canvas
- **M2:** Draggable needle (pointer and touch), clamped to the semicircle
- **M3:** Scoring function with console-testable examples
- **M4:** Game state and phase state machine
- **M5:** Screens and pass-the-device flow
- **M6:** Reveal animation, sound, cabinet layout, mobile polish, more cards
- **M7:** Production build and itch.io packaging

---

## 15. Definition of done (every milestone)

- [ ] Runs with `npm run dev` with no console errors or warnings
- [ ] `npm run build` succeeds
- [ ] Only `.js`, `.css`, `.html`, and asset files exist (no `.ts`)
- [ ] `package.json` has only `vite`
- [ ] Only the 8 palette colors appear (no stray hex values)
- [ ] No gradients, blur, or smooth shapes
- [ ] Logic code does not touch the DOM, canvas, or audio
- [ ] Works on a 360px-wide portrait viewport
- [ ] I have been told what changed and how to test it
