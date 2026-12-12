# Bonk Bikers

A kid-friendly 3D motorbike racer for ages 4–9, made with plain HTML, CSS and JavaScript plus [Three.js](https://threejs.org). There's no build step and no server. It's designed for Safari on iPad and iPad mini.

## Play it on your computer

ES modules don't load from `file://`, so run a tiny local server in this folder:

```
python3 -m http.server 8000
```

Then open http://localhost:8000.

**Keyboard:** ← → (or A/D) steer (on iPad: the steering wheel) · ↑ (or W) go · Space boost · Z / X bonk (in Kart Party: use item, also E or Enter) · H horn · Esc pause

## Modes

- **🌼 Sunday Ride (ages 4–5):** the bike drives itself, steering is helped, two friendly riders come along, and nobody loses. Every world is open.
- **🏁 Race Day:** 6 riders on a ~5 km road. Finish in the top 3 to unlock the next world.
- **💥 Bonk Battle:** a 90-second round. Bonk as many riders as you can; everyone stays bunched together.
- **🏎️ Kart Party:** 8 go-karts on a ~7 km road. Drive through 🎁 gift boxes for a surprise power-up (racers further back get better ones), then tap the item button:
  - 🚀 Rocket: a big burst of speed
  - 🍯 Honey Splat: dropped behind you; whoever drives into it spins
  - 🏀 Boing Ball: bounces down the road and finds the kart in front
  - 🌈 Rainbow Power: faster, and you knock over anyone you touch
  - 🛡️ Bubble Shield: blocks the next hit
  - 🧲 Coin Magnet: pulls in coins from further away

  Glowing ⏩ pads give a quick boost. Hold a hard turn to charge drift sparks (blue, then orange) and let go for a mini-turbo. Every ramp gives a spin and a little boost on landing. Kart Party shares Race Day's world unlocks: a top-3 finish opens the next world.

## Worlds

Farm Country 🚜 · Candy Canyon 🍭 · Dino Valley 🦕 (stomping dino feet) · Snowy Peaks ⛄ (icy patches, sliding penguins) · Neon City 🌃 (extra ramps) · River Hills 🏞️ (hillside road beside a river, logs and ducks) · Sunset Circuit 🏟️ (a sunset racetrack inspired by the great 24-hour races, with grandstands, pit garages and tyre walls) · Midnight Circuit 🌙 (the night stint: floodlights, glowing billboards, headlight beams and long straights) · Sunny Coast 🏖️ (always open: a long scenic seaside road, 1.4× longer than the others, with sea cliffs, beaches, sailboats, a lighthouse, hot-air balloons, wind turbines and a far view; crabs and sandcastles on the road)

Each world has its own scenery, hazards, puddles (mud, chocolate, swamp, ice, neon slick), colours and music. Every world also hides one sticker star on the road.

## Grown-up settings

The garage has a 🏎️ tab with four karts (Zoomer, Bumper, Monster, Rocket Kart). Kart colour and helmet follow the bike's.

On the main menu, **hold ⚙️ for 3 seconds**. Settings: tilt steering (and flip direction), steering helper, auto-go, rival speed (Easy/Normal/Hard), bonking on/off, volume, music, voice cues, a play timer ("The bikes need a nap!"), an FPS meter and progress reset.

Tap the title logo 5 times to toggle the FPS meter.

## Put it online with GitHub Pages (free)

1. Create a public repository, e.g. `bonk-bikers`, and upload everything in this folder.
2. Go to **Settings → Pages** and set Source to "Deploy from a branch", `main`, `/ (root)`.
3. After a minute it's live at `https://<your-username>.github.io/bonk-bikers/`.
4. On each iPad, open the link in Safari, then **Share → Add to Home Screen** for full-screen offline play.

**Releasing an update:** change `CACHE = 'bonk-v1'` in `sw.js` to `bonk-v2` (then `bonk-v3`, and so on) so iPads fetch the new files. The service worker only runs over HTTPS, so it never caches anything while you test on localhost.

## Code map

| File | What it does |
|---|---|
| `js/main.js` | Startup, main loop, screen flow, rewards |
| `js/race.js` | One race session: countdown, bonking, finish, camera |
| `js/road.js` | Curving, hilly road built from 6 m segments; chunked so off-screen parts are skipped; instanced scenery; sea and cliffs for coastal worlds |
| `js/player.js` | Shared rider physics, plus the player's steering, speed and boost |
| `js/rivals.js` | AI riders: rubber banding, lane changes, dodging, bonk attempts |
| `js/obstacles.js` | Hazards, puddles, ramps, coins, stars, hidden sticker |
| `js/items.js` | Kart Party: gift boxes, item roulette, boost pads, honey, balls, shields, rainbow |
| `js/models.js` | All 3D models (bikes, karts, riders, pets, scenery, hazards, power-ups), built from code |
| `js/worlds.js` | World themes |
| `js/scene.js` | Renderer, lights, fog, confetti, garage showroom, auto resolution drop |
| `js/input.js` | Multi-touch buttons, tilt, keyboard |
| `js/audio.js` | Synthesised sound effects, engine, music and voice cues |
| `js/hud.js`, `js/menus.js` | HUD and all menu screens |
| `js/save.js`, `js/rewards.js` | localStorage save; garage catalogue and stickers |

## Not built yet

- Two-player split screen (milestone 12 in the plan).
- Separate per-child profiles. Difficulty is one shared setting for now.
