# Solar Shield

A single-screen 2D canvas game starter built with plain HTML, CSS, and JavaScript.

## Run

Open `index.html` in a modern browser. No build step or dependencies are required.

## Controls

- Drag (or tap) the space field, or use `WASD` / arrow keys, to position the shield around HELIOS-1. Placement stays relative when resized.
- Press `Space` or click **Shield online/offline** to toggle the shield.
- Press `P` or `Escape`, or use the pause button, to pause and resume a defense. The pause menu also offers restart, controls, and a return to the main menu.
- Use the **Sound on/off** control to mute or enable the ambient music and game effects. Audio is synthesized in the browser and starts after a user interaction, such as starting defense or training.
- Shield energy recharges while the shield is offline. Each interception costs energy, with later waves costing more, so switch the shield off between threats to recharge. It needs at least 10% energy to reactivate.
- Intercept incoming solar bursts to protect station integrity. Later waves combine stream, fan, and spiral patterns, increase hazard counts and speed, and arrive closer together.
- The main menu offers a guided tutorial covering controls, shield placement, and a safe practice burst. It can be skipped at any step.
- The HUD tracks launched hazards, shield blocks, station impacts, and damage. At zero integrity the defense stops and offers a restart.
- Score rises over time and rewards shield blocks; the game timer runs during live defense. Every three burst waves advances the level. Station health and shield energy/status remain visible in the HUD.
- Survive all 10 burst waves to win. Victory and failure screens offer a restart or a return to the main menu.
- The space scene includes animated nebulae, a pulsing solar corona, bright burst trails, shield activation ripples, and particle-based collision flashes.
