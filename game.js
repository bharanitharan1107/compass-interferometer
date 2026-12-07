const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");
context.letterSpacing = "1px";
const roundCompassBadge = document.getElementById("roundCompassBadge");
const squareCompassBadge = document.getElementById("squareCompassBadge");
const welcomeCompass = document.getElementById("welcomeCompass");
const welcomeScreen = document.getElementById("welcomeScreen");
const soundOnButton = document.getElementById("soundOnButton");
const soundOffButton = document.getElementById("soundOffButton");
const soundToggleButton = document.getElementById("soundToggleButton");
const statusLine = document.getElementById("statusLine");
const screenFlash = document.getElementById("screenFlash");

let soundEnabled = true;
let lastStatusText = "";
let audioContext = null;
let masterGain = null;

const SOUND_CONFIG = {
  masterVolume: 0.14,
  mutedVolume: 0,
  envelopeFloor: 0.0001,
  attackSeconds: 0.015,
  effects: {
    cancel: {
      waveform: "square",
      startFrequency: 620,
      endFrequency: 920,
      durationSeconds: 0.12,
      volume: 0.12,
    },
    leak: {
      waveform: "sawtooth",
      startFrequency: 220,
      endFrequency: 70,
      durationSeconds: 0.28,
      volume: 0.1,
    },
    storm: {
      waveform: "square",
      startFrequency: 360,
      endFrequency: 580,
      durationSeconds: 0.2,
      volume: 0.09,
    },
    win: {
      waveform: "square",
      startFrequency: 440,
      endFrequency: 880,
      durationSeconds: 0.32,
      volume: 0.1,
    },
    fail: {
      waveform: "sawtooth",
      startFrequency: 180,
      endFrequency: 65,
      durationSeconds: 0.4,
      volume: 0.1,
    },
  },
};

function updateSoundToggle() {
  soundToggleButton.setAttribute("aria-pressed", String(soundEnabled));
  soundToggleButton.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
  soundToggleButton.textContent = soundEnabled ? "SND +" : "SND -";
}

function syncSoundOutput() {
  if (!soundEnabled) {
    if (masterGain) {
      masterGain.gain.setValueAtTime(SOUND_CONFIG.mutedVolume, audioContext.currentTime);
    }
    updateSoundToggle();
    return;
  }

  if (!audioContext) {
    audioContext = new window.AudioContext();
    masterGain = audioContext.createGain();
    masterGain.connect(audioContext.destination);
  }
  masterGain.gain.setValueAtTime(SOUND_CONFIG.masterVolume, audioContext.currentTime);
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(error => {
      soundEnabled = false;
      masterGain.gain.setValueAtTime(SOUND_CONFIG.mutedVolume, audioContext.currentTime);
      updateSoundToggle();
      console.error("Unable to resume Web Audio.", error);
    });
  }
  updateSoundToggle();
}

function playSound(effectName) {
  if (!soundEnabled || !audioContext || audioContext.state !== "running") {
    return;
  }

  const effect = SOUND_CONFIG.effects[effectName];
  const startTime = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const effectGain = audioContext.createGain();
  oscillator.type = effect.waveform;
  oscillator.frequency.setValueAtTime(effect.startFrequency, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(
    effect.endFrequency,
    startTime + effect.durationSeconds
  );
  effectGain.gain.setValueAtTime(SOUND_CONFIG.envelopeFloor, startTime);
  effectGain.gain.exponentialRampToValueAtTime(
    effect.volume,
    startTime + SOUND_CONFIG.attackSeconds
  );
  effectGain.gain.exponentialRampToValueAtTime(
    SOUND_CONFIG.envelopeFloor,
    startTime + effect.durationSeconds
  );
  oscillator.connect(effectGain);
  effectGain.connect(masterGain);
  oscillator.start(startTime);
  oscillator.stop(startTime + effect.durationSeconds);
}

updateSoundToggle();

function createCompassPixelGrid() {
  const grid = Array.from({ length: 16 }, () => Array(16).fill(""));
  const center = 7.5;

  for (let y = 0; y < 16; y += 1) {
    for (let x = 0; x < 16; x += 1) {
      const distanceFromCenter = (x - center) ** 2 + (y - center) ** 2;
      if (distanceFromCenter >= 36 && distanceFromCenter <= 56) {
        grid[y][x] = "ring";
      }
    }
  }

  for (let offset = 2; offset <= 5; offset += 1) {
    grid[offset][7] = "mark";
    grid[15 - offset][8] = "mark";
    grid[7][offset] = "mark";
    grid[8][15 - offset] = "mark";
  }

  [[7, 7], [8, 6], [9, 5], [10, 4], [11, 3]].forEach(([x, y]) => {
    grid[y][x] = "needle";
  });
  [[8, 8], [7, 9], [6, 10], [5, 11]].forEach(([x, y]) => {
    grid[y][x] = "tail";
  });
  grid[7][8] = "center";

  return grid;
}

function drawCompassBadge(badgeCanvas, colors, hasBackground) {
  const badgeContext = badgeCanvas.getContext("2d");
  const pixelGrid = createCompassPixelGrid();
  badgeContext.imageSmoothingEnabled = false;
  badgeContext.clearRect(0, 0, badgeCanvas.width, badgeCanvas.height);

  if (hasBackground) {
    badgeContext.fillStyle = colors.background;
    badgeContext.fillRect(0, 0, badgeCanvas.width, badgeCanvas.height);
  }

  pixelGrid.forEach((row, y) => {
    row.forEach((pixel, x) => {
      if (pixel) {
        badgeContext.fillStyle = colors[pixel];
        badgeContext.fillRect(x, y, 1, 1);
      }
    });
  });
}

drawCompassBadge(roundCompassBadge, {
  background: "#152c48",
  ring: "#ffb347",
  mark: "#6fe0ff",
  needle: "#f5f8ff",
  tail: "#ffb347",
  center: "#f5f8ff",
}, true);
drawCompassBadge(squareCompassBadge, {
  background: "#f5f8ff",
  ring: "#0d2d4d",
  mark: "#2677a8",
  needle: "#0d2d4d",
  tail: "#2677a8",
  center: "#0d2d4d",
}, true);
drawCompassBadge(welcomeCompass, {
  background: "#152c48",
  ring: "#ffb347",
  mark: "#6fe0ff",
  needle: "#f5f8ff",
  tail: "#ffb347",
  center: "#f5f8ff",
}, true);

function startFromWelcome(enableSound) {
  soundEnabled = enableSound;
  soundOnButton.classList.toggle("is-selected", enableSound);
  soundOffButton.classList.toggle("is-selected", !enableSound);
  syncSoundOutput();
  welcomeScreen.hidden = true;
  restartLevel();
}

soundOnButton.addEventListener("click", () => startFromWelcome(true));
soundOffButton.addEventListener("click", () => startFromWelcome(false));
soundToggleButton.addEventListener("click", () => {
  soundEnabled = !soundEnabled;
  syncSoundOutput();
});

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
    lowWarningThreshold: 15,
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
    largeCoreRadius: 3,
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
    firstLevelLines: ["Slide the white", "bar under each", "ripple", "to cancel it."],
    left: 24,
    top: 235,
    lineSpacing: 18,
    fontSize: 15,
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
  eventFeedback: {
    durationSeconds: 1.2,
    banner: {
      width: 320,
      height: 28,
      top: 510,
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

const HUD_CONFIG = {
  progress: {
    left: 24,
    top: 46,
    width: 752,
    height: 12,
    segmentCount: 10,
    segmentGap: 6,
  },
  energy: {
    left: 24,
    top: 520,
    width: 220,
    height: 16,
    segmentCount: 10,
    segmentGap: 4,
    labelOffset: 8,
  },
  levelLabel: {
    left: 24,
    top: 30,
  },
  timeLabel: {
    right: 776,
    top: 30,
  },
  pressureGauge: {
    centerX: 660,
    centerY: 300,
    radius: 68,
    blockCount: 21,
    blockSize: 8,
    redlineBlockSize: 12,
    needleLength: 54,
    needleSteps: 14,
    needlePixelSize: 4,
    hubSize: 10,
    valueLabelOffset: 28,
    redlineLabelOffset: 50,
  },
  effects: {
    stormTintAlpha: 0.18,
    rippleRotation: Math.PI / 4,
    rippleLayers: 3,
    rippleLayerScale: 0.62,
    rippleLineWidth: 2,
    burstMinimumSize: 8,
    burstMaximumSize: 52,
    burstLayerGap: 12,
    burstLayers: 3,
    burstLineWidth: 2,
  },
  card: {
    left: 100,
    top: 140,
    width: 600,
    height: 320,
    borderWidth: 3,
  },
};

canvas.width = GAMEPLAY_CONFIG.canvas.width;
canvas.height = GAMEPLAY_CONFIG.canvas.height;

const gameState = {
  elapsedSeconds: 0,
  levelIndex: 0,
  ripples: [],
  nextRippleSpawnAt: 0,
  moverX: (GAMEPLAY_CONFIG.channel.left + GAMEPLAY_CONFIG.channel.right) / 2,
  targetMoverX: (GAMEPLAY_CONFIG.channel.left + GAMEPLAY_CONFIG.channel.right) / 2,
  moveDirection: 0,
  moveLeftHeld: false,
  moveRightHeld: false,
  pressure: GAMEPLAY_CONFIG.pressure.start,
  energy: GAMEPLAY_CONFIG.energy.start,
  stormPhase: "idle",
  stormRemainingSeconds: 0,
  nextStormAt: GAMEPLAY_CONFIG.levels[0].firstStormSeconds,
  eventMessage: "",
  eventType: "",
  eventRemainingSeconds: 0,
  eventX: 0,
  eventY: 0,
  remainingSeconds: GAMEPLAY_CONFIG.levels[0].durationSeconds,
  phase: "intro",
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

function getThemeColor(token) {
  return getComputedStyle(document.documentElement).getPropertyValue(token).trim();
}

function drawText(text, x, y, maxWidth) {
  const label = String(text).toUpperCase();
  if (maxWidth === undefined) {
    context.fillText(label, x, y);
  } else {
    context.fillText(label, x, y, maxWidth);
  }
}

function drawChannels() {
  const channel = GAMEPLAY_CONFIG.channel;
  const width = channel.right - channel.left;
  const height = channel.bottom - channel.top;
  const centerX = channel.left + width / 2;

  context.fillStyle = "#0b1c29";
  context.fillRect(channel.left, channel.top, width, height);
  if (gameState.stormPhase === "active") {
    context.save();
    context.globalAlpha = HUD_CONFIG.effects.stormTintAlpha;
    context.fillStyle = getThemeColor("--storm-color");
    context.fillRect(channel.left, channel.top, width, height);
    context.restore();
  }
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
  context.font = '14px "Silkscreen", "Courier New", monospace';
  drawText("RIPPLE CHANNEL", channel.left + 12, channel.top + 24);
}

function drawMover() {
  const mover = GAMEPLAY_CONFIG.mover;
  context.fillStyle = "#e7f2ef";
  const left = Math.round(gameState.moverX - mover.width / 2);
  const top = Math.round(GAMEPLAY_CONFIG.channel.splitterY - mover.height / 2);
  context.fillRect(
    left,
    top,
    mover.width,
    mover.height
  );
  context.fillStyle = getThemeColor("--screen-accent-color");
  context.fillRect(Math.round(gameState.moverX - 2), top, 4, Math.min(4, mover.height));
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
        playSound("cancel");
        gameState.eventMessage = "RIPPLE CANCELLED";
        gameState.eventType = "cancelled";
        gameState.eventX = Math.round(ripple.x);
        gameState.eventY = Math.round(ripple.y);
        gameState.eventRemainingSeconds = GAMEPLAY_CONFIG.eventFeedback.durationSeconds;
        return false;
      }
      playSound("leak");
      gameState.pressure += GAMEPLAY_CONFIG.pressure.leakPerRipple;
      gameState.eventMessage = `LEAKED RIPPLE: +${GAMEPLAY_CONFIG.pressure.leakPerRipple}% PRESSURE`;
      gameState.eventType = "leak";
      gameState.eventX = Math.round(ripple.x);
      gameState.eventY = Math.round(ripple.y);
      gameState.eventRemainingSeconds = GAMEPLAY_CONFIG.eventFeedback.durationSeconds;
    }

    return ripple.y - ripple.radius <= channel.bottom;
  });
}

function drawRipples() {
  gameState.ripples.forEach(ripple => {
    const isLarge = ripple.radius === getCurrentLevel().largeRippleRadius;
    const colorToken = isLarge ? "--ripple-large" : "--ripple-small";
    const centerX = Math.round(ripple.x);
    const centerY = Math.round(ripple.y);
    const rotation = HUD_CONFIG.effects.rippleRotation;
    const maximumSize = Math.round(ripple.radius * 2);
    context.save();
    context.translate(centerX, centerY);
    context.rotate(rotation);
    context.strokeStyle = getThemeColor(colorToken);
    context.lineWidth = HUD_CONFIG.effects.rippleLineWidth;

    for (let layer = 0; layer < HUD_CONFIG.effects.rippleLayers; layer += 1) {
      const size = Math.round(maximumSize * HUD_CONFIG.effects.rippleLayerScale ** layer);
      context.strokeRect(-Math.floor(size / 2), -Math.floor(size / 2), size, size);
    }

    context.restore();
  });
}

function drawEventBurst() {
  if (gameState.eventRemainingSeconds <= 0) {
    return;
  }

  const effect = HUD_CONFIG.effects;
  const totalDuration = GAMEPLAY_CONFIG.eventFeedback.durationSeconds;
  const progress = 1 - gameState.eventRemainingSeconds / totalDuration;
  const size = effect.burstMinimumSize
    + Math.round((effect.burstMaximumSize - effect.burstMinimumSize) * progress);
  const colorToken = gameState.eventType === "leak" ? "--leak-flash" : "--cancel-flash";
  context.save();
  context.strokeStyle = getThemeColor(colorToken);
  context.lineWidth = effect.burstLineWidth;

  for (let layer = 0; layer < effect.burstLayers; layer += 1) {
    const layerSize = Math.max(effect.burstMinimumSize / 2, size - effect.burstLayerGap * layer);
    const pixelSize = Math.round(layerSize / 2) * 2;
    context.strokeRect(
      Math.round(gameState.eventX - pixelSize / 2),
      Math.round(gameState.eventY - pixelSize / 2),
      pixelSize,
      pixelSize
    );
  }

  context.restore();
}

function drawPressureGauge() {
  const pressure = GAMEPLAY_CONFIG.pressure;
  const gauge = HUD_CONFIG.pressureGauge;
  const greenColor = getThemeColor("--cancel-flash");
  const amberColor = getThemeColor("--warning-color");
  const dangerColor = getThemeColor("--danger-color");
  const needleColor = getThemeColor("--screen-text-color");
  const clampedPressure = Math.max(pressure.start, Math.min(gameState.pressure, pressure.gaugeMaximum));
  const pressureRatio = clampedPressure / pressure.gaugeMaximum;
  const needleAngle = Math.PI + pressureRatio * Math.PI;
  const redlineRatio = pressure.redline / pressure.gaugeMaximum;
  const redlineAngle = Math.PI + redlineRatio * Math.PI;

  for (let block = 0; block < gauge.blockCount; block += 1) {
    const blockRatio = block / (gauge.blockCount - 1);
    const blockPressure = blockRatio * pressure.gaugeMaximum;
    const angle = Math.PI + blockRatio * Math.PI;
    const x = Math.round(gauge.centerX + Math.cos(angle) * gauge.radius);
    const y = Math.round(gauge.centerY + Math.sin(angle) * gauge.radius);
    const blockColor = blockPressure <= pressure.greenMaximum
      ? greenColor
      : blockPressure <= pressure.redline
        ? amberColor
        : dangerColor;
    context.fillStyle = blockColor;
    context.fillRect(
      x - gauge.blockSize / 2,
      y - gauge.blockSize / 2,
      gauge.blockSize,
      gauge.blockSize
    );
  }

  const redlineX = Math.round(gauge.centerX + Math.cos(redlineAngle) * gauge.radius);
  const redlineY = Math.round(gauge.centerY + Math.sin(redlineAngle) * gauge.radius);
  context.fillStyle = dangerColor;
  context.fillRect(
    redlineX - gauge.redlineBlockSize / 2,
    redlineY - gauge.redlineBlockSize / 2,
    gauge.redlineBlockSize,
    gauge.redlineBlockSize
  );

  for (let step = 0; step <= gauge.needleSteps; step += 1) {
    const distance = gauge.needleLength * step / gauge.needleSteps;
    const x = Math.round(gauge.centerX + Math.cos(needleAngle) * distance);
    const y = Math.round(gauge.centerY + Math.sin(needleAngle) * distance);
    context.fillStyle = needleColor;
    context.fillRect(
      x - gauge.needlePixelSize / 2,
      y - gauge.needlePixelSize / 2,
      gauge.needlePixelSize,
      gauge.needlePixelSize
    );
  }

  context.fillStyle = needleColor;
  context.fillRect(
    gauge.centerX - gauge.hubSize / 2,
    gauge.centerY - gauge.hubSize / 2,
    gauge.hubSize,
    gauge.hubSize
  );
  context.textAlign = "center";
  context.font = 'bold 16px "Silkscreen", "Courier New", monospace';
  context.fillStyle = needleColor;
  drawText(`Pressure ${Math.round(gameState.pressure)}%`,
    gauge.centerX, gauge.centerY + gauge.valueLabelOffset);
  context.font = 'bold 12px "Silkscreen", "Courier New", monospace';
  context.fillStyle = dangerColor;
  drawText(
    `REDLINE ${pressure.redline}%`,
    gauge.centerX,
    gauge.centerY + gauge.redlineLabelOffset
  );
  context.textAlign = "left";
}

function drawEnergyGauge() {
  const energy = GAMEPLAY_CONFIG.energy;
  const bar = HUD_CONFIG.energy;
  const segmentWidth = (bar.width - bar.segmentGap * (bar.segmentCount - 1)) / bar.segmentCount;
  const filledSegments = Math.ceil(gameState.energy / energy.maximum * bar.segmentCount);
  const barColor = gameState.energy <= 0
    ? "#ff675e"
    : gameState.energy <= energy.lowWarningThreshold
      ? "#d3a255"
      : "#3eaaa0";

  context.fillStyle = "#f4f1de";
  context.font = '16px "Silkscreen", "Courier New", monospace';
  const slowLabel = gameState.energy <= 0 ? " · Movement slowed" : "";
  drawText(
    `Energy ${Math.round(gameState.energy)}%${slowLabel}`,
    bar.left,
    bar.top - bar.labelOffset
  );
  for (let segment = 0; segment < bar.segmentCount; segment += 1) {
    const x = Math.round(bar.left + segment * (segmentWidth + bar.segmentGap));
    context.fillStyle = segment < filledSegments ? barColor : "#233947";
    context.fillRect(x, bar.top, Math.round(segmentWidth), bar.height);
    context.strokeStyle = "#0d2d4d";
    context.lineWidth = 2;
    context.strokeRect(x, bar.top, Math.round(segmentWidth), bar.height);
  }
}

function drawProgressBar() {
  const bar = HUD_CONFIG.progress;
  const level = getCurrentLevel();
  const progress = Math.min(1, gameState.elapsedSeconds / level.durationSeconds);
  const filledSegments = Math.floor(progress * bar.segmentCount);
  const segmentWidth = (bar.width - bar.segmentGap * (bar.segmentCount - 1)) / bar.segmentCount;

  for (let segment = 0; segment < bar.segmentCount; segment += 1) {
    const x = Math.round(bar.left + segment * (segmentWidth + bar.segmentGap));
    context.fillStyle = segment < filledSegments ? "#8fe3ff" : "#233947";
    context.fillRect(x, bar.top, Math.round(segmentWidth), bar.height);
    context.strokeStyle = "#0d2d4d";
    context.lineWidth = 2;
    context.strokeRect(x, bar.top, Math.round(segmentWidth), bar.height);
  }
}

function drawPhaseOverlay() {
  const isIntro = gameState.phase === "intro";
  const isEndCard = gameState.phase === "won"
    || gameState.phase === "lost"
    || gameState.phase === "final";
  if (!isIntro && !isEndCard) {
    return;
  }

  const card = HUD_CONFIG.card;
  context.fillStyle = getThemeColor("--card-backdrop");
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.fillStyle = getThemeColor("--card-background");
  context.fillRect(card.left, card.top, card.width, card.height);
  context.strokeStyle = getThemeColor("--screen-accent-color");
  context.lineWidth = card.borderWidth;
  context.strokeRect(card.left, card.top, card.width, card.height);
  context.textAlign = "center";
  context.fillStyle = getThemeColor("--screen-accent-color");

  if (isIntro) {
    const level = getCurrentLevel();
    context.font = '16px "Silkscreen", "Courier New", monospace';
    drawText(`LEVEL ${gameState.levelIndex + 1} BRIEFING`, canvas.width / 2, 190, card.width - 40);
    context.font = 'bold 34px "Silkscreen", "Courier New", monospace';
    drawText(level.name, canvas.width / 2, 245, card.width - 40);
    context.fillStyle = getThemeColor("--screen-text-color");
    context.font = '20px "Silkscreen", "Courier New", monospace';
    drawText(level.objective[0], canvas.width / 2, 300, card.width - 40);
    drawText(level.objective[1], canvas.width / 2, 334, card.width - 40);
    context.font = '16px "Silkscreen", "Courier New", monospace';
    drawText("ENTER OR CLICK TO BEGIN", canvas.width / 2, 405, card.width - 40);
  } else {
    const title = gameState.phase === "lost"
      ? "Level failed"
      : gameState.phase === "final"
        ? `All ${GAMEPLAY_CONFIG.levels.length} levels cleared`
        : "Level cleared";
    const prompt = gameState.phase === "lost"
      ? "Press Space, R, or click to retry this level"
      : gameState.phase === "final"
        ? "Press Enter to play again from Level 1"
        : "Press Enter to continue";
    context.fillStyle = gameState.phase === "lost" ? "#ff8178" : "#62d68b";
    context.fillStyle = getThemeColor("--screen-accent-color");
    context.font = 'bold 38px "Silkscreen", "Courier New", monospace';
    drawText(title, canvas.width / 2, 245, card.width - 40);
    context.fillStyle = getThemeColor("--screen-text-color");
    context.font = '20px "Silkscreen", "Courier New", monospace';
    drawText(gameState.endReason, canvas.width / 2, 295, card.width - 40);
    drawText(prompt, canvas.width / 2, 355, card.width - 40);
  }

  context.textAlign = "left";
}

function drawInstructions() {
  if (gameState.levelIndex !== 0 || gameState.elapsedSeconds >= GAMEPLAY_CONFIG.hint.firstLevelSeconds) {
    return;
  }
  context.fillStyle = "#f4f1de";
  context.font = `bold ${GAMEPLAY_CONFIG.hint.fontSize}px "Silkscreen", "Courier New", monospace`;
  GAMEPLAY_CONFIG.hint.firstLevelLines.forEach((line, index) => {
    drawText(
      line,
      GAMEPLAY_CONFIG.hint.left,
      GAMEPLAY_CONFIG.hint.top + index * GAMEPLAY_CONFIG.hint.lineSpacing
    );
  });
}

function drawStormBanner() {
  const banner = GAMEPLAY_CONFIG.storm.banner;
  const isIdle = gameState.stormPhase === "idle";
  const phaseLabel = isIdle
    ? "NEXT STORM IN"
    : gameState.stormPhase === "warning"
      ? "STORM INCOMING"
      : "DECLINATION STORM ACTIVE";
  const secondsRemaining = isIdle
    ? Math.max(0, gameState.nextStormAt - gameState.elapsedSeconds)
    : gameState.stormRemainingSeconds;
  const text = `${phaseLabel} ${secondsRemaining.toFixed(1)}s`;
  context.fillStyle = isIdle
    ? "#173843"
    : gameState.stormPhase === "warning"
      ? "#8f6030"
      : "#7f3b39";
  context.fillRect((canvas.width - banner.width) / 2, banner.top, banner.width, banner.height);
  context.fillStyle = "#f4f1de";
  context.font = 'bold 16px "Silkscreen", "Courier New", monospace';
  context.textAlign = "center";
  drawText(text, canvas.width / 2, banner.top + 22);
  context.textAlign = "left";
}

function drawEventBanner() {
  if (gameState.eventRemainingSeconds <= 0) {
    return;
  }

  const banner = GAMEPLAY_CONFIG.eventFeedback.banner;
  const color = gameState.eventType === "leak" ? "#7f3b39" : "#286c60";
  context.fillStyle = color;
  context.fillRect((canvas.width - banner.width) / 2, banner.top, banner.width, banner.height);
  context.fillStyle = "#f4f1de";
  context.font = 'bold 14px "Silkscreen", "Courier New", monospace';
  context.textAlign = "center";
  drawText(gameState.eventMessage, canvas.width / 2, banner.top + 19);
  context.textAlign = "left";
}

function updateStatusLine() {
  let message;

  if (!welcomeScreen.hidden) {
    message = "Select sound option";
  } else if (gameState.phase === "lost") {
    message = "Level failed · R to retry";
  } else if (gameState.phase === "won") {
    message = "Level cleared · Enter or click to continue";
  } else if (gameState.phase === "final") {
    message = "All levels cleared · Enter to play again";
  } else if (gameState.phase === "intro") {
    message = `Level ${gameState.levelIndex + 1} · Press Enter to begin`;
  } else if (gameState.stormPhase === "warning") {
    message = "Storm incoming";
  } else if (gameState.stormPhase === "active") {
    message = "Declination storm active";
  } else if (gameState.eventRemainingSeconds > 0) {
    message = gameState.eventType === "leak" ? gameState.eventMessage : "Ripple cancelled";
  } else {
    message = `Level ${gameState.levelIndex + 1} · Keep pressure under ${GAMEPLAY_CONFIG.pressure.redline}%`;
  }

  if (message !== lastStatusText) {
    statusLine.textContent = message;
    lastStatusText = message;
  }
}

function drawControlsStrip() {
  context.fillStyle = "#091622";
  context.fillRect(0, 558, canvas.width, 42);
  context.fillStyle = "#d7e4dc";
  context.font = '11px "Silkscreen", "Courier New", monospace';
  drawText("Mouse: move splitter    Left/Right or A/D: move", 18, 570);
  drawText("R: restart current level    Enter: begin / continue", 18, 584);
  drawText("Space or click: retry after failure", 18, 598);
}

function restartLevel() {
  gameState.elapsedSeconds = 0;
  gameState.moverX = (GAMEPLAY_CONFIG.channel.left + GAMEPLAY_CONFIG.channel.right) / 2;
  gameState.targetMoverX = gameState.moverX;
  gameState.moveDirection = 0;
  gameState.moveLeftHeld = false;
  gameState.moveRightHeld = false;
  gameState.ripples = [];
  gameState.nextRippleSpawnAt = 0;
  gameState.pressure = GAMEPLAY_CONFIG.pressure.start;
  gameState.energy = GAMEPLAY_CONFIG.energy.start;
  gameState.stormPhase = "idle";
  gameState.stormRemainingSeconds = 0;
  gameState.nextStormAt = getCurrentLevel().firstStormSeconds;
  gameState.eventMessage = "";
  gameState.eventType = "";
  gameState.eventRemainingSeconds = 0;
  gameState.eventX = 0;
  gameState.eventY = 0;
  gameState.remainingSeconds = getCurrentLevel().durationSeconds;
  gameState.phase = "playing";
  gameState.endReason = "";
}

function handleCanvasClick(event) {
  if (gameState.phase === "lost") {
    restartLevel();
  } else if (gameState.phase === "intro") {
    restartLevel();
  } else if (gameState.phase === "won") {
    continueAfterClear();
  } else if (gameState.phase === "final") {
    gameState.levelIndex = 0;
    showLevelIntro();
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
    gameState.moveLeftHeld = false;
    gameState.moveRightHeld = false;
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

function updateMoveDirection() {
  gameState.moveDirection = Number(gameState.moveRightHeld) - Number(gameState.moveLeftHeld);
}

function updateStorms(deltaSeconds) {
  const level = getCurrentLevel();

  if (gameState.stormPhase === "idle" && gameState.elapsedSeconds >= gameState.nextStormAt) {
    playSound("storm");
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
  if (gameState.phase !== "playing") {
    return;
  }

  const level = getCurrentLevel();
  gameState.elapsedSeconds += deltaSeconds;
  gameState.eventRemainingSeconds = Math.max(0, gameState.eventRemainingSeconds - deltaSeconds);
  updateStorms(deltaSeconds);
  updateMover(deltaSeconds);
  gameState.pressure = Math.max(
    GAMEPLAY_CONFIG.pressure.start,
    gameState.pressure - level.pressureVentPerSecond * deltaSeconds
  );
  updateRipples(deltaSeconds);
  gameState.remainingSeconds = Math.max(0, level.durationSeconds - gameState.elapsedSeconds);

  if (gameState.pressure > GAMEPLAY_CONFIG.pressure.redline) {
    playSound("fail");
    gameState.phase = "lost";
    gameState.endReason = `Pressure rose above the ${GAMEPLAY_CONFIG.pressure.redline}% redline.`;
  } else if (gameState.remainingSeconds <= 0) {
    playSound("win");
    gameState.phase = "won";
    gameState.endReason = "You kept Pressure below redline for the full route.";
  }
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();

  if (!welcomeScreen.hidden) {
    return;
  }

  if (key === "r") {
    restartLevel();
    return;
  }

  if (gameState.phase === "intro") {
    if (key === "enter") {
      restartLevel();
    }
    return;
  }

  if (gameState.phase === "lost" && (key === " " || key === "space")) {
    restartLevel();
    return;
  }

  if (gameState.phase !== "playing") {
    if (key === "enter" && gameState.phase === "won") {
      continueAfterClear();
    } else if (key === "enter" && gameState.phase === "final") {
      gameState.levelIndex = 0;
      showLevelIntro();
    }
    return;
  }

  if (key === "a" || key === "arrowleft") {
    gameState.moveLeftHeld = true;
    updateMoveDirection();
    if (key === "arrowleft") {
      event.preventDefault();
    }
  } else if (key === "d" || key === "arrowright") {
    gameState.moveRightHeld = true;
    updateMoveDirection();
    if (key === "arrowright") {
      event.preventDefault();
    }
  }
}

function showLevelIntro() {
  restartLevel();
  gameState.phase = "intro";
}

function continueAfterClear() {
  if (gameState.levelIndex < GAMEPLAY_CONFIG.levels.length - 1) {
    gameState.levelIndex += 1;
    showLevelIntro();
  } else {
    gameState.phase = "final";
    gameState.endReason = "Every route stayed below redline for its full timer.";
  }
}

function handleKeyUp(event) {
  const key = event.key.toLowerCase();
  if (key === "a" || key === "arrowleft") {
    gameState.moveLeftHeld = false;
    updateMoveDirection();
    if (key === "arrowleft") {
      event.preventDefault();
    }
  } else if (key === "d" || key === "arrowright") {
    gameState.moveRightHeld = false;
    updateMoveDirection();
    if (key === "arrowright") {
      event.preventDefault();
    }
  }
}

function handleInputBlur() {
  gameState.moveDirection = 0;
  gameState.moveLeftHeld = false;
  gameState.moveRightHeld = false;
  gameState.targetMoverX = gameState.moverX;
}

function draw() {
  updateStatusLine();
  context.fillStyle = "#102235";
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = "#f4f1de";
  context.font = '18px "Silkscreen", "Courier New", monospace';
  drawText(`Level ${gameState.levelIndex + 1}: ${getCurrentLevel().name}`,
    HUD_CONFIG.levelLabel.left, HUD_CONFIG.levelLabel.top);
  context.textAlign = "right";
  drawText(`Time ${Math.ceil(gameState.remainingSeconds)}s`,
    HUD_CONFIG.timeLabel.right, HUD_CONFIG.timeLabel.top);
  context.textAlign = "left";
  drawProgressBar();
  context.fillStyle = "#f4f1de";
  drawText(`Intensity ${getCurrentIntensity()}`, 560, 212);

  drawPressureGauge();
  drawEnergyGauge();
  drawInstructions();
  drawChannels();
  drawRipples();
  drawEventBurst();
  drawMover();
  drawStormBanner();
  drawEventBanner();
  screenFlash.hidden = gameState.phase !== "playing"
    || gameState.eventType !== "leak"
    || gameState.eventRemainingSeconds <= 0;
  drawPhaseOverlay();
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
window.addEventListener("blur", handleInputBlur);
requestAnimationFrame(gameLoop);
