# NEON APEX — Midnight Motorsport

NEON APEX is an original futuristic driving-game prototype for the browser. It combines an RGB neon menu, a cinematic intro, an arcade race mode, an interactive 3D garage preview, and a separate procedural 3D free-roam city prototype.

## Run or publish

This is a static website. Open it through a local web server or publish the repository with GitHub Pages.

To publish with GitHub Pages:
1. Open the repository Settings.
2. Select Pages.
3. Under Build and deployment, choose Deploy from a branch.
4. Select branch `main` and folder `/(root)`, then Save.
5. The public site will appear at https://youare20240-web.github.io/NEON-APEX/

Three.js 0.185.0 is loaded from jsDelivr for the garage preview and open-world mode. An internet connection and WebGL 2 support are required for these 3D views. If the garage preview cannot start, the original SVG car preview remains as a fallback. The arcade race remains available separately.

## Main menu and navigation

- Responsive navigation for Home, Garage, Night City, Settings and Driver Profile.
- RGB neon design, animated gradients, glass-style panels and responsive layouts.
- Cinematic intro with skip, replay, optional audio and a saved show/hide preference.
- Settings dialog for graphics quality, interface sounds, volume, reduced motion and intro preference.
- Driver profile with locally saved pilot name, race count, wins, best time and selected car.
- Confirmation dialogs, loading transition, toast notifications and fullscreen control.
- Settings and profile values are stored in the browser with localStorage; they are not online accounts.

## Garage

- 12 fictional selectable vehicles with individual stat profiles.
- Ten preset paint colors plus a custom color picker.
- Selected car and paint are stored locally.
- Interactive procedural 3D garage model with orbit drag and front, side, rear and auto camera views.
- A lightweight SVG preview is retained as a fallback if the 3D preview or WebGL cannot load.

## Arcade racing

- Five track themes and three difficulty settings.
- Single-player arcade race with three AI rivals.
- Countdown, speed HUD, nitro, drift boost, finish panel and local best-time storage.
- Rival pace is tuned to the same approximate speed scale as the player's cars.
- Keyboard and touch controls.

Controls:
- W / Arrow Up: accelerate
- S / Arrow Down: brake
- A / Arrow Left: steer left
- D / Arrow Right: steer right
- Shift: nitro
- Space: drift
- Touch buttons are shown on small screens.

## Open World — Phase 1 prototype

- Procedurally generated 3D night city with a grid of roads, buildings and neon details.
- Free driving with keyboard and touch acceleration, braking and steering.
- Third-person chase camera and a basic first-person/cockpit camera with a simple dashboard and steering wheel.
- Ten traffic vehicles following an AI route around the city.
- Automatic transmission and a selectable manual gear display/shift state.
- Speed, RPM, gear, fuel, in-game clock and a minimap HUD.
- Day/night cycle plus clear, rain and fog weather settings.
- Collision response against buildings and traffic.
- NOVA FUEL station interaction to refill the fuel meter, and APEX GARAGE service point.
- Graphics quality follows the setting selected in the main menu.

Open World controls:
- W / Arrow Up: accelerate
- S / Arrow Down: brake
- A / Arrow Left: steer left
- D / Arrow Right: steer right
- Space: handbrake
- C: switch camera
- H: headlights
- E: interact near the fuel station or garage
- M: switch automatic/manual transmission
- R / F: shift up/down while in manual mode
- Escape: pause
- Touch controls are available on small screens.

## Review and validation

The current repository is a small static project. The scripts are separated by responsibility:
- `index.html`: page, race mode, intro and shared styles.
- `open-world.js`: procedural 3D city, traffic and free-roam driving.
- `garage-3d.js`: interactive 3D garage preview.
- `ui-pro.js`: settings, profile, navigation, notifications, loading and confirmations.

The project has been checked for JavaScript syntax errors, duplicate HTML IDs, unresolved static ID references, and missing local script files. A live visual/runtime test across physical PC and mobile devices has not been performed in this repository edit.

## Honest scope and roadmap

This is a playable browser prototype, not a finished commercial-scale driving simulator.

Not implemented yet:
- Advanced rigid-body/suspension physics, tire grip simulation, full manual gearbox ratios and clutch.
- Detailed production-quality GLB/GLTF car models, realistic complete interiors, functional doors/hood/trunk, wipers, indicators and advanced damage.
- Walking character, entering/exiting vehicles, clothing and explorable building interiors.
- Full parking tests, drift events, drag races, rally, missions, jobs, police/taxi/delivery systems, economy and vehicle ownership progression.
- Online accounts, friends, chat, shared sessions, player trading and persistent world leaderboards.

The 3D city and vehicles currently use procedural geometry rather than production 3D assets. The open-world driving model is lightweight arcade physics, not a full simulator. Manual mode currently lets the player shift and changes the RPM display; it does not yet model a real clutch or gear ratios.

## What later stages need

- Better vehicles and city assets: optimized GLB/GLTF models, PBR textures, animations and level-of-detail versions.
- More realistic physics: a physics engine, vehicle suspension and collision tuning, plus repeatable device testing.
- Character and interiors: rigged character models, animations, interaction points and interior scenes.
- Online multiplayer: an authoritative real-time game server, WebSocket/network synchronization, player identity and persistence. GitHub Pages alone is static hosting and cannot run that server.
- Cloud progression: a backend database and secure server-side validation for inventories, ownership and leaderboards.

NEON APEX is an original project. It takes broad inspiration from open-world driving games without copying their cars, maps, branding or assets.
