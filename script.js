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
  canvas: document.querySelector("#game-canvas"),
  sourceMarker: document.querySelector("#source-marker"),
  targetMarker: document.querySelector("#target-marker"),
  gameApp: document.querySelector("#game-app"),
  startScreen: document.querySelector("#title-screen"),
  startButton: document.querySelector("#start-button"),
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

const context = cells.canvas.getContext("2d");
if (!context) {
  throw new Error("This browser does not support the game canvas.");
}

const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

let missionIndex = 0;
let mirrors = [];
let solved = false;
let started = false;
let currentTrace = null;
let animationTime = 0;
let previousFrameTime = 0;
let animationFrameId = null;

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
  const points = [{ x: 0, y: y + 0.5 }, { x: x + 0.5, y: y + 0.5 }];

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
      const exitEdge = nextX < 0 ? "left" : nextX >= BOARD_SIZE ? "right" : nextY < 0 ? "top" : "bottom";
      const reachesTarget =
        mission.target.edge === exitEdge &&
        x === mission.target.x &&
        y === mission.target.y;

      points.push(getExitPoint(x, y, direction));
      return { points, pathCells, reachesTarget, mirrorLoop: false };
    }

    x = nextX;
    y = nextY;
    points.push({ x: x + 0.5, y: y + 0.5 });
  }

  return { points, pathCells, reachesTarget: false, mirrorLoop };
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

function drawRoundedRectangle(x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
}

function drawBoard(trace = currentTrace, time = animationTime) {
  if (!trace) return;

  const width = cells.canvas.clientWidth;
  const height = cells.canvas.clientHeight;
  if (!width || !height) return;

  const cellSize = width / BOARD_SIZE;
  const pulse = 0.85 + (Math.sin(time * 3.2) + 1) * 0.075;
  const illuminatedMirrors = new Set(
    mirrors
      .filter((mirror) => trace.pathCells.has(`${mirror.x},${mirror.y}`))
      .map((mirror) => `${mirror.x},${mirror.y}`),
  );

  context.clearRect(0, 0, width, height);

  trace.pathCells.forEach((position) => {
    if (illuminatedMirrors.has(position)) return;
    const [x, y] = position.split(",").map(Number);
    context.beginPath();
    context.arc((x + 0.5) * cellSize, (y + 0.5) * cellSize, 2, 0, Math.PI * 2);
    context.fillStyle = "rgba(139, 255, 248, 0.8)";
    context.shadowColor = "rgba(83, 255, 239, 0.85)";
    context.shadowBlur = 9;
    context.fill();
    context.shadowBlur = 0;
  });

  context.beginPath();
  trace.points.forEach((point, index) => {
    const px = point.x * cellSize;
    const py = point.y * cellSize;
    if (index === 0) context.moveTo(px, py);
    else context.lineTo(px, py);
  });
  context.lineCap = "round";
  context.lineJoin = "round";
  context.strokeStyle = "rgba(77, 244, 255, 0.34)";
  context.lineWidth = 10 + pulse * 2;
  context.shadowColor = "rgba(71, 245, 255, 0.82)";
  context.shadowBlur = 14 + pulse * 5;
  context.stroke();
  context.strokeStyle = "#9efff5";
  context.lineWidth = 1.8;
  context.shadowBlur = 5;
  context.stroke();
  context.shadowBlur = 0;

  const endpoint = trace.points[trace.points.length - 1];
  context.beginPath();
  context.arc(endpoint.x * cellSize, endpoint.y * cellSize, 2.5 + pulse * 1.2, 0, Math.PI * 2);
  context.fillStyle = "#e2ffff";
  context.shadowColor = "rgba(71, 245, 255, 0.95)";
  context.shadowBlur = 12;
  context.fill();
  context.shadowBlur = 0;

  mirrors.forEach((mirror) => {
    const centerX = (mirror.x + 0.5) * cellSize;
    const centerY = (mirror.y + 0.5) * cellSize;
    const size = Math.min(31, cellSize * 0.55);
    const isLit = illuminatedMirrors.has(`${mirror.x},${mirror.y}`);

    drawRoundedRectangle(centerX - size / 2, centerY - size / 2, size, size, 6);
    context.fillStyle = isLit ? "#1b3935" : "rgba(19, 39, 42, 0.96)";
    context.fill();
    context.strokeStyle = isLit ? "rgba(140, 255, 244, 0.94)" : "rgba(129, 211, 232, 0.7)";
    context.lineWidth = 1;
    context.stroke();

    context.beginPath();
    if (mirror.orientation === "/") {
      context.moveTo(centerX - size * 0.19, centerY + size * 0.24);
      context.lineTo(centerX + size * 0.19, centerY - size * 0.24);
    } else {
      context.moveTo(centerX - size * 0.19, centerY - size * 0.24);
      context.lineTo(centerX + size * 0.19, centerY + size * 0.24);
    }
    context.strokeStyle = "#c0fff9";
    context.lineWidth = 2;
    context.lineCap = "round";
    context.shadowColor = "rgba(83, 255, 239, 0.55)";
    context.shadowBlur = isLit ? 9 : 4;
    context.stroke();
    context.shadowBlur = 0;
  });

  drawTravelingSignal(trace.points, time, cellSize);
}

function drawTravelingSignal(points, time, cellSize) {
  let totalLength = 0;
  const segments = [];

  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1];
    const end = points[index];
    const length = Math.hypot(end.x - start.x, end.y - start.y);
    segments.push({ start, end, length });
    totalLength += length;
  }

  if (!totalLength) return;

  let distance = (time * 1.35) % totalLength;
  let signalX = points[0].x;
  let signalY = points[0].y;

  for (const segment of segments) {
    if (distance <= segment.length) {
      const progress = segment.length ? distance / segment.length : 0;
      signalX = segment.start.x + (segment.end.x - segment.start.x) * progress;
      signalY = segment.start.y + (segment.end.y - segment.start.y) * progress;
      break;
    }
    distance -= segment.length;
  }

  context.beginPath();
  context.arc(signalX * cellSize, signalY * cellSize, 2.3, 0, Math.PI * 2);
  context.fillStyle = "#f4ffff";
  context.shadowColor = "#62ffe1";
  context.shadowBlur = 12;
  context.fill();
  context.shadowBlur = 0;
}

function updateGame(deltaTime) {
  animationTime += deltaTime;
}

function renderGame() {
  drawBoard(currentTrace, animationTime);
}

function gameLoop(timestamp) {
  animationFrameId = null;
  if (document.hidden || !started || motionPreference.matches) return;

  const deltaTime = previousFrameTime
    ? Math.min((timestamp - previousFrameTime) / 1000, 0.05)
    : 0;
  previousFrameTime = timestamp;

  updateGame(deltaTime);
  renderGame();
  animationFrameId = window.requestAnimationFrame(gameLoop);
}

function startRenderLoop() {
  if (animationFrameId !== null || document.hidden || !started || motionPreference.matches) return;
  previousFrameTime = 0;
  animationFrameId = window.requestAnimationFrame(gameLoop);
}

function handleMotionPreferenceChange() {
  if (motionPreference.matches && animationFrameId !== null) {
    window.cancelAnimationFrame(animationFrameId);
    animationFrameId = null;
    previousFrameTime = 0;
  } else {
    startRenderLoop();
  }
}

function handleVisibilityChange() {
  if (document.hidden) {
    if (animationFrameId !== null) {
      window.cancelAnimationFrame(animationFrameId);
      animationFrameId = null;
    }
    previousFrameTime = 0;
  } else {
    startRenderLoop();
  }
}

function resizeCanvas() {
  const bounds = cells.board.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return;

  const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  cells.canvas.width = Math.round(bounds.width * pixelRatio);
  cells.canvas.height = Math.round(bounds.height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  drawBoard();
}

function updateBoard() {
  const mission = getMission();
  currentTrace = traceFilament();
  drawBoard(currentTrace);

  cells.sourceMarker.style.top = `${((mission.source.y + 0.5) / BOARD_SIZE) * 100}%`;
  cells.targetMarker.dataset.edge = mission.target.edge;

  const targetPosition =
    mission.target.edge === "left" || mission.target.edge === "right"
      ? ((mission.target.y + 0.5) / BOARD_SIZE) * 100
      : ((mission.target.x + 0.5) / BOARD_SIZE) * 100;

  cells.targetMarker.style.top = `${targetPosition}%`;
  cells.targetMarker.style.left =
    mission.target.edge === "top" || mission.target.edge === "bottom"
      ? `${targetPosition}%`
      : "";

  if (!started) {
    setStatus("Ready when you are. Start the expedition.");
  } else if (currentTrace.reachesTarget) {
    if (!solved) {
      solved = true;
      setStatus(
        missionIndex === missions.length - 1
          ? "A little light, all the way home."
          : "There you are. Signal found.",
        "success",
      );
    }
  } else if (currentTrace.mirrorLoop) {
    setStatus("The filament is caught in a loop.", "loop");
  } else if (solved) {
    setStatus("Signal found. Take a breath before you go.", "success");
  } else {
    setStatus("The filament is wandering. Try another mirror.");
  }

  cells.startScreen.hidden = started;
  cells.nextButton.disabled = !started || !solved || missionIndex === missions.length - 1;
  cells.nextButton.querySelector("span").textContent =
    missionIndex === missions.length - 1
      ? solved
        ? "All signals found"
        : "Final signal"
      : "Next signal";
  cells.resetButton.disabled = !started;
  cells.mirrorList.querySelectorAll("[data-mirror-index]").forEach((button) => {
    button.disabled = !started || solved;
  });
  cells.missionCount.innerHTML = `${String(missionIndex + 1).padStart(2, "0")} <span>/</span> 03`;
}

function createMirrorButton(mirror, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mirror-control";
  button.dataset.mirrorIndex = String(index);
  button.setAttribute(
    "aria-label",
    `Mirror ${index + 1}, ${mirror.orientation === "/" ? "slash" : "backslash"}. Turn mirror.`,
  );
  button.innerHTML = `
    <span class="control-glyph" aria-hidden="true"></span>
    <span class="control-label">MIRROR ${String(index + 1).padStart(2, "0")}</span>
    <span class="control-action">TURN <span aria-hidden="true">↻</span></span>
  `;
  button.querySelector(".control-glyph").textContent = mirror.orientation;
  return button;
}

function toggleMirror(index) {
  if (!started || solved) return;

  mirrors[index].orientation = mirrors[index].orientation === "/" ? "\\" : "/";
  const mirror = mirrors[index];
  const button = cells.mirrorList.querySelector(`[data-mirror-index="${index}"]`);
  const orientationName = mirror.orientation === "/" ? "slash" : "backslash";
  button.setAttribute("aria-label", `Mirror ${index + 1}, ${orientationName}. Turn mirror.`);
  button.querySelector(".control-glyph").textContent = mirror.orientation;
  updateBoard();
}

function handleMirrorClick(event) {
  const button = event.target.closest("[data-mirror-index]");
  if (button) toggleMirror(Number(button.dataset.mirrorIndex));
}

function handleCanvasClick(event) {
  if (!started || solved) return;

  const bounds = cells.canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - bounds.left) / bounds.width) * BOARD_SIZE);
  const y = Math.floor(((event.clientY - bounds.top) / bounds.height) * BOARD_SIZE);
  const index = mirrors.findIndex((mirror) => mirror.x === x && mirror.y === y);
  if (index !== -1) toggleMirror(index);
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
  cells.mirrorList.replaceChildren();

  mirrors.forEach((mirror, index) => {
    cells.mirrorList.append(createMirrorButton(mirror, index));
  });

  updateBoard();
}

cells.canvas.addEventListener("click", handleCanvasClick);
cells.mirrorList.addEventListener("click", handleMirrorClick);
cells.startButton.addEventListener("click", () => {
  cells.gameApp.inert = false;
  cells.gameApp.removeAttribute("aria-hidden");
  document.body.classList.remove("is-title-screen");
  started = true;
  updateBoard();
  startRenderLoop();
  cells.mirrorList.querySelector("button").focus({ preventScroll: true });
});

cells.resetButton.addEventListener("click", () => {
  renderMission();
});

cells.nextButton.addEventListener("click", () => {
  if (!started || !solved || missionIndex >= missions.length - 1) return;
  missionIndex += 1;
  renderMission();
  document.querySelector("#mission-title").focus({ preventScroll: true });
});

document.querySelector("#mission-title").setAttribute("tabindex", "-1");
new ResizeObserver(resizeCanvas).observe(cells.board);
document.addEventListener("visibilitychange", handleVisibilityChange);
motionPreference.addEventListener("change", handleMotionPreferenceChange);
renderMission();
resizeCanvas();
