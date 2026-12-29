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
const LAB_DOORS = [
  { id: "A", x: 3, y: 4, open: false },
  { id: "B", x: 5, y: 1, open: false },
];
const LAB_SWITCHES = [
  { id: "A", x: 1, y: 5, doorId: "A" },
  { id: "B", x: 5, y: 3, doorId: "B" },
];
const LAB_HAZARDS = [{ x: 4, y: 5, type: "electric floor" }];
const SECURITY_PATROL_ROUTE = [
  { x: 3, y: 0 },
  { x: 4, y: 0 },
  { x: 4, y: 1 },
  { x: 3, y: 1 },
];
const LEVEL_THREE_PATROL_ROUTE = [
  { x: 1, y: 4 },
  { x: 1, y: 5 },
  { x: 2, y: 5 },
  { x: 3, y: 5 },
  { x: 2, y: 4 },
];
const SECURITY_PATROL_ROUTES = [SECURITY_PATROL_ROUTE, LEVEL_THREE_PATROL_ROUTE];
const PLAYER_COLLISION_HALF_SIZE = 0.36;
const SECURITY_DRONE_RADIUS = 0.2;
const SECURITY_PATROL_STEP_DURATION = 1.1;
const TRAINING_MOVE_TARGET = { x: 3, y: 5 };
const TRAINING_EXIT = { x: 3, y: 3 };
const LEVEL_TWO_EXIT = { x: 5, y: 0 };
const LEVEL_THREE_EXIT = { x: 3, y: 3 };
const LEVEL_FOUR_EXIT = { x: 5, y: 0 };
const LEVEL_FIVE_EXIT = { x: 0, y: 0 };
const TRAINING_OBJECTIVES = {
  move: {
    step: "01 / 05",
    label: "MOVEMENT",
    instruction: "Move Kestrel up one tile to the marked pad at F4.",
  },
  mirror: {
    step: "02 / 05",
    label: "PERISCOPE",
    instruction: "Rotate mirror 1 to / using its TURN control or the 1 key.",
  },
  beam: {
    step: "03 / 05",
    label: "FOLLOW THE BEAM",
    instruction: "The beam bends north. Turn mirror 2 to / to guide it to the receiver.",
  },
  switch: {
    step: "04 / 05",
    label: "OPEN THE DOOR",
    instruction: "Move beside switch A at F2 and press E, or click the switch.",
  },
  exit: {
    step: "05 / 05",
    label: "REACH THE EXIT",
    instruction: "Door A is open at E4. Move through it to the marked exit at D4.",
  },
  complete: {
    step: "COMPLETE",
    label: "TRAINING COMPLETE",
    instruction: "You routed the beam, opened the door, and reached the exit. Continue to Signal 02.",
  },
};
const LEVEL_FIVE_OBJECTIVES = {
  puzzle: {
    step: "01 / 04",
    label: "RESTORE THE BEACON",
    instruction: "Route the filament through all four relays to the west receiver.",
  },
  switchA: {
    step: "02 / 04",
    label: "OPEN THE INNER GATE",
    instruction: "Reach switch A at F2 and open Door A at E4. Wait for the patrol to clear.",
  },
  switchB: {
    step: "03 / 04",
    label: "POWER THE ESCAPE",
    instruction: "Follow the conduit through Door A at E4 to switch B at D6; unlock Door B at B6.",
  },
  exit: {
    step: "04 / 04",
    label: "ESCAPE THE DEEP",
    instruction: "Pass Door B at B6, cross B5–B3, then route through C3–C1 to the exit at A1. Avoid the patrol.",
  },
  complete: {
    step: "COMPLETE",
    label: "EXPEDITION COMPLETE",
    instruction: "The beacon is home. Kestrel escaped, and the deep is quiet again.",
  },
};
const LEVEL_TWO_OBJECTIVES = {
  puzzle: {
    step: "01 / 04",
    label: "ROUTE THE RECEIVERS",
    instruction: "Guide the beam through relay E3, then C2, and into the south receiver.",
  },
  switchA: {
    step: "02 / 04",
    label: "OPEN THE TRANSFER GATE",
    instruction: "Reach switch A at F2 and press E to open Door A at E4.",
  },
  switchB: {
    step: "03 / 04",
    label: "POWER THE EXIT",
    instruction: "Cross Door A and reach switch B at D6 to open Door B at B6.",
  },
  exit: {
    step: "04 / 04",
    label: "REACH THE EXIT",
    instruction: "Follow the east corridor through Door B at B6 to the exit at A6.",
  },
  complete: {
    step: "COMPLETE",
    label: "SIGNAL 02 COMPLETE",
    instruction: "Both relays are lit, both gates are open, and the exit is reached. Continue to Signal 03.",
  },
};
const LEVEL_THREE_OBJECTIVES = {
  puzzle: {
    step: "01 / 03",
    label: "ROUTE WITHOUT DETECTION",
    instruction: "Light the north receiver. Avoid both patrols and all live floors; any contact restarts the signal.",
  },
  switch: {
    step: "02 / 03",
    label: "OPEN THE RETURN GATE",
    instruction: "Move left twice from G4 to G2; press E beside switch A at F2. Watch drone 2.",
  },
  exit: {
    step: "03 / 03",
    label: "ESCAPE UNDETECTED",
    instruction: "Use the east corridor to reach F4, then pass Door A at E4 and exit at D4 without contact.",
  },
  complete: {
    step: "COMPLETE",
    label: "SIGNAL 03 COMPLETE",
    instruction: "The receiver is lit and Kestrel reached the exit without detection. Continue to Signal 04.",
  },
};
const LEVEL_FOUR_OBJECTIVES = {
  puzzle: {
    step: "01 / 04",
    label: "CHARGE THE RECEIVERS",
    instruction: "Route the beam through R1, R2, and R3 to energize the reactor bus.",
  },
  switchA: {
    step: "02 / 04",
    label: "CONNECT SWITCH A",
    instruction: "Activate Switch A at F2 to route reactor power through Door A at E4.",
  },
  switchB: {
    step: "03 / 04",
    label: "LINK SWITCH B",
    instruction: "Follow the reactor conduit to Switch B at D6 and energize Door B at B6.",
  },
  exit: {
    step: "04 / 04",
    label: "VENT THE REACTOR",
    instruction: "Follow the powered exhaust route through Door B to the exit at A6. Avoid surge tiles.",
  },
  complete: {
    step: "COMPLETE",
    label: "REACTOR STABLE",
    instruction: "All receivers are charged, both switches are linked, and the reactor exit is reached. Continue to Signal 05.",
  },
};

const missions = [
  {
    title: "LEVEL 01 — TRAINING LAB",
    depth: "TRAINING DECK",
    receiverTitle: "Training receiver",
    description: "Route the beam to the receiver, then open the marked exit.",
    source: { x: 0, y: 3, direction: "right" },
    target: { edge: "right", x: 6, y: 1 },
    mirrors: [
      { x: 2, y: 3, orientation: "\\", solution: "/" },
      { x: 2, y: 1, orientation: "\\", solution: "/" },
    ],
  },
  {
    title: "A CURRENT BELOW",
    depth: "680 M",
    receiverTitle: "A voice beneath the current.",
    description: "Thread five mirrors through relay E3, relay C2, and the south receiver. Switches A and B open the route and exit.",
    source: { x: 0, y: 5, direction: "right" },
    target: { edge: "bottom", x: 1, y: 6 },
    relays: [
      { id: "R1", x: 2, y: 4 },
      { id: "R2", x: 1, y: 2 },
    ],
    obstacles: [{ x: 4, y: 3, label: "sealed pressure crate" }],
    mirrors: [
      { x: 2, y: 5, orientation: "\\", solution: "/" },
      { x: 2, y: 2, orientation: "/", solution: "\\" },
      { x: 0, y: 2, orientation: "\\", solution: "/" },
      { x: 0, y: 4, orientation: "/", solution: "\\" },
      { x: 1, y: 4, orientation: "/", solution: "\\" },
    ],
  },
  {
    title: "HOME, IN THE DARK",
    depth: "1,240 M",
    receiverTitle: "A light that knows your name.",
    description: "Two patrol drones and three electric floors guard the return route. Light the receiver, open Door A, and escape without contact.",
    source: { x: 0, y: 4, direction: "right" },
    target: { edge: "top", x: 0, y: 0 },
    hazards: [
      { x: 0, y: 5, type: "electric floor" },
      { x: 4, y: 4, type: "electric floor" },
    ],
    mirrors: [
      { x: 2, y: 4, orientation: "/", solution: "\\" },
      { x: 2, y: 6, orientation: "\\", solution: "/" },
      { x: 0, y: 6, orientation: "/", solution: "\\" },
      { x: 4, y: 3, orientation: "\\", solution: "/" },
      { x: 5, y: 5, orientation: "/", solution: "\\" },
    ],
  },
  {
    title: "THE SLEEPING REACTOR",
    depth: "2,040 M",
    receiverTitle: "Reactor power bus",
    description: "Charge three energy receivers, link switches A and B, and reach the exhaust exit through the powered reactor corridor.",
    source: { x: 0, y: 3, direction: "right" },
    target: { edge: "bottom", x: 1, y: 6 },
    relays: [
      { id: "reactor-r1", label: "R1", x: 2, y: 2 },
      { id: "reactor-r2", label: "R2", x: 4, y: 3 },
      { id: "reactor-r3", label: "R3", x: 2, y: 4 },
    ],
    hazards: [
      { x: 2, y: 5, type: "reactor surge" },
      { x: 0, y: 4, type: "reactor surge" },
    ],
    obstacles: [{ x: 3, y: 5, kind: "reactor-core" }],
    mirrors: [
      { x: 2, y: 3, orientation: "\\", solution: "/" },
      { x: 2, y: 1, orientation: "\\", solution: "/" },
      { x: 4, y: 1, orientation: "/", solution: "\\" },
      { x: 4, y: 4, orientation: "\\", solution: "/" },
      { x: 1, y: 4, orientation: "\\", solution: "/" },
    ],
  },
  {
    title: "THE LAST LIGHT",
    depth: "3,180 M",
    receiverTitle: "The homeward beacon",
    description: "Thread six periscopes through four relays, sequence both gates, and escape the deepest zone under a roaming security drone.",
    source: { x: 0, y: 3, direction: "right" },
    target: { edge: "left", x: 0, y: 1 },
    relays: [
      { id: "final-r1", label: "R1", x: 2, y: 2 },
      { id: "final-r2", label: "R2", x: 3, y: 1 },
      { id: "final-r3", label: "R3", x: 4, y: 3 },
      { id: "final-r4", label: "R4", x: 1, y: 2 },
    ],
    hazards: [
      { x: 0, y: 5, type: "electric floor" },
      { x: 2, y: 5, type: "reactor surge" },
      { x: 0, y: 4, type: "reactor surge" },
    ],
    obstacles: [
      { x: 3, y: 5, kind: "reactor-core" },
      { x: 6, y: 3, label: "sealed pressure crate" },
    ],
    mirrors: [
      { x: 2, y: 3, orientation: "\\", solution: "/" },
      { x: 2, y: 1, orientation: "\\", solution: "/" },
      { x: 4, y: 1, orientation: "/", solution: "\\" },
      { x: 4, y: 4, orientation: "\\", solution: "/" },
      { x: 1, y: 4, orientation: "/", solution: "\\" },
      { x: 1, y: 1, orientation: "/", solution: "\\" },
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
  victoryScreen: document.querySelector("#victory-screen"),
  victoryButton: document.querySelector("#victory-button"),
  pilotState: document.querySelector("#pilot-state"),
  pilotLocation: document.querySelector("#pilot-location"),
  missionCount: document.querySelector("#mission-count"),
  panelLabel: document.querySelector("#panel-label"),
  coordinates: document.querySelector("#coordinates"),
  receiverTitle: document.querySelector("#receiver-title"),
  receiverDescription: document.querySelector("#receiver-description"),
  receiverReadout: document.querySelector("#receiver-readout"),
  trainingObjective: document.querySelector("#training-objective"),
  trainingStep: document.querySelector("#training-step"),
  trainingInstruction: document.querySelector("#training-instruction"),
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
const MIRROR_ROTATE_SPEED = 14;
const MIRROR_FLASH_DURATION = 0.35;

let missionIndex = 0;
let mirrors = [];
let solved = false;
let started = false;
let currentTrace = null;
let animationTime = 0;
let previousFrameTime = 0;
let animationFrameId = null;
let hoveredMirrorIndex = -1;
let focusedMirrorIndex = -1;
let trainingStep = "move";
let levelTwoStep = "";
let levelThreeStep = "";
let levelFourStep = "";
let levelFiveStep = "";
let levelFiveDoorPassed = false;
const securityDrones = SECURITY_PATROL_ROUTES.map((route) => ({
  route,
  routeIndex: 0,
  moveElapsed: 0,
  x: route[0].x,
  y: route[0].y,
}));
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

function isTrainingMission() {
  return missionIndex === 0;
}

function isLevelTwoMission() {
  return missionIndex === 1;
}

function isLevelThreeMission() {
  return missionIndex === 2;
}

function isLevelFourMission() {
  return missionIndex === 3;
}

function isLevelFiveMission() {
  return missionIndex === 4;
}

function getActiveLabDoors() {
  return isTrainingMission() || isLevelThreeMission()
    ? LAB_DOORS.filter((door) => door.id === "A")
    : LAB_DOORS;
}

function getActiveLabSwitches() {
  return isTrainingMission() || isLevelThreeMission()
    ? LAB_SWITCHES.filter((labSwitch) => labSwitch.id === "A")
    : LAB_SWITCHES;
}

function getActiveLabHazards() {
  if (isTrainingMission()) return [];
  return isLevelThreeMission() || isLevelFourMission() || isLevelFiveMission()
    ? [...LAB_HAZARDS, ...getMission().hazards]
    : LAB_HAZARDS;
}

function getActiveSecurityDrones() {
  if (isTrainingMission() || isLevelFourMission()) return [];
  if (isLevelThreeMission()) return securityDrones;
  return securityDrones.slice(0, 1);
}

function getMissionObstacles() {
  return getMission().obstacles || [];
}

function isWalkable(x, y) {
  if (x < 0 || x >= BOARD_SIZE || y < 0 || y >= BOARD_SIZE) return false;
  const doorIsClosed = getActiveLabDoors().some(
    (door) => door.x === x && door.y === y && !door.open,
  );
  const missionObstacle = getMissionObstacles().some(
    (obstacle) => obstacle.x === x && obstacle.y === y,
  );
  return (
    LAB_LAYOUT[y][x] !== "W" &&
    !LAB_OBJECTS.has(`${x},${y}`) &&
    !missionObstacle &&
    !doorIsClosed
  );
}

function getLabDoor(doorId) {
  const door = LAB_DOORS.find((item) => item.id === doorId);
  if (!door) throw new Error(`No laboratory door is assigned to ${doorId}.`);
  return door;
}

function canPlayerMoveTo(targetX, targetY) {
  const moveX = targetX - player.x;
  const moveY = targetY - player.y;
  if (Math.abs(moveX) + Math.abs(moveY) !== 1) return false;
  if (
    isTrainingMission() &&
    targetX === TRAINING_EXIT.x &&
    targetY === TRAINING_EXIT.y &&
    trainingStep !== "exit"
  ) {
    return false;
  }
  if (
    (isLevelTwoMission() || isLevelFourMission()) &&
    targetX === LEVEL_TWO_EXIT.x &&
    targetY === LEVEL_TWO_EXIT.y
  ) {
    const exitDoor = getLabDoor("B");
    const currentStep = isLevelTwoMission() ? levelTwoStep : levelFourStep;
    if (
      currentStep !== "exit" ||
      player.x !== exitDoor.x ||
      player.y !== exitDoor.y
    ) {
      return false;
    }
  }
  if (
    isLevelFiveMission() &&
    targetX === LEVEL_FIVE_EXIT.x &&
    targetY === LEVEL_FIVE_EXIT.y &&
    (levelFiveStep !== "exit" || !levelFiveDoorPassed)
  ) {
    return false;
  }
  if (
    isLevelThreeMission() &&
    targetX === LEVEL_THREE_EXIT.x &&
    targetY === LEVEL_THREE_EXIT.y
  ) {
    const returnDoor = getLabDoor("A");
    if (
      levelThreeStep !== "exit" ||
      player.x !== returnDoor.x ||
      player.y !== returnDoor.y
    ) {
      return false;
    }
  }

  const startX = player.x + 0.5;
  const startY = player.y + 0.5;
  const endX = targetX + 0.5;
  const endY = targetY + 0.5;
  const left = Math.min(startX, endX) - PLAYER_COLLISION_HALF_SIZE;
  const right = Math.max(startX, endX) + PLAYER_COLLISION_HALF_SIZE;
  const top = Math.min(startY, endY) - PLAYER_COLLISION_HALF_SIZE;
  const bottom = Math.max(startY, endY) + PLAYER_COLLISION_HALF_SIZE;

  if (left < 0 || top < 0 || right > BOARD_SIZE || bottom > BOARD_SIZE) return false;

  for (let y = 0; y < BOARD_SIZE; y += 1) {
    for (let x = 0; x < BOARD_SIZE; x += 1) {
      if (!isWalkable(x, y)) {
        const overlapsObstacle = right > x && left < x + 1 && bottom > y && top < y + 1;
        if (overlapsObstacle) return false;
      }
    }
  }

  return true;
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

function getMirrorAngle(orientation) {
  return orientation === "/" ? -Math.PI / 4 : Math.PI / 4;
}

function getDirectionLabel(dx, dy) {
  if (dx > 0) return "EAST →";
  if (dx < 0) return "WEST ←";
  if (dy < 0) return "NORTH ↑";
  if (dy > 0) return "SOUTH ↓";
  return "";
}

function formatGridCell(x, y) {
  return `${String.fromCharCode(65 + y)}${x + 1}`;
}

function traceFilament() {
  const mission = getMission();
  const relays = mission.relays || [];
  const direction = getDirectionVector(mission.source.direction);
  let { x, y } = mission.source;
  let mirrorLoop = false;
  const visitedStates = new Set();
  const pathCells = new Set();
  const mirrorHits = new Map();
  const points = [{ x: 0, y: y + 0.5 }, { x: x + 0.5, y: y + 0.5 }];

  for (let step = 0; step < BOARD_SIZE * BOARD_SIZE * 4; step += 1) {
    const state = `${x},${y},${direction.dx},${direction.dy}`;

    if (visitedStates.has(state)) {
      mirrorLoop = true;
      break;
    }

    visitedStates.add(state);
    pathCells.add(`${x},${y}`);

    const mirrorIndex = mirrors.findIndex((item) => item.x === x && item.y === y);
    if (mirrorIndex !== -1) {
      const mirror = mirrors[mirrorIndex];
      const inDx = direction.dx;
      const inDy = direction.dy;
      if (mirror.orientation === "/") {
        [direction.dx, direction.dy] = [-direction.dy, -direction.dx];
      } else {
        [direction.dx, direction.dy] = [direction.dy, direction.dx];
      }
      if (!mirrorHits.has(mirrorIndex)) {
        mirrorHits.set(mirrorIndex, {
          inDx,
          inDy,
          outDx: direction.dx,
          outDy: direction.dy,
        });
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
      const reachesEdgeTarget =
        mission.target.edge === exitEdge &&
        x === mission.target.x &&
        y === mission.target.y;
      const reachedRelays = new Set(
        relays
          .filter((relay) => pathCells.has(`${relay.x},${relay.y}`))
          .map((relay) => relay.id),
      );
      const reachesTarget = reachesEdgeTarget && reachedRelays.size === relays.length;

      points.push(getExitPoint(x, y, direction));
      return {
        points,
        pathCells,
        mirrorHits,
        reachesEdgeTarget,
        reachedRelays,
        reachesTarget,
        mirrorLoop: false,
      };
    }

    x = nextX;
    y = nextY;
    points.push({ x: x + 0.5, y: y + 0.5 });
  }

  return {
    points,
    pathCells,
    mirrorHits,
    reachesEdgeTarget: false,
    reachedRelays: new Set(),
    reachesTarget: false,
    mirrorLoop,
  };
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
  cells.status.classList.toggle("is-danger", kind === "danger");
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

  if (isLevelFourMission() || isLevelFiveMission()) drawReactorCircuit(cellSize);
  getMissionObstacles().forEach((obstacle) => {
    if (obstacle.kind === "reactor-core") {
      drawReactorCore(obstacle, cellSize, animationTime);
    } else {
      drawWallEquipment(
        obstacle.x * cellSize,
        obstacle.y * cellSize,
        cellSize,
        obstacle.label,
      );
    }
  });
  getActiveLabDoors().forEach((door) => drawLabDoor(door, cellSize));
  getActiveLabSwitches().forEach((labSwitch) => drawLabSwitch(labSwitch, cellSize));
  getActiveLabHazards().forEach((hazard) => drawElectricHazard(hazard, cellSize, animationTime));
  if (isLevelThreeMission() || isLevelFiveMission()) {
    getActiveSecurityDrones().forEach((drone, index) => {
      drawSecurityPatrolRoute(drone.route, cellSize, index);
    });
  }
  if (isTrainingMission()) {
    drawMissionExit(
      TRAINING_EXIT,
      cellSize,
      trainingStep === "exit" || trainingStep === "complete",
    );
    if (trainingStep === "move") {
      drawTrainingMarker(TRAINING_MOVE_TARGET, "MOVE", cellSize, animationTime);
    } else if (trainingStep === "switch") {
      drawTrainingMarker(LAB_SWITCHES[0], "USE", cellSize, animationTime);
    } else if (trainingStep === "exit") {
      drawTrainingMarker(TRAINING_EXIT, "GO", cellSize, animationTime);
    }
  } else if (isLevelTwoMission()) {
    drawMissionExit(
      LEVEL_TWO_EXIT,
      cellSize,
      levelTwoStep === "exit" || levelTwoStep === "complete",
    );
    if (levelTwoStep === "switchA") {
      drawTrainingMarker(LAB_SWITCHES[0], "A", cellSize, animationTime);
    } else if (levelTwoStep === "switchB") {
      drawTrainingMarker(LAB_SWITCHES[1], "B", cellSize, animationTime);
    } else if (levelTwoStep === "exit") {
      drawTrainingMarker(LEVEL_TWO_EXIT, "GO", cellSize, animationTime);
    }
  } else if (isLevelThreeMission()) {
    drawMissionExit(
      LEVEL_THREE_EXIT,
      cellSize,
      levelThreeStep === "exit" || levelThreeStep === "complete",
    );
    if (levelThreeStep === "switch") {
      drawTrainingMarker(LAB_SWITCHES[0], "A", cellSize, animationTime);
    } else if (levelThreeStep === "exit") {
      drawTrainingMarker(LEVEL_THREE_EXIT, "GO", cellSize, animationTime);
    }
  } else if (isLevelFourMission()) {
    drawMissionExit(
      LEVEL_FOUR_EXIT,
      cellSize,
      levelFourStep === "exit" || levelFourStep === "complete",
    );
    if (levelFourStep === "switchA") {
      drawTrainingMarker(LAB_SWITCHES[0], "A", cellSize, animationTime);
    } else if (levelFourStep === "switchB") {
      drawTrainingMarker(LAB_SWITCHES[1], "B", cellSize, animationTime);
    } else if (levelFourStep === "exit") {
      drawTrainingMarker(LEVEL_FOUR_EXIT, "GO", cellSize, animationTime);
    }
  } else if (isLevelFiveMission()) {
    drawMissionExit(
      LEVEL_FIVE_EXIT,
      cellSize,
      levelFiveDoorPassed || levelFiveStep === "complete",
    );
    if (levelFiveStep === "switchA") {
      drawTrainingMarker(LAB_SWITCHES[0], "A", cellSize, animationTime);
    } else if (levelFiveStep === "switchB") {
      drawTrainingMarker(LAB_SWITCHES[1], "B", cellSize, animationTime);
    } else if (levelFiveStep === "exit") {
      drawTrainingMarker(
        levelFiveDoorPassed ? LEVEL_FIVE_EXIT : LAB_DOORS[1],
        levelFiveDoorPassed ? "GO" : "B",
        cellSize,
        animationTime,
      );
    }
  }
}

function drawReactorCircuit(cellSize) {
  const path = [
    { x: 1, y: 5 },
    { x: 1, y: 4 },
    { x: 2, y: 4 },
    { x: 3, y: 4 },
    { x: 3, y: 3 },
    { x: 4, y: 3 },
    { x: 5, y: 3 },
  ];
  const color = getLabDoor("B").open
    ? "rgba(112, 255, 217, 0.6)"
    : getLabDoor("A").open
      ? "rgba(196, 139, 255, 0.58)"
      : "rgba(196, 139, 255, 0.2)";

  context.save();
  context.beginPath();
  path.forEach((point, index) => {
    const centerX = (point.x + 0.5) * cellSize;
    const centerY = (point.y + 0.5) * cellSize;
    if (index === 0) context.moveTo(centerX, centerY);
    else context.lineTo(centerX, centerY);
  });
  context.strokeStyle = color;
  context.lineWidth = Math.max(2, cellSize * 0.045);
  context.setLineDash([cellSize * 0.1, cellSize * 0.07]);
  context.lineCap = "round";
  context.lineJoin = "round";
  context.stroke();
  context.restore();
}

function drawReactorCore(obstacle, cellSize, time) {
  const centerX = (obstacle.x + 0.5) * cellSize;
  const centerY = (obstacle.y + 0.5) * cellSize;
  const pulse = 0.8 + (Math.sin(time * 3) + 1) * 0.1;

  context.save();
  context.beginPath();
  context.arc(centerX, centerY, cellSize * 0.35, 0, Math.PI * 2);
  context.strokeStyle = `rgba(207, 139, 255, ${pulse})`;
  context.lineWidth = Math.max(2, cellSize * 0.045);
  context.setLineDash([cellSize * 0.11, cellSize * 0.07]);
  context.lineDashOffset = -time * cellSize * 0.08;
  context.shadowColor = "#c786ff";
  context.shadowBlur = cellSize * 0.14;
  context.stroke();
  context.setLineDash([]);

  const core = context.createRadialGradient(
    centerX - cellSize * 0.06,
    centerY - cellSize * 0.06,
    cellSize * 0.015,
    centerX,
    centerY,
    cellSize * 0.24,
  );
  core.addColorStop(0, "#f7e6ff");
  core.addColorStop(0.35, "#cd83ff");
  core.addColorStop(1, "#552d79");
  context.beginPath();
  context.arc(centerX, centerY, cellSize * 0.23, 0, Math.PI * 2);
  context.fillStyle = core;
  context.fill();
  context.strokeStyle = "rgba(248, 223, 255, 0.78)";
  context.lineWidth = Math.max(1, cellSize * 0.02);
  context.stroke();
  context.font = `600 ${Math.max(7, cellSize * 0.12)}px "DM Mono", monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#f4dcff";
  context.fillText("CORE", centerX, centerY + cellSize * 0.34);
  context.restore();
}

function drawSecurityPatrolRoute(route, cellSize, index) {
  context.save();
  context.beginPath();
  route.forEach((point, pointIndex) => {
    const centerX = (point.x + 0.5) * cellSize;
    const centerY = (point.y + 0.5) * cellSize;
    if (pointIndex === 0) context.moveTo(centerX, centerY);
    else context.lineTo(centerX, centerY);
  });
  context.closePath();
  context.strokeStyle =
    index === 0 ? "rgba(255, 79, 103, 0.32)" : "rgba(255, 153, 100, 0.3)";
  context.lineWidth = Math.max(1, cellSize * 0.022);
  context.setLineDash([cellSize * 0.1, cellSize * 0.08]);
  context.stroke();
  context.restore();
}

function drawTrainingMarker(target, label, cellSize, time) {
  const centerX = (target.x + 0.5) * cellSize;
  const centerY = (target.y + 0.5) * cellSize;
  const pulse = 0.76 + (Math.sin(time * 4) + 1) * 0.1;

  context.save();
  context.beginPath();
  context.arc(centerX, centerY, cellSize * 0.38, 0, Math.PI * 2);
  context.strokeStyle = `rgba(122, 255, 232, ${pulse})`;
  context.lineWidth = Math.max(1.5, cellSize * 0.035);
  context.setLineDash([cellSize * 0.08, cellSize * 0.06]);
  context.shadowColor = "#62ffe1";
  context.shadowBlur = cellSize * 0.12;
  context.stroke();
  context.setLineDash([]);
  context.font = `600 ${Math.max(7, cellSize * 0.12)}px "DM Mono", monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = "#cafff6";
  context.fillText(label, centerX, centerY - cellSize * 0.24);
  context.restore();
}

function drawMissionExit(exit, cellSize, unlocked) {
  const left = exit.x * cellSize;
  const top = exit.y * cellSize;
  const inset = cellSize * 0.12;

  context.save();
  context.fillStyle = unlocked ? "rgba(60, 223, 177, 0.16)" : "rgba(241, 189, 105, 0.1)";
  context.fillRect(left + inset, top + inset, cellSize - inset * 2, cellSize - inset * 2);
  context.strokeStyle = unlocked ? "#75ffe0" : "rgba(241, 189, 105, 0.66)";
  context.lineWidth = Math.max(1.5, cellSize * 0.035);
  context.shadowColor = unlocked ? "#62ffe1" : "#f1bd69";
  context.shadowBlur = unlocked ? cellSize * 0.18 : 0;
  context.strokeRect(left + inset, top + inset, cellSize - inset * 2, cellSize - inset * 2);
  context.font = `600 ${Math.max(7, cellSize * 0.13)}px "DM Mono", monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = unlocked ? "#bafff2" : "#f4d9a8";
  context.fillText("EXIT", left + cellSize / 2, top + cellSize * 0.34);

  context.beginPath();
  context.moveTo(left + cellSize * 0.28, top + cellSize * 0.62);
  context.lineTo(left + cellSize * 0.68, top + cellSize * 0.62);
  context.moveTo(left + cellSize * 0.56, top + cellSize * 0.49);
  context.lineTo(left + cellSize * 0.69, top + cellSize * 0.62);
  context.lineTo(left + cellSize * 0.56, top + cellSize * 0.75);
  context.strokeStyle = context.fillStyle;
  context.lineWidth = Math.max(1.5, cellSize * 0.04);
  context.lineCap = "round";
  context.lineJoin = "round";
  context.stroke();
  context.restore();
}

function drawElectricHazard(hazard, cellSize, time) {
  const centerX = (hazard.x + 0.5) * cellSize;
  const centerY = (hazard.y + 0.5) * cellSize;
  const pulse = 0.68 + (Math.sin(time * 7) + 1) * 0.12;
  const reactorSurge = hazard.type === "reactor surge";
  const hazardColor = reactorSurge ? "#cd83ff" : "#ff5268";
  const hazardFill = reactorSurge
    ? `rgba(173, 92, 230, ${0.12 * pulse})`
    : `rgba(255, 79, 103, ${0.1 * pulse})`;

  context.save();
  context.fillStyle = hazardFill;
  context.fillRect(hazard.x * cellSize, hazard.y * cellSize, cellSize, cellSize);
  context.strokeStyle = reactorSurge
    ? `rgba(211, 160, 255, ${pulse})`
    : `rgba(255, 111, 126, ${pulse})`;
  context.lineWidth = Math.max(1.5, cellSize * 0.035);
  context.setLineDash([cellSize * 0.07, cellSize * 0.06]);
  context.strokeRect(
    hazard.x * cellSize + cellSize * 0.08,
    hazard.y * cellSize + cellSize * 0.08,
    cellSize * 0.84,
    cellSize * 0.84,
  );
  context.setLineDash([]);

  context.beginPath();
  context.moveTo(centerX + cellSize * 0.09, centerY - cellSize * 0.25);
  context.lineTo(centerX - cellSize * 0.08, centerY + cellSize * 0.02);
  context.lineTo(centerX + cellSize * 0.06, centerY + cellSize * 0.02);
  context.lineTo(centerX - cellSize * 0.08, centerY + cellSize * 0.25);
  context.strokeStyle = reactorSurge ? "#f3ddff" : "#ffd7dc";
  context.lineWidth = Math.max(2, cellSize * 0.055);
  context.lineCap = "round";
  context.lineJoin = "round";
  context.shadowColor = hazardColor;
  context.shadowBlur = cellSize * 0.16;
  context.stroke();
  context.restore();
}

function drawSecurityDrone(drone, cellSize, time, index) {
  const centerX = (drone.x + 0.5) * cellSize;
  const centerY = (drone.y + 0.5) * cellSize;
  const pulse = 0.82 + (Math.sin(time * 5) + 1) * 0.09;
  const radius = Math.min(cellSize * 0.22, 10);

  context.save();
  context.beginPath();
  context.arc(centerX, centerY, radius * 1.7, 0, Math.PI * 2);
  context.fillStyle = `rgba(255, 67, 88, ${0.12 * pulse})`;
  context.shadowColor = "#ff4358";
  context.shadowBlur = radius * 2;
  context.fill();

  context.beginPath();
  context.arc(centerX, centerY, radius, 0, Math.PI * 2);
  context.fillStyle = "#542634";
  context.fill();
  context.strokeStyle = "#ff7180";
  context.lineWidth = 1.5;
  context.stroke();

  context.beginPath();
  context.arc(centerX, centerY, radius * 0.38, 0, Math.PI * 2);
  context.fillStyle = "#fff0eb";
  context.shadowColor = "#ff6475";
  context.shadowBlur = radius;
  context.fill();
  if (isLevelThreeMission() || isLevelFiveMission()) {
    context.font = `600 ${Math.max(6, cellSize * 0.1)}px "DM Mono", monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillStyle = "#fff0eb";
    context.fillText(String(index + 1), centerX + radius * 1.25, centerY - radius * 1.25);
  }
  context.restore();
}

function drawLabDoor(door, cellSize) {
  const left = door.x * cellSize;
  const top = door.y * cellSize;
  const inset = cellSize * 0.08;

  context.save();
  if (door.open) {
    context.strokeStyle = "rgba(98, 255, 225, 0.78)";
    context.lineWidth = Math.max(1.5, cellSize * 0.045);
    context.strokeRect(left + inset, top + inset, cellSize - inset * 2, cellSize - inset * 2);
    context.fillStyle = "rgba(98, 255, 225, 0.24)";
    context.shadowColor = "#62ffe1";
    context.shadowBlur = 8;
    context.fillRect(left + inset, top + cellSize * 0.82, cellSize - inset * 2, cellSize * 0.06);
    context.shadowBlur = 0;
    context.fillStyle = "#aafff4";
  } else {
    const panel = context.createLinearGradient(left, top, left + cellSize, top);
    panel.addColorStop(0, "#243d4d");
    panel.addColorStop(0.5, "#536b74");
    panel.addColorStop(1, "#1b3444");
    drawRoundedRectangle(
      left + inset,
      top + inset,
      cellSize - inset * 2,
      cellSize - inset * 2,
      cellSize * 0.06,
    );
    context.fillStyle = panel;
    context.fill();
    context.strokeStyle = "rgba(255, 195, 106, 0.82)";
    context.lineWidth = Math.max(1, cellSize * 0.03);
    context.stroke();
    context.fillStyle = "rgba(12, 29, 40, 0.52)";
    context.fillRect(left + cellSize * 0.2, top + cellSize * 0.35, cellSize * 0.6, cellSize * 0.06);
    context.fillRect(left + cellSize * 0.2, top + cellSize * 0.57, cellSize * 0.6, cellSize * 0.06);
    context.fillStyle = "#ffd07e";
  }

  context.font = `600 ${Math.max(7, cellSize * 0.18)}px "DM Mono", monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(door.open ? `OPEN ${door.id}` : `LOCK ${door.id}`, left + cellSize / 2, top + cellSize * 0.22);
  context.restore();
}

function drawLabSwitch(labSwitch, cellSize) {
  const door = getLabDoor(labSwitch.doorId);
  const left = labSwitch.x * cellSize;
  const top = labSwitch.y * cellSize;
  const inset = cellSize * 0.18;
  const active = door.open;

  context.save();
  drawRoundedRectangle(
    left + inset,
    top + inset,
    cellSize - inset * 2,
    cellSize - inset * 2,
    cellSize * 0.1,
  );
  context.fillStyle = active ? "#123e3d" : "#27313a";
  context.fill();
  context.strokeStyle = active ? "rgba(98, 255, 225, 0.9)" : "rgba(255, 195, 106, 0.76)";
  context.lineWidth = Math.max(1.2, cellSize * 0.04);
  context.stroke();

  const trackY = top + cellSize * 0.58;
  context.fillStyle = active ? "rgba(98, 255, 225, 0.35)" : "rgba(255, 195, 106, 0.25)";
  drawRoundedRectangle(left + cellSize * 0.3, trackY - cellSize * 0.07, cellSize * 0.4, cellSize * 0.14, cellSize * 0.07);
  context.fill();

  const knobX = left + cellSize * (active ? 0.64 : 0.36);
  context.beginPath();
  context.arc(knobX, trackY, Math.max(2, cellSize * 0.09), 0, Math.PI * 2);
  context.fillStyle = active ? "#aafff4" : "#ffd07e";
  context.shadowColor = context.fillStyle;
  context.shadowBlur = active ? 9 : 5;
  context.fill();
  context.shadowBlur = 0;

  context.font = `600 ${Math.max(7, cellSize * 0.15)}px "DM Mono", monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = active ? "#b8fff5" : "#ffe0a8";
  context.fillText(`SW ${labSwitch.id}`, left + cellSize / 2, top + cellSize * 0.33);
  context.restore();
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

function drawSourceEmitter(cellSize, time) {
  const mission = getMission();
  const centerY = (mission.source.y + 0.5) * cellSize;
  const pulse = 0.75 + (Math.sin(time * 3.6) + 1) * 0.125;

  context.save();
  context.translate(0, centerY);

  // Periscope inlet flange
  context.fillStyle = "#163d4f";
  context.strokeStyle = "rgba(125, 249, 236, 0.8)";
  context.lineWidth = 1.2;
  drawRoundedRectangle(-2, -cellSize * 0.22, cellSize * 0.14, cellSize * 0.44, 3);
  context.fill();
  context.stroke();

  // Glowing emitter lens pointing into the board
  context.beginPath();
  context.moveTo(cellSize * 0.11, -cellSize * 0.12);
  context.lineTo(cellSize * 0.22, 0);
  context.lineTo(cellSize * 0.11, cellSize * 0.12);
  context.closePath();
  context.fillStyle = `rgba(158, 255, 245, ${pulse})`;
  context.shadowColor = "#62ffe1";
  context.shadowBlur = 10;
  context.fill();
  context.restore();
}

function drawReceiverSocket(cellSize, time, reachesTarget) {
  const mission = getMission();
  const target = mission.target;
  const pulse = 0.65 + (Math.sin(time * 4) + 1) * 0.175;
  let px = (target.x + 0.5) * cellSize;
  let py = (target.y + 0.5) * cellSize;
  let rotation = 0;

  if (target.edge === "right") {
    px = BOARD_SIZE * cellSize;
    rotation = 0;
  } else if (target.edge === "left") {
    px = 0;
    rotation = Math.PI;
  } else if (target.edge === "top") {
    py = 0;
    rotation = -Math.PI / 2;
  } else {
    py = BOARD_SIZE * cellSize;
    rotation = Math.PI / 2;
  }

  context.save();
  context.translate(px, py);
  context.rotate(rotation);

  const glowColor = reachesTarget ? "#62ffe1" : "#f2c978";
  context.fillStyle = reachesTarget ? "#1a4d4c" : "#3a3020";
  context.strokeStyle = glowColor;
  context.lineWidth = 1.4;
  drawRoundedRectangle(-cellSize * 0.1, -cellSize * 0.22, cellSize * 0.12, cellSize * 0.44, 3);
  context.fill();
  context.stroke();

  // Inward-pointing target chevron
  context.beginPath();
  context.moveTo(-cellSize * 0.22, -cellSize * 0.09);
  context.lineTo(-cellSize * 0.12, 0);
  context.lineTo(-cellSize * 0.22, cellSize * 0.09);
  context.strokeStyle = glowColor;
  context.lineWidth = 1.8;
  context.lineCap = "round";
  context.lineJoin = "round";
  context.globalAlpha = reachesTarget ? 1 : pulse;
  context.shadowColor = glowColor;
  context.shadowBlur = reachesTarget ? 12 : 6;
  context.stroke();
  context.restore();
}

function drawReceiverRelays(cellSize, time, trace) {
  const relays = getMission().relays || [];
  relays.forEach((relay, index) => {
    const centerX = (relay.x + 0.5) * cellSize;
    const centerY = (relay.y + 0.5) * cellSize;
    const reached = trace.reachedRelays.has(relay.id);
    const pulse = 0.76 + (Math.sin(time * 4 + index) + 1) * 0.1;
    const color = reached
      ? isLevelFiveMission()
        ? "#ffe3a6"
        : isLevelFourMission()
          ? "#e8bdff"
          : "#62ffe1"
      : isLevelFiveMission()
        ? "#d59a4d"
        : isLevelFourMission()
          ? "#c17be8"
          : "#f2c978";

    context.save();
    context.beginPath();
    context.arc(centerX, centerY, cellSize * 0.31, 0, Math.PI * 2);
    context.strokeStyle = color;
    context.lineWidth = Math.max(1.5, cellSize * 0.035);
    context.globalAlpha = reached ? 1 : pulse;
    context.shadowColor = color;
    context.shadowBlur = reached ? 10 : 5;
    context.stroke();

    context.beginPath();
    context.arc(centerX, centerY, cellSize * 0.075, 0, Math.PI * 2);
    context.fillStyle = color;
    context.globalAlpha = reached ? 1 : 0.7;
    context.fill();
    context.font = `600 ${Math.max(7, cellSize * 0.13)}px "DM Mono", monospace`;
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(relay.label || String(index + 1), centerX, centerY + cellSize * 0.19);
    context.restore();
  });
}

function drawBeamArrows(points, cellSize) {
  context.save();
  context.strokeStyle = "rgba(218, 255, 252, 0.85)";
  context.lineWidth = 1.5;
  context.lineCap = "round";
  context.lineJoin = "round";

  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1];
    const end = points[index];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    if (length < 0.75) continue;

    const angle = Math.atan2(dy, dx);
    const arrowCount = Math.max(1, Math.floor(length / 1.8));
    for (let step = 1; step <= arrowCount; step += 1) {
      const t = step / (arrowCount + 1);
      const ax = (start.x + dx * t) * cellSize;
      const ay = (start.y + dy * t) * cellSize;
      const size = Math.max(3.5, cellSize * 0.068);

      context.save();
      context.translate(ax, ay);
      context.rotate(angle);
      context.beginPath();
      context.moveTo(-size * 0.65, -size * 0.8);
      context.lineTo(size * 0.65, 0);
      context.lineTo(-size * 0.65, size * 0.8);
      context.stroke();
      context.restore();
    }
  }
  context.restore();
}

function drawPeriscopeMirror(mirror, index, cellSize, time, hit) {
  const centerX = (mirror.x + 0.5) * cellSize;
  const centerY = (mirror.y + 0.5) * cellSize;
  const outerRadius = Math.min(28, cellSize * 0.36);
  const isLit = Boolean(hit);
  const isTrainingFocus =
    isTrainingMission() &&
    ((trainingStep === "mirror" && index === 0) || (trainingStep === "beam" && index === 1));
  const isActive =
    started &&
    !solved &&
    (index === hoveredMirrorIndex || index === focusedMirrorIndex || isTrainingFocus);
  const bladeAngle = typeof mirror.angle === "number" ? mirror.angle : getMirrorAngle(mirror.orientation);
  const flash = mirror.turnFlash > 0 ? mirror.turnFlash / MIRROR_FLASH_DURATION : 0;

  context.save();
  context.translate(centerX, centerY);

  // Subtle selection / hover rotation ring
  if (isActive) {
    const hoverPulse = 0.72 + (Math.sin(time * 5.2) + 1) * 0.14;
    context.save();
    context.beginPath();
    context.setLineDash([4, 4]);
    context.lineDashOffset = -time * 10;
    context.arc(0, 0, outerRadius + 5.5, 0, Math.PI * 2);
    context.strokeStyle = `rgba(116, 255, 239, ${hoverPulse})`;
    context.lineWidth = 1.4;
    context.stroke();
    context.restore();
  }

  // Click/turn ripple feedback
  if (flash > 0) {
    context.beginPath();
    context.arc(0, 0, outerRadius + (1 - flash) * 10, 0, Math.PI * 2);
    context.strokeStyle = `rgba(158, 255, 245, ${flash * 0.75})`;
    context.lineWidth = 1.6;
    context.stroke();
  }

  // Circular periscope turntable base
  const housing = context.createRadialGradient(-outerRadius * 0.2, -outerRadius * 0.2, 2, 0, 0, outerRadius);
  if (isLit) {
    housing.addColorStop(0, "#245452");
    housing.addColorStop(1, "#0f2a2d");
  } else {
    housing.addColorStop(0, "#1c3c4c");
    housing.addColorStop(1, "#0b1f2c");
  }
  context.beginPath();
  context.arc(0, 0, outerRadius, 0, Math.PI * 2);
  context.fillStyle = housing;
  context.fill();
  context.strokeStyle = isActive
    ? "#a8fff5"
    : isLit
      ? "rgba(128, 255, 242, 0.92)"
      : "rgba(129, 211, 232, 0.62)";
  context.lineWidth = isActive ? 1.8 : 1.25;
  context.stroke();

  // Compass tick marks around the turntable rim (N, E, S, W + diagonals)
  for (let tick = 0; tick < 8; tick += 1) {
    const tickAngle = tick * (Math.PI / 4);
    const isCardinal = tick % 2 === 0;
    const inner = outerRadius - (isCardinal ? 4.5 : 3);
    const outer = outerRadius - 0.8;
    context.beginPath();
    context.moveTo(Math.cos(tickAngle) * inner, Math.sin(tickAngle) * inner);
    context.lineTo(Math.cos(tickAngle) * outer, Math.sin(tickAngle) * outer);
    context.strokeStyle = isCardinal ? "rgba(173, 238, 247, 0.5)" : "rgba(130, 198, 219, 0.26)";
    context.lineWidth = isCardinal ? 1.15 : 0.9;
    context.stroke();
  }

  // Outgoing direction chevron right on the turntable rim when lit
  if (hit) {
    const outAngle = Math.atan2(hit.outDy, hit.outDx);
    context.save();
    context.rotate(outAngle);
    context.beginPath();
    context.arc(0, 0, outerRadius + 0.5, -0.45, 0.45);
    context.strokeStyle = "#8afff2";
    context.lineWidth = 2.6;
    context.shadowColor = "#62ffe1";
    context.shadowBlur = 10;
    context.stroke();

    const tip = outerRadius + 6.5;
    context.beginPath();
    context.moveTo(tip - 5, -4);
    context.lineTo(tip, 0);
    context.lineTo(tip - 5, 4);
    context.fillStyle = "#e6ffff";
    context.fill();
    context.restore();
  }

  // Rotatable mirror blade assembly
  context.save();
  context.rotate(bladeAngle);

  const bladeHalf = outerRadius * 0.66;

  // Metallic mounting plate behind mirror glass
  context.beginPath();
  context.moveTo(-bladeHalf, 2.2);
  context.lineTo(bladeHalf, 2.2);
  context.strokeStyle = "rgba(63, 114, 134, 0.8)";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.stroke();

  // Bright reflective glass edge
  context.beginPath();
  context.moveTo(-bladeHalf, 0);
  context.lineTo(bladeHalf, 0);
  context.strokeStyle = isLit ? "#e4ffff" : "#c0fff9";
  context.lineWidth = 3;
  context.lineCap = "round";
  context.shadowColor = isLit ? "#62ffe1" : "rgba(83, 255, 239, 0.55)";
  context.shadowBlur = isLit ? 12 : 5;
  context.stroke();
  context.shadowBlur = 0;

  // Subtle mirror orientation pegs at each tip
  [-bladeHalf, bladeHalf].forEach((tipX) => {
    context.beginPath();
    context.arc(tipX, 0, 2.2, 0, Math.PI * 2);
    context.fillStyle = isLit ? "#62ffe1" : "#8dd7e8";
    context.fill();
  });

  // Center pivot pin
  context.beginPath();
  context.arc(0, 0, 3.1, 0, Math.PI * 2);
  context.fillStyle = "#0a1e2b";
  context.fill();
  context.strokeStyle = isLit ? "#9efff5" : "rgba(165, 229, 240, 0.85)";
  context.lineWidth = 1.2;
  context.stroke();

  context.restore();

  // Compact numbered badge in top-left corner of cell so players match board <-> panel
  const badgeX = -cellSize * 0.34;
  const badgeY = -cellSize * 0.34;
  context.font = `500 ${Math.max(8, Math.round(cellSize * 0.135))}px "DM Mono", monospace`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = isLit ? "#9ef6f0" : isActive ? "#e9f5ff" : "rgba(145, 168, 186, 0.85)";
  context.fillText(String(index + 1), badgeX, badgeY);

  // Subtle "turn" cue in bottom-right corner when hovering or focused
  if (isActive) {
    const cueX = cellSize * 0.34;
    const cueY = cellSize * 0.33;
    context.font = `600 ${Math.max(9, Math.round(cellSize * 0.16))}px "DM Sans", sans-serif`;
    context.fillStyle = "#9ef6f0";
    context.fillText("↻", cueX, cueY);
  }

  context.restore();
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
  drawSourceEmitter(cellSize, time);
  drawReceiverSocket(cellSize, time, trace.reachesTarget);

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

  drawBeamArrows(trace.points, cellSize);

  const endpoint = trace.points[trace.points.length - 1];
  context.beginPath();
  context.arc(endpoint.x * cellSize, endpoint.y * cellSize, 2.5 + pulse * 1.2, 0, Math.PI * 2);
  context.fillStyle = "#e2ffff";
  context.shadowColor = "rgba(71, 245, 255, 0.95)";
  context.shadowBlur = 12;
  context.fill();
  context.shadowBlur = 0;

  drawReceiverRelays(cellSize, time, trace);

  mirrors.forEach((mirror, index) => {
    const hit = trace.mirrorHits ? trace.mirrorHits.get(index) : null;
    drawPeriscopeMirror(mirror, index, cellSize, time, hit);
  });

  getActiveSecurityDrones().forEach((drone, index) => {
    drawSecurityDrone(drone, cellSize, time, index);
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

  const travelDistance = (time * 1.35) % totalLength;
  for (let pulseIndex = 0; pulseIndex < 3; pulseIndex += 1) {
    let distance =
      (travelDistance - pulseIndex * 0.48 + totalLength) % totalLength;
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

    context.save();
    context.globalAlpha = 1 - pulseIndex * 0.18;
    context.beginPath();
    context.arc(
      signalX * cellSize,
      signalY * cellSize,
      Math.max(2, cellSize * (pulseIndex === 0 ? 0.075 : 0.052)),
      0,
      Math.PI * 2,
    );
    context.fillStyle = pulseIndex === 0 ? "#f4ffff" : "#62ffe1";
    context.shadowColor = "#62ffe1";
    context.shadowBlur = Math.max(8, cellSize * 0.35);
    context.fill();
    context.restore();
  }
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
  if (!isTrainingMission()) updateSecurityDrones(deltaTime);

  mirrors.forEach((mirror) => {
    const targetAngle = getMirrorAngle(mirror.orientation);
    const angleDiff = targetAngle - mirror.angle;
    if (Math.abs(angleDiff) < 0.002) {
      mirror.angle = targetAngle;
    } else {
      mirror.angle += angleDiff * Math.min(1, deltaTime * MIRROR_ROTATE_SPEED);
    }
    if (mirror.turnFlash > 0) {
      mirror.turnFlash = Math.max(0, mirror.turnFlash - deltaTime);
    }
  });

  if (!player.moving) {
    resolveThreatContact();
    return;
  }

  player.moveElapsed = Math.min(player.moveElapsed + deltaTime, PLAYER_MOVE_DURATION);
  const progress = player.moveElapsed / PLAYER_MOVE_DURATION;
  const easedProgress = progress * progress * (3 - 2 * progress);
  player.x = player.startX + (player.targetX - player.startX) * easedProgress;
  player.y = player.startY + (player.targetY - player.startY) * easedProgress;

  if (resolveThreatContact()) return;

  if (progress === 1) {
    player.x = player.targetX;
    player.y = player.targetY;
    player.moving = false;
    player.tilt = 0;
    updateMissionProgress();
    if (!startNextPlayerMove()) updatePlayerReadout();
  }
}

function updateSecurityDrones(deltaTime) {
  getActiveSecurityDrones().forEach((drone) => {
    drone.moveElapsed += deltaTime;
    while (drone.moveElapsed >= SECURITY_PATROL_STEP_DURATION) {
      drone.moveElapsed -= SECURITY_PATROL_STEP_DURATION;
      drone.routeIndex = (drone.routeIndex + 1) % drone.route.length;
    }

    const start = drone.route[drone.routeIndex];
    const end = drone.route[(drone.routeIndex + 1) % drone.route.length];
    const progress = drone.moveElapsed / SECURITY_PATROL_STEP_DURATION;
    drone.x = start.x + (end.x - start.x) * progress;
    drone.y = start.y + (end.y - start.y) * progress;
  });
}

function resolveThreatContact() {
  if (isTrainingMission()) return false;

  const playerCenterX = player.x + 0.5;
  const playerCenterY = player.y + 0.5;
  const hitHazard = getActiveLabHazards().find((hazard) => {
    const overlapsX =
      playerCenterX + PLAYER_COLLISION_HALF_SIZE > hazard.x &&
      playerCenterX - PLAYER_COLLISION_HALF_SIZE < hazard.x + 1;
    const overlapsY =
      playerCenterY + PLAYER_COLLISION_HALF_SIZE > hazard.y &&
      playerCenterY - PLAYER_COLLISION_HALF_SIZE < hazard.y + 1;
    return overlapsX && overlapsY;
  });

  if (hitHazard) {
    const hazardName = hitHazard.type === "reactor surge" ? "Reactor surge" : "Electric floor";
    restartAfterContact(`${hazardName} contacted. Signal restarted.`);
    return true;
  }

  const hitDrone = getActiveSecurityDrones().find(
    (drone) =>
      Math.abs(playerCenterX - (drone.x + 0.5)) <
        PLAYER_COLLISION_HALF_SIZE + SECURITY_DRONE_RADIUS &&
      Math.abs(playerCenterY - (drone.y + 0.5)) <
        PLAYER_COLLISION_HALF_SIZE + SECURITY_DRONE_RADIUS,
  );
  if (hitDrone) {
    const droneNumber = String(securityDrones.indexOf(hitDrone) + 1).padStart(2, "0");
    restartAfterContact(`Security drone ${droneNumber} detected Kestrel. Signal restarted.`);
    return true;
  }

  return false;
}

function updateMissionProgress() {
  let objective;
  let previousStep;

  if (isTrainingMission()) {
    previousStep = trainingStep;
    if (
      trainingStep === "move" &&
      player.x === TRAINING_MOVE_TARGET.x &&
      player.y === TRAINING_MOVE_TARGET.y
    ) {
      trainingStep = "mirror";
    } else if (trainingStep === "mirror" && mirrors[0].orientation === "/") {
      trainingStep = "beam";
    } else if (trainingStep === "beam" && currentTrace.reachesTarget) {
      trainingStep = "switch";
    } else if (trainingStep === "switch" && getLabDoor("A").open) {
      trainingStep = "exit";
    } else if (
      trainingStep === "exit" &&
      player.x === TRAINING_EXIT.x &&
      player.y === TRAINING_EXIT.y
    ) {
      trainingStep = "complete";
    }
    objective = TRAINING_OBJECTIVES[trainingStep];
  } else if (isLevelTwoMission()) {
    previousStep = levelTwoStep;
    if (levelTwoStep === "puzzle" && solved) {
      levelTwoStep = "switchA";
    } else if (levelTwoStep === "switchA" && getLabDoor("A").open) {
      levelTwoStep = "switchB";
    } else if (levelTwoStep === "switchB" && getLabDoor("B").open) {
      levelTwoStep = "exit";
    } else if (
      levelTwoStep === "exit" &&
      player.x === LEVEL_TWO_EXIT.x &&
      player.y === LEVEL_TWO_EXIT.y
    ) {
      levelTwoStep = "complete";
    }
    objective = LEVEL_TWO_OBJECTIVES[levelTwoStep];
  } else if (isLevelThreeMission()) {
    previousStep = levelThreeStep;
    if (levelThreeStep === "puzzle" && solved) {
      levelThreeStep = "switch";
    } else if (levelThreeStep === "switch" && getLabDoor("A").open) {
      levelThreeStep = "exit";
    } else if (
      levelThreeStep === "exit" &&
      player.x === LEVEL_THREE_EXIT.x &&
      player.y === LEVEL_THREE_EXIT.y
    ) {
      levelThreeStep = "complete";
    }
    objective = LEVEL_THREE_OBJECTIVES[levelThreeStep];
  } else if (isLevelFourMission()) {
    previousStep = levelFourStep;
    if (levelFourStep === "puzzle" && solved) {
      levelFourStep = "switchA";
    } else if (levelFourStep === "switchA" && getLabDoor("A").open) {
      levelFourStep = "switchB";
    } else if (levelFourStep === "switchB" && getLabDoor("B").open) {
      levelFourStep = "exit";
    } else if (
      levelFourStep === "exit" &&
      player.x === LEVEL_FOUR_EXIT.x &&
      player.y === LEVEL_FOUR_EXIT.y
    ) {
      levelFourStep = "complete";
    }
    objective = LEVEL_FOUR_OBJECTIVES[levelFourStep];
  } else if (isLevelFiveMission()) {
    previousStep = levelFiveStep;
    if (levelFiveStep === "puzzle" && solved) {
      levelFiveStep = "switchA";
    } else if (levelFiveStep === "switchA" && getLabDoor("A").open) {
      levelFiveStep = "switchB";
    } else if (levelFiveStep === "switchB" && getLabDoor("B").open) {
      levelFiveStep = "exit";
    }
    if (
      levelFiveStep === "exit" &&
      player.x === getLabDoor("B").x &&
      player.y === getLabDoor("B").y
    ) {
      levelFiveDoorPassed = true;
    }
    if (
      levelFiveStep === "exit" &&
      player.x === LEVEL_FIVE_EXIT.x &&
      player.y === LEVEL_FIVE_EXIT.y
    ) {
      levelFiveStep = "complete";
    }
    objective = LEVEL_FIVE_OBJECTIVES[levelFiveStep];
  } else {
    cells.trainingObjective.hidden = true;
    return;
  }

  cells.trainingObjective.hidden = false;
  cells.trainingStep.textContent = `${objective.step} · ${objective.label}`;
  cells.trainingInstruction.textContent = objective.instruction;
  const currentStep = isTrainingMission()
    ? trainingStep
    : isLevelTwoMission()
      ? levelTwoStep
      : isLevelThreeMission()
        ? levelThreeStep
        : isLevelFourMission()
          ? levelFourStep
          : levelFiveStep;
  if (isTrainingMission() || currentStep !== previousStep) {
    setStatus(objective.instruction, currentStep === "complete" ? "success" : "");
  }
  drawBoard(currentTrace, animationTime);
  updateNextButton();
  if (isLevelFiveMission() && levelFiveStep === "complete") showVictoryScreen();
}

function updateNextButton() {
  const isGuidedMission =
    isTrainingMission() ||
    isLevelTwoMission() ||
    isLevelThreeMission() ||
    isLevelFourMission() ||
    isLevelFiveMission();
  const objectiveComplete =
    (isTrainingMission() && trainingStep === "complete") ||
    (isLevelTwoMission() && levelTwoStep === "complete") ||
    (isLevelThreeMission() && levelThreeStep === "complete") ||
    (isLevelFourMission() && levelFourStep === "complete") ||
    (isLevelFiveMission() && levelFiveStep === "complete");
  const waitingForExit = isGuidedMission && !objectiveComplete;
  const finalMission = missionIndex === missions.length - 1;

  cells.nextButton.disabled = !started || !solved || waitingForExit || finalMission;
  cells.nextButton.querySelector("span").textContent = waitingForExit
    ? "Reach the exit"
    : finalMission
      ? solved
        ? "All signals found"
        : "Final signal"
      : "Next signal";
}

function showVictoryScreen() {
  if (!cells.victoryScreen.hidden) return;
  cells.gameApp.inert = true;
  cells.victoryScreen.hidden = false;
  document.body.classList.add("is-victory-screen");
  cells.victoryButton.focus({ preventScroll: true });
}

function returnToTitleScreen() {
  cells.victoryScreen.hidden = true;
  cells.gameApp.inert = true;
  document.body.classList.remove("is-victory-screen");
  document.body.classList.add("is-title-screen");
  missionIndex = 0;
  started = false;
  renderMission();
  cells.startButton.focus({ preventScroll: true });
}

function restartAfterContact(message) {
  renderMission();
  setStatus(message, "danger");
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
  if (!canPlayerMoveTo(targetX, targetY)) return false;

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
    resolveThreatContact();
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

function toggleLabSwitch(index) {
  if (!started) return;

  const labSwitch = LAB_SWITCHES[index];
  if (!labSwitch) return;
  if (
    isTrainingMission() &&
    (trainingStep !== "switch" || labSwitch.id !== "A")
  ) {
    setStatus("Follow the training objective before using this switch.");
    return;
  }
  if (
    isLevelTwoMission() &&
    !(
      (levelTwoStep === "switchA" && labSwitch.id === "A") ||
      (levelTwoStep === "switchB" && labSwitch.id === "B")
    )
  ) {
    setStatus("Follow the receiver and gate objectives before using this switch.");
    return;
  }
  if (isLevelThreeMission() && (levelThreeStep !== "switch" || labSwitch.id !== "A")) {
    setStatus("Light the receiver before using switch A.");
    return;
  }
  if (
    isLevelFourMission() &&
    !(
      (levelFourStep === "switchA" && labSwitch.id === "A") ||
      (levelFourStep === "switchB" && labSwitch.id === "B")
    )
  ) {
    setStatus("Charge the receiver bus and follow the reactor switch sequence.");
    return;
  }
  if (
    isLevelFiveMission() &&
    !(
      (levelFiveStep === "switchA" && labSwitch.id === "A") ||
      (levelFiveStep === "switchB" && labSwitch.id === "B")
    )
  ) {
    setStatus("Restore the beacon and follow the final gate sequence.");
    return;
  }
  if (
    (isTrainingMission() ||
      isLevelTwoMission() ||
      isLevelThreeMission() ||
      isLevelFourMission() ||
      isLevelFiveMission()) &&
    Math.abs(labSwitch.x - Math.round(player.x)) +
      Math.abs(labSwitch.y - Math.round(player.y)) >
      1
  ) {
    setStatus(`Move beside switch ${labSwitch.id} before activating it.`);
    return;
  }

  const door = getLabDoor(labSwitch.doorId);
  door.open = !door.open;
  updateBoard();
  setStatus(
    `Switch ${labSwitch.id} ${door.open ? "activated" : "deactivated"}. Door ${door.id} is ${door.open ? "open" : "closed"}.`,
  );
}

function useNearbySwitch() {
  const x = player.moving ? player.targetX : Math.round(player.x);
  const y = player.moving ? player.targetY : Math.round(player.y);
  const labSwitch = getActiveLabSwitches().find(
    (labSwitch) => Math.abs(labSwitch.x - x) + Math.abs(labSwitch.y - y) <= 1,
  );

  if (!labSwitch) {
    setStatus("No switch in reach. Move next to a switch and press E.");
    return;
  }

  toggleLabSwitch(LAB_SWITCHES.indexOf(labSwitch));
}

function handlePlayerKeydown(event) {
  if (!started || event.altKey || event.ctrlKey || event.metaKey) return;

  const key = event.key.toLowerCase();
  if (key === "e") {
    event.preventDefault();
    useNearbySwitch();
    return;
  }

  // Number keys 1-9 rotate the matching mirror directly
  if (/^[1-9]$/.test(key) && !solved) {
    const mirrorIndex = Number(key) - 1;
    if (mirrorIndex < mirrors.length) {
      event.preventDefault();
      toggleMirror(mirrorIndex);
      return;
    }
  }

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
      hoveredMirrorIndex = -1;
      focusedMirrorIndex = -1;
      cells.canvas.classList.remove("is-hovering-mirror");
      setStatus(
        missionIndex === missions.length - 1
          ? "A little light, all the way home."
          : "There you are. Signal found.",
        "success",
      );
    }
  } else if (isLevelTwoMission() && currentTrace.reachesEdgeTarget) {
    setStatus(
      `South receiver reached; ${currentTrace.reachedRelays.size} of ${getMission().relays.length} relay receivers are lit.`,
    );
  } else if (isLevelFourMission() && currentTrace.reachesEdgeTarget) {
    setStatus(
      `Reactor collector reached; ${currentTrace.reachedRelays.size} of ${getMission().relays.length} receivers are charged.`,
    );
  } else if (isLevelFiveMission() && currentTrace.reachesEdgeTarget) {
    setStatus(
      `Homeward receiver reached; ${currentTrace.reachedRelays.size} of ${getMission().relays.length} relays are lit.`,
    );
  } else if (currentTrace.mirrorLoop) {
    setStatus("The filament is caught in a loop.", "loop");
  } else if (solved) {
    setStatus("Signal found. Take a breath before you go.", "success");
  } else {
    setStatus("The filament is wandering. Try another mirror.");
  }

  updateMissionProgress();
  cells.startScreen.hidden = started;
  updateNextButton();
  cells.resetButton.disabled = !started;
  updateMirrorControls();
  cells.missionCount.innerHTML = `${String(missionIndex + 1).padStart(2, "0")} <span>/</span> ${String(missions.length).padStart(2, "0")}`;
}

function getMirrorAtPoint(clientX, clientY) {
  const bounds = cells.canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return -1;

  const gridX = ((clientX - bounds.left) / bounds.width) * BOARD_SIZE;
  const gridY = ((clientY - bounds.top) / bounds.height) * BOARD_SIZE;
  const cellX = Math.floor(gridX);
  const cellY = Math.floor(gridY);

  const exactIndex = mirrors.findIndex((mirror) => mirror.x === cellX && mirror.y === cellY);
  if (exactIndex !== -1) return exactIndex;

  // Generous fallback for near-edge clicks without stealing clicks from adjacent mirrors
  let closestIndex = -1;
  let closestDistance = 0.58;
  mirrors.forEach((mirror, index) => {
    const distance = Math.hypot(gridX - (mirror.x + 0.5), gridY - (mirror.y + 0.5));
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  });
  return closestIndex;
}

function getSwitchAtPoint(clientX, clientY) {
  const bounds = cells.canvas.getBoundingClientRect();
  if (!bounds.width || !bounds.height) return -1;

  const x = Math.floor(((clientX - bounds.left) / bounds.width) * BOARD_SIZE);
  const y = Math.floor(((clientY - bounds.top) / bounds.height) * BOARD_SIZE);
  const labSwitch = getActiveLabSwitches().find(
    (item) => item.x === x && item.y === y,
  );
  return labSwitch ? LAB_SWITCHES.indexOf(labSwitch) : -1;
}

function setHoveredMirror(index) {
  if (hoveredMirrorIndex === index) return;
  hoveredMirrorIndex = index;
  cells.canvas.classList.toggle("is-hovering-mirror", started && !solved && index !== -1);
  syncMirrorHighlightClasses();
  if (motionPreference.matches || !started) drawBoard();
}

function setFocusedMirror(index) {
  if (focusedMirrorIndex === index) return;
  focusedMirrorIndex = index;
  syncMirrorHighlightClasses();
  if (motionPreference.matches || !started) drawBoard();
}

function syncMirrorHighlightClasses() {
  cells.mirrorList.querySelectorAll("[data-mirror-index]").forEach((button) => {
    const index = Number(button.dataset.mirrorIndex);
    const active = started && !solved && (index === hoveredMirrorIndex || index === focusedMirrorIndex);
    button.classList.toggle("is-highlighted", active);
  });
}

function createMirrorButton(mirror, index) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "mirror-control";
  button.dataset.mirrorIndex = String(index);
  button.innerHTML = `
    <span class="control-dial" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none">
        <line class="control-dial-tick" x1="12" y1="2" x2="12" y2="5" />
        <line class="control-dial-tick" x1="12" y1="19" x2="12" y2="22" />
        <line class="control-dial-tick" x1="2" y1="12" x2="5" y2="12" />
        <line class="control-dial-tick" x1="19" y1="12" x2="22" y2="12" />
        <line class="control-dial-back" x1="5" y1="13.8" x2="19" y2="13.8" />
        <line class="control-dial-blade" x1="5" y1="12" x2="19" y2="12" />
      </svg>
    </span>
    <span class="control-info">
      <span class="control-label">MIRROR ${String(index + 1).padStart(2, "0")} · ${formatGridCell(mirror.x, mirror.y)}</span>
      <span class="control-direction"><span class="control-direction-dot" aria-hidden="true"></span><span class="control-direction-text">45° /</span></span>
    </span>
    <span class="control-action">TURN <span aria-hidden="true">↻</span></span>
  `;
  return button;
}

function updateMirrorControls() {
  cells.mirrorList.querySelectorAll("[data-mirror-index]").forEach((button) => {
    const index = Number(button.dataset.mirrorIndex);
    const mirror = mirrors[index];
    if (!mirror) return;

    const hit = currentTrace && currentTrace.mirrorHits ? currentTrace.mirrorHits.get(index) : null;
    const isLit = Boolean(hit);
    const angleDeg = mirror.orientation === "/" ? -45 : 45;
    const orientationLabel = mirror.orientation === "/" ? "NE–SW /" : "NW–SE \\";
    const directionText = hit
      ? `${orientationLabel} · OUT ${getDirectionLabel(hit.outDx, hit.outDy)}`
      : orientationLabel;

    button.disabled = !started || solved;
    button.classList.toggle("is-lit", isLit);
    button.setAttribute(
      "aria-label",
      `Mirror ${index + 1} at ${formatGridCell(mirror.x, mirror.y)}, ${mirror.orientation === "/" ? "slash" : "backslash"}${hit ? `, directing light ${getDirectionLabel(hit.outDx, hit.outDy)}` : ""}. Rotate mirror.`,
    );

    const dialSvg = button.querySelector(".control-dial svg");
    if (dialSvg) dialSvg.style.transform = `rotate(${angleDeg}deg)`;

    const directionEl = button.querySelector(".control-direction");
    const directionTextEl = button.querySelector(".control-direction-text");
    if (directionEl) directionEl.classList.toggle("is-lit", isLit);
    if (directionTextEl) directionTextEl.textContent = directionText;
  });

  syncMirrorHighlightClasses();
}

function toggleMirror(index) {
  if (!started || solved || index < 0 || index >= mirrors.length) return;
  if (
    isTrainingMission() &&
    !(
      (trainingStep === "mirror" && index === 0) ||
      (trainingStep === "beam" && index === 1)
    )
  ) {
    setStatus(
      trainingStep === "move"
        ? "Move Kestrel to the marked pad before adjusting a periscope."
        : trainingStep === "mirror"
          ? "Start by rotating mirror 1."
          : "Mirror 1 bent the beam north. Rotate mirror 2 next.",
    );
    return;
  }

  const mirror = mirrors[index];
  mirror.orientation = mirror.orientation === "/" ? "\\" : "/";
  mirror.turnFlash = motionPreference.matches ? 0 : MIRROR_FLASH_DURATION;
  if (motionPreference.matches) {
    mirror.angle = getMirrorAngle(mirror.orientation);
  }
  updateBoard();
}

function handleMirrorClick(event) {
  const button = event.target.closest("[data-mirror-index]");
  if (button) toggleMirror(Number(button.dataset.mirrorIndex));
}

function handleCanvasClick(event) {
  if (!started) return;

  const index = getMirrorAtPoint(event.clientX, event.clientY);
  if (index !== -1) {
    toggleMirror(index);
    return;
  }

  const switchIndex = getSwitchAtPoint(event.clientX, event.clientY);
  if (switchIndex !== -1) toggleLabSwitch(switchIndex);
}

function handleCanvasPointerMove(event) {
  if (!started || solved) {
    setHoveredMirror(-1);
    return;
  }

  const mirrorIndex = getMirrorAtPoint(event.clientX, event.clientY);
  const switchIndex = getSwitchAtPoint(event.clientX, event.clientY);
  setHoveredMirror(mirrorIndex);
  cells.canvas.classList.toggle(
    "is-hovering-mirror",
    mirrorIndex !== -1 || switchIndex !== -1,
  );
}

function handleCanvasPointerLeave() {
  setHoveredMirror(-1);
}

function renderMission() {
  const mission = getMission();
  trainingStep = isTrainingMission() ? "move" : "";
  levelTwoStep = isLevelTwoMission() ? "puzzle" : "";
  levelThreeStep = isLevelThreeMission() ? "puzzle" : "";
  levelFourStep = isLevelFourMission() ? "puzzle" : "";
  levelFiveStep = isLevelFiveMission() ? "puzzle" : "";
  levelFiveDoorPassed = false;
  mirrors = mission.mirrors.map((mirror) => ({
    ...mirror,
    angle: getMirrorAngle(mirror.orientation),
    turnFlash: 0,
  }));
  hoveredMirrorIndex = -1;
  focusedMirrorIndex = -1;
  LAB_DOORS.forEach((door) => {
    door.open = false;
  });
  cells.canvas.classList.remove("is-hovering-mirror");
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
  securityDrones.forEach((drone) => {
    drone.routeIndex = 0;
    drone.moveElapsed = 0;
    drone.x = drone.route[0].x;
    drone.y = drone.route[0].y;
  });

  cells.panelLabel.textContent = isTrainingMission()
    ? mission.title
    : `SIGNAL ${String(missionIndex + 1).padStart(2, "0")} — ${mission.title}`;
  cells.coordinates.textContent = isTrainingMission()
    ? mission.depth
    : `DEPTH ${mission.depth}`;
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
cells.canvas.addEventListener("pointermove", handleCanvasPointerMove);
cells.canvas.addEventListener("pointerleave", handleCanvasPointerLeave);
cells.mirrorList.addEventListener("click", handleMirrorClick);
cells.mirrorList.addEventListener("pointerover", (event) => {
  const button = event.target.closest("[data-mirror-index]");
  if (button) setFocusedMirror(Number(button.dataset.mirrorIndex));
});
cells.mirrorList.addEventListener("pointerleave", () => setFocusedMirror(-1));
cells.mirrorList.addEventListener("focusin", (event) => {
  const button = event.target.closest("[data-mirror-index]");
  if (button) setFocusedMirror(Number(button.dataset.mirrorIndex));
});
cells.mirrorList.addEventListener("focusout", (event) => {
  if (!cells.mirrorList.contains(event.relatedTarget)) setFocusedMirror(-1);
});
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

cells.victoryButton.addEventListener("click", returnToTitleScreen);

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
