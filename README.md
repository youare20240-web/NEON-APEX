# NEON APEX — Midnight Motorsport

NEON APEX is an original futuristic driving-game prototype for the browser. The project includes its own neon visual identity, cinematic startup screen, arcade race mode, and a new 3D free-roam city prototype.

## Run or publish

This is a static website. Open it through a local web server or publish the repository with GitHub Pages.

To publish with GitHub Pages:
1. Open the repository Settings.
2. Select Pages.
3. Under Build and deployment, choose Deploy from a branch.
4. Select branch `main` and folder `/(root)`, then Save.
5. The public site will appear at https://youare20240-web.github.io/NEON-APEX/

The open-world mode loads Three.js 0.185.0 from jsDelivr when the player opens Night City. An internet connection and WebGL 2 support are required for that mode. The classic arcade race remains available separately.

## Current features

### Main menu and arcade racing
- Cinematic intro with skip, replay, audio and intro preference controls.
- RGB neon theme and a custom paint-color picker.
- 12 fictional cars, five themed track choices, three difficulty settings.
- Arcade race mode with three visual AI rivals, nitro, drift boost, countdown, rain visuals, keyboard and touch controls.
- Local best-time storage in the browser.

### Open World — Phase 1 prototype
- Procedurally generated 3D night city with a grid of roads, buildings and neon details.
- Free driving with keyboard and touch acceleration, braking and steering.
- Third-person chase camera and a basic cockpit/first-person camera.
- Ten traffic vehicles following an AI route around the city.
- Automatic transmission and selectable manual gear shifting.
- Speed, RPM, gear, fuel, in-game clock and a minimap HUD.
- Day/night cycle plus clear, rain and fog weather settings.
- Collision response against buildings and traffic.
- NOVA FUEL station interaction to refill the fuel meter, and APEX GARAGE service point.

## Open World controls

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
- Touch buttons are available on small screens.

## Roadmap and honest scope

The open-world work is being built in phases. Phase 1 is a playable technical prototype, not a finished commercial-scale simulator.

Not implemented yet:
- Detailed licensed-quality car models, realistic suspension/rigid-body physics, full vehicle interiors, working doors/hood/trunk, wipers, indicators and advanced damage.
- Walking character, entering/exiting vehicles, clothing and explorable building interiors.
- Full parking tests, drift events, drag races, rally, missions, jobs, police/taxi/delivery systems, economy and vehicle ownership progression.
- Online accounts, friends, chat, shared sessions, player trading and persistent world leaderboards.

The 3D city and vehicles currently use procedural geometry rather than production 3D assets. Driving physics are lightweight arcade physics, not a full simulation engine.

## What the next stages need

- Better vehicles and city assets: optimized GLB/GLTF models, PBR textures, animations and level-of-detail versions.
- More realistic physics: a physics engine, vehicle suspension and collision tuning, plus repeatable device testing.
- Character and interiors: rigged character models, animations, interaction points and interior scenes.
- Online multiplayer: an authoritative real-time game server, WebSocket/network synchronization, player identity and persistence. GitHub Pages alone is static hosting and cannot run that server.
- Cloud progression: a backend database and secure server-side validation for inventories, ownership and leaderboards.

NEON APEX is an original project. It takes broad inspiration from open-world driving games without copying their cars, maps, branding or assets.
