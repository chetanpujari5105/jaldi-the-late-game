# Jaldi The Late

A three-lane endless runner in the Subway Surfers mould, set on Sansad Marg at golden hour.
Ravi Kishan sprints for Parliament with a briefcase; a reporter with a mic and his cameraman
stay locked three-deep behind him. Let the mic reach your face and the interview happens —
that is the game over.

Parody / tribute, made with permission.

## Play

```bash
npm start          # serves on http://localhost:5173
```

No build step and no backend. Every sprite — the runner, the reporter, the cameraman, the
circular red-sandstone Parliament, the signage on every obstacle — is drawn into a canvas
texture at boot by `src/art.js`, so nothing can 404 on deploy. High scores live in
`localStorage`.

**Controls** — lane change: `A`/`D` or `←`/`→` or swipe · jump: `W`/`↑`/`Space` or tap ·
slide: `S`/`↓` or swipe down · pause: `P`/`Esc`.

## Run rules

- **Press proximity** climbs when you stumble or eat a mic-lunge, and decays while you run
  clean. Fill it and the reporter gets his byte.
- **Star medallions** collected in a chain build a score multiplier up to x12; a stumble
  resets it.
- **Levels** tick over every 350 m, five to a session.
- **Power-ups** — *Maun Vrat* (invincibility), *Home From Work* (speed burst + magnet),
  *Neet Akhbar* (newspaper bomb that stuns the press).

## Layout

| Path | What |
|---|---|
| `src/art.js` | Procedural texture factory — characters, obstacles, HUD chrome, backdrop |
| `src/config.js` | All gameplay tuning: speed curve, heat, levels, multiplier, signage text |
| `src/scenes/` | Boot, Poster (start screen), Game, UI (HUD), GameOver |
| `src/share.js` | Generates the shareable score card |
| `vendor/` | Phaser 3 build, vendored so the site stays dependency-free at runtime |

Deploys to Vercel as a static site (`vercel.json` included).
