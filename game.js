"use strict";

const canvas = document.querySelector("#space");
const context = canvas.getContext("2d");
const gameShell = document.querySelector(".game-shell");
const energyFill = document.querySelector("#energy-fill");
const energyValue = document.querySelector("#energy-value");
const energyTrack = document.querySelector(".energy-track");
const integrityFill = document.querySelector("#integrity-fill");
const integrityValue = document.querySelector("#integrity-value");
const integrityTrack = document.querySelector(".integrity-track");
const deflectCount = document.querySelector("#deflect-count");
const missionMessage = document.querySelector(".mission-copy");
const shieldState = document.querySelector("#shield-state");
const shieldStateLabel = document.querySelector(".shield-state");
const toggleButton = document.querySelector("#shield-toggle");
const buttonLabel = document.querySelector("#button-label");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const stars = [];
const particles = [];
const impacts = [];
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
let energy = 100;
let planetIntegrity = 100;
let deflectedRays = 0;
let shieldEnabled = true;
let shieldAnchor = null;
let draggingShield = false;
let lastFrame = 0;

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
}

function drawBackground(time) {
  const gradient = context.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, "#080d1d");
  gradient.addColorStop(0.58, "#0b1125");
  gradient.addColorStop(1, "#11152e");
  context.fillStyle = gradient;
  context.fillRect(0, 0, width, height);

  const glow = context.createRadialGradient(width * 0.73, height * 0.49, 0, width * 0.73, height * 0.49, width * 0.49);
  glow.addColorStop(0, "rgba(63, 96, 179, 0.19)");
  glow.addColorStop(1, "rgba(28, 43, 91, 0)");
  context.fillStyle = glow;
  context.fillRect(0, 0, width, height);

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

function getSunPosition(planet) {
  return {
    x: width * 1.06,
    y: height * 0.1,
    radius: Math.min(width, height) * 0.16,
  };
}

function getShieldRadius(planet) {
  return planet.radius * 1.62;
}

function getShieldPosition(planet) {
  if (!shieldAnchor) {
    return { x: planet.x, y: planet.y };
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

function getParticlePosition(particle, progress, planet, sun) {
  return {
    x: sun.x + (planet.x - sun.x) * progress,
    y: sun.y + (planet.y - sun.y) * progress + particle.offset * height * 0.11,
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

function resetParticle(particle) {
  particle.progress = 0;
  particle.offset = randomBetween(-1, 1);
}

function addImpact(position, type) {
  impacts.push({ x: position.x, y: position.y, age: 0, type });
}

function updateSolarParticles(delta, planet) {
  const sun = getSunPosition(planet);
  const shieldPosition = getShieldPosition(planet);
  const shieldRadius = getShieldRadius(planet);
  const motionScale = reducedMotion ? 0.25 : 1;

  for (const particle of particles) {
    const previousProgress = particle.progress;
    let nextProgress = previousProgress + particle.speed * 0.0006 * delta * motionScale;
    let segmentStartProgress = previousProgress;

    if (nextProgress >= 1) {
      nextProgress %= 1;
      segmentStartProgress = nextProgress;
      particle.offset = randomBetween(-1, 1);
    }

    particle.progress = nextProgress;
    const start = getParticlePosition(particle, segmentStartProgress, planet, sun);
    const end = getParticlePosition(particle, nextProgress, planet, sun);

    if (shieldEnabled && segmentIntersectsCircle(start, end, shieldPosition, shieldRadius + particle.size)) {
      addImpact(end, "shield");
      deflectedRays += 1;
      energy = Math.max(0, energy - 0.08);
      if (energy === 0) {
        shieldEnabled = false;
        updateShieldControls();
      }
      resetParticle(particle);
      continue;
    }

    if (planetIntegrity > 0 && segmentIntersectsCircle(start, end, planet, planet.radius + particle.size)) {
      addImpact(end, "planet");
      planetIntegrity = Math.max(0, planetIntegrity - 5);
      missionMessage.textContent = planetIntegrity === 0
        ? "Planet integrity depleted. Reposition the shield to stop incoming solar flares."
        : `Solar impact detected. Planet integrity: ${planetIntegrity}%.`;
      resetParticle(particle);
    }
  }
}

function drawSun(planet) {
  const sun = getSunPosition(planet);
  const halo = context.createRadialGradient(sun.x, sun.y, sun.radius * 0.25, sun.x, sun.y, sun.radius * 2.5);
  halo.addColorStop(0, "rgba(255, 190, 122, 0.18)");
  halo.addColorStop(1, "rgba(255, 146, 104, 0)");
  context.fillStyle = halo;
  context.fillRect(planet.x - planet.radius * 3, 0, width - planet.x + planet.radius * 3, height);

  const flareGradient = context.createLinearGradient(sun.x, sun.y, planet.x, planet.y);
  flareGradient.addColorStop(0, "rgba(255, 178, 115, 0.02)");
  flareGradient.addColorStop(0.72, "rgba(255, 158, 124, 0.025)");
  flareGradient.addColorStop(1, "rgba(255, 186, 143, 0.11)");
  context.beginPath();
  context.moveTo(sun.x, sun.y);
  context.lineTo(planet.x, planet.y);
  context.lineTo(planet.x + planet.radius * 0.8, planet.y + planet.radius * 2.7);
  context.lineTo(sun.x, sun.y + sun.radius * 0.75);
  context.closePath();
  context.fillStyle = flareGradient;
  context.fill();

  for (const particle of particles) {
    const position = getParticlePosition(particle, particle.progress, planet, sun);
    context.beginPath();
    context.arc(position.x, position.y, particle.size, 0, Math.PI * 2);
    context.fillStyle = `rgba(255, 187, 142, ${particle.alpha * (0.3 + particle.progress * 0.7)})`;
    context.fill();
  }

  const sunCore = context.createRadialGradient(sun.x, sun.y, 0, sun.x, sun.y, sun.radius);
  sunCore.addColorStop(0, "rgba(255, 222, 172, 0.95)");
  sunCore.addColorStop(0.14, "rgba(255, 171, 115, 0.68)");
  sunCore.addColorStop(1, "rgba(255, 136, 106, 0)");
  context.beginPath();
  context.arc(sun.x, sun.y, sun.radius, 0, Math.PI * 2);
  context.fillStyle = sunCore;
  context.fill();
}

function drawImpacts(delta) {
  for (let index = impacts.length - 1; index >= 0; index -= 1) {
    const impact = impacts[index];
    impact.age += delta;
    const progress = impact.age / 420;
    if (progress >= 1) {
      impacts.splice(index, 1);
      continue;
    }

    const color = impact.type === "shield" ? "113, 213, 255" : "255, 165, 111";
    context.beginPath();
    context.arc(impact.x, impact.y, 3 + progress * 12, 0, Math.PI * 2);
    context.strokeStyle = `rgba(${color}, ${1 - progress})`;
    context.lineWidth = 1.5;
    context.stroke();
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
  context.stroke();
  context.setLineDash([]);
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

function updateEnergy(delta) {
  if (shieldEnabled) {
    energy = Math.max(0, energy - delta * 0.00065);
    if (energy === 0) {
      shieldEnabled = false;
      updateShieldControls();
    }
  } else {
    energy = Math.min(100, energy + delta * 0.0011);
  }

  const roundedEnergy = Math.round(energy);
  energyFill.style.width = `${energy}%`;
  energyValue.textContent = `${roundedEnergy}%`;
  energyTrack.setAttribute("aria-valuenow", String(roundedEnergy));
}

function updatePlanetIntegrity() {
  const roundedIntegrity = Math.round(planetIntegrity);
  integrityFill.style.width = `${planetIntegrity}%`;
  integrityValue.textContent = `${roundedIntegrity}%`;
  integrityTrack.setAttribute("aria-valuenow", String(roundedIntegrity));
  deflectCount.textContent = String(deflectedRays).padStart(2, "0");
}

function updateShieldControls() {
  shieldState.textContent = shieldEnabled ? "SHIELD ACTIVE" : "SHIELD RECHARGING";
  shieldStateLabel.classList.toggle("offline", !shieldEnabled);
  buttonLabel.textContent = shieldEnabled ? "Shield online" : "Shield offline";
  toggleButton.setAttribute("aria-pressed", String(shieldEnabled));
}

function toggleShield() {
  if (!shieldEnabled && energy < 10) {
    return;
  }
  shieldEnabled = !shieldEnabled;
  updateShieldControls();
}

function moveShieldToPointer(event) {
  const bounds = canvas.getBoundingClientRect();
  const planet = getPlanetPosition();
  setShieldPosition(event.clientX - bounds.left, event.clientY - bounds.top, planet);
}

function moveShieldBy(horizontal, vertical) {
  const planet = getPlanetPosition();
  const position = getShieldPosition(planet);
  const step = Math.max(10, Math.min(width, height) * 0.025);
  setShieldPosition(position.x + horizontal * step, position.y + vertical * step, planet);
}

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

  const focusedControl = targetElement && targetElement.closest("button, a");
  if (event.code === "Space" && !event.repeat && !focusedControl) {
    event.preventDefault();
    toggleShield();
    return;
  }

  const movement = movementKeys[event.code];
  if (movement) {
    event.preventDefault();
    moveShieldBy(movement[0], movement[1]);
  }
});
window.addEventListener("resize", () => {
  resizeCanvas();
  seedScene();
});

function render(time) {
  const delta = lastFrame ? Math.min(time - lastFrame, 50) : 0;
  const planet = getPlanetPosition();
  const shieldPosition = getShieldPosition(planet);
  updateEnergy(delta);
  updateSolarParticles(delta, planet);
  drawBackground(time);
  drawSun(planet);
  drawImpacts(delta);
  drawShield(shieldPosition, getShieldRadius(planet), time);
  drawPlanet(planet);
  updatePlanetIntegrity();
  lastFrame = time;
  window.requestAnimationFrame(render);
}

resizeCanvas();
seedScene();
updateShieldControls();
window.requestAnimationFrame(render);
