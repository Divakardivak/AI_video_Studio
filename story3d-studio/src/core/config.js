// Hardware profile & defaults tuned for:
// Ryzen 7 + NVIDIA RTX 3050 (4GB VRAM) + 16GB RAM + Windows 11
export const HARDWARE_PROFILE = {
  width: 1280,
  height: 720,
  fps: 24,
  concurrency: 1, // Keep 1-2 to stay safely inside 4GB VRAM
  shadowMapSize: 1024, // Limited shadow resolution for 4GB VRAM
  dpr: 1, // Prevent oversampling on headless ANGLE WebGL
  glRenderer: "angle",
  dailyRenderLimitMinutes: 180,
  preferNvenc: true,
  fallbackCodec: "libx264",
};

export const COLORS = {
  skyTop: "#4FA8E8",
  skyHorizon: "#DCEFF9",
  sunWarm: "#FFF3D6",
  hemiSky: "#B8E1FF",
  hemiGround: "#5D7A42",
  fogColor: "#D6ECF7",
  grassLight: "#6EBA4C",
  grassMid: "#529D3B",
  grassDark: "#3B7A2C",
  soil: "#7B553A",
  soilDark: "#5E3F29",
  path: "#C8AA7E",
  water: "#3BA7D6",
  waterDeep: "#1F78A8",
  wood: "#6B442A",
  woodLight: "#8E5E3E",
  wool: "#F5F1E6",
  woolShadow: "#E2DAC8",
  blackWool: "#2E2E33",
  skin: "#C6865D",
  skinDark: "#4B3A35",
  houseWall: "#F2E2C4",
  houseRoof: "#B84E37",
  tractorRed: "#D63A2E",
  metal: "#64707D",
};
