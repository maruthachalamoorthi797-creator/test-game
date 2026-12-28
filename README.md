# Solar Shield

A single-screen 2D canvas game starter built with plain HTML, CSS, and JavaScript.

## Run

Open `index.html` in a modern browser. No build step or dependencies are required.

## Controls

- Drag (or tap) the space field, or use `WASD` / arrow keys, to position the shield around HELIOS-1. Placement stays relative when resized.
- Press `Space` or click **Shield online/offline** to toggle the shield.
- Shield energy recharges while the shield is offline. It needs at least 10% energy to reactivate.
- Intercept incoming solar bursts to protect station integrity. Later waves combine stream, fan, and spiral patterns, increase hazard counts and speed, and arrive closer together.
- A guided tutorial explains the controls, shield placement, and a safe practice burst. It can be skipped at any step.
- The HUD tracks launched hazards, shield blocks, station impacts, and damage. At zero integrity the defense stops and offers a restart.
- Score rises over time and rewards shield blocks; the game timer runs during live defense. Every three burst waves advances the level. Station health and shield energy/status remain visible in the HUD.
