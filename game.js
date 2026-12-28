"use strict";

const canvas = document.querySelector("#space");
const context = canvas.getContext("2d");
const backgroundCanvas = document.createElement("canvas");
const backgroundContext = backgroundCanvas.getContext("2d");
const gameShell = document.querySelector(".game-shell");
const energyFill = document.querySelector("#energy-fill");
const energyValue = document.querySelector("#energy-value");
const energyTrack = document.querySelector(".energy-track");
const integrityFill = document.querySelector("#integrity-fill");
const integrityValue = document.querySelector("#integrity-value");
const integrityTrack = document.querySelector(".integrity-track");
const hazardsLaunchedValue = document.querySelector("#hazards-launched");
const deflectCount = document.querySelector("#deflect-count");
const stationHitCount = document.querySelector("#station-hit-count");
const burstStatus = document.querySelector("#burst-status");
const burstCountdown = document.querySelector("#burst-countdown");
const flightStatus = document.querySelector(".system-ok");
const scoreValue = document.querySelector("#score-value");
const timerValue = document.querySelector("#timer-value");
const levelValue = document.querySelector("#level-value");
const levelMeter = document.querySelector("#level-meter");
const levelSegments = Array.from(levelMeter.children);
const missionMessage = document.querySelector(".mission-copy");
const shieldState = document.querySelector("#shield-state");
const shieldStateLabel = document.querySelector(".shield-state");
const toggleButton = document.querySelector("#shield-toggle");
const buttonLabel = document.querySelector("#button-label");
const tutorialOverlay = document.querySelector("#tutorial-overlay");
const tutorialProgress = document.querySelector("#tutorial-progress");
const tutorialTitle = document.querySelector("#tutorial-title");
const tutorialCopy = document.querySelector("#tutorial-copy");
const tutorialBack = document.querySelector("#tutorial-back");
const tutorialNext = document.querySelector("#tutorial-next");
const tutorialSkip = document.querySelector("#tutorial-skip");
const mainMenu = document.querySelector("#main-menu");
const menuStart = document.querySelector("#menu-start");
const menuTutorial = document.querySelector("#menu-tutorial");
const menuControls = document.querySelector("#menu-controls");
const pauseToggle = document.querySelector("#pause-toggle");
const pauseOverlay = document.querySelector("#pause-overlay");
const resumeButton = document.querySelector("#resume-game");
const pauseRestart = document.querySelector("#pause-restart");
const pauseControls = document.querySelector("#pause-controls");
const pauseMenu = document.querySelector("#pause-menu");
const failureOverlay = document.querySelector("#station-failure");
const failureCopy = document.querySelector("#failure-copy");
const failureWave = document.querySelector("#failure-wave");
const failureBlocked = document.querySelector("#failure-blocked");
const failureDamage = document.querySelector("#failure-damage");
const restartButton = document.querySelector("#restart-defense");
const failureMenu = document.querySelector("#failure-menu");
const victoryOverlay = document.querySelector("#victory-overlay");
const victoryScore = document.querySelector("#victory-score");
const victoryTime = document.querySelector("#victory-time");
const victoryLevel = document.querySelector("#victory-level");
const victoryRestart = document.querySelector("#victory-restart");
const victoryMenu = document.querySelector("#victory-menu");
const controlsOverlay = document.querySelector("#controls-overlay");
const controlsClose = document.querySelector("#controls-close");
const soundToggle = document.querySelector("#sound-toggle");
const soundLabel = document.querySelector("#sound-label");
const menuSoundToggle = document.querySelector("#menu-sound-toggle");
const menuSoundLabel = document.querySelector("#menu-sound-label");
const soundToggles = [soundToggle, menuSoundToggle];
const soundLabels = [soundLabel, menuSoundLabel];

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const winningWaveCount = 10;
const stars = [];
const particles = [];
const hazards = [];
const impacts = [];
const musicNotes = [220, 261.63, 329.63, 392, 329.63, 293.66];
const burstPatterns = [
  { name: "STREAM", count: 9 },
  { name: "FAN", count: 11 },
  { name: "SPIRAL", count: 13 },
];
const movementKeys = {
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  KeyW: [0, -1],
  KeyS: [0, 1],
  KeyA: [-1, 0],
  KeyD: [1, 0],
};
let width = 0;
let height = 0;
let pixelRatio = 1;
let resizePending = false;
let energy = 100;
let stationIntegrity = 100;
let deflectedRays = 0;
let hazardsLaunched = 0;
let stationHits = 0;
let stationDamageTaken = 0;
let score = 0;
let elapsedGameTime = 0;
let shieldEnabled = true;
let shieldAnchor = null;
let draggingShield = false;
let lastFrame = 0;
let burstNumber = 0;
let burstTimer = 2200;
let tutorialStep = 0;
let tutorialPractice = false;
let gameStarted = false;
let gamePaused = false;
let tutorialDeflections = 0;
let stationFailed = false;
let gameWon = false;
let controlsReturn = "menu";
let pausedBurstStatus = "";
let pausedBurstCountdown = "";
let shieldFlash = 0;
let shieldFlashOn = true;
let soundEnabled = true;
let audioContext = null;
let masterGain = null;
let musicGain = null;
let effectsGain = null;
let musicNoteIndex = 0;
let lastDeflectSound = -Infinity;
let lastImpactSound = -Infinity;

function resizeCanvas() {
  const bounds = canvas.getBoundingClientRect();
  width = bounds.width;
  height = bounds.height;
  pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * pixelRatio);
  canvas.height = Math.round(height * pixelRatio);
  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
}

function randomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}

function cacheBackground() {
  backgroundCanvas.width = Math.max(1, Math.ceil(width));
  backgroundCanvas.height = Math.max(1, Math.ceil(height));

  const gradient = backgroundContext.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#080d1d");
  gradient.addColorStop(0.58, "#0b1125");
  gradient.addColorStop(1, "#11152e");
  backgroundContext.fillStyle = gradient;
  backgroundContext.fillRect(0, 0, width, height);

  for (const cloud of [
    { x: width * 0.2, y: height * 0.78, radius: width * 0.46, color: "57, 82, 169", alpha: 0.1 },
    { x: width * 0.77, y: height * 0.34, radius: width * 0.4, color: "145, 69, 134", alpha: 0.075 },
    { x: width * 0.47, y: height * 0.22, radius: width * 0.31, color: "35, 123, 151", alpha: 0.065 },
  ]) {
    const nebula = backgroundContext.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.radius);
    nebula.addColorStop(0, `rgba(${cloud.color}, ${cloud.alpha})`);
    nebula.addColorStop(1, `rgba(${cloud.color}, 0)`);
    backgroundContext.fillStyle = nebula;
    backgroundContext.fillRect(cloud.x - cloud.radius, cloud.y - cloud.radius, cloud.radius * 2, cloud.radius * 2);
  }

  const glow = backgroundContext.createRadialGradient(width * 0.73, height * 0.49, 0, width * 0.73, height * 0.49, width * 0.49);
  glow.addColorStop(0, "rgba(63, 96, 179, 0.19)");
  glow.addColorStop(1, "rgba(28, 43, 91, 0)");
  backgroundContext.fillStyle = glow;
  backgroundContext.fillRect(0, 0, width, height);
}

function updateSoundToggle() {
  for (const [index, toggle] of soundToggles.entries()) {
    soundLabels[index].textContent = soundEnabled ? "SOUND ON" : "SOUND OFF";
    toggle.setAttribute("aria-pressed", String(soundEnabled));
    toggle.setAttribute("aria-label", soundEnabled ? "Mute sound" : "Enable sound");
    toggle.title = soundEnabled ? "Mute sound" : "Enable sound";
  }
}

function setAudioUnavailable() {
  soundEnabled = false;
  for (const [index, toggle] of soundToggles.entries()) {
    toggle.disabled = true;
    soundLabels[index].textContent = "AUDIO N/A";
    toggle.setAttribute("aria-label", "Audio unavailable");
    toggle.setAttribute("aria-pressed", "false");
  }
}

function playTone(frequency, endFrequency, duration, waveform, volume, output, delay = 0) {
  if (!audioContext || !output || !soundEnabled) {
    return;
  }

  const startTime = audioContext.currentTime + delay;
  const oscillator = audioContext.createOscillator();
  const envelope = audioContext.createGain();
  oscillator.type = waveform;
  oscillator.frequency.setValueAtTime(frequency, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(1, endFrequency), startTime + duration);
  envelope.gain.setValueAtTime(0.0001, startTime);
  envelope.gain.exponentialRampToValueAtTime(volume, startTime + Math.min(0.04, duration * 0.2));
  envelope.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);
  oscillator.connect(envelope);
  envelope.connect(output);
  oscillator.start(startTime);
  oscillator.stop(startTime + duration + 0.02);
}

function playMusicPhrase() {
  if (!soundEnabled || !musicGain) {
    return;
  }

  const note = musicNotes[musicNoteIndex % musicNotes.length];
  musicNoteIndex += 1;
  playTone(note, note * 0.995, 2.8, "sine", 0.045, musicGain);
}

function startAmbientMusic() {
  const filter = audioContext.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(720, audioContext.currentTime);
  filter.connect(musicGain);

  for (const [frequency, waveform, volume] of [
    [55, "sine", 0.07],
    [82.41, "triangle", 0.035],
    [110, "sine", 0.025],
  ]) {
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();
    oscillator.type = waveform;
    oscillator.frequency.setValueAtTime(frequency, audioContext.currentTime);
    gain.gain.setValueAtTime(volume, audioContext.currentTime);
    oscillator.connect(gain);
    gain.connect(filter);
    oscillator.start();
  }

  playMusicPhrase();
  window.setInterval(playMusicPhrase, 3200);
}

function startAudio() {
  if (!soundEnabled) {
    return;
  }
  if (!window.AudioContext) {
    setAudioUnavailable();
    return;
  }

  if (!audioContext) {
    audioContext = new window.AudioContext();
    masterGain = audioContext.createGain();
    musicGain = audioContext.createGain();
    effectsGain = audioContext.createGain();
    masterGain.gain.setValueAtTime(soundEnabled ? 0.7 : 0, audioContext.currentTime);
    musicGain.gain.setValueAtTime(0.35, audioContext.currentTime);
    effectsGain.gain.setValueAtTime(0.7, audioContext.currentTime);
    musicGain.connect(masterGain);
    effectsGain.connect(masterGain);
    masterGain.connect(audioContext.destination);
    startAmbientMusic();
  }

  if (audioContext.state === "suspended") {
    audioContext.resume().catch((error) => {
      console.error("Could not start Solar Shield audio.", error);
      setAudioUnavailable();
    });
  }
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  updateSoundToggle();

  if (soundEnabled) {
    startAudio();
    if (soundEnabled && masterGain && audioContext) {
      masterGain.gain.setTargetAtTime(0.7, audioContext.currentTime, 0.08);
    }
  } else if (masterGain && audioContext) {
    masterGain.gain.setTargetAtTime(0, audioContext.currentTime, 0.08);
  }
}

function playSound(type) {
  if (!audioContext || !soundEnabled || !effectsGain) {
    return;
  }

  if (type === "deflect") {
    const now = audioContext.currentTime;
    if (now - lastDeflectSound < 0.08) {
      return;
    }
    lastDeflectSound = now;
    playTone(720, 1120, 0.14, "triangle", 0.13, effectsGain);
  } else if (type === "impact") {
    const now = audioContext.currentTime;
    if (now - lastImpactSound < 0.22) {
      return;
    }
    lastImpactSound = now;
    playTone(130, 48, 0.42, "sawtooth", 0.2, effectsGain);
  } else if (type === "shield-on") {
    playTone(240, 680, 0.32, "sine", 0.12, effectsGain);
  } else if (type === "shield-off") {
    playTone(560, 170, 0.3, "triangle", 0.1, effectsGain);
  } else if (type === "burst") {
    playTone(95, 260, 0.55, "sine", 0.09, effectsGain);
  } else if (type === "victory") {
    playTone(440, 660, 0.5, "sine", 0.12, effectsGain);
    playTone(554.37, 830.61, 0.65, "sine", 0.1, effectsGain, 0.13);
    playTone(659.25, 987.77, 0.8, "sine", 0.1, effectsGain, 0.28);
  } else if (type === "failure") {
    playTone(220, 55, 0.9, "triangle", 0.16, effectsGain);
  }
}

function seedScene() {
  stars.length = 0;
  particles.length = 0;
  const starCount = Math.floor((width * height) / 4200);

  for (let index = 0; index < starCount; index += 1) {
    stars.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: randomBetween(0.35, 1.35),
      alpha: randomBetween(0.25, 0.8),
      phase: Math.random() * Math.PI * 2,
      speed: randomBetween(0.3, 1.2),
    });
  }

  for (let index = 0; index < 45; index += 1) {
    particles.push({
      progress: Math.random(),
      offset: randomBetween(-1, 1),
      speed: randomBetween(0.08, 0.18),
      size: randomBetween(0.7, 2),
      alpha: randomBetween(0.18, 0.55),
    });
  }

  cacheBackground();
}

function drawBackground(time) {
  context.drawImage(backgroundCanvas, 0, 0, width, height);

  for (const star of stars) {
    const twinkle = reducedMotion ? 0.72 : 0.55 + Math.sin(time * star.speed + star.phase) * 0.3;
    context.beginPath();
    context.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
    context.fillStyle = `rgba(207, 222, 255, ${star.alpha * twinkle})`;
    context.fill();
  }
}

function getPlanetPosition() {
  const compact = width < 700;
  return {
    x: width * (compact ? 0.76 : 0.72),
    y: height * (compact ? 0.23 : 0.52),
    radius: Math.min(width, height) * (compact ? 0.125 : 0.145),
  };
}

function getSunPosition() {
  return {
    x: width * 1.06,
    y: height * 0.1,
    radius: Math.min(width, height) * 0.16,
  };
}

function getStationPosition(planet) {
  const compact = width < 700;
  return {
    x: planet.x - planet.radius * (compact ? 0.9 : 1.5),
    y: planet.y - planet.radius * (compact ? 1.15 : 1.1),
    radius: Math.min(18, planet.radius * 0.18),
  };
}

function getShieldRadius(planet) {
  return planet.radius * 1.62;
}

function getShieldPosition(planet) {
  if (!shieldAnchor) {
    return getStationPosition(planet);
  }

  const radius = getShieldRadius(planet);
  const minX = Math.min(radius, width / 2);
  const minY = Math.min(radius, height / 2);
  return {
    x: clamp(shieldAnchor.x * width, minX, width - minX),
    y: clamp(shieldAnchor.y * height, minY, height - minY),
  };
}

function setShieldPosition(x, y, planet) {
  const radius = getShieldRadius(planet);
  const minX = Math.min(radius, width / 2);
  const minY = Math.min(radius, height / 2);
  shieldAnchor = {
    x: clamp(x, minX, width - minX) / width,
    y: clamp(y, minY, height - minY) / height,
  };
}

function getParticlePosition(particle, progress, station, sun) {
  return {
    x: sun.x + (station.x - sun.x) * progress,
    y: sun.y + (station.y - sun.y) * progress + particle.offset * height * 0.11,
  };
}

function segmentIntersectsCircle(start, end, center, radius) {
  const deltaX = end.x - start.x;
  const deltaY = end.y - start.y;
  const lengthSquared = deltaX * deltaX + deltaY * deltaY;
  const progress = lengthSquared === 0
    ? 0
    : clamp(((center.x - start.x) * deltaX + (center.y - start.y) * deltaY) / lengthSquared, 0, 1);
  const nearestX = start.x + deltaX * progress;
  const nearestY = start.y + deltaY * progress;
  const distanceX = center.x - nearestX;
  const distanceY = center.y - nearestY;
  return distanceX * distanceX + distanceY * distanceY <= radius * radius;
}

function addImpact(position, type) {
  const sparkCount = type === "shield" ? 10 : 16;
  impacts.push({
    x: position.x,
    y: position.y,
    age: 0,
    type,
    sparks: Array.from({ length: sparkCount }, () => ({
      angle: randomBetween(0, Math.PI * 2),
      distance: randomBetween(12, type === "shield" ? 27 : 38),
      size: randomBetween(0.8, type === "shield" ? 2 : 2.8),
    })),
  });
  playSound(type === "shield" ? "deflect" : "impact");
}

function setTutorialStep(step) {
  tutorialStep = step;
  tutorialOverlay.hidden = false;
  tutorialBack.hidden = step !== 1;
  tutorialSkip.hidden = step === 3;
  tutorialNext.disabled = false;

  if (step === 0) {
    tutorialProgress.innerHTML = 'TRAINING PROTOCOL <span>01 / 04 · CONTROLS</span>';
    tutorialTitle.textContent = "Welcome to HELIOS-1.";
    tutorialCopy.textContent = "Move the shield with WASD or the arrow keys. Drag or tap the space field to place it, and press Space to switch it on or off.";
    tutorialNext.textContent = "Continue";
    burstStatus.textContent = "TUTORIAL / HELIOS-1";
    burstCountdown.textContent = "PAUSED";
    return;
  }

  if (step === 1) {
    tutorialProgress.innerHTML = 'TRAINING PROTOCOL <span>02 / 04 · POSITIONING</span>';
    tutorialTitle.textContent = "Place the shield.";
    tutorialCopy.textContent = "Keep the shield ring centered around HELIOS-1. Solar bursts arrive from the upper-right; move the field into their path while keeping the station inside it. Each interception costs energy, so switch the shield off between threats to recharge.";
    tutorialNext.textContent = "Start practice";
    return;
  }

  if (step === 2) {
    tutorialProgress.innerHTML = 'TRAINING PROTOCOL <span>03 / 04 · PRACTICE</span>';
    tutorialTitle.textContent = "Intercept a small burst.";
    tutorialCopy.textContent = `A slow stream is inbound. Keep the shield active and intercept 3 hazards (${tutorialDeflections}/3). Each block costs energy; switch off between threats to recharge. Missed practice hits do not damage the station.`;
    tutorialNext.textContent = `Deflect hazards (${tutorialDeflections}/3)`;
    tutorialNext.disabled = true;
    burstStatus.textContent = "TRAINING / STREAM";
    burstCountdown.textContent = "PRACTICE";
    return;
  }

  tutorialProgress.innerHTML = 'TRAINING PROTOCOL <span>COMPLETE</span>';
  tutorialTitle.textContent = "HELIOS-1 is protected.";
  tutorialCopy.textContent = "You intercepted the practice burst. Later waves combine stream, fan, and spiral attacks, arrive faster, and deal damage when they hit the station.";
  tutorialNext.textContent = "Start full defense";
  burstStatus.textContent = "TRAINING COMPLETE";
  burstCountdown.textContent = "READY";
}

function spawnPracticeHazard(index) {
  const planet = getPlanetPosition();
  const station = getStationPosition(planet);
  const spread = (index - 1.5) / 3;
  const originScale = Math.min(width, height) * 0.015;
  hazards.push({
    pattern: "STREAM",
    progress: randomBetween(0.28, 0.36),
    targetOffset: spread * station.radius * 0.45,
    originX: spread * originScale,
    originY: randomBetween(-originScale, originScale),
    phase: 0,
    orbitRadius: 0,
    speed: randomBetween(0.00015, 0.00018),
    size: 3.5,
    alpha: 0.95,
  });
  hazardsLaunched += 1;
}

function startTutorialPractice() {
  hazards.length = 0;
  tutorialPractice = true;
  tutorialDeflections = 0;
  missionMessage.textContent = "Training stream inbound. Keep the shield over HELIOS-1.";
  setTutorialStep(2);
  for (let index = 0; index < 4; index += 1) {
    spawnPracticeHazard(index);
  }
}

function completeTutorialPractice() {
  tutorialPractice = false;
  hazards.length = 0;
  setTutorialStep(3);
}

function startFullDefense() {
  startAudio();
  stationIntegrity = 100;
  energy = 100;
  shieldEnabled = true;
  deflectedRays = 0;
  hazardsLaunched = 0;
  stationHits = 0;
  stationDamageTaken = 0;
  score = 0;
  elapsedGameTime = 0;
  stationFailed = false;
  gameWon = false;
  gamePaused = false;
  shieldFlash = 0;
  toggleButton.disabled = false;
  pauseToggle.hidden = false;
  flightStatus.classList.remove("system-failed");
  flightStatus.textContent = "● NOMINAL";
  tutorialPractice = false;
  gameStarted = true;
  hazards.length = 0;
  impacts.length = 0;
  burstNumber = 0;
  burstTimer = 2200;
  missionMessage.textContent = "Solar bursts are approaching. Reposition the shield to protect HELIOS-1.";
  burstStatus.textContent = "BURST SCANNING";
  burstCountdown.textContent = "T-02";
  mainMenu.hidden = true;
  tutorialOverlay.hidden = true;
  pauseOverlay.hidden = true;
  failureOverlay.hidden = true;
  victoryOverlay.hidden = true;
  controlsOverlay.hidden = true;
  updateShieldControls();
  updateStationIntegrity();
  updateGameStats(0);
  canvas.focus();
}

function openTutorial() {
  startAudio();
  mainMenu.hidden = true;
  gameStarted = false;
  gamePaused = false;
  tutorialPractice = false;
  setTutorialStep(0);
  tutorialNext.focus();
}

function openControls(source) {
  controlsReturn = source;
  controlsOverlay.hidden = false;
  controlsClose.focus();
}

function closeControls() {
  controlsOverlay.hidden = true;
  if (controlsReturn === "pause") {
    pauseControls.focus();
  } else {
    menuControls.focus();
  }
}

function pauseDefense() {
  if (!gameStarted || gamePaused || stationFailed || gameWon) {
    return;
  }

  gamePaused = true;
  pausedBurstStatus = burstStatus.textContent;
  pausedBurstCountdown = burstCountdown.textContent;
  burstStatus.textContent = "PAUSED";
  burstCountdown.textContent = "PAUSED";
  pauseOverlay.hidden = false;
  pauseToggle.hidden = true;
  resumeButton.focus();
}

function resumeDefense() {
  if (!gameStarted || !gamePaused) {
    return;
  }

  gamePaused = false;
  burstStatus.textContent = pausedBurstStatus;
  burstCountdown.textContent = pausedBurstCountdown;
  pauseOverlay.hidden = true;
  pauseToggle.hidden = false;
  canvas.focus();
}

function togglePause() {
  if (gamePaused) {
    resumeDefense();
  } else {
    pauseDefense();
  }
}

function returnToMainMenu() {
  gameStarted = false;
  gamePaused = false;
  tutorialPractice = false;
  stationFailed = false;
  gameWon = false;
  hazards.length = 0;
  impacts.length = 0;
  shieldAnchor = null;
  stationIntegrity = 100;
  energy = 100;
  shieldEnabled = true;
  shieldFlash = 0;
  deflectedRays = 0;
  hazardsLaunched = 0;
  stationHits = 0;
  stationDamageTaken = 0;
  score = 0;
  elapsedGameTime = 0;
  burstNumber = 0;
  burstTimer = 2200;
  pauseToggle.hidden = true;
  pauseOverlay.hidden = true;
  failureOverlay.hidden = true;
  victoryOverlay.hidden = true;
  tutorialOverlay.hidden = true;
  controlsOverlay.hidden = true;
  mainMenu.hidden = false;
  toggleButton.disabled = false;
  flightStatus.classList.remove("system-failed");
  flightStatus.textContent = "● NOMINAL";
  burstStatus.textContent = "READY TO DEPLOY";
  burstCountdown.textContent = "10 BURSTS";
  missionMessage.textContent = "Solar bursts are approaching. Reposition the shield to protect HELIOS-1.";
  updateShieldControls();
  updateStationIntegrity();
  updateGameStats(0);
  menuStart.focus();
}

function winDefense() {
  if (gameWon || stationFailed) {
    return;
  }

  gameWon = true;
  gameStarted = false;
  hazards.length = 0;
  pauseToggle.hidden = true;
  burstStatus.textContent = "HELIOS-1 SECURE";
  burstCountdown.textContent = "VICTORY";
  updateGameStats(0);
  victoryScore.textContent = scoreValue.textContent;
  victoryTime.textContent = timerValue.textContent;
  victoryLevel.textContent = levelValue.textContent;
  victoryOverlay.hidden = false;
  playSound("victory");
  victoryRestart.focus();
}

function failStation() {
  if (stationFailed) {
    return;
  }

  stationFailed = true;
  toggleButton.disabled = true;
  flightStatus.classList.add("system-failed");
  flightStatus.textContent = "● STATION LOST";
  gameStarted = false;
  gamePaused = false;
  tutorialPractice = false;
  hazards.length = 0;
  pauseToggle.hidden = true;
  pauseOverlay.hidden = true;
  tutorialOverlay.hidden = true;
  burstStatus.textContent = "STATION LOST";
  burstCountdown.textContent = "FAILED";
  failureCopy.textContent = `HELIOS-1 sustained ${Math.round(stationDamageTaken)}% damage across ${stationHits} impacts.`;
  failureWave.textContent = String(burstNumber).padStart(2, "0");
  failureBlocked.textContent = String(deflectedRays).padStart(2, "0");
  failureDamage.textContent = `${Math.round(stationDamageTaken)}%`;
  failureOverlay.hidden = false;
  playSound("failure");
  restartButton.focus();
}

function restartDefense() {
  shieldAnchor = null;
  startFullDefense();
}

function updateSolarParticles(delta) {
  const motionScale = reducedMotion ? 0.25 : 1;

  for (const particle of particles) {
    particle.progress += particle.speed * 0.0006 * delta * motionScale;
    if (particle.progress >= 1) {
      particle.progress %= 1;
      particle.offset = randomBetween(-1, 1);
    }
  }
}

function getHazardPosition(hazard, progress, station, sun) {
  const directionX = station.x - sun.x;
  const directionY = station.y - sun.y;
  const distance = Math.hypot(directionX, directionY) || 1;
  const normalX = -directionY / distance;
  const normalY = directionX / distance;
  const targetX = station.x + normalX * hazard.targetOffset;
  const targetY = station.y + normalY * hazard.targetOffset;
  const x = sun.x + hazard.originX + (targetX - sun.x - hazard.originX) * progress;
  const y = sun.y + hazard.originY + (targetY - sun.y - hazard.originY) * progress;

  if (hazard.pattern !== "SPIRAL") {
    return { x, y };
  }

  const orbitRadius = hazard.orbitRadius * (1 - progress);
  const angle = hazard.phase + progress * Math.PI * 6;
  return {
    x: x + Math.cos(angle) * orbitRadius,
    y: y + Math.sin(angle) * orbitRadius,
  };
}

function getBurstPatternPlan(waveNumber) {
  const difficulty = waveNumber - 1;
  const primaryIndex = (waveNumber - 1) % burstPatterns.length;
  const primary = burstPatterns[primaryIndex];
  const groups = [{
    pattern: primary,
    count: Math.min(18, primary.count + Math.floor(difficulty * 0.75)),
  }];

  if (waveNumber >= 3) {
    groups.push({
      pattern: burstPatterns[(primaryIndex + 1) % burstPatterns.length],
      count: Math.min(10, 4 + Math.floor((waveNumber - 3) * 0.55)),
    });
  }

  if (waveNumber >= 7) {
    groups.push({
      pattern: burstPatterns[(primaryIndex + 2) % burstPatterns.length],
      count: Math.min(6, 3 + Math.floor((waveNumber - 7) * 0.35)),
    });
  }

  return {
    groups,
    speedMultiplier: 1 + Math.min(difficulty, 12) * 0.055,
  };
}

function spawnSolarBurst() {
  burstNumber += 1;
  const plan = getBurstPatternPlan(burstNumber);
  const planet = getPlanetPosition();
  const shieldRadius = getShieldRadius(planet);
  const patternNames = plan.groups.map((group) => group.pattern.name).join(" + ");

  burstStatus.textContent = `BURST ${String(burstNumber).padStart(2, "0")} / ${patternNames}`;
  playSound("burst");

  for (const group of plan.groups) {
    const pattern = group.pattern;
    for (let index = 0; index < group.count; index += 1) {
      const spread = group.count === 1 ? 0 : (index / (group.count - 1)) * 2 - 1;
      const targetScale = pattern.name === "FAN" ? 2.4 : pattern.name === "STREAM" ? 0.35 : 0.12;
      const originScale = Math.min(width, height) * 0.025;
      hazards.push({
        pattern: pattern.name,
        progress: randomBetween(0, 0.035) + (index / group.count) * 0.045,
        targetOffset: spread * shieldRadius * targetScale,
        originX: spread * originScale,
        originY: randomBetween(-originScale, originScale),
        phase: (index / group.count) * Math.PI * 2,
        orbitRadius: shieldRadius * 1.8,
        speed: randomBetween(0.00009, 0.00013) * plan.speedMultiplier,
        size: randomBetween(2.5, pattern.name === "SPIRAL" ? 4.5 : 3.8),
        alpha: randomBetween(0.72, 1),
      });
      hazardsLaunched += 1;
    }
  }

  burstTimer = Math.max(2400, 5200 - burstNumber * 220);
}

function updateSolarBurst(delta, station, training = false) {
  if (!training) {
    if (burstNumber < winningWaveCount) {
      burstTimer -= delta;
      if (burstTimer <= 0) {
        spawnSolarBurst();
      }
      burstCountdown.textContent = `T-${String(Math.ceil(burstTimer / 1000)).padStart(2, "0")}`;
    } else {
      burstCountdown.textContent = hazards.length > 0 ? "FINAL WAVE" : "CLEAR";
    }
  }

  const sun = getSunPosition();
  const shieldPosition = getShieldPosition(getPlanetPosition());
  const shieldRadius = getShieldRadius(getPlanetPosition());
  const motionScale = reducedMotion ? 0.5 : 1;

  for (let index = hazards.length - 1; index >= 0; index -= 1) {
    if (training && tutorialDeflections >= 3) {
      break;
    }

    const hazard = hazards[index];
    const previousProgress = hazard.progress;
    hazard.progress = Math.min(1, hazard.progress + hazard.speed * delta * motionScale);
    const start = getHazardPosition(hazard, previousProgress, station, sun);
    const end = getHazardPosition(hazard, hazard.progress, station, sun);
    const stationHitRadius = station.radius * 2 + hazard.size;

    if (shieldEnabled && segmentIntersectsCircle(start, end, shieldPosition, shieldRadius + hazard.size)) {
      addImpact(end, "shield");
      deflectedRays += 1;
      const wavePressure = Math.min(Math.max(0, burstNumber - 1), 10);
      energy = Math.max(0, energy - 0.35 - wavePressure * 0.035);
      if (energy === 0) {
        setShieldPower(false);
      }
      if (training) {
        tutorialDeflections += 1;
        tutorialCopy.textContent = `Good interception. Keep the shield over HELIOS-1 (${tutorialDeflections}/3 hazards deflected).`;
        tutorialNext.textContent = `Deflect hazards (${tutorialDeflections}/3)`;
        tutorialNext.disabled = tutorialDeflections < 3;
      } else {
        score += 100 + wavePressure * 10;
      }
      hazards.splice(index, 1);
      continue;
    }

    if (training && segmentIntersectsCircle(start, end, station, stationHitRadius)) {
      addImpact(end, "station");
      tutorialCopy.textContent = "A practice flare reached the station. Move the shield into its path and keep it active.";
      hazards.splice(index, 1);
      spawnPracticeHazard(Math.floor(Math.random() * 4));
      continue;
    }

    if (!training && stationIntegrity > 0 && segmentIntersectsCircle(start, end, station, stationHitRadius)) {
      addImpact(end, "station");
      const damage = Math.min(stationIntegrity, 6);
      stationIntegrity -= damage;
      stationHits += 1;
      stationDamageTaken += damage;
      missionMessage.textContent = stationIntegrity === 0
        ? "HELIOS-1 has lost all integrity."
        : `Solar burst impact. HELIOS-1 integrity: ${stationIntegrity}%.`;
      hazards.splice(index, 1);
      if (stationIntegrity === 0) {
        failStation();
        break;
      }
      continue;
    }

    if (hazard.progress >= 1) {
      hazards.splice(index, 1);
    }
  }

  if (training && tutorialDeflections >= 3) {
    completeTutorialPractice();
  } else if (!training && burstNumber >= winningWaveCount && hazards.length === 0 && !stationFailed) {
    winDefense();
  }
}

function getHazardColor(pattern) {
  if (pattern === "FAN") {
    return "255, 116, 126";
  }
  if (pattern === "SPIRAL") {
    return "188, 135, 255";
  }
  return "255, 187, 142";
}

function drawHazards(station, time) {
  const sun = getSunPosition();

  for (const hazard of hazards) {
    const position = getHazardPosition(hazard, hazard.progress, station, sun);
    const previous = getHazardPosition(hazard, Math.max(0, hazard.progress - 0.032), station, sun);
    const color = getHazardColor(hazard.pattern);
    const pulse = reducedMotion ? 1 : 0.88 + Math.sin(time * 0.012 + hazard.phase) * 0.12;
    const trail = context.createLinearGradient(previous.x, previous.y, position.x, position.y);
    trail.addColorStop(0, `rgba(${color}, 0)`);
    trail.addColorStop(1, `rgba(${color}, ${hazard.alpha * 0.78})`);

    context.beginPath();
    context.moveTo(previous.x, previous.y);
    context.lineTo(position.x, position.y);
    context.strokeStyle = trail;
    context.lineWidth = hazard.size * 2.1;
    context.shadowColor = `rgba(${color}, 0.9)`;
    context.shadowBlur = hazard.size * 5;
    context.stroke();
    context.shadowBlur = 0;

    context.beginPath();
    context.arc(position.x, position.y, hazard.size * pulse * 1.8, 0, Math.PI * 2);
    context.fillStyle = `rgba(${color}, ${hazard.alpha * 0.22})`;
    context.fill();

    const core = context.createRadialGradient(position.x, position.y, 0, position.x, position.y, hazard.size * pulse * 1.4);
    core.addColorStop(0, `rgba(255, 248, 227, ${hazard.alpha})`);
    core.addColorStop(0.35, `rgba(${color}, ${hazard.alpha})`);
    core.addColorStop(1, `rgba(${color}, 0)`);
    context.beginPath();
    context.arc(position.x, position.y, hazard.size * pulse * 1.4, 0, Math.PI * 2);
    context.fillStyle = core;
    context.shadowColor = `rgba(${color}, 0.8)`;
    context.shadowBlur = hazard.size * 4;
    context.fill();
    context.shadowBlur = 0;
  }
}

function drawSun(station, time) {
  const sun = getSunPosition();
  const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 0.0009) * 0.035;
  const coronaRadius = sun.radius * pulse;
  const halo = context.createRadialGradient(sun.x, sun.y, coronaRadius * 0.25, sun.x, sun.y, coronaRadius * 2.5);
  halo.addColorStop(0, "rgba(255, 190, 122, 0.18)");
  halo.addColorStop(1, "rgba(255, 146, 104, 0)");
  context.fillStyle = halo;
  context.fillRect(station.x - station.radius * 12, 0, width - station.x + station.radius * 12, height);

  for (let index = 0; index < 36; index += 1) {
    const angle = (index / 36) * Math.PI * 2;
    const shimmer = reducedMotion ? 0 : Math.sin(time * 0.0014 + index * 2.1) * 0.08;
    const innerRadius = coronaRadius * 0.72;
    const outerRadius = coronaRadius * (1.15 + shimmer);
    context.beginPath();
    context.moveTo(sun.x + Math.cos(angle) * innerRadius, sun.y + Math.sin(angle) * innerRadius);
    context.lineTo(sun.x + Math.cos(angle) * outerRadius, sun.y + Math.sin(angle) * outerRadius);
    context.strokeStyle = `rgba(255, 191, 129, ${0.07 + Math.max(0, shimmer)})`;
    context.lineWidth = Math.max(1, coronaRadius * 0.012);
    context.stroke();
  }

  const flareGradient = context.createLinearGradient(sun.x, sun.y, station.x, station.y);
  flareGradient.addColorStop(0, "rgba(255, 178, 115, 0.02)");
  flareGradient.addColorStop(0.72, "rgba(255, 158, 124, 0.025)");
  flareGradient.addColorStop(1, "rgba(255, 186, 143, 0.11)");
  context.beginPath();
  context.moveTo(sun.x, sun.y);
  context.lineTo(station.x, station.y);
  context.lineTo(station.x + station.radius * 8, station.y + station.radius * 12);
  context.lineTo(sun.x, sun.y + sun.radius * 0.75);
  context.closePath();
  context.fillStyle = flareGradient;
  context.fill();

  for (const particle of particles) {
    const position = getParticlePosition(particle, particle.progress, station, sun);
    context.beginPath();
    context.arc(position.x, position.y, particle.size, 0, Math.PI * 2);
    context.fillStyle = `rgba(255, 187, 142, ${particle.alpha * (0.3 + particle.progress * 0.7)})`;
    context.fill();
  }

  const sunCore = context.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, coronaRadius);
  sunCore.addColorStop(0, "rgba(255, 235, 198, 0.98)");
  sunCore.addColorStop(0.14, "rgba(255, 171, 115, 0.78)");
  sunCore.addColorStop(1, "rgba(255, 136, 106, 0)");
  context.beginPath();
  context.arc(sun.x, sun.y, coronaRadius, 0, Math.PI * 2);
  context.fillStyle = sunCore;
  context.fill();
}

function drawImpacts(delta) {
  for (let index = impacts.length - 1; index >= 0; index -= 1) {
    const impact = impacts[index];
    impact.age += delta;
    const lifetimeProgress = impact.age / 620;
    if (lifetimeProgress >= 1) {
      impacts.splice(index, 1);
      continue;
    }

    const progress = reducedMotion ? 0.3 : lifetimeProgress;
    const color = impact.type === "shield" ? "113, 213, 255" : "255, 165, 111";
    const expansion = reducedMotion ? 0.55 : 1 - (1 - progress) ** 3;
    context.save();
    context.globalCompositeOperation = "lighter";

    if (!reducedMotion && impact.type === "station" && progress < 0.24) {
      const flashRadius = 28 * (1 - progress / 0.24);
      const flash = context.createRadialGradient(impact.x, impact.y, 0, impact.x, impact.y, flashRadius);
      flash.addColorStop(0, "rgba(255, 225, 187, 0.52)");
      flash.addColorStop(1, `rgba(${color}, 0)`);
      context.fillStyle = flash;
      context.fillRect(impact.x - flashRadius, impact.y - flashRadius, flashRadius * 2, flashRadius * 2);
    }

    for (let ring = 0; ring < 3; ring += 1) {
      const ringProgress = clamp(progress * 1.45 - ring * 0.2, 0, 1);
      if (ringProgress === 0) {
        continue;
      }
      context.beginPath();
      context.arc(impact.x, impact.y, 3 + ringProgress * (impact.type === "shield" ? 25 : 34), 0, Math.PI * 2);
      context.strokeStyle = `rgba(${color}, ${(1 - lifetimeProgress) * (1 - ring * 0.2)})`;
      context.lineWidth = ring === 0 ? 1.8 : 1;
      context.stroke();
    }

    for (const spark of impact.sparks) {
      const distance = spark.distance * expansion;
      const sparkX = impact.x + Math.cos(spark.angle) * distance;
      const sparkY = impact.y + Math.sin(spark.angle) * distance;
      context.beginPath();
      context.moveTo(impact.x + Math.cos(spark.angle) * distance * 0.42, impact.y + Math.sin(spark.angle) * distance * 0.42);
      context.lineTo(sparkX, sparkY);
      context.strokeStyle = `rgba(${color}, ${(1 - lifetimeProgress) * 0.85})`;
      context.lineWidth = spark.size;
      context.stroke();
    }

    context.restore();
  }
}

function drawShield(position, radius, time) {
  const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 0.0015) * 0.012;
  const visualRadius = radius * pulse;

  if (shieldEnabled) {
    const shieldGlow = context.createRadialGradient(position.x, position.y, radius * 0.7, position.x, position.y, visualRadius * 1.12);
    shieldGlow.addColorStop(0, "rgba(105, 194, 255, 0)");
    shieldGlow.addColorStop(0.78, "rgba(105, 194, 255, 0.06)");
    shieldGlow.addColorStop(1, "rgba(105, 194, 255, 0)");
    context.beginPath();
    context.arc(position.x, position.y, visualRadius * 1.12, 0, Math.PI * 2);
    context.fillStyle = shieldGlow;
    context.fill();
  }

  context.beginPath();
  context.arc(position.x, position.y, visualRadius, 0, Math.PI * 2);
  context.strokeStyle = shieldEnabled ? "rgba(130, 198, 255, 0.8)" : "rgba(144, 162, 195, 0.38)";
  context.lineWidth = 1.2;
  context.setLineDash(shieldEnabled ? [3, 7] : [2, 8]);
  context.lineDashOffset = reducedMotion ? 0 : -time * 0.018;
  context.stroke();
  context.setLineDash([]);
  context.lineDashOffset = 0;

  if (shieldEnabled) {
    const arcStart = reducedMotion ? -0.8 : time * -0.0004;
    context.beginPath();
    context.arc(position.x, position.y, visualRadius * 0.94, arcStart, arcStart + Math.PI * 0.58);
    context.strokeStyle = "rgba(169, 227, 255, 0.62)";
    context.lineWidth = 2;
    context.stroke();
  }

  if (shieldFlash > 0) {
    const progress = reducedMotion ? 1 : 1 - shieldFlash;
    const rippleRadius = radius * (shieldFlashOn ? 0.88 + progress * 0.72 : 1.05 + progress * 0.65);
    const color = shieldFlashOn ? "113, 213, 255" : "255, 165, 111";
    context.beginPath();
    context.arc(position.x, position.y, rippleRadius, 0, Math.PI * 2);
    context.strokeStyle = `rgba(${color}, ${shieldFlash * 0.9})`;
    context.lineWidth = 1.5 + shieldFlash * 1.5;
    context.stroke();
  }
}

function updateVisualEffects(delta) {
  shieldFlash = Math.max(0, shieldFlash - delta / 620);
}

function drawPlanet(planet) {
  const { x, y, radius } = planet;

  context.save();
  context.translate(x, y);
  context.rotate(-0.27);
  context.beginPath();
  context.ellipse(0, 0, radius * 1.17, radius * 0.37, 0, 0, Math.PI * 2);
  context.strokeStyle = "rgba(136, 169, 227, 0.24)";
  context.lineWidth = 1;
  context.stroke();
  context.restore();

  const planetGradient = context.createLinearGradient(x - radius, y - radius * 0.8, x + radius, y + radius);
  planetGradient.addColorStop(0, "#71d9e7");
  planetGradient.addColorStop(0.38, "#3e89bd");
  planetGradient.addColorStop(1, "#172957");
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fillStyle = planetGradient;
  context.shadowColor = "rgba(91, 174, 236, 0.55)";
  context.shadowBlur = radius * 0.6;
  context.fill();
  context.shadowBlur = 0;
  context.save();
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.clip();
  context.globalAlpha = 0.3;
  context.fillStyle = "#adf0e0";
  context.beginPath();
  context.ellipse(x - radius * 0.2, y - radius * 0.25, radius * 0.24, radius * 0.1, -0.5, 0, Math.PI * 2);
  context.ellipse(x + radius * 0.3, y + radius * 0.1, radius * 0.31, radius * 0.12, 0.4, 0, Math.PI * 2);
  context.ellipse(x - radius * 0.17, y + radius * 0.45, radius * 0.42, radius * 0.09, -0.2, 0, Math.PI * 2);
  context.fill();
  context.restore();
}

function drawStation(station) {
  const { x, y, radius } = station;

  context.save();
  context.translate(x, y);
  context.rotate(-0.3);
  context.fillStyle = "rgba(92, 179, 231, 0.82)";
  context.strokeStyle = "rgba(179, 225, 255, 0.9)";
  context.lineWidth = Math.max(0.7, radius * 0.055);

  for (const side of [-1, 1]) {
    const panelX = side * radius * 1.25;
    context.fillRect(panelX - radius * 0.58, -radius * 0.28, radius * 1.16, radius * 0.56);
    context.strokeRect(panelX - radius * 0.58, -radius * 0.28, radius * 1.16, radius * 0.56);
    context.beginPath();
    context.moveTo(panelX, -radius * 0.28);
    context.lineTo(panelX, radius * 0.28);
    context.stroke();
  }

  context.fillStyle = "#d7f1ff";
  context.fillRect(-radius * 0.55, -radius * 0.48, radius * 1.1, radius * 0.96);
  context.fillStyle = "#72c8f2";
  context.fillRect(-radius * 0.22, -radius * 0.72, radius * 0.44, radius * 1.44);
  context.beginPath();
  context.moveTo(0, -radius * 0.72);
  context.lineTo(radius * 0.72, -radius * 1.25);
  context.stroke();
  context.restore();

  context.beginPath();
  context.arc(x, y, radius * 2.5, 0, Math.PI * 2);
  context.strokeStyle = "rgba(174, 223, 255, 0.32)";
  context.lineWidth = 1;
  context.stroke();
}

function updateEnergy(delta) {
  const previousEnergy = energy;
  if (shieldEnabled) {
    energy = Math.max(0, energy - delta * 0.00065);
    if (energy === 0) {
      setShieldPower(false);
    }
  } else {
    energy = Math.min(100, energy + delta * 0.0011);
    if (energy === 100 && previousEnergy < 100) {
      updateShieldControls();
    }
  }

  const roundedEnergy = Math.round(energy);
  energyFill.style.width = `${energy}%`;
  energyValue.textContent = `${roundedEnergy}%`;
  energyTrack.setAttribute("aria-valuenow", String(roundedEnergy));
}

function updateStationIntegrity() {
  const roundedIntegrity = Math.round(stationIntegrity);
  integrityFill.style.width = `${stationIntegrity}%`;
  integrityValue.textContent = `${roundedIntegrity}%`;
  integrityTrack.setAttribute("aria-valuenow", String(roundedIntegrity));
  integrityFill.classList.toggle("damaged", stationIntegrity <= 40);
  hazardsLaunchedValue.textContent = String(hazardsLaunched).padStart(2, "0");
  deflectCount.textContent = String(deflectedRays).padStart(2, "0");
  stationHitCount.textContent = String(stationHits).padStart(2, "0");
}

function updateGameStats(delta) {
  if (gameStarted && !gamePaused) {
    elapsedGameTime += delta;
    score += delta * 0.01;
  }

  const totalSeconds = Math.floor(elapsedGameTime / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const completedWaves = Math.max(0, burstNumber - 1);
  const level = Math.floor(completedWaves / 3) + 1;
  const levelProgress = burstNumber === 0 ? 0 : (completedWaves % 3) + 1;

  scoreValue.textContent = Math.floor(score).toString().padStart(6, "0");
  timerValue.textContent = `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  levelValue.textContent = String(level).padStart(2, "0");
  levelMeter.setAttribute("aria-valuenow", String(levelProgress));
  for (const [index, segment] of levelSegments.entries()) {
    segment.classList.toggle("filled", index < levelProgress);
  }
}

function updateShieldControls() {
  shieldState.textContent = shieldEnabled
    ? "SHIELD ACTIVE"
    : energy < 100
      ? "SHIELD RECHARGING"
      : "SHIELD OFFLINE";
  shieldStateLabel.classList.toggle("offline", !shieldEnabled);
  buttonLabel.textContent = shieldEnabled ? "Shield online" : "Shield offline";
  toggleButton.setAttribute("aria-pressed", String(shieldEnabled));
}

function setShieldPower(enabled) {
  if (shieldEnabled === enabled) {
    return;
  }

  shieldEnabled = enabled;
  shieldFlash = 1;
  shieldFlashOn = enabled;
  updateShieldControls();
  playSound(enabled ? "shield-on" : "shield-off");
}

function toggleShield() {
  const controlsEnabled = gameStarted && !gamePaused || !tutorialOverlay.hidden;
  if (!controlsEnabled || stationFailed || gameWon || (!shieldEnabled && energy < 10)) {
    return;
  }
  setShieldPower(!shieldEnabled);
}

function moveShieldToPointer(event) {
  const controlsEnabled = gameStarted && !gamePaused || !tutorialOverlay.hidden;
  if (!controlsEnabled || stationFailed || gameWon) {
    return;
  }
  const bounds = canvas.getBoundingClientRect();
  const planet = getPlanetPosition();
  setShieldPosition(event.clientX - bounds.left, event.clientY - bounds.top, planet);
}

function moveShieldBy(horizontal, vertical) {
  const controlsEnabled = gameStarted && !gamePaused || !tutorialOverlay.hidden;
  if (!controlsEnabled || stationFailed || gameWon) {
    return;
  }
  const planet = getPlanetPosition();
  const position = getShieldPosition(planet);
  const step = Math.max(12, Math.min(width, height) * 0.035);
  setShieldPosition(position.x + horizontal * step, position.y + vertical * step, planet);
}

tutorialNext.addEventListener("click", () => {
  if (tutorialStep === 0) {
    setTutorialStep(1);
  } else if (tutorialStep === 1) {
    startTutorialPractice();
  } else if (tutorialStep === 3) {
    startFullDefense();
  }
});

tutorialBack.addEventListener("click", () => {
  if (tutorialStep === 1) {
    setTutorialStep(0);
  }
});

tutorialSkip.addEventListener("click", startFullDefense);
restartButton.addEventListener("click", restartDefense);
menuStart.addEventListener("click", startFullDefense);
menuTutorial.addEventListener("click", openTutorial);
menuControls.addEventListener("click", () => openControls("menu"));
pauseToggle.addEventListener("click", pauseDefense);
resumeButton.addEventListener("click", resumeDefense);
pauseRestart.addEventListener("click", restartDefense);
pauseControls.addEventListener("click", () => openControls("pause"));
pauseMenu.addEventListener("click", returnToMainMenu);
failureMenu.addEventListener("click", returnToMainMenu);
victoryRestart.addEventListener("click", restartDefense);
victoryMenu.addEventListener("click", returnToMainMenu);
controlsClose.addEventListener("click", closeControls);
soundToggle.addEventListener("click", toggleSound);
menuSoundToggle.addEventListener("click", toggleSound);

canvas.addEventListener("pointerdown", (event) => {
  if (event.button !== 0) {
    return;
  }
  event.preventDefault();
  moveShieldToPointer(event);
  draggingShield = true;
  gameShell.classList.add("is-dragging");
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener("pointermove", (event) => {
  if (draggingShield) {
    moveShieldToPointer(event);
  }
});

function stopDraggingShield() {
  draggingShield = false;
  gameShell.classList.remove("is-dragging");
}

canvas.addEventListener("pointerup", stopDraggingShield);
canvas.addEventListener("pointercancel", stopDraggingShield);
canvas.addEventListener("lostpointercapture", stopDraggingShield);

toggleButton.addEventListener("click", toggleShield);
window.addEventListener("keydown", (event) => {
  const target = event.target;
  const targetElement = target instanceof Element ? target : null;
  if (targetElement && targetElement.closest("input, textarea, select, [contenteditable='true']")) {
    return;
  }

  if (!controlsOverlay.hidden) {
    if (event.code === "Escape") {
      event.preventDefault();
      closeControls();
    }
    return;
  }

  if (event.code === "Escape" || event.code === "KeyP") {
    if (gameStarted && !stationFailed && !gameWon) {
      event.preventDefault();
      togglePause();
    }
    return;
  }

  const focusedControl = targetElement && targetElement.closest("button, a");
  if (event.code === "Space" && !event.repeat && !focusedControl) {
    event.preventDefault();
    toggleShield();
    return;
  }

  const movement = movementKeys[event.code];
  const controlsEnabled = gameStarted && !gamePaused || !tutorialOverlay.hidden;
  if (movement && controlsEnabled) {
    event.preventDefault();
    moveShieldBy(movement[0], movement[1]);
  }
});
window.addEventListener("resize", () => {
  if (resizePending) {
    return;
  }

  resizePending = true;
  window.requestAnimationFrame(() => {
    window.requestAnimationFrame(() => {
      resizePending = false;
      resizeCanvas();
      seedScene();
    });
  });
});

function render(time) {
  const delta = lastFrame ? Math.min(time - lastFrame, 50) : 0;
  const planet = getPlanetPosition();
  const station = getStationPosition(planet);
  const shieldPosition = getShieldPosition(planet);
  updateSolarParticles(delta);
  updateVisualEffects(gamePaused ? 0 : delta);
  if ((gameStarted && !gamePaused) || tutorialPractice) {
    updateEnergy(delta);
    updateSolarBurst(delta, station, tutorialPractice);
  }
  updateGameStats(delta);
  drawBackground(time);
  drawSun(station, time);
  drawHazards(station, time);
  drawShield(shieldPosition, getShieldRadius(planet), time);
  drawPlanet(planet);
  drawStation(station);
  drawImpacts(gamePaused ? 0 : delta);
  updateStationIntegrity();
  lastFrame = time;
  window.requestAnimationFrame(render);
}

resizeCanvas();
seedScene();
updateShieldControls();
updateSoundToggle();
burstStatus.textContent = "READY TO DEPLOY";
burstCountdown.textContent = "10 BURSTS";
pauseToggle.hidden = true;
menuStart.focus();
window.requestAnimationFrame(render);
