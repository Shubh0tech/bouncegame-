# RED BOUNCE: 500 OVERDRIVE

A 2D arcade physics platformer built with **Vite + TypeScript + HTML5 Canvas 2D**, featuring **500 progressively harder levels** across **10 themed worlds**, procedural Web Audio sound & music, 10 unlockable ball skins, Daily Challenges, and multi-phase World Boss arenas.

Created by **Shubhanshu** ([Shubh0tech](https://github.com/Shubh0tech)).

## Features

- **60 FPS Physics Engine**: Fixed-timestep physics loop, rolling momentum, squash & stretch spring animation, 100ms coyote time & jump buffer, Overdrive Dash, look-ahead camera, hit-stop, screen shake, and `visibilitychange` auto-pause.
- **500 Validated Levels across 10 Worlds**:
  1. Sunny Meadow (Lv 1–50)
  2. Spring Valley (Lv 51–100)
  3. Crate Canyon (Lv 101–150)
  4. Aqua Depths (Lv 151–200)
  5. Clockwork Sawmill (Lv 201–250)
  6. Crystal Caverns (Lv 251–300)
  7. Windmill Peaks (Lv 301–350)
  8. Magma Foundry (Lv 351–400)
  9. Neon Cyber Grid (Lv 401–450)
  10. Red Citadel Overdrive (Lv 451–500)
- **World Bosses & Gauntlets**: Challenge gauntlets every 10th level and multi-phase Boss Arenas every 50th level, culminating in Level 500.
- **10 Unlockable Ball Skins & Daily Challenge**: Persistent `localStorage` progress, star ratings, best times, and a seeded Daily Challenge mode.
- **Automated Level Validator**: `scripts/validateLevels.ts` verifies physics reachability across all 500 levels.

## Getting Started

```bash
npm install
npm run dev
```

### Validate All 500 Levels & Build

```bash
npm run validate:levels
npm run build
```

## License

MIT — © Shubhanshu ([Shubh0tech](https://github.com/Shubh0tech))
