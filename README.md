# NEON APEX — 3D Kart Grand Prix

NEON APEX is an original browser-based arcade kart racing game. The main race mode now uses a real-time Three.js 3D scene, an over-the-shoulder camera, a closed circuit, arcade kart handling and seven computer-controlled rivals.

## Play online

GitHub Pages: https://youare20240-web.github.io/NEON-APEX/

Repository: https://github.com/youare20240-web/NEON-APEX

The project is static and can be served locally or published with GitHub Pages. Three.js 0.185.0 loads from jsDelivr, so an internet connection and a browser with WebGL 2 are needed for the 3D kart race and 3D garage.

## Main game features

- 3D arcade racing with a chase camera, perspective, shadows, fog, lighting and colorful procedural scenery.
- Eight racers per event: the player's kart and seven AI rivals. Time Trial is solo.
- Twelve original karts, each with a separate acceleration, speed, grip and body profile.
- Eight original pilot designs with different suit and helmet colors.
- Garage customization: paint color, wheel finish and three kart body patterns.
- Seven themed circuits: Tropical Jungle, Ancient Temple, Paradise Beach, Lava Volcano, Futuristic City, Neon Night and Mountain Bridges.
- Curves, ramps, jumping, in-air trick input, animated obstacles, item boxes and secret shortcut gates.
- Drift charge and release boost, nitro meter and kart trails / sparks.
- Pickups: temporary boost, bubble, wind gust and shield.
- Three AI difficulty levels: Rookie, Pro and Elite.
- Modes: Quick Race, three-round Championship, Tournament, solo Time Trial and obstacle-heavy Challenge.
- First three circuits are available initially. Winning races unlocks more tracks on the same browser.
- Race count, wins, personal best and selected kart are saved locally with browser storage.
- Refined procedural kart bodywork, wheel details, bucket seat, pilot helmet and visor in the garage and hero showcase.
- Night City uses the selected kart silhouette, paint, pilot, wheel finish and decal color from the garage.
- Procedural Web Audio engine tones, boost / drift / jump / pickup / collision cues and a soft synthesized race ambience; the browser unlocks audio after user interaction.
- AI rivals use lane selection, passing, bend-aware braking, obstacle/trap avoidance, shortcut choices, shared pickups and occasional driving mistakes.
- Kart-specific top speed, acceleration and grip feed the handling model; steering uses lateral inertia, controllable drift, speed drag, braking, ramps, jump arcs, landing effects, suspension bob and wheel steering/spin.
- Eight-kart events use seven AI opponents (Time Trial is intentionally solo), a 3-2-1-GO start, visible start/finish line, sequential quarter-track checkpoints, lap timing and live position updates.
- Race length can be set to 1, 3 or 5 laps. Quick Race, Championship, Tournament, Time Trial and Challenge use the selected local race setup.
- Four karts and two pilots are available at the start; wins unlock more karts, pilots and tracks. A previously saved selection is kept available when returning to the updated version.
- Three animated 3D boost pads are placed on every circuit. Both player and AI karts can trigger their timed speed boost and nitro refill by driving across them.
- Individual wheel groups now include suspension movement as the chassis pitches / rolls over the track.
- Pickups include boost, shield, slowdown, gust and deployable track traps. Traps have 3D meshes, a collision zone, timed cleanup and effects on opponents.
- Kart-to-kart contact and track-side hazards affect speed and handling. A shield protects against those impacts for a limited time.
- Local race rewards add virtual credits, XP, levels and trophies. Winning races unlocks more circuits; race and per-track lap records are saved in browser storage.
- Chase, close and cinematic cameras can be cycled during the race; camera boom collision checks pull the view forward near scenery.
- PC keyboard and mobile touch controls; keyboard bindings can be reassigned in Settings. Standard-layout gamepads are read through the browser Gamepad API. Vibration is optional and only used on supported devices.

## Controls

| Action | PC | Mobile |
|---|---|---|
| Accelerate | W / Arrow Up | ▲ |
| Brake | S / Arrow Down | ▼ |
| Steer | A / D or Arrow Keys | ◀ / ▶ |
| Drift | Space | 〰 |
| Nitro | Shift | ⚡ |
| Jump / trick | X | ↟ |
| Use pickup | Configurable key (E / Q by default) | ★ |
| Pause | Escape / controller Start | Pause button |
| Camera | Camera button in race HUD | Camera button in race HUD |

Standard gamepad layout: left stick steers, RT accelerates, LT brakes, A drifts, X / RB nitro, Y jumps, B uses an item, and Start pauses. Button remapping for gamepads is not provided yet.

## Circuit themes

The tracks use original procedural meshes and themed scenery rather than copied game assets. The environments include tropical vegetation, temple structures, beach scenery, volcanic rock and lava, city buildings, neon arches, mountain formations, ramps, hazards and shortcut gates.

## Real PBR surface materials

The garage, hero kart, race tracks and Night City now request photo-scanned PBR maps (base color where appropriate, tangent-space normal and roughness) from Poly Haven. The texture loader uses 1K maps on low graphics settings and 2K maps otherwise, loads asynchronously, and leaves the existing material fallback intact if a remote map cannot be reached.

- Asphalt 01 for race roads, the garage floor and Night City streets: https://polyhaven.com/a/asphalt_01
- Rubber Tiles for rubber normal / roughness detail on kart tyres: https://polyhaven.com/a/rubber_tiles
- Playground Sand for beach circuit terrain: https://polyhaven.com/a/playground_sand
- Forest Ground 01 for jungle, temple and mountain terrain: https://polyhaven.com/a/forrest_ground_01
- Leather Red 02 for seat upholstery normal / roughness detail: https://polyhaven.com/a/leather_red_02

These Poly Haven materials are listed as CC0 on their asset pages. The game still uses original Three.js meshes; surface maps add material detail rather than replacing 3D geometry with images. The browser needs an internet connection to retrieve the maps.

## Height relief and tactile surface detail

The PBR loader now also fetches the displacement/height maps and uses them as Three.js bump maps. This creates visible micro-relief under lighting without replacing the kart or track meshes with flat images. The effect is applied to tyre rubber, seat upholstery, asphalt, sand, forest ground, the garage floor, the hero stage and Night City road surfaces. Bump strengths are tuned per material to keep the surface detail subtle and avoid an exaggerated embossed look.

Poly Haven publishes the source height/displacement maps alongside the normal and roughness maps for the selected asphalt, rubber, leather, sand and forest materials. The textures are CC0. Sources: https://polyhaven.com/a/asphalt_01 · https://polyhaven.com/a/rubber_tiles · https://polyhaven.com/a/leather_red_02 · https://polyhaven.com/a/playground_sand · https://polyhaven.com/a/forrest_ground_01

## Glossy and matte finish balance

Karts now use distinct physical finishes so surfaces read differently under lighting: clear-coated metallic glossy paint for bodywork, polished reflective metal for rims and steering details, glossy glass / visors, and deliberately matte rubber tyres, leather upholstery, carbon-like trim, asphalt and natural terrain. Night City traffic and the selected player kart use glossy clear-coated paint with matte tyres and seats. This is a material-property balance (roughness, metalness, clearcoat and clearcoat roughness), not a global brightness or zoom effect.

## Golden-hour sunset lighting

The main lobby, 3D garage, race circuits and Night City now use a late-afternoon / golden-hour lighting direction. Warm low-angle amber sunlight and sunset bounce lighting bring out glossy clear-coated bodywork and polished rims, while the existing matte tyres, seat leather, asphalt and natural terrain remain visually subdued. Daytime race skies and fog receive a restrained warm horizon tint; the dedicated neon-night circuit retains its cool night palette. Night City starts at 17:45 local in-game time and keeps its accelerated day/night cycle, with warm dusk and dawn transitions.

## Project files

- index.html — responsive game portal, cinematic hero, garage UI, kart and pilot selection, settings, race HUD and result UI.
- hero-kart-3d.js — animated Three.js kart hero with a procedural 3D driver, lighting, particles, real PBR material maps and a 360° showcase camera.
- kart-ui-pro.js — interactive circuit preview cards and PLAY NOW / garage navigation.
- kart-race.js — Three.js racing world, karts, AI, handling, PBR asphalt / sand / forest surfaces, tyre and seat materials, track construction, pickups, lap logic and race modes.
- garage-3d.js — enlarged interactive 3D kart preview with orbit camera, pilot, wheels, PBR tyre / leather / floor detail, shadows and live paint / wheel / body customization.
- open-world.js — Night City free-drive mode, now using the selected kart and pilot style, with PBR tarmac on city ground and roads.
- kart-audio.js — procedural Web Audio engine, synthesized ambience and gameplay sound effects.
- pbr-textures.js — shared asynchronous loader and cache for CC0 photo-scanned PBR base-colour, normal, roughness and height/bump maps.
- ui-pro.js — navigation, settings, local driver profile, dialogs, loading and notifications.

## Honest scope

The kart game is a playable single-player browser prototype. It is not a finished commercial game.

Not implemented:
- Online multiplayer, matchmaking, friends, shared rooms or cloud leaderboards.
- A server-authoritative game simulation or cloud account system.
- Production character rigs, voice acting, motion-captured animations or high-detail authored 3D assets.
- Console builds, gamepad button-remapping menus or native mobile applications.

The online multiplayer mode needs an always-on real-time game server, WebSocket synchronization, player identity and persistent backend data. GitHub Pages only hosts static site files and cannot run that server. Browser records and progression are local to the device.

## Validation

JavaScript files and inline scripts were checked for syntax; the page was checked for duplicate HTML IDs, expected new control elements and balanced stylesheet braces. These are static checks, not a complete interactive browser playtest. No end-to-end testing on physical phones, physical controllers or every kart / track combination has been completed, so device-specific behavior and frame rates remain to be verified.

NEON APEX uses original kart names, pilot concepts and procedural track geometry. It is broadly inspired by arcade kart racing, without copying proprietary characters, branding, track layouts or art.


## Full-screen lobby update

The main menu now opens as a viewport-fitted arcade lobby: fixed top navigation, driver level/profile/credits HUD, the existing live Three.js kart-and-pilot showcase over a procedural 3D neon skyline, and a right-side mode selector. The lobby is locked to the available viewport height (`100dvh` layout) without page scrolling. Garage and race setup switch to their own scrollable screens; shop and events have working local actions that reuse the existing paint, decal, track, and game-mode controls. Night City remains launched through the existing 3D free-drive mode.

Shop cosmetics in this screen are free local presets, not real-money purchases. Credits and racing-pass progression are not connected to a server. Full browser/device interaction testing is still required; static code checks do not prove runtime behavior or mobile frame rates.


## Race gameplay systems update

The race module keeps the existing Three.js vehicle meshes and closed Catmull–Rom circuits. This update adds a persistent 1 / 3 / 5 lap selector, a rendered checkered start/finish stripe, three intermediate checkpoint arches and three animated turbo pads that trigger gameplay boosts for both the player and AI. Player lap crossings and best lap records are calculated from accumulated circuit distance, rather than from decorative animation. The result screen stores virtual credit, XP, level and trophy rewards locally. The seven AI rivals now use individual aggression/caution values, their own kart speed / acceleration / grip, progressive grid starts, bend-aware pace adjustments, passing and avoidance decisions, shared pickup boxes, turbo pads, shortcut gates, traps and occasional small mistakes. Contact between karts and hazards applies gameplay effects to speed / lateral movement. The browser Gamepad API supports a standard controller layout; keyboard actions can be rebound in the Settings dialog.

The game remains a local single-player experience. No online race server, matchmaking, network synchronization or cloud persistence has been added; the online menu option remains disabled until that infrastructure exists. Garage and Night City modules were left intact so their current 3D kart selection, showroom and free-drive features are preserved.
