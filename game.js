"use strict";

const canvas = document.querySelector("#space");
const context = canvas.getContext("2d");
const energyFill = document.querySelector("#energy-fill");
const energyValue = document.querySelector("#energy-value");
const energyTrack = document.querySelector(".energy-track");
const shieldState = document.querySelector("#shield-state");
const shieldStateLabel = document.querySelector(".shield-state");
const toggleButton = document.querySelector("#shield-toggle");
const buttonLabel = document.querySelector("#button-label");

const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const stars = [];
const particles = [];
let width = 0;
let height = 0;
let pixelRatio = 1;
let energy = 100;
let shieldEnabled = true;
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
      speed: randomBetween(0.035, 0.11),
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

function drawSun(planet, time) {
  const sun = { x: width * 1.06, y: height * 0.1, radius: Math.min(width, height) * 0.16 };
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
    if (!reducedMotion) {
      particle.progress = (particle.progress + particle.speed * 0.0004 * (time - lastFrame)) % 1;
    }
    const x = sun.x + (planet.x - sun.x) * particle.progress;
    const y = sun.y + (planet.y - sun.y) * particle.progress + particle.offset * height * 0.11;
    context.beginPath();
    context.arc(x, y, particle.size, 0, Math.PI * 2);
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

function drawPlanet(planet, time) {
  const { x, y, radius } = planet;
  const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 0.0015) * 0.012;
  const shieldRadius = radius * 1.62 * pulse;

  context.save();
  context.translate(x, y);
  context.rotate(-0.27);
  context.beginPath();
  context.ellipse(0, 0, radius * 1.17, radius * 0.37, 0, 0, Math.PI * 2);
  context.strokeStyle = "rgba(136, 169, 227, 0.24)";
  context.lineWidth = 1;
  context.stroke();
  context.restore();

  if (shieldEnabled) {
    const shieldGlow = context.createRadialGradient(x, y, radius * 0.94, x, y, shieldRadius * 1.12);
    shieldGlow.addColorStop(0, "rgba(105, 194, 255, 0)");
    shieldGlow.addColorStop(0.78, "rgba(105, 194, 255, 0.035)");
    shieldGlow.addColorStop(1, "rgba(105, 194, 255, 0)");
    context.beginPath();
    context.arc(x, y, shieldRadius * 1.12, 0, Math.PI * 2);
    context.fillStyle = shieldGlow;
    context.fill();

    context.beginPath();
    context.arc(x, y, shieldRadius, 0, Math.PI * 2);
    context.strokeStyle = "rgba(130, 198, 255, 0.72)";
    context.lineWidth = 1.2;
    context.setLineDash([3, 7]);
    context.stroke();
    context.setLineDash([]);
  }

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

function render(time) {
  const delta = lastFrame ? Math.min(time - lastFrame, 50) : 0;
  drawBackground(time);
  const planet = getPlanetPosition();
  drawSun(planet, time);
  drawPlanet(planet, time);
  updateEnergy(delta);
  lastFrame = time;
  window.requestAnimationFrame(render);
}

function updateEnergy(delta) {
  if (shieldEnabled) {
    energy = Math.max(0, energy - delta * 0.0018);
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

toggleButton.addEventListener("click", toggleShield);
window.addEventListener("keydown", (event) => {
  if (event.code === "Space" && !event.repeat && event.target !== toggleButton) {
    event.preventDefault();
    toggleShield();
  }
});
window.addEventListener("resize", () => {
  resizeCanvas();
  seedScene();
});

resizeCanvas();
seedScene();
updateShieldControls();
window.requestAnimationFrame(render);
