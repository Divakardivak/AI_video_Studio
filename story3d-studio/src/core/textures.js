import * as THREE from "three";

// Shared cached procedural CanvasTextures to minimize GPU VRAM (RTX 3050 4GB safe).
// Generated deterministically once and reused across every mesh and frame.
const textureCache = new Map();

function seeded(n) {
  const x = Math.sin(n * 91.3458) * 47453.5453;
  return x - Math.floor(x);
}

function makeCanvas(size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  return canvas;
}

function finishTexture(canvas, repeatX = 1, repeatY = 1) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function getGrassTexture(repeatX = 10, repeatY = 10) {
  const key = `grass:${repeatX}:${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(512);
  const ctx = c.getContext("2d");
  const grad = ctx.createLinearGradient(0, 0, 512, 512);
  grad.addColorStop(0, "#5DA83E");
  grad.addColorStop(0.5, "#67B646");
  grad.addColorStop(1, "#539B37");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);
  // Soft organic dappled meadow patches
  for (let i = 0; i < 140; i++) {
    const x = seeded(i * 5 + 1) * 512;
    const y = seeded(i * 5 + 2) * 512;
    const r = 18 + seeded(i * 5 + 3) * 42;
    ctx.fillStyle = seeded(i * 5 + 4) > 0.5 ? "rgba(130,204,82,0.16)" : "rgba(56,118,38,0.14)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine subtle grass blade strokes
  for (let i = 0; i < 2400; i++) {
    const x = seeded(i * 3 + 1) * 512;
    const y = seeded(i * 3 + 2) * 512;
    const shade = seeded(i * 3 + 3);
    ctx.strokeStyle = shade > 0.6 ? "rgba(148,219,92,0.45)" : shade > 0.25 ? "rgba(72,145,48,0.4)" : "rgba(52,110,32,0.38)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (shade - 0.5) * 4, y - 5 - shade * 7);
    ctx.stroke();
  }
  const tex = finishTexture(c, repeatX, repeatY);
  textureCache.set(key, tex);
  return tex;
}

export function getSoilTexture(repeatX = 6, repeatY = 6) {
  const key = `soil:${repeatX}:${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(256);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#775137";
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 22) {
    ctx.fillStyle = "#5B3B26";
    ctx.fillRect(0, y, 256, 7);
    ctx.fillStyle = "#8B6244";
    ctx.fillRect(0, y + 7, 256, 5);
  }
  for (let i = 0; i < 650; i++) {
    const x = seeded(i * 7 + 1) * 256;
    const y = seeded(i * 7 + 2) * 256;
    ctx.fillStyle = seeded(i * 7 + 3) > 0.5 ? "#9A7052" : "#492E1C";
    ctx.fillRect(x, y, 2, 2);
  }
  const tex = finishTexture(c, repeatX, repeatY);
  textureCache.set(key, tex);
  return tex;
}

export function getWoolTexture(color = "#F4F0E4") {
  const key = `wool:${color}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(256);
  const ctx = c.getContext("2d");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 240; i++) {
    const x = seeded(i * 5 + 1) * 256;
    const y = seeded(i * 5 + 2) * 256;
    const r = 6 + seeded(i * 5 + 3) * 14;
    ctx.fillStyle = seeded(i * 5 + 4) > 0.5 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.08)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finishTexture(c, 2, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getBarkTexture() {
  const key = "bark";
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(128);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#6B442A";
  ctx.fillRect(0, 0, 128, 128);
  for (let x = 0; x < 128; x += 6) {
    const shade = seeded(x + 11);
    ctx.fillStyle = shade > 0.5 ? "#573520" : "#7D5236";
    ctx.fillRect(x, 0, 3 + shade * 2, 128);
  }
  const tex = finishTexture(c, 1, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getWaterTexture(repeatX = 2, repeatY = 6) {
  const key = `water:${repeatX}:${repeatY}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(256);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#2E9DD0";
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 42; i++) {
    const x = seeded(i * 13 + 1) * 256;
    const y = seeded(i * 13 + 2) * 256;
    const w = 24 + seeded(i * 13 + 3) * 48;
    ctx.fillStyle = i % 3 === 0 ? "rgba(255,255,255,0.28)" : "rgba(110,215,250,0.26)";
    ctx.beginPath();
    ctx.ellipse(x, y, w, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = finishTexture(c, repeatX, repeatY);
  textureCache.set(key, tex);
  return tex;
}

export function getRoofTileTexture() {
  const key = "roof";
  if (textureCache.has(key)) return textureCache.get(key);
  const c = makeCanvas(128);
  const ctx = c.getContext("2d");
  ctx.fillStyle = "#B44A34";
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 16) {
    ctx.fillStyle = "#8C3424";
    ctx.fillRect(0, y, 128, 3);
    for (let x = (y / 16) % 2 === 0 ? 0 : 12; x < 128; x += 24) {
      ctx.fillStyle = "#CA5B43";
      ctx.fillRect(x + 2, y + 3, 20, 11);
    }
  }
  const tex = finishTexture(c, 3, 2);
  textureCache.set(key, tex);
  return tex;
}
