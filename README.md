# Bonk Bikers

A kid-friendly 3D racer for ages 4–9 (motorbikes, karts, bicycles, skis and kayaks), made with plain HTML, CSS and JavaScript plus [Three.js](https://threejs.org). There's no build step and no server. It's designed for Safari on iPad and iPad mini.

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
- **🚴 Pedal Tour:** a 10-rider bicycle road race over big hills. Climbs are slow and descents are fast. Ride close behind someone for a slipstream that refills your sprint (⚡). Be among the first three under a ⛰️ summit or 🟢 sprint arch to win points and coins. Has its own world, Tour Mountains, and can also be ridden in the Race Day worlds you've unlocked.
- **⛷️ Ski Race:** 6 racers downhill with no pedal or throttle: gravity does the work. Ski between the flags to build a 🚩 combo; every 5 in a row gives a speed boost. Ramps give spins. Three runs, all open: Sunny Slopes, Twilight Run and Giant Mountain (the steepest).
- **🛶 Kayak Race:** 6 boats racing down a river, which is the course itself. Hold GO to paddle; let go and the current still carries you along slowly. Paddle between the hanging slalom poles to build a 🚩 combo, like a real canoe slalom (every 5 in a row gives a boost). Wave ramps in the rapids give a spin and a splash; whirlpools push you sideways. Three rivers, all open: Duck Creek 🦆 (gentle, with ducks and buoys), Jungle River 🐊 (crocodiles swim across, waterfalls) and Canyon Rapids 🏜️ (fastest current, most rapids, tall red rock walls).

In Pedal Tour, Ski Race and Kayak Race, a golden crown floats over whoever is leading.

## Worlds

Farm Country 🚜 · Candy Canyon 🍭 · Dino Valley 🦕 (stomping dino feet) · Snowy Peaks ⛄ (icy patches, sliding penguins) · Neon City 🌃 (extra ramps) · River Hills 🏞️ (hillside road beside a river, logs and ducks) · Sunset Circuit 🏟️ (a sunset racetrack inspired by the great 24-hour races, with grandstands, pit garages and tyre walls) · Midnight Circuit 🌙 (the night stint: floodlights, glowing billboards, headlight beams and long straights) · Sunny Coast 🏖️ (always open: a long scenic seaside road, 1.4× longer than the others, with sea cliffs, beaches, sailboats, a lighthouse, hot-air balloons, wind turbines and a far view; crabs and sandcastles on the road)

Every world has a gradient sky with a sun glow (stars at night), real sun shadows, textured ground with rolling hills in the distance, and reflective rippling water on rivers and the sea. Each world has its own scenery, hazards, puddles (mud, chocolate, swamp, ice, neon slick), colours and music. Every world also hides one sticker star on the road.

## Grown-up settings

The garage has tabs for karts 🏎️ (Zoomer, Bumper, Monster, Rocket Kart), bicycles 🚲 (Roadie, Fat Tyre, Aero) snow rides 🎿 (Skis, Sled, Snowboard) and boats 🛶 (Kayak, Raft, Canoe, Duck Boat). They all share one colour and helmet.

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
| `js/road.js` | Curving, hilly road built from 6 m segments; chunked so off-screen parts are skipped; instanced scenery; sea and cliffs for coastal worlds; steady downhill for ski runs and rivers |
| `js/player.js` | Shared rider physics, plus the player's steering, speed and boost |
| `js/rivals.js` | AI riders: rubber banding, lane changes, dodging, bonk attempts |
| `js/obstacles.js` | Hazards, puddles, ramps, coins, stars, hidden sticker |
| `js/items.js` | Kart Party: gift boxes, item roulette, boost pads, honey, balls, shields, rainbow |
| `js/sports.js` | Pedal Tour, Ski Race and Kayak Race: slalom gates (hanging ones over rivers), sprint and summit arches, slipstream, leader's crown |
| `js/models.js` | All 3D models (bikes, karts, bicycles, skis, kayaks, riders, pets, scenery, hazards, power-ups), built from code |
| `js/worlds.js` | World themes |
| `js/look.js` | The realistic look: ground, snow, asphalt and water textures painted in code, the sky dome, water reflections |
| `js/scene.js` | Renderer, tone mapping, sun shadows that follow the player, fog, confetti, garage showroom, auto quality drop (shadows and grass off, then lower resolution) |
| `js/input.js` | Multi-touch buttons, tilt, keyboard |
| `js/audio.js` | Synthesised sound effects, engine, music and voice cues |
| `js/hud.js`, `js/menus.js` | HUD and all menu screens |
| `js/save.js`, `js/rewards.js` | localStorage save; garage catalogue and stickers |

## Not built yet

- Two-player split screen (milestone 12 in the plan).
- Separate per-child profiles. Difficulty is one shared setting for now.
