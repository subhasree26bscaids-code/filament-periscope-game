# Filament Periscope

A small, standalone mirror-routing puzzle made with plain HTML, CSS, and JavaScript. Turn the mirrors to guide the glowing filament from the periscope to the receiver and find all three signals.

## Run the game

Open `index.html` in a modern browser. No build step, package install, or server is required. The display fonts load from Google Fonts; system sans-serif fallbacks are provided.

## Project structure

```text
filament-periscope-game/
|-- index.html        # Page structure, canvas, and start screen
|-- style.css         # Layout, visual design, and responsive styles
|-- script.js         # Animation loop, canvas rendering, puzzles, and controls
|-- assets/
|   |-- audio/        # Optional sound effects
|   |-- images/       # Optional illustrations and textures
|   `-- .keep files   # Preserve empty asset folders
`-- README.md
```

Select **Play** to enter Level 1, a safe training lab with on-screen objectives. Move to the marked pad, rotate the two periscopes to route the beam, activate switch A, then pass through Door A to the marked exit. Move Kestrel along the lab corridors with WASD or the arrow keys. Later signals add the patrolling red security drone and sparking electric floor; contact restarts the current signal and closes its doors. Activate a nearby switch with **E** or click its panel while standing beside it; each switch controls its matching lettered door. The switch readout and door lighting show their current state. Click a mirror on the canvas or its **TURN** control to rotate it; press **1–5** to rotate a numbered mirror. Each mirror shows its diagonal and, when hit by the beam, its outgoing direction. Use **Start over** to reset a signal and **Next signal** when its receiver lights up.

The canvas uses `requestAnimationFrame` for its signal animation, resizes with the board, and pauses when the tab is hidden or reduced motion is enabled.
