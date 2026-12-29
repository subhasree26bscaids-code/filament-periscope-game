"use strict";

const BOARD_SIZE = 7;
const LAB_LAYOUT = [
  "RWRFFFW",
  "RWRRRRR",
  "RRRWWRW",
  "RRRRRRR",
  "RRRRRPW",
  "RRRRRRW",
  "RRRRWWW",
];
const LAB_OBJECTS = new Map([
  ["1,0", "console"],
  ["1,1", "utility cabinet"],
  ["3,2", "workbench"],
  ["4,2", "workbench"],
  ["6,0", "cooling rack"],
  ["6,2", "server rack"],
  ["6,4", "wall terminal"],
  ["6,5", "pipe manifold"],
  ["4,6", "supply crate"],
  ["5,6", "battery stack"],
  ["6,6", "storage cabinet"],
]);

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
  pilotState: document.querySelector("#pilot-state"),
  pilotLocation: document.querySelector("#pilot-location"),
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
const PLAYER_MOVE_DURATION = 0.16;

let missionIndex = 0;
let mirrors = [];
let solved = false;
let started = false;
let currentTrace = null;
let animationTime = 0;
let previousFrameTime = 0;
let animationFrameId = null;
const player = {
  x: 3,
  y: 6,
  startX: 3,
  startY: 6,
  targetX: 3,
  targetY: 6,
  moveElapsed: 0,
  moving: false,
  moveQueue: [],
  moveDx: 1,
  moveDy: 0,
  tilt: 0,
};

function getMission() {
  return missions[missionIndex];
}

function isWalkable(x, y) {
  if (x < 0 || x >= BOARD_SIZE || y < 0 || y >= BOARD_SIZE) return false;
  return LAB_LAYOUT[y][x] !== "W";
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

function drawLaboratory(cellSize) {
  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      const tile = LAB_LAYOUT[y][x];
      const left = x * cellSize;
      const top = y * cellSize;

      if (tile === "W") {
        context.fillStyle = "#071522";
      } else if (tile === "P") {
        context.fillStyle = "#103247";
      } else if (tile === "F") {
        context.fillStyle = (x + y) % 2 === 0 ? "#0a1d2b" : "#0b2030";
      } else {
        context.fillStyle = (x + y) % 2 === 0 ? "#0c2636" : "#0d2939";
      }
      context.fillRect(left, top, cellSize, cellSize);

      context.strokeStyle =
        tile === "R"
          ? "rgba(109, 212, 228, 0.2)"
          : "rgba(110, 188, 213, 0.12)";
      context.lineWidth = 1;
      context.strokeRect(left + 0.5, top + 0.5, cellSize - 1, cellSize - 1);

      if (tile === "R") {
        drawCorridorTile(x, y, cellSize);
      } else if (tile === "F") {
        drawFloorTile(left, top, cellSize, x, y);
      } else if (tile === "P") {
        drawPlatform(left, top, cellSize);
      } else {
        drawWallEquipment(left, top, cellSize, LAB_OBJECTS.get(`${x},${y}`));
      }
    }
  }
}

function drawCorridorTile(x, y, cellSize) {
  const centerX = (x + 0.5) * cellSize;
  const centerY = (y + 0.5) * cellSize;
  const directions = [
    { x: 0, y: -1 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: -1, y: 0 },
  ];

  context.beginPath();
  directions.forEach((direction) => {
    if (!isWalkable(x + direction.x, y + direction.y)) return;
    context.moveTo(centerX, centerY);
    context.lineTo(
      centerX + direction.x * cellSize * 0.5,
      centerY + direction.y * cellSize * 0.5,
    );
  });
  context.strokeStyle = "rgba(68, 209, 220, 0.18)";
  context.lineWidth = Math.max(2, cellSize * 0.11);
  context.lineCap = "butt";
  context.stroke();

  context.beginPath();
  context.arc(centerX, centerY, Math.max(1.2, cellSize * 0.035), 0, Math.PI * 2);
  context.fillStyle = "rgba(112, 240, 233, 0.4)";
  context.fill();
}

function drawFloorTile(left, top, cellSize, x, y) {
  const inset = cellSize * 0.12;
  const screwRadius = Math.max(0.7, cellSize * 0.018);
  const offset = cellSize * 0.09;

  context.strokeStyle = "rgba(121, 180, 205, 0.13)";
  context.lineWidth = 1;
  context.strokeRect(left + inset, top + inset, cellSize - inset * 2, cellSize - inset * 2);

  context.fillStyle = (x + y) % 2 === 0 ? "rgba(145, 204, 221, 0.32)" : "rgba(145, 204, 221, 0.2)";
  [
    [left + offset, top + offset],
    [left + cellSize - offset, top + offset],
    [left + offset, top + cellSize - offset],
    [left + cellSize - offset, top + cellSize - offset],
  ].forEach(([screwX, screwY]) => {
    context.beginPath();
    context.arc(screwX, screwY, screwRadius, 0, Math.PI * 2);
    context.fill();
  });
}

function drawPlatform(left, top, cellSize) {
  const inset = cellSize * 0.1;
  const platform = context.createLinearGradient(left, top, left + cellSize, top + cellSize);
  platform.addColorStop(0, "#1b5368");
  platform.addColorStop(0.48, "#12394f");
  platform.addColorStop(1, "#0b263b");

  drawRoundedRectangle(
    left + inset,
    top + inset,
    cellSize - inset * 2,
    cellSize - inset * 2,
    cellSize * 0.07,
  );
  context.fillStyle = platform;
  context.fill();
  context.strokeStyle = "rgba(98, 255, 225, 0.6)";
  context.lineWidth = Math.max(1, cellSize * 0.025);
  context.stroke();

  context.fillStyle = "rgba(98, 255, 225, 0.28)";
  context.fillRect(
    left + cellSize * 0.22,
    top + cellSize * 0.45,
    cellSize * 0.56,
    Math.max(1, cellSize * 0.04),
  );
  context.fillStyle = "rgba(98, 255, 225, 0.1)";
  context.fillRect(
    left + cellSize * 0.22,
    top + cellSize * 0.54,
    cellSize * 0.56,
    Math.max(1, cellSize * 0.1),
  );
}

function drawWallEquipment(left, top, cellSize, objectName = "wall") {
  const inset = cellSize * 0.075;
  const equipment = context.createLinearGradient(left, top, left + cellSize, top);
  equipment.addColorStop(0, "#10283a");
  equipment.addColorStop(0.5, "#18364a");
  equipment.addColorStop(1, "#0c2031");

  drawRoundedRectangle(
    left + inset,
    top + inset,
    cellSize - inset * 2,
    cellSize - inset * 2,
    cellSize * 0.06,
  );
  context.fillStyle = equipment;
  context.fill();
  context.strokeStyle = "rgba(106, 176, 203, 0.28)";
  context.lineWidth = 1;
  context.stroke();

  if (objectName === "console") {
    const screenX = left + cellSize * 0.2;
    const screenY = top + cellSize * 0.17;
    drawRoundedRectangle(screenX, screenY, cellSize * 0.6, cellSize * 0.4, cellSize * 0.035);
    context.fillStyle = "#071a2a";
    context.fill();
    context.strokeStyle = "rgba(98, 255, 225, 0.48)";
    context.stroke();
    context.fillStyle = "rgba(98, 255, 225, 0.8)";
    context.fillRect(screenX + cellSize * 0.08, screenY + cellSize * 0.11, cellSize * 0.28, Math.max(1, cellSize * 0.035));
    context.fillStyle = "rgba(105, 202, 229, 0.48)";
    context.fillRect(screenX + cellSize * 0.08, screenY + cellSize * 0.21, cellSize * 0.42, Math.max(1, cellSize * 0.025));
    context.fillRect(screenX + cellSize * 0.08, screenY + cellSize * 0.29, cellSize * 0.32, Math.max(1, cellSize * 0.025));
  } else {
    const vents = objectName === "cooling rack" ? 3 : 4;
    const ventWidth = cellSize * 0.055;
    const spacing = cellSize * 0.105;
    const firstVentX = left + (cellSize - (vents * ventWidth + (vents - 1) * spacing)) / 2;
    for (let index = 0; index < vents; index += 1) {
      context.fillStyle = "rgba(119, 165, 188, 0.56)";
      context.fillRect(
        firstVentX + index * (ventWidth + spacing),
        top + cellSize * 0.27,
        ventWidth,
        cellSize * 0.35,
      );
    }
  }

  context.beginPath();
  context.arc(left + cellSize * 0.25, top + cellSize * 0.76, Math.max(1.2, cellSize * 0.035), 0, Math.PI * 2);
  context.fillStyle = objectName === "console" ? "#62ffe1" : "#d6b979";
  context.shadowColor = context.fillStyle;
  context.shadowBlur = 4;
  context.fill();
  context.shadowBlur = 0;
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
  drawLaboratory(cellSize);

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
  if (started) drawSurveyDrone(cellSize, time);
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

function drawSurveyDrone(cellSize, time) {
  const unit = Math.min(1, cellSize / 36);
  const hover = player.moving ? 0 : Math.sin(time * 3.2) * 1.2 * unit;
  const centerX = (player.x + 0.5) * cellSize;
  const centerY = (player.y + 0.5) * cellSize + hover;

  context.save();
  context.translate(centerX, centerY);
  context.rotate(player.tilt);

  const aura = context.createRadialGradient(0, 0, 2 * unit, 0, 0, 19 * unit);
  aura.addColorStop(0, "rgba(63, 233, 244, 0.15)");
  aura.addColorStop(1, "rgba(63, 233, 244, 0)");
  context.fillStyle = aura;
  context.beginPath();
  context.arc(0, 0, 19 * unit, 0, Math.PI * 2);
  context.fill();

  context.save();
  context.scale(1, 0.36);
  context.beginPath();
  context.ellipse(0, 17 * unit, 11 * unit, 5 * unit, 0, 0, Math.PI * 2);
  context.fillStyle = "rgba(0, 0, 0, 0.52)";
  context.fill();
  context.restore();

  if (player.moving) {
    const thrust = 0.5 + (Math.sin(time * 24) + 1) * 0.2;
    const rearX = -player.moveDx * 11 * unit;
    const rearY = -player.moveDy * 11 * unit;
    context.beginPath();
    context.moveTo(rearX + player.moveDx * 4 * unit - player.moveDy * 2.5 * unit, rearY + player.moveDy * 4 * unit + player.moveDx * 2.5 * unit);
    context.lineTo(rearX, rearY);
    context.lineTo(rearX + player.moveDx * 4 * unit + player.moveDy * 2.5 * unit, rearY + player.moveDy * 4 * unit - player.moveDx * 2.5 * unit);
    context.closePath();
    context.fillStyle = `rgba(98, 255, 225, ${thrust})`;
    context.shadowColor = "#62ffe1";
    context.shadowBlur = 9 * unit;
    context.fill();
    context.shadowBlur = 0;
  }

  drawRoundedRectangle(-12 * unit, -3 * unit, 4 * unit, 8 * unit, 2 * unit);
  context.fillStyle = "#17394a";
  context.fill();
  context.strokeStyle = "rgba(98, 255, 225, 0.6)";
  context.lineWidth = 1 * unit;
  context.stroke();
  drawRoundedRectangle(8 * unit, -3 * unit, 4 * unit, 8 * unit, 2 * unit);
  context.fill();
  context.stroke();

  const shell = context.createLinearGradient(0, -10 * unit, 0, 10 * unit);
  shell.addColorStop(0, "#d9faff");
  shell.addColorStop(0.44, "#6ea5b8");
  shell.addColorStop(1, "#31566d");
  drawRoundedRectangle(-10 * unit, -9 * unit, 20 * unit, 18 * unit, 6 * unit);
  context.fillStyle = shell;
  context.shadowColor = "rgba(75, 237, 255, 0.55)";
  context.shadowBlur = 8 * unit;
  context.fill();
  context.shadowBlur = 0;
  context.strokeStyle = "#b8faff";
  context.lineWidth = 1 * unit;
  context.stroke();

  drawRoundedRectangle(-7 * unit, -4 * unit, 14 * unit, 8 * unit, 3 * unit);
  context.fillStyle = "#071a2a";
  context.fill();
  context.strokeStyle = "rgba(98, 255, 225, 0.62)";
  context.lineWidth = 0.8 * unit;
  context.stroke();

  const eyeHeight = Math.sin(time * 0.8) > 0.994 && !player.moving ? 0.35 : 1.1;
  context.fillStyle = "#83fff1";
  context.shadowColor = "#62ffe1";
  context.shadowBlur = 6 * unit;
  [-2.6, 2.6].forEach((eyeX) => {
    context.beginPath();
    context.ellipse(eyeX * unit, 0, 0.8 * unit, eyeHeight * unit, 0, 0, Math.PI * 2);
    context.fill();
  });
  context.shadowBlur = 0;

  context.beginPath();
  context.moveTo(0, -9 * unit);
  context.lineTo(0, -12 * unit);
  context.strokeStyle = "#9ed3df";
  context.lineWidth = 1 * unit;
  context.stroke();
  context.beginPath();
  context.arc(0, -13 * unit, 1.5 * unit, 0, Math.PI * 2);
  context.fillStyle = "#62ffe1";
  context.shadowColor = "#62ffe1";
  context.shadowBlur = (5 + (Math.sin(time * 3.2) + 1) * 3) * unit;
  context.fill();
  context.restore();
}

function updateGame(deltaTime) {
  animationTime += deltaTime;
  if (!player.moving) return;

  player.moveElapsed = Math.min(player.moveElapsed + deltaTime, PLAYER_MOVE_DURATION);
  const progress = player.moveElapsed / PLAYER_MOVE_DURATION;
  const easedProgress = progress * progress * (3 - 2 * progress);
  player.x = player.startX + (player.targetX - player.startX) * easedProgress;
  player.y = player.startY + (player.targetY - player.startY) * easedProgress;

  if (progress === 1) {
    player.x = player.targetX;
    player.y = player.targetY;
    player.moving = false;
    player.tilt = 0;
    if (!startNextPlayerMove()) updatePlayerReadout();
  }
}

function renderGame() {
  drawBoard(currentTrace, animationTime);
}

function updatePlayerReadout() {
  const x = player.moving ? player.targetX : Math.round(player.x);
  const y = player.moving ? player.targetY : Math.round(player.y);
  const gridPosition = `${String.fromCharCode(65 + y)}${x + 1}`;

  cells.pilotState.textContent = !started ? "DOCKED" : player.moving ? "MOVING" : "IDLE";
  cells.pilotState.classList.toggle("is-idle", started && !player.moving);
  cells.pilotState.classList.toggle("is-moving", player.moving);
  cells.pilotLocation.textContent = `${started ? "GRID" : "DOCKED"} · ${gridPosition}`;
}

function beginPlayerMove(dx, dy) {
  const targetX = Math.max(0, Math.min(BOARD_SIZE - 1, Math.round(player.x) + dx));
  const targetY = Math.max(0, Math.min(BOARD_SIZE - 1, Math.round(player.y) + dy));
  if (targetX === player.x && targetY === player.y) return false;
  if (!isWalkable(targetX, targetY)) return false;

  player.startX = player.x;
  player.startY = player.y;
  player.targetX = targetX;
  player.targetY = targetY;
  player.moveDx = dx;
  player.moveDy = dy;
  player.moveElapsed = 0;
  player.moving = true;
  player.tilt = dx * -0.1 + dy * 0.12;
  updatePlayerReadout();

  if (motionPreference.matches) {
    player.x = targetX;
    player.y = targetY;
    player.moving = false;
    player.tilt = 0;
    updatePlayerReadout();
    updateBoard();
  }

  return true;
}

function startNextPlayerMove() {
  while (player.moveQueue.length) {
    const nextMove = player.moveQueue.shift();
    if (beginPlayerMove(nextMove.dx, nextMove.dy)) return true;
  }

  return false;
}

function movePlayer(dx, dy) {
  if (!started) return;

  if (player.moving) {
    if (player.moveQueue.length < 4) player.moveQueue.push({ dx, dy });
    return;
  }

  beginPlayerMove(dx, dy);
}

function handlePlayerKeydown(event) {
  if (!started || event.altKey || event.ctrlKey || event.metaKey) return;

  const key = event.key.toLowerCase();
  const directions = {
    arrowup: [0, -1],
    w: [0, -1],
    arrowdown: [0, 1],
    s: [0, 1],
    arrowleft: [-1, 0],
    a: [-1, 0],
    arrowright: [1, 0],
    d: [1, 0],
  };
  const direction = directions[key];
  if (!direction) return;

  event.preventDefault();
  movePlayer(direction[0], direction[1]);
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
  }

  if (motionPreference.matches && player.moving) {
    player.x = player.targetX;
    player.y = player.targetY;
    player.moving = false;
    player.tilt = 0;
    player.moveQueue = [];
    updatePlayerReadout();
    updateBoard();
  } else if (!motionPreference.matches) {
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
  player.x = 3;
  player.y = 6;
  player.startX = 3;
  player.startY = 6;
  player.targetX = 3;
  player.targetY = 6;
  player.moveElapsed = 0;
  player.moving = false;
  player.moveQueue = [];
  player.tilt = 0;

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

  updatePlayerReadout();
  updateBoard();
}

cells.canvas.addEventListener("click", handleCanvasClick);
cells.mirrorList.addEventListener("click", handleMirrorClick);
cells.startButton.addEventListener("click", () => {
  cells.gameApp.inert = false;
  cells.gameApp.removeAttribute("aria-hidden");
  document.body.classList.remove("is-title-screen");
  started = true;
  updatePlayerReadout();
  updateBoard();
  startRenderLoop();
  cells.mirrorList.querySelector("button").focus({ preventScroll: true });
});

document.addEventListener("keydown", handlePlayerKeydown);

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
updatePlayerReadout();
renderMission();
resizeCanvas();
