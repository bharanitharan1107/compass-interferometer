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

function updateSoundToggle() {
  soundToggleButton.setAttribute("aria-pressed", String(soundEnabled));
  soundToggleButton.setAttribute("aria-label", soundEnabled ? "Turn sound off" : "Turn sound on");
  soundToggleButton.textContent = soundEnabled ? "SND +" : "SND -";
}

function syncSoundOutput() {
  if (!soundEnabled) {
    if (masterGain) {
      masterGain.gain.setValueAtTime(LEVELS.audio.mutedVolume, audioContext.currentTime);
    }
    updateSoundToggle();
    return;
  }

  if (!audioContext) {
    audioContext = new window.AudioContext();
    masterGain = audioContext.createGain();
    masterGain.connect(audioContext.destination);
  }
  masterGain.gain.setValueAtTime(LEVELS.audio.masterVolume, audioContext.currentTime);
  if (audioContext.state === "suspended") {
    audioContext.resume().catch(error => {
      soundEnabled = false;
      masterGain.gain.setValueAtTime(LEVELS.audio.mutedVolume, audioContext.currentTime);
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

  const effect = LEVELS.audio.effects[effectName];
  const startTime = audioContext.currentTime;
  const oscillator = audioContext.createOscillator();
  const effectGain = audioContext.createGain();
  oscillator.type = effect.waveform;
  oscillator.frequency.setValueAtTime(effect.startFrequency, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(
    effect.endFrequency,
    startTime + effect.durationSeconds
  );
  effectGain.gain.setValueAtTime(LEVELS.audio.envelopeFloor, startTime);
  effectGain.gain.exponentialRampToValueAtTime(
    effect.volume,
    startTime + LEVELS.audio.attackSeconds
  );
  effectGain.gain.exponentialRampToValueAtTime(
    LEVELS.audio.envelopeFloor,
    startTime + effect.durationSeconds
  );
  oscillator.connect(effectGain);
  effectGain.connect(masterGain);
  oscillator.start(startTime);
  oscillator.stop(startTime + effect.durationSeconds);
}

updateSoundToggle();

function createCompassPixelGrid() {
  const compass = LEVELS.art.compass;
  const grid = Array.from({ length: compass.gridSize }, () => Array(compass.gridSize).fill(""));

  for (let y = 0; y < compass.gridSize; y += 1) {
    for (let x = 0; x < compass.gridSize; x += 1) {
      const center = compass.gridCenter;
      const distanceFromCenter = (x - center) ** 2 + (y - center) ** 2;
      if (distanceFromCenter >= compass.ringMinimumSquared
        && distanceFromCenter <= compass.ringMaximumSquared) {
        grid[y][x] = "ring";
      }
    }
  }

  for (let offset = compass.markStartOffset; offset <= compass.markEndOffset; offset += 1) {
    grid[offset][compass.centerLeftIndex] = "mark";
    grid[compass.gridSize - 1 - offset][compass.centerRightIndex] = "mark";
    grid[compass.centerLeftIndex][offset] = "mark";
    grid[compass.centerRightIndex][compass.gridSize - 1 - offset] = "mark";
  }

  compass.needlePixels.forEach(([x, y]) => {
    grid[y][x] = "needle";
  });
  compass.tailPixels.forEach(([x, y]) => {
    grid[y][x] = "tail";
  });
  grid[compass.centerPixel[1]][compass.centerPixel[0]] = "center";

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
        badgeContext.fillRect(
          x,
          y,
          LEVELS.art.compass.pixelSize,
          LEVELS.art.compass.pixelSize
        );
      }
    });
  });
}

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

const LEVELS = {
  audio: {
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
  },
  canvas: {
    width: 640,
    height: 400,
  },
  clock: {
    millisecondsPerSecond: 1000,
  },
  art: {
    compass: {
      gridSize: 16,
      gridCenter: 7.5,
      ringMinimumSquared: 36,
      ringMaximumSquared: 56,
      markStartOffset: 2,
      markEndOffset: 5,
      centerLeftIndex: 7,
      centerRightIndex: 8,
      needlePixels: [[7, 7], [8, 6], [9, 5], [10, 4], [11, 3]],
      tailPixels: [[8, 8], [7, 9], [6, 10], [5, 11]],
      centerPixel: [7, 8],
      pixelSize: 1,
    },
  },
  channel: {
    left: 190,
    right: 430,
    top: 56,
    bottom: 284,
    splitterY: 244,
    gridSpacing: 32,
    labelInset: 8,
    compassCenterY: 130,
    compassRadius: 28,
    chartOpacity: 0.14,
    coordinates: ["12°N", "78°E"],
    gridLineWidth: 1,
    coordinateFontSize: 8,
    coordinateBaselineOffset: 12,
    compassPixelSpacing: 4,
    compassPixelSize: 2,
    borderWidth: 3,
    centerDash: [12, 10],
    centerLineWidth: 1,
    labelFontSize: 14,
    labelLeftOffset: 12,
    labelBaselineOffset: 24,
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
    notchOffset: 2,
    notchWidth: 4,
    notchHeight: 4,
  },
  ripple: {
    swayFrequency: 2.2,
    phaseRange: Math.PI * 2,
    diameterMultiplier: 2,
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
    firstLevelLines: ["Slide the bar", "under each ripple", "to cancel it."],
    left: 20,
    top: 136,
    lineSpacing: 16,
    fontSize: 12,
  },
  storm: {
    warningSeconds: 1.6,
    activeSeconds: 5,
    speedMultiplier: 1.25,
    countdownPrecision: 1,
    banner: {
      width: 260,
      height: 24,
      top: 292,
      fontSize: 12,
      textBaselineOffset: 17,
      textInset: 8,
    },
  },
  eventFeedback: {
    durationSeconds: 1.2,
    banner: {
      width: 300,
      height: 22,
      top: 322,
      fontSize: 10,
      textBaselineOffset: 15,
      textInset: 8,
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
  hud: {
    progress: {
      left: 20,
      top: 34,
      width: 600,
      height: 8,
      segmentCount: 10,
      segmentGap: 4,
    },
    energy: {
      left: 20,
      top: 360,
      width: 180,
      height: 8,
      segmentCount: 10,
      segmentGap: 3,
      labelOffset: 10,
    },
    levelLabel: {
      left: 20,
      top: 21,
    },
    timeLabel: {
      right: 620,
      top: 21,
    },
    pressureGauge: {
      centerX: 530,
      centerY: 194,
      radius: 48,
      blockCount: 21,
      blockSize: 6,
      redlineBlockSize: 9,
      needleLength: 38,
      needleSteps: 10,
      needlePixelSize: 3,
      hubSize: 7,
      valueLabelOffset: 20,
      redlineLabelOffset: 36,
      valueFontSize: 16,
      redlineFontSize: 12,
    },
    energyLabelFontSize: 16,
    levelLabelFontSize: 18,
    intensity: {
      x: 448,
      y: 70,
    },
    briefing: {
      headingFontSize: 16,
      headingY: 96,
      titleFontSize: 34,
      titleY: 139,
      bodyFontSize: 20,
      firstBodyY: 181,
      secondBodyY: 208,
      promptFontSize: 16,
      promptY: 250,
    },
    outcome: {
      titleFontSize: 38,
      titleY: 139,
      bodyFontSize: 20,
      bodyY: 191,
      promptY: 235,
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
      pixelStep: 2,
      burstMinimumLayerFactor: 0.5,
    },
    card: {
      left: 32,
      top: 56,
      width: 576,
      height: 288,
      borderWidth: 3,
      contentPadding: 40,
    },
  },
};

canvas.width = LEVELS.canvas.width;
canvas.height = LEVELS.canvas.height;

drawCompassBadge(roundCompassBadge, {
  background: getThemeColor("--badge-dark-background"),
  ring: getThemeColor("--ripple-large"),
  mark: getThemeColor("--ripple-small"),
  needle: getThemeColor("--screen-text-color"),
  tail: getThemeColor("--ripple-large"),
  center: getThemeColor("--screen-text-color"),
}, true);
drawCompassBadge(squareCompassBadge, {
  background: getThemeColor("--badge-light-background"),
  ring: getThemeColor("--ink-color"),
  mark: getThemeColor("--bezel-shadow"),
  needle: getThemeColor("--ink-color"),
  tail: getThemeColor("--bezel-shadow"),
  center: getThemeColor("--ink-color"),
}, true);
drawCompassBadge(welcomeCompass, {
  background: getThemeColor("--badge-dark-background"),
  ring: getThemeColor("--ripple-large"),
  mark: getThemeColor("--ripple-small"),
  needle: getThemeColor("--screen-text-color"),
  tail: getThemeColor("--ripple-large"),
  center: getThemeColor("--screen-text-color"),
}, true);

const gameState = {
  elapsedSeconds: 0,
  levelIndex: 0,
  ripples: [],
  nextRippleSpawnAt: 0,
  moverX: (LEVELS.channel.left + LEVELS.channel.right) / 2,
  targetMoverX: (LEVELS.channel.left + LEVELS.channel.right) / 2,
  moveDirection: 0,
  moveLeftHeld: false,
  moveRightHeld: false,
  pressure: LEVELS.pressure.start,
  energy: LEVELS.energy.start,
  stormPhase: "idle",
  stormRemainingSeconds: 0,
  nextStormAt: LEVELS.levels[0].firstStormSeconds,
  eventMessage: "",
  eventType: "",
  eventRemainingSeconds: 0,
  eventX: 0,
  eventY: 0,
  remainingSeconds: LEVELS.levels[0].durationSeconds,
  phase: "intro",
  endReason: "",
};

let lastFrameTime = null;

function getCurrentLevel() {
  return LEVELS.levels[gameState.levelIndex];
}

function getCurrentIntensity() {
  const intensity = LEVELS.intensity;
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
  const channel = LEVELS.channel;
  const width = channel.right - channel.left;
  const height = channel.bottom - channel.top;
  const centerX = channel.left + width / 2;

  context.fillStyle = getThemeColor("--channel-background");
  context.fillRect(channel.left, channel.top, width, height);
  context.save();
  context.globalAlpha = channel.chartOpacity;
  context.strokeStyle = getThemeColor("--screen-accent-color");
  context.fillStyle = getThemeColor("--screen-accent-color");
  context.lineWidth = channel.gridLineWidth;
  for (let x = channel.left + channel.gridSpacing; x < channel.right; x += channel.gridSpacing) {
    context.beginPath();
    context.moveTo(x, channel.top);
    context.lineTo(x, channel.bottom);
    context.stroke();
  }
  for (let y = channel.top + channel.gridSpacing; y < channel.bottom; y += channel.gridSpacing) {
    context.beginPath();
    context.moveTo(channel.left, y);
    context.lineTo(channel.right, y);
    context.stroke();
  }
  context.font = `${channel.coordinateFontSize}px "Silkscreen", "Courier New", monospace`;
  drawText(channel.coordinates[0], channel.left + channel.labelInset,
    channel.top + channel.coordinateBaselineOffset);
  context.textAlign = "right";
  drawText(channel.coordinates[1], channel.right - channel.labelInset,
    channel.top + channel.coordinateBaselineOffset);
  context.textAlign = "left";
  const compassCenterX = channel.left + width / 2;
  const compassCenterY = channel.compassCenterY;
  const compassRadius = channel.compassRadius;
  for (let step = 0; step <= compassRadius / channel.compassPixelSpacing; step += 1) {
    const offset = step * channel.compassPixelSpacing;
    context.fillRect(compassCenterX - offset, compassCenterY - offset,
      channel.compassPixelSize, channel.compassPixelSize);
    context.fillRect(compassCenterX + offset, compassCenterY - offset,
      channel.compassPixelSize, channel.compassPixelSize);
    context.fillRect(compassCenterX - offset, compassCenterY + offset,
      channel.compassPixelSize, channel.compassPixelSize);
    context.fillRect(compassCenterX + offset, compassCenterY + offset,
      channel.compassPixelSize, channel.compassPixelSize);
  }
  context.restore();
  if (gameState.stormPhase === "active") {
    context.save();
    context.globalAlpha = LEVELS.hud.effects.stormTintAlpha;
    context.fillStyle = getThemeColor("--storm-color");
    context.fillRect(channel.left, channel.top, width, height);
    context.restore();
  }
  context.strokeStyle = getThemeColor("--channel-border");
  context.lineWidth = channel.borderWidth;
  context.strokeRect(channel.left, channel.top, width, height);
  context.setLineDash(channel.centerDash);
  context.strokeStyle = getThemeColor("--channel-centerline");
  context.lineWidth = channel.centerLineWidth;
  context.beginPath();
  context.moveTo(centerX, channel.top);
  context.lineTo(centerX, channel.bottom);
  context.stroke();
  context.setLineDash([]);

  context.fillStyle = getThemeColor("--channel-label");
  context.font = `${channel.labelFontSize}px "Silkscreen", "Courier New", monospace`;
  drawText("RIPPLE CHANNEL", channel.left + channel.labelLeftOffset,
    channel.top + channel.labelBaselineOffset);
}

function drawMover() {
  const mover = LEVELS.mover;
  context.fillStyle = getThemeColor("--mover-color");
  const left = Math.round(gameState.moverX - mover.width / 2);
  const top = Math.round(LEVELS.channel.splitterY - mover.height / 2);
  context.fillRect(
    left,
    top,
    mover.width,
    mover.height
  );
  context.fillStyle = getThemeColor("--screen-accent-color");
  context.fillRect(
    Math.round(gameState.moverX - mover.notchOffset),
    top,
    mover.notchWidth,
    Math.min(mover.notchHeight, mover.height)
  );
}

function clampMoverX(x) {
  const channel = LEVELS.channel;
  const halfWidth = LEVELS.mover.width / 2;
  return Math.max(channel.left + halfWidth, Math.min(channel.right - halfWidth, x));
}

function isRippleCancelled(ripple) {
  return Math.abs(ripple.x - gameState.moverX)
    < LEVELS.mover.hitPadding + ripple.radius;
}

function spawnRipple() {
  const level = getCurrentLevel();
  const intensity = LEVELS.intensity;
  const speedMultiplier = 1
    + (getCurrentIntensity() - intensity.initialSteps) * intensity.speedIncreasePerStep;
  const isLarge = Math.random() < level.largeRippleChance;
  const radius = isLarge ? level.largeRippleRadius : level.smallRippleRadius;
  const channel = LEVELS.channel;
  const minimumX = channel.left + radius;
  const maximumX = channel.right - radius;

  gameState.ripples.push({
    baseX: minimumX + Math.random() * (maximumX - minimumX),
    x: (minimumX + maximumX) / 2,
    y: channel.top - radius,
    age: 0,
    phase: Math.random() * LEVELS.ripple.phaseRange,
    baseSpeed: level.baseRippleSpeed,
    speed: level.baseRippleSpeed * speedMultiplier,
    swayAmplitude: level.swayAmplitude,
    radius,
    passedSplitter: false,
  });
}

function updateRipples(deltaSeconds) {
  const level = getCurrentLevel();
  const intensity = LEVELS.intensity;
  const currentIntensity = getCurrentIntensity();
  const speedMultiplier = 1
    + (currentIntensity - intensity.initialSteps) * intensity.speedIncreasePerStep;
  const stormSpeedMultiplier = gameState.stormPhase === "active"
    ? LEVELS.storm.speedMultiplier
    : 1;
  const spawnRateMultiplier = 1
    + (currentIntensity - intensity.initialSteps) * intensity.spawnRateIncreasePerStep;

  if (gameState.elapsedSeconds >= gameState.nextRippleSpawnAt) {
    spawnRipple();
    const intervalRange = level.spawnIntervalMaximum - level.spawnIntervalMinimum;
    gameState.nextRippleSpawnAt = gameState.elapsedSeconds
      + (level.spawnIntervalMinimum + Math.random() * intervalRange) / spawnRateMultiplier;
  }

  const channel = LEVELS.channel;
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
      ripple.baseX + Math.sin(ripple.age * LEVELS.ripple.swayFrequency + ripple.phase)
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
        gameState.eventRemainingSeconds = LEVELS.eventFeedback.durationSeconds;
        return false;
      }
      playSound("leak");
      gameState.pressure += LEVELS.pressure.leakPerRipple;
      gameState.eventMessage = `LEAKED RIPPLE: +${LEVELS.pressure.leakPerRipple}% PRESSURE`;
      gameState.eventType = "leak";
      gameState.eventX = Math.round(ripple.x);
      gameState.eventY = Math.round(ripple.y);
      gameState.eventRemainingSeconds = LEVELS.eventFeedback.durationSeconds;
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
    const rotation = LEVELS.hud.effects.rippleRotation;
    const maximumSize = Math.round(ripple.radius * LEVELS.ripple.diameterMultiplier);
    context.save();
    context.translate(centerX, centerY);
    context.rotate(rotation);
    context.strokeStyle = getThemeColor(colorToken);
    context.lineWidth = LEVELS.hud.effects.rippleLineWidth;

    for (let layer = 0; layer < LEVELS.hud.effects.rippleLayers; layer += 1) {
      const size = Math.round(maximumSize * LEVELS.hud.effects.rippleLayerScale ** layer);
      context.strokeRect(-Math.floor(size / 2), -Math.floor(size / 2), size, size);
    }

    context.restore();
  });
}

function drawEventBurst() {
  if (gameState.eventRemainingSeconds <= 0) {
    return;
  }

  const effect = LEVELS.hud.effects;
  const totalDuration = LEVELS.eventFeedback.durationSeconds;
  const progress = 1 - gameState.eventRemainingSeconds / totalDuration;
  const size = effect.burstMinimumSize
    + Math.round((effect.burstMaximumSize - effect.burstMinimumSize) * progress);
  const colorToken = gameState.eventType === "leak" ? "--leak-flash" : "--cancel-flash";
  context.save();
  context.strokeStyle = getThemeColor(colorToken);
  context.lineWidth = effect.burstLineWidth;

  for (let layer = 0; layer < effect.burstLayers; layer += 1) {
    const layerSize = Math.max(
      effect.burstMinimumSize * effect.burstMinimumLayerFactor,
      size - effect.burstLayerGap * layer
    );
    const pixelSize = Math.round(layerSize / effect.pixelStep) * effect.pixelStep;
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
  const pressure = LEVELS.pressure;
  const gauge = LEVELS.hud.pressureGauge;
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
  context.font = `bold ${gauge.valueFontSize}px "Silkscreen", "Courier New", monospace`;
  context.fillStyle = needleColor;
  drawText(`Pressure ${Math.round(gameState.pressure)}%`,
    gauge.centerX, gauge.centerY + gauge.valueLabelOffset);
  context.font = `bold ${gauge.redlineFontSize}px "Silkscreen", "Courier New", monospace`;
  context.fillStyle = dangerColor;
  drawText(
    `REDLINE ${pressure.redline}%`,
    gauge.centerX,
    gauge.centerY + gauge.redlineLabelOffset
  );
  context.textAlign = "left";
}

function drawEnergyGauge() {
  const energy = LEVELS.energy;
  const bar = LEVELS.hud.energy;
  const segmentWidth = (bar.width - bar.segmentGap * (bar.segmentCount - 1)) / bar.segmentCount;
  const filledSegments = Math.ceil(gameState.energy / energy.maximum * bar.segmentCount);
  const barColor = gameState.energy <= 0
    ? getThemeColor("--energy-critical")
    : gameState.energy <= energy.lowWarningThreshold
      ? getThemeColor("--energy-warning")
      : getThemeColor("--energy-fill");

  context.fillStyle = getThemeColor("--screen-text-color");
  context.font = `${LEVELS.hud.energyLabelFontSize}px "Silkscreen", "Courier New", monospace`;
  const slowLabel = gameState.energy <= 0 ? " · Movement slowed" : "";
  drawText(
    `Energy ${Math.round(gameState.energy)}%${slowLabel}`,
    bar.left,
    bar.top - bar.labelOffset
  );
  for (let segment = 0; segment < bar.segmentCount; segment += 1) {
    const x = Math.round(bar.left + segment * (segmentWidth + bar.segmentGap));
    context.fillStyle = segment < filledSegments ? barColor : getThemeColor("--bar-empty");
    context.fillRect(x, bar.top, Math.round(segmentWidth), bar.height);
    context.strokeStyle = getThemeColor("--bar-outline");
    context.lineWidth = LEVELS.hud.effects.pixelStep;
    context.strokeRect(x, bar.top, Math.round(segmentWidth), bar.height);
  }
}

function drawProgressBar() {
  const bar = LEVELS.hud.progress;
  const level = getCurrentLevel();
  const progress = Math.min(1, gameState.elapsedSeconds / level.durationSeconds);
  const filledSegments = Math.floor(progress * bar.segmentCount);
  const segmentWidth = (bar.width - bar.segmentGap * (bar.segmentCount - 1)) / bar.segmentCount;

  for (let segment = 0; segment < bar.segmentCount; segment += 1) {
    const x = Math.round(bar.left + segment * (segmentWidth + bar.segmentGap));
    context.fillStyle = segment < filledSegments
      ? getThemeColor("--screen-accent-color")
      : getThemeColor("--bar-empty");
    context.fillRect(x, bar.top, Math.round(segmentWidth), bar.height);
    context.strokeStyle = getThemeColor("--bar-outline");
    context.lineWidth = LEVELS.hud.effects.pixelStep;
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

  const card = LEVELS.hud.card;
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
    const briefing = LEVELS.hud.briefing;
    context.font = `${briefing.headingFontSize}px "Silkscreen", "Courier New", monospace`;
    drawText(`LEVEL ${gameState.levelIndex + 1} BRIEFING`, canvas.width / 2,
      briefing.headingY, card.width - card.contentPadding);
    context.font = `bold ${briefing.titleFontSize}px "Silkscreen", "Courier New", monospace`;
    drawText(level.name, canvas.width / 2, briefing.titleY, card.width - card.contentPadding);
    context.fillStyle = getThemeColor("--screen-text-color");
    context.font = `${briefing.bodyFontSize}px "Silkscreen", "Courier New", monospace`;
    drawText(level.objective[0], canvas.width / 2, briefing.firstBodyY,
      card.width - card.contentPadding);
    drawText(level.objective[1], canvas.width / 2, briefing.secondBodyY,
      card.width - card.contentPadding);
    context.font = `${briefing.promptFontSize}px "Silkscreen", "Courier New", monospace`;
    drawText("SPACE, ENTER OR CLICK TO BEGIN", canvas.width / 2, briefing.promptY,
      card.width - card.contentPadding);
  } else {
    const title = gameState.phase === "lost"
      ? "Level failed"
      : gameState.phase === "final"
        ? `All ${LEVELS.levels.length} levels cleared`
        : "Level cleared";
    const prompt = gameState.phase === "lost"
      ? "Press Space, R, or click to retry this level"
      : gameState.phase === "final"
        ? "Press Space, Enter, or click to play again"
        : "Press Space, Enter, or click to continue";
    context.fillStyle = getThemeColor(
      gameState.phase === "lost" ? "--danger-color" : "--screen-accent-color"
    );
    const outcome = LEVELS.hud.outcome;
    context.font = `bold ${outcome.titleFontSize}px "Silkscreen", "Courier New", monospace`;
    drawText(title, canvas.width / 2, outcome.titleY, card.width - card.contentPadding);
    context.fillStyle = getThemeColor("--screen-text-color");
    context.font = `${outcome.bodyFontSize}px "Silkscreen", "Courier New", monospace`;
    drawText(gameState.endReason, canvas.width / 2, outcome.bodyY,
      card.width - card.contentPadding);
    drawText(prompt, canvas.width / 2, outcome.promptY, card.width - card.contentPadding);
  }

  context.textAlign = "left";
}

function drawInstructions() {
  if (gameState.levelIndex !== 0 || gameState.elapsedSeconds >= LEVELS.hint.firstLevelSeconds) {
    return;
  }
  context.fillStyle = getThemeColor("--screen-text-color");
  context.font = `bold ${LEVELS.hint.fontSize}px "Silkscreen", "Courier New", monospace`;
  LEVELS.hint.firstLevelLines.forEach((line, index) => {
    drawText(
      line,
      LEVELS.hint.left,
      LEVELS.hint.top + index * LEVELS.hint.lineSpacing
    );
  });
}

function drawStormBanner() {
  const banner = LEVELS.storm.banner;
  const isIdle = gameState.stormPhase === "idle";
  const phaseLabel = isIdle
    ? "NEXT STORM IN"
    : gameState.stormPhase === "warning"
      ? "STORM INCOMING"
      : "DECLINATION STORM ACTIVE";
  const secondsRemaining = isIdle
    ? Math.max(0, gameState.nextStormAt - gameState.elapsedSeconds)
    : gameState.stormRemainingSeconds;
  const text = `${phaseLabel} ${secondsRemaining.toFixed(LEVELS.storm.countdownPrecision)}s`;
  context.fillStyle = isIdle
    ? getThemeColor("--storm-idle-background")
    : gameState.stormPhase === "warning"
      ? getThemeColor("--storm-warning-background")
      : getThemeColor("--storm-active-background");
  context.fillRect((canvas.width - banner.width) / 2, banner.top, banner.width, banner.height);
  context.fillStyle = getThemeColor("--screen-text-color");
  context.font = `bold ${banner.fontSize}px "Silkscreen", "Courier New", monospace`;
  context.textAlign = "center";
  drawText(text, canvas.width / 2, banner.top + banner.textBaselineOffset,
    banner.width - banner.textInset);
  context.textAlign = "left";
}

function drawEventBanner() {
  if (gameState.eventRemainingSeconds <= 0) {
    return;
  }

  const banner = LEVELS.eventFeedback.banner;
  const color = gameState.eventType === "leak"
    ? getThemeColor("--storm-active-background")
    : getThemeColor("--event-cancel-background");
  context.fillStyle = color;
  context.fillRect((canvas.width - banner.width) / 2, banner.top, banner.width, banner.height);
  context.fillStyle = getThemeColor("--screen-text-color");
  context.font = `bold ${banner.fontSize}px "Silkscreen", "Courier New", monospace`;
  context.textAlign = "center";
  drawText(gameState.eventMessage, canvas.width / 2, banner.top + banner.textBaselineOffset,
    banner.width - banner.textInset);
  context.textAlign = "left";
}

function updateStatusLine() {
  let message;

  if (!welcomeScreen.hidden) {
    message = "Select sound option";
  } else if (gameState.phase === "lost") {
    message = "Level failed · R to retry";
  } else if (gameState.phase === "won") {
    message = "Level cleared · Space or click to continue";
  } else if (gameState.phase === "final") {
    message = "All levels cleared · Space or click to play again";
  } else if (gameState.phase === "intro") {
    message = `Level ${gameState.levelIndex + 1} · Space, Enter, or click to begin`;
  } else if (gameState.stormPhase === "warning") {
    message = "Storm incoming";
  } else if (gameState.stormPhase === "active") {
    message = "Declination storm active";
  } else if (gameState.eventRemainingSeconds > 0) {
    message = gameState.eventType === "leak" ? gameState.eventMessage : "Ripple cancelled";
  } else {
    message = `Level ${gameState.levelIndex + 1} · Keep pressure under ${LEVELS.pressure.redline}%`;
  }

  if (message !== lastStatusText) {
    statusLine.textContent = message;
    lastStatusText = message;
  }
}

function restartLevel() {
  gameState.elapsedSeconds = 0;
  gameState.moverX = (LEVELS.channel.left + LEVELS.channel.right) / 2;
  gameState.targetMoverX = gameState.moverX;
  gameState.moveDirection = 0;
  gameState.moveLeftHeld = false;
  gameState.moveRightHeld = false;
  gameState.ripples = [];
  gameState.nextRippleSpawnAt = 0;
  gameState.pressure = LEVELS.pressure.start;
  gameState.energy = LEVELS.energy.start;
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
  const channel = LEVELS.channel;

  if (pointerX >= channel.left && pointerX <= channel.right
    && pointerY >= channel.top && pointerY <= channel.bottom) {
    gameState.targetMoverX = clampMoverX(pointerX);
    gameState.moveDirection = 0;
    gameState.moveLeftHeld = false;
    gameState.moveRightHeld = false;
  }
}

function updateMover(deltaSeconds) {
  const energy = LEVELS.energy;
  const speedMultiplier = gameState.energy <= 0 ? energy.emptySpeedMultiplier : 1;
  const maximumDistance = LEVELS.mover.moveSpeed * speedMultiplier * deltaSeconds;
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
    gameState.stormRemainingSeconds = LEVELS.storm.warningSeconds;
    gameState.nextStormAt += level.stormGapSeconds;
  }

  if (gameState.stormPhase === "warning") {
    gameState.stormRemainingSeconds = Math.max(0, gameState.stormRemainingSeconds - deltaSeconds);
    if (gameState.stormRemainingSeconds === 0) {
      gameState.stormPhase = "active";
      gameState.stormRemainingSeconds = LEVELS.storm.activeSeconds;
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
    LEVELS.pressure.start,
    gameState.pressure - level.pressureVentPerSecond * deltaSeconds
  );
  updateRipples(deltaSeconds);
  gameState.remainingSeconds = Math.max(0, level.durationSeconds - gameState.elapsedSeconds);

  if (gameState.pressure > LEVELS.pressure.redline) {
    playSound("fail");
    gameState.phase = "lost";
    gameState.endReason = `Pressure rose above the ${LEVELS.pressure.redline}% redline.`;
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

  const advanceKey = key === "enter" || key === " " || key === "space";

  if (gameState.phase === "intro") {
    if (advanceKey) {
      restartLevel();
      event.preventDefault();
    }
    return;
  }

  if (gameState.phase === "lost" && advanceKey) {
    restartLevel();
    event.preventDefault();
    return;
  }

  if (gameState.phase !== "playing") {
    if (advanceKey && gameState.phase === "won") {
      continueAfterClear();
    } else if (advanceKey && gameState.phase === "final") {
      gameState.levelIndex = 0;
      showLevelIntro();
    }
    if (advanceKey) {
      event.preventDefault();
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
  if (gameState.levelIndex < LEVELS.levels.length - 1) {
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
  context.fillStyle = getThemeColor("--game-canvas-background");
  context.fillRect(0, 0, canvas.width, canvas.height);

  context.fillStyle = getThemeColor("--screen-text-color");
  context.font = `${LEVELS.hud.levelLabelFontSize}px "Silkscreen", "Courier New", monospace`;
  drawText(`Level ${gameState.levelIndex + 1}: ${getCurrentLevel().name}`,
    LEVELS.hud.levelLabel.left, LEVELS.hud.levelLabel.top);
  context.textAlign = "right";
  drawText(`Time ${Math.ceil(gameState.remainingSeconds)}s`,
    LEVELS.hud.timeLabel.right, LEVELS.hud.timeLabel.top);
  context.textAlign = "left";
  drawProgressBar();
  context.fillStyle = getThemeColor("--screen-text-color");
  drawText(`INT ${getCurrentIntensity()}`, LEVELS.hud.intensity.x, LEVELS.hud.intensity.y);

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
}

function gameLoop(frameTime) {
  const deltaSeconds = lastFrameTime === null
    ? 0
    : (frameTime - lastFrameTime) / LEVELS.clock.millisecondsPerSecond;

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
