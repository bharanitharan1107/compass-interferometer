const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");

const gameState = {
  elapsedSeconds: 0,
};

let lastFrameTime = null;

function drawChannels() {
  const channelYs = [220, 330, 440];

  channelYs.forEach((y, index) => {
    context.fillStyle = "#183948";
    context.fillRect(90, y, 620, 72);

    context.strokeStyle = "#8ea99b";
    context.lineWidth = 3;
    context.strokeRect(90, y, 620, 72);

    context.setLineDash([12, 10]);
    context.strokeStyle = "#527b82";
    context.lineWidth = 1;
    context.beginPath();
    context.moveTo(100, y + 36);
    context.lineTo(700, y + 36);
    context.stroke();
    context.setLineDash([]);

    context.fillStyle = "#c5d3c7";
    context.font = "14px sans-serif";
    context.fillText(`Channel ${index + 1}`, 24, y + 40);
  });
}

function update(deltaSeconds) {
  gameState.elapsedSeconds += deltaSeconds;
}

function draw() {
  context.fillStyle = "#102235";
  context.fillRect(0, 0, canvas.width, canvas.height);

  drawChannels();

  context.fillStyle = "#f4f1de";
  context.font = "bold 32px sans-serif";
  context.fillText("Azimuth Needle", 40, 70);

  context.font = "18px sans-serif";
  context.fillText("Game loop ready", 40, 110);
  context.fillText(`Elapsed: ${gameState.elapsedSeconds.toFixed(1)} seconds`, 40, 145);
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

requestAnimationFrame(gameLoop);
