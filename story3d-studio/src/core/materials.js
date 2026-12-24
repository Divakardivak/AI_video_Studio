import * as THREE from "three";
import {
  getBarkTexture,
  getGrassTexture,
  getRoofTileTexture,
  getSoilTexture,
  getWaterTexture,
  getWoolTexture,
} from "./textures.js";

// Shared material cache keeps draw-call state changes and VRAM low on RTX 3050 (4GB).
const matCache = new Map();

export function getMaterial(key, factory) {
  if (!matCache.has(key)) matCache.set(key, factory());
  return matCache.get(key);
}

export const mats = {
  solid: (color, roughness = 0.78, metalness = 0.04) =>
    getMaterial(`solid:${color}:${roughness}:${metalness}`, () =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness, flatShading: false }),
    ),
  lowPoly: (color, roughness = 0.82) =>
    getMaterial(`lp:${color}:${roughness}`, () =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.02, flatShading: true }),
    ),
  wool: (color = "#F4F0E4") =>
    getMaterial(`wool:${color}`, () =>
      new THREE.MeshStandardMaterial({
        map: getWoolTexture(color),
        color,
        roughness: 0.96,
        metalness: 0.0,
      }),
    ),
  grass: (rx = 10, ry = 10) =>
    getMaterial(`grass:${rx}:${ry}`, () =>
      new THREE.MeshStandardMaterial({
        map: getGrassTexture(rx, ry),
        roughness: 0.92,
        metalness: 0.0,
      }),
    ),
  soil: (rx = 6, ry = 6) =>
    getMaterial(`soil:${rx}:${ry}`, () =>
      new THREE.MeshStandardMaterial({
        map: getSoilTexture(rx, ry),
        roughness: 0.95,
        metalness: 0.0,
      }),
    ),
  bark: () =>
    getMaterial("bark", () =>
      new THREE.MeshStandardMaterial({
        map: getBarkTexture(),
        roughness: 0.94,
        metalness: 0.0,
      }),
    ),
  roof: () =>
    getMaterial("roof", () =>
      new THREE.MeshStandardMaterial({
        map: getRoofTileTexture(),
        roughness: 0.78,
        metalness: 0.05,
      }),
    ),
  water: () =>
    getMaterial("water", () =>
      new THREE.MeshStandardMaterial({
        map: getWaterTexture(2, 6),
        color: "#43B7E8",
        roughness: 0.18,
        metalness: 0.25,
        transparent: true,
        opacity: 0.88,
      }),
    ),
};
