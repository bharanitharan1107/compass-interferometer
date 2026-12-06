const canvas = document.getElementById("gameCanvas");
const context = canvas.getContext("2d");

const gameState = {
  elapsedSeconds: 0,
};

let lastFrameTime = null;

function update(deltaSeconds) {
  gameState.elapsedSeconds += deltaSeconds;
}

function draw() {
  context.fillStyle = "#102235";
  context.fillRect(0, 0, canvas.width, canvas.height);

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
