# Filament Periscope

A small, standalone mirror-routing puzzle made with plain HTML, CSS, and JavaScript. Turn the mirrors to guide the glowing filament from the periscope to the receiver and find all five signals.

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

Select **Play** to enter Level 1, a safe training lab with on-screen objectives. Move to the marked pad, rotate the two periscopes to route the beam, activate switch A, then pass through Door A to the marked exit. Move Kestrel along the lab corridors with WASD or the arrow keys. Later signals add patrolling red security drones and sparking electric floors; contact restarts the current signal and closes its doors. Activate a nearby switch with **E** or click its panel while standing beside it; each switch controls its matching lettered door. The switch readout and door lighting show their current state. Click a mirror on the canvas or its **TURN** control to rotate it; press **1–6** to rotate a numbered mirror. Each mirror shows its diagonal and, when hit by the beam, its outgoing direction. Use **Start over** to reset a signal and **Next signal** when its receiver lights up.

## Level 2 walkthrough

Route the beam through relay **E3**, then **C2**, and into the south receiver at **G02**. The five-mirror solution is: `1 /`, `2 \`, `3 /`, `4 \`, `5 \`. This sends the beam north from F3, west from C3, south from C1, east from E1, and south from E2.

After the beam locks, reach switch A at **F2** to open Door A at **E4**. Cross that door and the east platform to switch B at **D6**; it opens Door B at **B6**. Follow the corridor north through Door B to the exit at **A6**. Avoid the electric floor at **F5** and the sealed pressure crate at **D5**.

## Level 3 stealth route

The north receiver is at **A01**. The five-mirror solution is `1 \`, `2 /`, `3 \`, `4 /`, `5 \`. Two security drones follow the red dashed patrol tracks, and three electric floors are at **F1**, **F5**, and **E5**. Any drone or hazard contact restarts the entire signal and closes Door A.

After routing the beam, move left twice from **G4** to **G2** and press **E** to activate nearby switch A at **F2**. Return right to **G4** and wait until drone 2 leaves **F4**; then go north through **F4** and Door A at **E4** to the exit at **D4**. Take your time—contact resets the beam objective too.

## Level 4 reactor route

The reactor beam enters from **D1** and exits at **G02**. Set the mirrors to `1 /`, `2 /`, `3 \`, `4 /`, `5 /` to light receivers **R1** at **C3**, **R2** at **D5**, and **R3** at **E3**, then reach the south collector. The marked reactor core at **F4** blocks the route through the middle of the lab.

Avoid the reactor surges at **F3** and **E1**, plus the electric floor at **F5**. From the starting tile **G4**, move left to **G2**, then up to switch A at **F2** and press **E**. Follow the dashed reactor conduit north and east through Door A at **E4** to switch B at **D6**. Activate B to open Door B at **B6**, then move north through it to the exhaust exit at **A6**. Contact with any surge or electric floor restarts the beam puzzle and closes both doors.

## Level 5 final escape

Route the beam from **D1** through relays **C3**, **B4**, **D5**, and **C2** to the west receiver at **B01**. Set the six mirrors to `1 /`, `2 /`, `3 \`, `4 /`, `5 \`, `6 \`. The reactor core at **F4** and sealed crate at **D7** block the lab route.

The final sector has a roaming security drone, electric floors at **F1** and **F5**, and reactor surges at **E1** and **F3**. After lighting the receiver, open switch A at **F2**, then follow the conduit through Door A at **E4** to switch B at **D6**. Activate B, pass through Door B at **B6**, and wait for the drone to clear the upper corridor. Cross west through **B5–B3**, drop to **C3**, continue west through **C2–C1**, then move north through **B1** to the final exit at **A1**. Contact with the drone or any hazard resets the puzzle and closes both doors.

Reaching the final exit completes the expedition and opens the victory screen. Choose **Replay the expedition** to return to the title screen.

The canvas uses `requestAnimationFrame` for its signal animation, resizes with the board, and pauses when the tab is hidden or reduced motion is enabled.
