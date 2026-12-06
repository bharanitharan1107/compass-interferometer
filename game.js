const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");

const GAMEPLAY_CONFIG = {
  canvas: {
    width: 800,
    height: 600,
  },
  channel: {
    left: 250,
    right: 550,
    top: 72,
    bottom: 450,
    splitterY: 390,
    pressureGaugeY: 515,
  },
  pressure: {
    start: 0,
    gaugeMaximum: 50,
    redline: 40,
    greenMaximum: 25,
    leakPerRipple: 10,
  },
  energy: {
    start: 100,
    maximum: 100,
    moveCostPerPixel: 0.12,
    refillPerSecond: 20,
    emptySpeedMultiplier: 0.3,
    bar: {
      left: 560,
      top: 250,
      width: 200,
      height: 16,
    },
  },
  mover: {
    width: 44,
    height: 10,
    hitPadding: 18,
    moveSpeed: 220,
  },
  ripple: {
    swayFrequency: 2.2,
    phaseRange: Math.PI * 2,
  },
  intensity: {
    initialSteps: 1,
    stepSeconds: 5,
    maximumSteps: 8,
    speedIncreasePerStep: 0.07,
    spawnRateIncreasePerStep: 0.09,
  },
  hint: {
    firstLevelSeconds: 12,
    firstLevelText: "Slide the white bar under each ripple to cancel it.",
  },
  storm: {
    warningSeconds: 1.6,
    activeSeconds: 5,
    speedMultiplier: 1.25,
    banner: {
      width: 320,
      height: 32,
      top: 470,
    },
  },
  levels: [
    {
      name: "Light Storms",
      objective: ["Cancel incoming ripples.", "Keep pressure below 40% for one minute."],
      durationSeconds: 60,
      baseRippleSpeed: 60,
      spawnIntervalMinimum: 2.2,
      spawnIntervalMaximum: 3.4,
      swayAmplitude: 24,
      stormSwayAmplitude: 40,
      largeRippleChance: 0,
      smallRippleRadius: 12,
      largeRippleRadius: 17,
      firstStormSeconds: 16,
      stormGapSeconds: 16,
      pressureVentPerSecond: 2,
    },
    {
      name: "Declination Storms",
      objective: ["Track the ripples as storms bend their paths.", "Move the splitter to catch them before they leak."],
      durationSeconds: 60,
      baseRippleSpeed: 75,
      spawnIntervalMinimum: 1.8,
      spawnIntervalMaximum: 3,
      swayAmplitude: 34,
      stormSwayAmplitude: 55,
      largeRippleChance: 0.2,
      smallRippleRadius: 9,
      largeRippleRadius: 14,
      firstStormSeconds: 13,
      stormGapSeconds: 13,
      pressureVentPerSecond: 1.8,
    },
    {
      name: "Core Surge",
      objective: ["Catch the fastest and widest-moving ripples.", "Survive the core surge without crossing redline."],
      durationSeconds: 60,
      baseRippleSpeed: 90,
      spawnIntervalMinimum: 1.5,
      spawnIntervalMaximum: 2.6,
      swayAmplitude: 44,
      stormSwayAmplitude: 70,
      largeRippleChance: 0.3,
      smallRippleRadius: 6,
      largeRippleRadius: 11,
      firstStormSeconds: 10,
      stormGapSeconds: 10,
      pressureVentPerSecond: 1.8,
    },
  ],
};

canvas.width = GAMEPLAY_CONFIG.canvas.width;
canvas.height = GAMEPLAY_CONFIG.canvas.height;

const gameState = {
  elapsedSeconds: 0,
  animationSeconds: 0,
  levelIndex: 0,
  ripples: [],
  nextRippleSpawnAt: 0,
  moverX: (GAMEPLAY_CONFIG.channel.left + GAMEPLAY_CONFIG.channel.right) / 2,
  targetMoverX: (GAMEPLAY_CONFIG.channel.left + GAMEPLAY_CONFIG.channel.right) / 2,
  moveDirection: 0,
  pressure: GAMEPLAY_CONFIG.pressure.start,
  energy: GAMEPLAY_CONFIG.energy.start,
  stormPhase: "idle",
  stormRemainingSeconds: 0,
  nextStormAt: GAMEPLAY_CONFIG.levels[0].firstStormSeconds,
  remainingSeconds: GAMEPLAY_CONFIG.levels[0].durationSeconds,
  phase: "preference",
  tutorialStep: 0,
  endReason: "",
};

let lastFrameTime = null;

function getCurrentLevel() {
  return GAMEPLAY_CONFIG.levels[gameState.levelIndex];
}

function getCurrentIntensity() {
  const intensity = GAMEPLAY_CONFIG.intensity;
  const elapsedSteps = Math.floor(gameState.elapsedSeconds / intensity.stepSeconds);
  return Math.min(intensity.maximumSteps, intensity.initialSteps + elapsedSteps);
}

function drawChannels() {
  const channel = GAMEPLAY_CONFIG.channel;
  const width = channel.right - channel.left;
  const height = channel.bottom - channel.top;
  const centerX = channel.left + width / 2;

  context.fillStyle = "#0b1c29";
  context.fillRect(channel.left, channel.top, width, height);
  context.strokeStyle = "#2f7b80";
  context.lineWidth = 3;
  context.strokeRect(channel.left, channel.top, width, height);
  context.setLineDash([12, 10]);
  context.strokeStyle = "#184b56";
  context.lineWidth = 1;
  context.beginPath();
  context.moveTo(centerX, channel.top);
  context.lineTo(centerX, channel.bottom);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = "#8ab8b8";
  context.font = "14px sans-serif";
  context.fillText("RIPPLE CHANNEL", channel.left + 12, channel.top + 24);
}

function drawMover() {
  const mover = GAMEPLAY_CONFIG.mover;
  context.fillStyle = "#e7f2ef";
  context.fillRect(
    gameState.moverX - mover.width / 2,
    GAMEPLAY_CONFIG.channel.splitterY - mover.height / 2,
    mover.width,
    mover.height
  );
}

function clampMoverX(x) {
  const channel = GAMEPLAY_CONFIG.channel;
  const halfWidth = GAMEPLAY_CONFIG.mover.width / 2;
  return Math.max(channel.left + halfWidth, Math.min(channel.right - halfWidth, x));
}

function isRippleCancelled(ripple) {
  return Math.abs(ripple.x - gameState.moverX)
    < GAMEPLAY_CONFIG.mover.hitPadding + ripple.radius;
}

function spawnRipple() {
  const level = getCurrentLevel();
  const intensity = GAMEPLAY_CONFIG.intensity;
  const speedMultiplier = 1
    + (getCurrentIntensity() - intensity.initialSteps) * intensity.speedIncreasePerStep;
  const isLarge = Math.random() < level.largeRippleChance;
  const radius = isLarge ? level.largeRippleRadius : level.smallRippleRadius;
  const channel = GAMEPLAY_CONFIG.channel;
  const minimumX = channel.left + radius;
  const maximumX = channel.right - radius;

  gameState.ripples.push({
    baseX: minimumX + Math.random() * (maximumX - minimumX),
    x: (minimumX + maximumX) / 2,
    y: channel.top - radius,
    age: 0,
    phase: Math.random() * GAMEPLAY_CONFIG.ripple.phaseRange,
    baseSpeed: level.baseRippleSpeed,
    speed: level.baseRippleSpeed * speedMultiplier,
    swayAmplitude: level.swayAmplitude,
    radius,
    passedSplitter: false,
  });
}

function updateRipples(deltaSeconds) {
  const level = getCurrentLevel();
  const intensity = GAMEPLAY_CONFIG.intensity;
  const currentIntensity = getCurrentIntensity();
  const speedMultiplier = 1
    + (currentIntensity - intensity.initialSteps) * intensity.speedIncreasePerStep;
  const stormSpeedMultiplier = gameState.stormPhase === "active"
    ? GAMEPLAY_CONFIG.storm.speedMultiplier
    : 1;
  const spawnRateMultiplier = 1
    + (currentIntensity - intensity.initialSteps) * intensity.spawnRateIncreasePerStep;

  if (gameState.elapsedSeconds >= gameState.nextRippleSpawnAt) {
    spawnRipple();
    const intervalRange = level.spawnIntervalMaximum - level.spawnIntervalMinimum;
    gameState.nextRippleSpawnAt = gameState.elapsedSeconds
      + (level.spawnIntervalMinimum + Math.random() * intervalRange) / spawnRateMultiplier;
  }

  const channel = GAMEPLAY_CONFIG.channel;
  gameState.ripples = gameState.ripples.filter(ripple => {
    const previousY = ripple.y;
    ripple.age += deltaSeconds;
    ripple.speed = ripple.baseSpeed * speedMultiplier * stormSpeedMultiplier;
    ripple.y += ripple.speed * deltaSeconds;
    const minimumX = channel.left + ripple.radius;
    const maximumX = channel.right - ripple.radius;
    const swayAmplitude = gameState.stormPhase === "active"
      ? level.stormSwayAmplitude
      : level.swayAmplitude;
    ripple.x = Math.max(minimumX, Math.min(
      maximumX,
      ripple.baseX + Math.sin(ripple.age * GAMEPLAY_CONFIG.ripple.swayFrequency + ripple.phase)
        * swayAmplitude
    ));

    if (!ripple.passedSplitter && previousY < channel.splitterY && ripple.y >= channel.splitterY) {
      ripple.passedSplitter = true;
      ripple.cancelled = isRippleCancelled(ripple);
      if (ripple.cancelled) {
        return false;
      }
      gameState.pressure += GAMEPLAY_CONFIG.pressure.leakPerRipple;
    }

    return ripple.y - ripple.radius <= channel.bottom;
  });
}

function drawRipples() {
  gameState.ripples.forEach(ripple => {
    context.strokeStyle = ripple.radius === getCurrentLevel().largeRippleRadius
      ? "#c2a36d"
      : "#6eabb0";
    context.lineWidth = 2;
    context.beginPath();
    context.arc(ripple.x, ripple.y, ripple.radius, 0, GAMEPLAY_CONFIG.ripple.phaseRange);
    context.stroke();
  });
}

function drawPressureGauge() {
  const x = 560;
  const y = 142;
  const width = 200;
  const height = 20;
  const pressure = GAMEPLAY_CONFIG.pressure;
  const filledWidth = width * Math.min(gameState.pressure, pressure.gaugeMaximum) / pressure.gaugeMaximum;
  const dangerX = x + width * pressure.redline / pressure.gaugeMaximum;
  const greenWidth = width * pressure.greenMaximum / pressure.gaugeMaximum;
  const amberWidth = width * (pressure.redline - pressure.greenMaximum) / pressure.gaugeMaximum;
  const fillColor = gameState.pressure <= pressure.greenMaximum
    ? "#62d68b"
    : gameState.pressure <= pressure.redline
      ? "#d3a255"
      : "#ff675e";

  context.fillStyle = "#f4f1de";
  context.font = "16px sans-serif";
  context.fillText(`Pressure ${Math.round(gameState.pressure)}%`, x, y - 10);
  context.fillStyle = "#233947";
  context.fillRect(x, y, width, height);
  context.fillStyle = "#397b62";
  context.fillRect(x, y, greenWidth, height);
  context.fillStyle = "#98713e";
  context.fillRect(x + greenWidth, y, amberWidth, height);
  context.fillStyle = "#ff675e";
  context.fillRect(dangerX, y, width - (dangerX - x), height);
  context.fillStyle = fillColor;
  context.fillRect(x, y, filledWidth, height);
  context.strokeStyle = "#f4f1de";
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
  context.fillStyle = "#ff9a91";
  context.fillRect(dangerX - 1, y - 5, 3, height + 10);
  context.font = "12px sans-serif";
  context.fillText(`REDLINE ${pressure.redline}%`, dangerX, y + height + 16);
}

function drawEnergyGauge() {
  const energy = GAMEPLAY_CONFIG.energy;
  const bar = energy.bar;
  const filledWidth = bar.width * gameState.energy / energy.maximum;

  context.fillStyle = "#f4f1de";
  context.font = "16px sans-serif";
  context.fillText(`Energy ${Math.round(gameState.energy)}%`, bar.left, bar.top - 10);
  context.fillStyle = "#233947";
  context.fillRect(bar.left, bar.top, bar.width, bar.height);
  context.fillStyle = "#3eaaa0";
  context.fillRect(bar.left, bar.top, filledWidth, bar.height);
  context.strokeStyle = "#d7e4dc";
  context.lineWidth = 2;
  context.strokeRect(bar.left, bar.top, bar.width, bar.height);
}

function drawEndOverlay() {
  if (gameState.phase !== "won" && gameState.phase !== "lost") {
    return;
  }

  context.fillStyle = "rgba(4, 12, 20, 0.82)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = gameState.phase === "won" ? "#62d68b" : "#ff8178";
  context.textAlign = "center";
  context.font = "bold 38px sans-serif";
  context.fillText(gameState.phase === "won" ? "Level cleared" : "Level failed", canvas.width / 2, 245);
  context.fillStyle = "#f4f1de";
  context.font = "20px sans-serif";
  context.fillText(gameState.endReason, canvas.width / 2, 290);
  context.fillText(
    gameState.phase === "won" ? "Press Enter to continue" : "Press Space, R, or click to retry",
    canvas.width / 2,
    345
  );
  context.textAlign = "left";
}

function drawMiniWaveLine(startX, endX, baseline, color, amplitude, phase) {
  context.strokeStyle = color;
  context.lineWidth = 3;
  context.beginPath();

  for (let point = 0; point <= 80; point += 1) {
    const progress = point / 80;
    const x = startX + progress * (endX - startX);
    const y = baseline - Math.sin(progress * Math.PI * 4 + phase) * amplitude;

    if (point === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }

  context.stroke();
}

function drawIntroScreens() {
  if (gameState.phase !== "preference" && gameState.phase !== "tutorial") {
    return;
  }

  context.fillStyle = "rgba(4, 12, 20, 0.94)";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.textAlign = "center";
  context.fillStyle = "#f4f1de";

  if (gameState.phase === "preference") {
    context.font = "bold 36px sans-serif";
    context.fillText("Azimuth Needle", canvas.width / 2, 170);
    context.font = "22px sans-serif";
    context.fillText("What do you want to do first?", canvas.width / 2, 235);
    context.font = "18px sans-serif";
    context.fillText("Enter: See the 3-step lesson", canvas.width / 2, 300);
    context.fillText("S: Skip the lesson and play", canvas.width / 2, 338);
    drawMiniWaveLine(230, 570, 425, "#ff675e", 20, gameState.animationSeconds * 2);
  } else {
    const lessons = [
      "Red waves hurt the ship. They raise Pressure.",
      "Match the red wave with your blue wave to cancel it.",
      "Keep Pressure under the red line until the timer ends.",
    ];
    const lesson = lessons[gameState.tutorialStep];

    context.font = "bold 22px sans-serif";
    context.fillText(`Lesson ${gameState.tutorialStep + 1} of 3`, canvas.width / 2, 145);
    context.font = "20px sans-serif";
    context.fillText(lesson, canvas.width / 2, 205);

    const phase = gameState.animationSeconds * 2;
    if (gameState.tutorialStep === 0) {
      drawMiniWaveLine(230, 570, 350, "#ff675e", 24, phase);
      context.fillStyle = "#ff675e";
      context.fillRect(270, 405, 260 * Math.min(1, (Math.sin(phase) + 1) / 2), 18);
      context.strokeStyle = "#f4f1de";
      context.strokeRect(270, 405, 260, 18);
    } else if (gameState.tutorialStep === 1) {
      drawMiniWaveLine(230, 570, 300, "#ff675e", 22, phase);
      drawMiniWaveLine(230, 570, 345, "#58a6ff", 22, phase + Math.PI);
      drawMiniWaveLine(230, 570, 390, "#f4f1de", 22, phase);
    } else {
      context.fillStyle = "#263b49";
      context.fillRect(250, 320, 300, 28);
      context.fillStyle = "#62d68b";
      context.fillRect(250, 320, 180, 28);
      context.fillStyle = "#ff675e";
      context.fillRect(490, 320, 60, 28);
      context.fillStyle = "#f4f1de";
      context.fillRect(490, 310, 3, 48);
      context.font = "16px sans-serif";
      context.fillText("Pressure", 400, 375);
      context.fillText("DANGER", 520, 375);
      context.fillText(`Timer: ${Math.ceil(45 - (gameState.animationSeconds % 45))}s`, 400, 435);
    }

    context.fillStyle = "#d7e4dc";
    context.font = "16px sans-serif";
    context.fillText("Enter: Next", canvas.width / 2, 485);
    context.fillText("S: Skip lesson", canvas.width / 2, 515);
  }

  context.textAlign = "left";
}

function drawInstructions() {
  if (gameState.levelIndex !== 0 || gameState.elapsedSeconds >= GAMEPLAY_CONFIG.hint.firstLevelSeconds) {
    return;
  }
  context.fillStyle = "#f4f1de";
  context.font = "bold 18px sans-serif";
  context.fillText(GAMEPLAY_CONFIG.hint.firstLevelText, 24, 235);
}

function drawStormBanner() {
  if (gameState.stormPhase === "idle") {
    return;
  }

  const banner = GAMEPLAY_CONFIG.storm.banner;
  const text = gameState.stormPhase === "warning"
    ? "STORM INCOMING"
    : "DECLINATION STORM ACTIVE";
  context.fillStyle = gameState.stormPhase === "warning" ? "#8f6030" : "#7f3b39";
  context.fillRect((canvas.width - banner.width) / 2, banner.top, banner.width, banner.height);
  context.fillStyle = "#f4f1de";
  context.font = "bold 16px sans-serif";
  context.textAlign = "center";
  context.fillText(text, canvas.width / 2, banner.top + 22);
  context.textAlign = "left";
}

function drawControlsStrip() {
  context.fillStyle = "#091622";
  context.fillRect(0, 558, canvas.width, 42);
  context.fillStyle = "#d7e4dc";
  context.font = "12px sans-serif";
  context.fillText("Mouse over channel: move splitter    Left/Right or A/D: move", 18, 576);
  context.fillText("R: Restart current level    Enter: Next / Retry", 18, 594);
}

function restartLevel() {
  gameState.elapsedSeconds = 0;
  gameState.moverX = (GAMEPLAY_CONFIG.channel.left + GAMEPLAY_CONFIG.channel.right) / 2;
  gameState.targetMoverX = gameState.moverX;
  gameState.moveDirection = 0;
  gameState.ripples = [];
  gameState.nextRippleSpawnAt = 0;
  gameState.pressure = GAMEPLAY_CONFIG.pressure.start;
  gameState.energy = GAMEPLAY_CONFIG.energy.start;
  gameState.stormPhase = "idle";
  gameState.stormRemainingSeconds = 0;
  gameState.nextStormAt = getCurrentLevel().firstStormSeconds;
  gameState.remainingSeconds = getCurrentLevel().durationSeconds;
  gameState.phase = "playing";
  gameState.endReason = "";
}

function handleCanvasClick(event) {
  if (gameState.phase === "lost") {
    restartLevel();
    return;
  }
}

function handlePointerMove(event) {
  if (gameState.phase !== "playing") {
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  const scaleX = canvas.width / bounds.width;
  const scaleY = canvas.height / bounds.height;
  const pointerX = (event.clientX - bounds.left) * scaleX;
  const pointerY = (event.clientY - bounds.top) * scaleY;
  const channel = GAMEPLAY_CONFIG.channel;

  if (pointerX >= channel.left && pointerX <= channel.right
    && pointerY >= channel.top && pointerY <= channel.bottom) {
    gameState.targetMoverX = clampMoverX(pointerX);
    gameState.moveDirection = 0;
  }
}

function updateMover(deltaSeconds) {
  const energy = GAMEPLAY_CONFIG.energy;
  const speedMultiplier = gameState.energy <= 0 ? energy.emptySpeedMultiplier : 1;
  const maximumDistance = GAMEPLAY_CONFIG.mover.moveSpeed * speedMultiplier * deltaSeconds;
  const requestedDistance = gameState.moveDirection !== 0
    ? gameState.moveDirection * maximumDistance
    : gameState.targetMoverX - gameState.moverX;
  const movement = Math.sign(requestedDistance)
    * Math.min(Math.abs(requestedDistance), maximumDistance);
  const nextX = clampMoverX(gameState.moverX + movement);
  const movedDistance = Math.abs(nextX - gameState.moverX);

  gameState.moverX = nextX;
  gameState.energy = Math.min(
    energy.maximum,
    Math.max(
      0,
      gameState.energy + energy.refillPerSecond * deltaSeconds
        - movedDistance * energy.moveCostPerPixel
    )
  );
}

function updateStorms(deltaSeconds) {
  const level = getCurrentLevel();

  if (gameState.stormPhase === "idle" && gameState.elapsedSeconds >= gameState.nextStormAt) {
    gameState.stormPhase = "warning";
    gameState.stormRemainingSeconds = GAMEPLAY_CONFIG.storm.warningSeconds;
    gameState.nextStormAt += level.stormGapSeconds;
  }

  if (gameState.stormPhase === "warning") {
    gameState.stormRemainingSeconds = Math.max(0, gameState.stormRemainingSeconds - deltaSeconds);
    if (gameState.stormRemainingSeconds === 0) {
      gameState.stormPhase = "active";
      gameState.stormRemainingSeconds = GAMEPLAY_CONFIG.storm.activeSeconds;
    }
  } else if (gameState.stormPhase === "active") {
    gameState.stormRemainingSeconds = Math.max(0, gameState.stormRemainingSeconds - deltaSeconds);
    if (gameState.stormRemainingSeconds === 0) {
      gameState.stormPhase = "idle";
    }
  }
}


function update(deltaSeconds) {
  gameState.animationSeconds += deltaSeconds;
  if (gameState.phase !== "playing") {
    return;
  }

  const level = getCurrentLevel();
  gameState.elapsedSeconds += deltaSeconds;
  updateStorms(deltaSeconds);
  updateMover(deltaSeconds);
  gameState.pressure = Math.max(
    GAMEPLAY_CONFIG.pressure.start,
    gameState.pressure - level.pressureVentPerSecond * deltaSeconds
  );
  updateRipples(deltaSeconds);
  gameState.remainingSeconds = Math.max(0, level.durationSeconds - gameState.elapsedSeconds);

  if (gameState.pressure > GAMEPLAY_CONFIG.pressure.redline) {
    gameState.phase = "lost";
    gameState.endReason = "Pressure rose above the 40% redline.";
  } else if (gameState.remainingSeconds <= 0) {
    gameState.phase = "won";
    gameState.endReason = "You kept Pressure below redline for one minute.";
  }
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();

  if (key === "r") {
    restartLevel();
    return;
  }

  if (gameState.phase === "preference") {
    if (key === "enter") {
      gameState.phase = "tutorial";
      gameState.tutorialStep = 0;
    } else if (key === "s") {
      gameState.phase = "playing";
    }
    return;
  }

  if (gameState.phase === "tutorial") {
    if (key === "enter") {
      if (gameState.tutorialStep < 2) {
        gameState.tutorialStep += 1;
      } else {
        gameState.phase = "playing";
      }
    } else if (key === "s") {
      gameState.phase = "playing";
    }
    return;
  }

  if (gameState.phase === "lost" && (key === " " || key === "space")) {
    restartLevel();
    return;
  }

  if (gameState.phase !== "playing") {
    if (key === "enter" && gameState.phase === "won"
      && gameState.levelIndex < GAMEPLAY_CONFIG.levels.length - 1) {
        gameState.levelIndex += 1;
        restartLevel();
    }
    return;
  }

  if (key === "a" || key === "arrowleft") {
    gameState.moveDirection = -1;
  } else if (key === "d" || key === "arrowright") {
    gameState.moveDirection = 1;
  }
}

function handleKeyUp(event) {
  const key = event.key.toLowerCase();
  if ((key === "a" || key === "arrowleft") && gameState.moveDirection < 0) {
    gameState.moveDirection = 0;
  } else if ((key === "d" || key === "arrowright") && gameState.moveDirection > 0) {
    gameState.moveDirection = 0;
  }
}

function draw() {
  context.fillStyle = "#102235";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#f4f1de";
  context.font = "bold 32px sans-serif";
  context.fillText("Azimuth Needle", 40, 70);

  context.font = "18px sans-serif";
  context.fillText(`Elapsed: ${gameState.elapsedSeconds.toFixed(1)} seconds`, 560, 80);
  context.fillText(`Level ${gameState.levelIndex + 1}: ${getCurrentLevel().name}`, 24, 195);
  context.fillText(`Intensity ${getCurrentIntensity()}`, 560, 212);

  drawPressureGauge();
  drawEnergyGauge();
  drawInstructions();
  drawChannels();
  drawRipples();
  drawMover();
  drawStormBanner();
  context.fillStyle = "#f4f1de";
  context.font = "16px sans-serif";
  context.fillText(`Time ${Math.ceil(gameState.remainingSeconds)}s`, 560, 102);
  drawEndOverlay();
  drawIntroScreens();
  drawControlsStrip();
}

function gameLoop(frameTime) {
  const deltaSeconds = lastFrameTime === null
    ? 0
    : (frameTime - lastFrameTime) / 1000;

  lastFrameTime = frameTime;
  update(deltaSeconds);
  draw();
  requestAnimationFrame(gameLoop);
}

canvas.addEventListener("click", handleCanvasClick);
canvas.addEventListener("pointermove", handlePointerMove);
document.addEventListener("keydown", handleKeyDown);
document.addEventListener("keyup", handleKeyUp);
requestAnimationFrame(gameLoop);
