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
    moveCostPerPixel: 0.08,
    refillPerSecond: 20,
    emptySpeedMultiplier: 0.3,
  },
  mover: {
    width: 44,
    height: 10,
    hitPadding: 18,
    moveSpeed: 220,
  },
  ripple: {
    swayFrequency: 2.2,
  },
  intensity: {
    initialSteps: 1,
    stepSeconds: 5,
    maximumSteps: 8,
    speedIncreasePerStep: 0.07,
    spawnRateIncreasePerStep: 0.09,
  },
  storm: {
    warningSeconds: 1.6,
    activeSeconds: 5,
    speedMultiplier: 1.25,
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

const CONFIG = {
  k: 0.8,
  relief: 0.05,
  maxStrength: 1,
  driftSpeed: 0.1,
};

const LEVELS = [
  {
    name: "Calm Chart",
    channelCount: 1,
    driftScale: 0.8,
    strengthUnlocked: false,
    hintMode: "always",
    stormInterval: 0,
    stormDuration: 0,
    redline: 100,
    duration: 45,
    leakage: 0,
  },
  {
    name: "Storm Lanes",
    channelCount: 3,
    driftScale: 2,
    strengthUnlocked: true,
    hintMode: "delayed",
    stormInterval: 15,
    stormDuration: 8,
    redline: 90,
    duration: 75,
    leakage: 0,
  },
  {
    name: "Cartographer's Gauntlet",
    channelCount: 5,
    driftScale: 4,
    strengthUnlocked: true,
    hintMode: "none",
    stormInterval: 8,
    stormDuration: 10,
    redline: 80,
    duration: 100,
    leakage: 0.12,
  },
];

const gameState = {
  elapsedSeconds: 0,
  animationSeconds: 0,
  levelIndex: 0,
  selectedRig: 0,
  rigs: [],
  channels: [],
  residual: 0,
  pressure: 0,
  storms: [],
  stormSequence: 0,
  nextStormAt: LEVELS[0].stormInterval,
  flashMessage: "",
  flashSeconds: 0,
  remainingSeconds: LEVELS[0].duration,
  phase: "preference",
  tutorialStep: 0,
  endReason: "",
};

let lastFrameTime = null;

function getCurrentLevel() {
  return LEVELS[gameState.levelIndex];
}

function getChannelY(index) {
  const channelCount = getCurrentLevel().channelCount;
  if (channelCount === 1) {
    return 294;
  }

  const firstTop = 267;
  const spacing = channelCount >= 5 ? 47 : 76;
  return firstTop + index * spacing;
}

function getChannelHeight() {
  return getCurrentLevel().channelCount >= 5 ? 44 : 72;
}

function createRigs(level) {
  return Array.from({ length: level.channelCount }, () => ({
    strengthAngle: Math.PI / 2,
    timingPosition: 0.5,
  }));
}

function createChannels(level) {
  return Array.from({ length: level.channelCount }, (_, index) => ({
    amplitude: level.channelCount === 1 ? 0.65 : 0.42 + index * 0.08,
    phase: level.channelCount === 1 ? 0 : 0.6 + index * 1.15,
    residual: 0,
    failingSeconds: 0,
  }));
}

function getSelectedRig() {
  return gameState.rigs[gameState.selectedRig];
}

function getSelectedChannel() {
  return gameState.channels[gameState.selectedRig];
}

function getBadWave(channelIndex) {
  const channel = gameState.channels[channelIndex];
  let real = channel.amplitude * Math.cos(channel.phase);
  let imaginary = channel.amplitude * Math.sin(channel.phase);
  const leakage = getCurrentLevel().leakage;

  if (leakage > 0) {
    for (const neighborIndex of [channelIndex - 1, channelIndex + 1]) {
      const neighbor = gameState.channels[neighborIndex];
      if (neighbor) {
        real += leakage * neighbor.amplitude * Math.cos(neighbor.phase);
        imaginary += leakage * neighbor.amplitude * Math.sin(neighbor.phase);
      }
    }
  }

  return {
    amplitude: Math.sqrt(real * real + imaginary * imaginary),
    phase: Math.atan2(imaginary, real),
  };
}

gameState.rigs = createRigs(getCurrentLevel());
gameState.channels = createChannels(getCurrentLevel());

function drawChannels() {
  for (let index = 0; index < getCurrentLevel().channelCount; index += 1) {
    const y = getChannelY(index);
    const height = getChannelHeight();
    const channel = gameState.channels[index];
    context.fillStyle = "#183948";
    context.fillRect(90, y, 620, height);

    context.strokeStyle = getResidualColor(channel.residual);
    context.lineWidth = 3;
    context.strokeRect(90, y, 620, height);

    context.setLineDash([12, 10]);
    context.strokeStyle = "#527b82";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(100, y + height / 2);
    context.lineTo(700, y + height / 2);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = "#c5d3c7";
    context.font = "14px sans-serif";
    context.fillText(`Channel ${index + 1}`, 24, y + height / 2 + 5);
  }
}

function drawStorms() {
  gameState.storms.forEach(storm => {
    const channelY = getChannelY(storm.channelIndex);
    const channelHeight = getChannelHeight();
    const scale = Math.min(1, channelHeight / 72);
    const centerX = 620;
    const centerY = channelY + channelHeight / 2;

    context.fillStyle = "rgba(55, 39, 91, 0.86)";
    context.fillRect(570, channelY + 2, 125, channelHeight - 4);
    context.fillStyle = "#b9a2ff";
    context.beginPath();
    context.arc(centerX - 18 * scale, centerY, 17 * scale, 0, Math.PI * 2);
    context.arc(centerX, centerY - 8 * scale, 22 * scale, 0, Math.PI * 2);
    context.arc(centerX + 21 * scale, centerY, 16 * scale, 0, Math.PI * 2);
    context.fill();

    context.strokeStyle = "#f4f1de";
    context.lineWidth = 3 * scale;
    context.beginPath();
    context.moveTo(centerX + scale, centerY - 5 * scale);
    context.lineTo(centerX - 8 * scale, centerY + 7 * scale);
    context.lineTo(centerX + scale, centerY + 7 * scale);
    context.lineTo(centerX - 4 * scale, centerY + 18 * scale);
    context.stroke();

    context.fillStyle = "#fff";
    context.font = "bold 11px sans-serif";
    context.fillText("BLOCKED", centerX, channelY + channelHeight - 5);
  });
}

function isChannelBlocked(channelIndex) {
  return gameState.storms.some(storm => storm.channelIndex === channelIndex);
}

function updateStorms(deltaSeconds) {
  const level = getCurrentLevel();
  gameState.flashSeconds = Math.max(0, gameState.flashSeconds - deltaSeconds);
  gameState.storms = gameState.storms
    .map(storm => ({ ...storm, remainingSeconds: storm.remainingSeconds - deltaSeconds }))
    .filter(storm => storm.remainingSeconds > 0);

  if (level.stormInterval > 0 && gameState.elapsedSeconds >= gameState.nextStormAt) {
    const channelIndex = gameState.stormSequence % level.channelCount;
    gameState.stormSequence += 1;
    gameState.storms.push({
      channelIndex,
      remainingSeconds: level.stormDuration,
    });
    gameState.nextStormAt += level.stormInterval;
    gameState.flashMessage = `Storm blocking channel ${channelIndex + 1}, move your rig!`;
    gameState.flashSeconds = 2.5;
  }
}

function getResidualColor(residual) {
  if (residual <= 0.12) {
    return "#62d68b";
  }

  if (residual <= 0.45) {
    return "#f3d45c";
  }

  return "#ff675e";
}

function drawRig() {
  const dialX = 120;
  const dialY = 150;
  const dialRadius = 32;
  const rig = getSelectedRig();
  const channel = getSelectedChannel();

  context.fillStyle = "#c5d3c7";
  context.font = "16px sans-serif";
  context.fillText(getCurrentLevel().strengthUnlocked ? "Strength dial" : "Strength auto-matched", 70, 105);
  context.fillText("Timing slider", 280, 105);

  context.strokeStyle = "#c5d3c7";
  context.lineWidth = 3;
  context.beginPath();
  context.arc(dialX, dialY, dialRadius, 0, Math.PI * 2);
  context.stroke();

  context.strokeStyle = "#f4f1de";
  context.lineWidth = 4;
  context.beginPath();
  context.moveTo(dialX, dialY);
  context.lineTo(
    dialX + Math.cos(rig.strengthAngle) * dialRadius,
    dialY + Math.sin(rig.strengthAngle) * dialRadius
  );
  context.stroke();

  const sliderStart = 280;
  const sliderEnd = 690;
  const sliderY = 150;
  const sliderX = sliderStart + rig.timingPosition * (sliderEnd - sliderStart);

  context.strokeStyle = "#c5d3c7";
  context.lineWidth = 6;
  context.beginPath();
  context.moveTo(sliderStart, sliderY);
  context.lineTo(sliderEnd, sliderY);
  context.stroke();

  let hintAlpha = 0;
  if (getCurrentLevel().hintMode === "always") {
    hintAlpha = 0.65;
  } else if (getCurrentLevel().hintMode === "delayed" && channel.failingSeconds >= 3) {
    hintAlpha = 0.25 + 0.6 * (0.5 + 0.5 * Math.sin(gameState.animationSeconds * 3));
  }

  if (hintAlpha > 0) {
    const hintPosition = ((getBadWave(gameState.selectedRig).phase / (2 * Math.PI)) % 1 + 1) % 1;
    const hintX = sliderStart + hintPosition * (sliderEnd - sliderStart);
    context.globalAlpha = hintAlpha;
    context.strokeStyle = "rgba(244, 241, 222, 0.65)";
    context.lineWidth = 2;
    context.beginPath();
    context.moveTo(hintX, sliderY - 17);
    context.lineTo(hintX, sliderY + 17);
    context.stroke();
    context.fillStyle = "rgba(244, 241, 222, 0.65)";
    context.beginPath();
    context.moveTo(hintX, sliderY - 21);
    context.lineTo(hintX - 6, sliderY - 29);
    context.lineTo(hintX + 6, sliderY - 29);
    context.closePath();
    context.fill();
    context.font = "12px sans-serif";
    context.fillText("hint", hintX - 12, sliderY - 34);
    context.globalAlpha = 1;
  }

  context.fillStyle = "#f4f1de";
  context.beginPath();
  context.arc(sliderX, sliderY, 11, 0, Math.PI * 2);
  context.fill();

  const rigY = getChannelY(gameState.selectedRig) + getChannelHeight() / 2;
  context.fillStyle = "#f4f1de";
  context.beginPath();
  context.moveTo(365, rigY - 12);
  context.lineTo(385, rigY + 10);
  context.lineTo(345, rigY + 10);
  context.closePath();
  context.fill();
  context.strokeStyle = "#f4f1de";
  context.lineWidth = 2;
  context.beginPath();
  context.moveTo(365, rigY - 12);
  context.lineTo(365, rigY - 27);
  context.stroke();
}

function drawPressureGauge() {
  const x = 485;
  const y = 116;
  const width = 250;
  const height = 20;
  const filledWidth = width * Math.min(gameState.pressure, 100) / 100;
  const dangerX = x + width * getCurrentLevel().redline / 100;

  context.fillStyle = "#f4f1de";
  context.font = "16px sans-serif";
  context.fillText(`Pressure ${Math.round(gameState.pressure)}`, x, y - 10);
  context.fillStyle = "#233947";
  context.fillRect(x, y, width, height);
  context.fillStyle = "#f3d45c";
  context.fillRect(x, y, filledWidth, height);
  context.fillStyle = "#ff675e";
  context.fillRect(dangerX, y, width - (dangerX - x), height);
  context.strokeStyle = "#f4f1de";
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
  context.fillStyle = "#ff9a91";
  context.fillRect(dangerX - 1, y - 5, 3, height + 10);
  context.font = "12px sans-serif";
  context.fillText("DANGER", dangerX, y + height + 16);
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
  context.fillText(gameState.phase === "won" ? "Route clear!" : "Route lost", canvas.width / 2, 245);
  context.fillStyle = "#f4f1de";
  context.font = "20px sans-serif";
  context.fillText(gameState.endReason, canvas.width / 2, 290);
  context.fillText("Press Enter to sail again", canvas.width / 2, 345);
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
  const instruction = getCurrentLevel().hintMode === "always"
    ? "Slide the timing until the white line is flat."
    : "Match your blue wave to the red wave to keep Pressure low.";

  context.fillStyle = "#f4f1de";
  context.font = "bold 18px sans-serif";
  context.fillText(instruction, 24, 235);
}

function drawFlashMessage() {
  if (gameState.flashSeconds <= 0) {
    return;
  }

  context.fillStyle = "#ffd166";
  context.font = "bold 16px sans-serif";
  context.fillText(gameState.flashMessage, 24, 260);
}

function drawControlsStrip() {
  context.fillStyle = "#091622";
  context.fillRect(0, 558, canvas.width, 42);
  context.fillStyle = "#d7e4dc";
  context.font = "12px sans-serif";
  context.fillText("1-5 / click: rig    A/D / wheel: Strength", 18, 576);
  context.fillText("W/S / \u2191\u2193: Timing    R: Restart    Enter: Next / Retry", 18, 594);
}

function restartLevel() {
  const level = getCurrentLevel();
  gameState.elapsedSeconds = 0;
  gameState.selectedRig = 0;
  gameState.rigs = createRigs(level);
  gameState.channels = createChannels(level);
  gameState.residual = 0;
  gameState.pressure = 0;
  gameState.remainingSeconds = level.duration;
  gameState.storms = [];
  gameState.stormSequence = 0;
  gameState.nextStormAt = level.stormInterval;
  gameState.flashMessage = "";
  gameState.flashSeconds = 0;
  gameState.phase = "playing";
  gameState.endReason = "";
}

function handleCanvasClick(event) {
  if (gameState.phase !== "playing") {
    return;
  }

  const bounds = canvas.getBoundingClientRect();
  const scaleY = canvas.height / bounds.height;
  const pointerY = (event.clientY - bounds.top) * scaleY;

  for (let index = 0; index < getCurrentLevel().channelCount; index += 1) {
    const channelY = getChannelY(index);
    if (pointerY >= channelY && pointerY <= channelY + getChannelHeight()) {
      gameState.selectedRig = index;
      return;
    }
  }
}

function handleWheel(event) {
  if (gameState.phase !== "playing" || !getCurrentLevel().strengthUnlocked) {
    return;
  }

  event.preventDefault();
  getSelectedRig().strengthAngle += event.deltaY < 0 ? -0.12 : 0.12;
}

function drawWaveLine(baseline, color, valueAt) {
  context.strokeStyle = color;
  context.lineWidth = 2;
  context.beginPath();

  for (let point = 0; point <= 100; point += 1) {
    const progress = point / 100;
    const x = 100 + progress * 600;
    const spatialPhase = progress * Math.PI * 4;
    const y = baseline - valueAt(spatialPhase) * 10;

    if (point === 0) {
      context.moveTo(x, y);
    } else {
      context.lineTo(x, y);
    }
  }

  context.stroke();
}

function drawWaveGraphs() {
  const rig = getSelectedRig();
  const badWave = getBadWave(gameState.selectedRig);
  const playerWave = getPlayerWave(rig.strengthAngle, rig.timingPosition, CONFIG.maxStrength);
  const badValueAt = spatialPhase => badWave.amplitude
    * Math.sin(spatialPhase + badWave.phase);
  const playerValueAt = spatialPhase => (isChannelBlocked(gameState.selectedRig) ? 0 : playerWave.strength)
    * Math.sin(spatialPhase + playerWave.phase);

  context.fillStyle = "#132b3b";
  context.fillRect(15, 500, 760, 55);

  context.fillStyle = "#ff8178";
  context.font = "13px sans-serif";
  context.fillText("Bad wave", 22, 515);
  context.fillStyle = "#78b7ff";
  context.fillText("Your wave", 22, 533);
  context.fillStyle = "#f4f1de";
  context.fillText("Sum wave", 22, 551);

  drawWaveLine(511, "#ff675e", badValueAt);
  drawWaveLine(529, "#58a6ff", playerValueAt);
  drawWaveLine(547, "#f4f1de", spatialPhase => badValueAt(spatialPhase) + playerValueAt(spatialPhase));
}

function update(deltaSeconds) {
  gameState.animationSeconds += deltaSeconds;
  if (gameState.phase !== "playing") {
    return;
  }

  gameState.elapsedSeconds += deltaSeconds;
  const level = getCurrentLevel();
  updateStorms(deltaSeconds);
  let totalResidual = 0;
  gameState.channels.forEach((channel, index) => {
    const rig = gameState.rigs[index];
    channel.phase += deltaSeconds * CONFIG.driftSpeed * level.driftScale * (1 + index * 0.04);
    if (!level.strengthUnlocked) {
      const matchedStrength = Math.min(CONFIG.maxStrength, channel.amplitude) / CONFIG.maxStrength;
      rig.strengthAngle = Math.acos(matchedStrength);
    }

    const badWave = getBadWave(index);
    channel.residual = calculateResidual(
      badWave.amplitude,
      badWave.phase,
      rig.strengthAngle,
      rig.timingPosition,
      isChannelBlocked(index) ? 0 : CONFIG.maxStrength
    );
    channel.failingSeconds = channel.residual > 0.45
      ? channel.failingSeconds + deltaSeconds
      : 0;
    totalResidual += channel.residual;
  });
  gameState.residual = getSelectedChannel().residual;
  gameState.pressure = Math.max(0, Math.min(100,
    gameState.pressure + totalResidual * CONFIG.k * deltaSeconds - CONFIG.relief * deltaSeconds
  ));
  gameState.remainingSeconds = Math.max(0, gameState.remainingSeconds - deltaSeconds);

  const allChannelsBlocked = gameState.storms.length >= level.channelCount
    && Array.from({ length: level.channelCount }, (_, index) => isChannelBlocked(index)).every(Boolean);
  if (allChannelsBlocked && gameState.pressure >= level.redline * 0.75) {
    gameState.phase = "lost";
    gameState.endReason = "Storms closed the route while Pressure was high.";
  } else if (gameState.pressure >= level.redline) {
    gameState.phase = "lost";
    gameState.endReason = "Pressure crossed the danger line.";
  } else if (gameState.remainingSeconds <= 0) {
    gameState.phase = "won";
    gameState.endReason = "You kept Pressure below the line!";
  }
}

function calculateResidual(badAmplitude, badPhase, dialAngle, timingPosition, maxStrength) {
  const playerWave = getPlayerWave(dialAngle, timingPosition, maxStrength);
  const sumReal = badAmplitude * Math.cos(badPhase) + playerWave.strength * Math.cos(playerWave.phase);
  const sumImaginary = badAmplitude * Math.sin(badPhase) + playerWave.strength * Math.sin(playerWave.phase);

  return Math.sqrt(sumReal * sumReal + sumImaginary * sumImaginary);
}

function getPlayerWave(dialAngle, timingPosition, maxStrength) {
  return {
    strength: maxStrength * Math.abs(Math.cos(dialAngle)),
    phase: 2 * Math.PI * timingPosition + Math.PI,
  };
}

function handleKeyDown(event) {
  const key = event.key.toLowerCase();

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

  if (key === "r") {
    restartLevel();
    return;
  }

  if (gameState.phase !== "playing") {
    if (key === "enter") {
      if (gameState.phase === "won" && gameState.levelIndex < LEVELS.length - 1) {
        gameState.levelIndex += 1;
      }
      restartLevel();
    }
    return;
  }

  if (/^[1-5]$/.test(key)) {
    const rigIndex = Number(key) - 1;
    if (rigIndex < getCurrentLevel().channelCount) {
      gameState.selectedRig = rigIndex;
    }
  } else if (key === "a") {
    if (getCurrentLevel().strengthUnlocked) {
      getSelectedRig().strengthAngle -= 0.12;
    }
  } else if (key === "d") {
    if (getCurrentLevel().strengthUnlocked) {
      getSelectedRig().strengthAngle += 0.12;
    }
  } else if (key === "w" || key === "arrowup") {
    getSelectedRig().timingPosition = Math.min(1, getSelectedRig().timingPosition + 0.02);
  } else if (key === "s" || key === "arrowdown") {
    getSelectedRig().timingPosition = Math.max(0, getSelectedRig().timingPosition - 0.02);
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
  context.fillText(`Rig ${gameState.selectedRig + 1} / ${getCurrentLevel().channelCount}`, 24, 216);

  drawPressureGauge();
  drawInstructions();
  drawChannels();
  drawStorms();
  drawRig();
  drawWaveGraphs();
  drawFlashMessage();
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
canvas.addEventListener("wheel", handleWheel, { passive: false });
document.addEventListener("keydown", handleKeyDown);
requestAnimationFrame(gameLoop);
