"use strict";

const BOARD_SIZE = 7;

const missions = [
  {
    title: "THE FIRST GLIMMER",
    depth: "240 M",
    receiverTitle: "Somewhere, a light is on.",
    description: "Guide the filament to the receiver. It will be waiting at the edge.",
    source: { x: 0, y: 3, direction: "right" },
    target: { edge: "right", x: 6, y: 1 },
    mirrors: [
      { x: 2, y: 3, orientation: "\\", solution: "/" },
      { x: 2, y: 1, orientation: "\\", solution: "/" },
      { x: 4, y: 4, orientation: "/", solution: "\\" },
      { x: 5, y: 2, orientation: "\\", solution: "/" },
    ],
  },
  {
    title: "A CURRENT BELOW",
    depth: "680 M",
    receiverTitle: "A voice beneath the current.",
    description: "This signal has wandered. Follow its bends until it finds the surface.",
    source: { x: 0, y: 5, direction: "right" },
    target: { edge: "bottom", x: 0, y: 6 },
    mirrors: [
      { x: 2, y: 5, orientation: "\\", solution: "/" },
      { x: 2, y: 2, orientation: "/", solution: "\\" },
      { x: 0, y: 2, orientation: "\\", solution: "/" },
      { x: 4, y: 4, orientation: "\\", solution: "/" },
      { x: 5, y: 2, orientation: "/", solution: "\\" },
    ],
  },
  {
    title: "HOME, IN THE DARK",
    depth: "1,240 M",
    receiverTitle: "A light that knows your name.",
    description: "One final path through the dark. Take the long way home.",
    source: { x: 0, y: 4, direction: "right" },
    target: { edge: "top", x: 0, y: 0 },
    mirrors: [
      { x: 2, y: 4, orientation: "/", solution: "\\" },
      { x: 2, y: 6, orientation: "\\", solution: "/" },
      { x: 0, y: 6, orientation: "/", solution: "\\" },
      { x: 4, y: 3, orientation: "\\", solution: "/" },
      { x: 5, y: 5, orientation: "/", solution: "\\" },
    ],
  },
];

const cells = {
  board: document.querySelector("#game-board"),
  grid: document.querySelector("#ray-grid"),
  beamLine: document.querySelector("#beam-line"),
  beamHalo: document.querySelector("#beam-halo"),
  beamEnd: document.querySelector("#beam-end"),
  sourceMarker: document.querySelector("#source-marker"),
  targetMarker: document.querySelector("#target-marker"),
  missionCount: document.querySelector("#mission-count"),
  panelLabel: document.querySelector("#panel-label"),
  coordinates: document.querySelector("#coordinates"),
  receiverTitle: document.querySelector("#receiver-title"),
  receiverDescription: document.querySelector("#receiver-description"),
  receiverReadout: document.querySelector("#receiver-readout"),
  mirrorCount: document.querySelector("#mirror-count"),
  mirrorList: document.querySelector("#mirror-list"),
  status: document.querySelector("#beam-status"),
  statusText: document.querySelector("#status-text"),
  nextButton: document.querySelector("#next-button"),
  resetButton: document.querySelector("#reset-button"),
};

let missionIndex = 0;
let mirrors = [];
let solved = false;

function getMission() {
  return missions[missionIndex];
}

function getDirectionVector(direction) {
  if (direction === "right") return { dx: 1, dy: 0 };
  if (direction === "left") return { dx: -1, dy: 0 };
  if (direction === "down") return { dx: 0, dy: 1 };
  return { dx: 0, dy: -1 };
}

function getExitPoint(x, y, direction) {
  if (direction.dx < 0) return { x: 0, y: y + 0.5 };
  if (direction.dx > 0) return { x: BOARD_SIZE, y: y + 0.5 };
  if (direction.dy < 0) return { x: x + 0.5, y: 0 };
  return { x: x + 0.5, y: BOARD_SIZE };
}

function traceFilament() {
  const mission = getMission();
  const direction = getDirectionVector(mission.source.direction);
  let { x, y } = mission.source;
  let mirrorLoop = false;
  const visitedStates = new Set();
  const pathCells = new Set();
  const points = [`${x + 0.5},${y + 0.5}`];

  for (let step = 0; step < BOARD_SIZE * BOARD_SIZE * 4; step += 1) {
    const state = `${x},${y},${direction.dx},${direction.dy}`;

    if (visitedStates.has(state)) {
      mirrorLoop = true;
      break;
    }

    visitedStates.add(state);
    pathCells.add(`${x},${y}`);

    const mirror = mirrors.find((item) => item.x === x && item.y === y);
    if (mirror) {
      if (mirror.orientation === "/") {
        [direction.dx, direction.dy] = [-direction.dy, -direction.dx];
      } else {
        [direction.dx, direction.dy] = [direction.dy, direction.dx];
      }
    }

    const nextX = x + direction.dx;
    const nextY = y + direction.dy;

    if (
      nextX < 0 ||
      nextX >= BOARD_SIZE ||
      nextY < 0 ||
      nextY >= BOARD_SIZE
    ) {
      const reachesTarget =
        mission.target.edge === (nextX < 0 ? "left" : nextX >= BOARD_SIZE ? "right" : nextY < 0 ? "top" : "bottom") &&
        x === mission.target.x &&
        y === mission.target.y;

      points.push(`${getExitPoint(x, y, direction).x},${getExitPoint(x, y, direction).y}`);
      return { points: points.join(" "), pathCells, reachesTarget, mirrorLoop: false };
    }

    x = nextX;
    y = nextY;
    points.push(`${x + 0.5},${y + 0.5}`);
  }

  return { points: points.join(" "), pathCells, reachesTarget: false, mirrorLoop };
}

function formatReceiver(target) {
  const column = String.fromCharCode(65 + target.y);
  const row = String(target.x + 1).padStart(2, "0");
  const directionNames = { left: "WEST", right: "EAST", top: "NORTH", bottom: "SOUTH" };
  return `${directionNames[target.edge]} · ${column}${row}`;
}

function setStatus(message, kind = "") {
  cells.statusText.textContent = message;
  cells.status.classList.toggle("is-success", kind === "success");
  cells.status.classList.toggle("is-loop", kind === "loop");
}

function updateBoard() {
  const mission = getMission();
  const trace = traceFilament();

  cells.beamLine.setAttribute("points", trace.points);
  cells.beamHalo.setAttribute("points", trace.points);
  const endpoint = trace.points.trim().split(" ").pop().split(",");
  cells.beamEnd.setAttribute("cx", endpoint[0]);
  cells.beamEnd.setAttribute("cy", endpoint[1]);
  cells.board.style.setProperty("--source-row", `${((mission.source.y + 0.5) / BOARD_SIZE) * 100}%`);
  cells.sourceMarker.style.top = `${((mission.source.y + 0.5) / BOARD_SIZE) * 100}%`;
  cells.targetMarker.dataset.edge = mission.target.edge;

  const targetPosition =
    mission.target.edge === "left" || mission.target.edge === "right"
      ? ((mission.target.y + 0.5) / BOARD_SIZE) * 100
      : ((mission.target.x + 0.5) / BOARD_SIZE) * 100;

  cells.targetMarker.style.top = `${targetPosition}%`;
  if (mission.target.edge === "top" || mission.target.edge === "bottom") {
    cells.targetMarker.style.left = `${targetPosition}%`;
  } else {
    cells.targetMarker.style.left = "";
  }

  cells.grid.querySelectorAll(".ray-cell").forEach((cell) => {
    const { x, y } = cell.dataset;
    cell.classList.toggle("is-lit", trace.pathCells.has(`${x},${y}`));
  });

  if (trace.reachesTarget) {
    if (!solved) {
      solved = true;
      setStatus(
        missionIndex === missions.length - 1
          ? "A little light, all the way home."
          : "There you are. Signal found.",
        "success",
      );
    }
  } else if (trace.mirrorLoop) {
    setStatus("The filament is caught in a loop.", "loop");
  } else if (solved) {
    setStatus("Signal found. Take a breath before you go.", "success");
  } else {
    setStatus("The filament is wandering. Try another mirror.");
  }

  cells.nextButton.disabled = !solved || missionIndex === missions.length - 1;
  cells.nextButton.querySelector("span").textContent =
    missionIndex === missions.length - 1
      ? solved
        ? "All signals found"
        : "Final signal"
      : "Next signal";
  cells.board.querySelectorAll("[data-mirror-index]").forEach((button) => {
    button.disabled = solved;
  });
  cells.mirrorList.querySelectorAll("[data-mirror-index]").forEach((button) => {
    button.disabled = solved;
  });
  cells.missionCount.innerHTML = `${String(missionIndex + 1).padStart(2, "0")} <span>/</span> 03`;
}

function createMirrorButton(mirror, index, control = false) {
  const button = document.createElement("button");
  button.type = "button";
  button.dataset.mirrorIndex = String(index);
  button.setAttribute(
    "aria-label",
    `Mirror ${index + 1}, ${mirror.orientation === "/" ? "slash" : "backslash"}. Turn mirror.`,
  );

  if (control) {
    button.className = "mirror-control";
    button.innerHTML = `
      <span class="control-glyph" aria-hidden="true"></span>
      <span class="control-label">MIRROR ${String(index + 1).padStart(2, "0")}</span>
      <span class="control-action">TURN <span aria-hidden="true">↻</span></span>
    `;
    button.querySelector(".control-glyph").textContent = mirror.orientation;
  } else {
    button.className = "ray-cell is-mirror";
    button.style.gridColumn = String(mirror.x + 1);
    button.style.gridRow = String(mirror.y + 1);
    button.dataset.x = String(mirror.x);
    button.dataset.y = String(mirror.y);
    button.innerHTML = '<span class="mirror-glyph" aria-hidden="true"></span>';
    button.querySelector(".mirror-glyph").textContent = mirror.orientation;
  }

  return button;
}

function toggleMirror(index) {
  if (solved) return;

  mirrors[index].orientation = mirrors[index].orientation === "/" ? "\\" : "/";
  const mirror = mirrors[index];

  document.querySelectorAll(`[data-mirror-index="${index}"]`).forEach((button) => {
    const orientationName = mirror.orientation === "/" ? "slash" : "backslash";
    button.setAttribute(
      "aria-label",
      `Mirror ${index + 1}, ${orientationName}. Turn mirror.`,
    );
    const glyph = button.querySelector(".control-glyph, .mirror-glyph");
    if (glyph) glyph.textContent = mirror.orientation;
  });

  updateBoard();
}

function handleMirrorClick(event) {
  const button = event.target.closest("[data-mirror-index]");
  if (!button) return;
  toggleMirror(Number(button.dataset.mirrorIndex));
}

function renderMission() {
  const mission = getMission();
  mirrors = mission.mirrors.map((mirror) => ({ ...mirror }));
  solved = false;

  cells.panelLabel.textContent = `SIGNAL ${String(missionIndex + 1).padStart(2, "0")} — ${mission.title}`;
  cells.coordinates.textContent = `DEPTH ${mission.depth}`;
  cells.receiverTitle.textContent = mission.receiverTitle;
  cells.receiverDescription.textContent = mission.description;
  cells.receiverReadout.textContent = formatReceiver(mission.target);
  cells.mirrorCount.textContent = `${String(mirrors.length).padStart(2, "0")} PIECES`;

  cells.grid.replaceChildren();
  cells.mirrorList.replaceChildren();
  const mirrorPositions = new Map(
    mirrors.map((mirror, index) => [`${mirror.x},${mirror.y}`, { mirror, index }]),
  );

  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      const item = mirrorPositions.get(`${x},${y}`);
      if (item) {
        cells.grid.append(createMirrorButton(item.mirror, item.index));
      } else {
        const emptyCell = document.createElement("span");
        emptyCell.className = "ray-cell";
        emptyCell.dataset.x = String(x);
        emptyCell.dataset.y = String(y);
        emptyCell.setAttribute("aria-hidden", "true");
        cells.grid.append(emptyCell);
      }
    }
  }

  mirrors.forEach((mirror, index) => {
    cells.mirrorList.append(createMirrorButton(mirror, index, true));
  });

  setStatus("The filament is waiting for you.");
  updateBoard();
}

cells.grid.addEventListener("click", handleMirrorClick);
cells.mirrorList.addEventListener("click", handleMirrorClick);

cells.resetButton.addEventListener("click", () => {
  renderMission();
});

cells.nextButton.addEventListener("click", () => {
  if (!solved || missionIndex >= missions.length - 1) return;
  missionIndex += 1;
  renderMission();
  document.querySelector("#mission-title").focus({ preventScroll: true });
});

document.querySelector("#mission-title").setAttribute("tabindex", "-1");
renderMission();
