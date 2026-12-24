import React, { useMemo } from "react";
import * as THREE from "three";
import { COLORS, HARDWARE_PROFILE } from "./config.js";

// Lightweight sky dome using a vertex-shaded gradient shader (zero heavy HDR downloads!)
function SkyDome({ topColor = COLORS.skyTop, horizonColor = COLORS.skyHorizon }) {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          topColor: { value: new THREE.Color(topColor) },
          bottomColor: { value: new THREE.Color(horizonColor) },
        },
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vWorldPos = worldPos.xyz;
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: `
          uniform vec3 topColor;
          uniform vec3 bottomColor;
          varying vec3 vWorldPos;
          void main() {
            float h = normalize(vWorldPos).y;
            float t = clamp(pow(max(h, 0.0), 0.65), 0.0, 1.0);
            gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
          }
        `,
      }),
    [topColor, horizonColor],
  );

  return (
    <mesh material={material} scale={[120, 120, 120]}>
      <sphereGeometry args={[1, 16, 12]} />
    </mesh>
  );
}

// Low-VRAM cinematic lighting rig (1024px shadows tailored for RTX 3050 4GB VRAM)
export function LightingRig({
  mood = "morning",
  shadowMapSize = HARDWARE_PROFILE.shadowMapSize,
  sunPosition = [11, 14, 9],
  frame = 0,
}) {
  const moods = {
    morning: {
      skyTop: "#449CE0",
      horizon: "#E4F3FA",
      fog: "#D8EEF7",
      sun: "#FFF1CE",
      sunIntensity: 2.35,
      hemiSky: "#C4E6FF",
      hemiGround: "#60833E",
      hemiIntensity: 0.95,
      rim: "#FFD994",
    },
    golden: {
      skyTop: "#5078C6",
      horizon: "#FFD79B",
      fog: "#F5D9B0",
      sun: "#FFCA7D",
      sunIntensity: 2.5,
      hemiSky: "#FFE1B5",
      hemiGround: "#5D6938",
      hemiIntensity: 0.85,
      rim: "#FFF0C8",
    },
    forest: {
      skyTop: "#3A799E",
      horizon: "#CBE3CE",
      fog: "#C7DCC9",
      sun: "#F8ECC7",
      sunIntensity: 1.9,
      hemiSky: "#A8D5C2",
      hemiGround: "#3B592B",
      hemiIntensity: 0.95,
      rim: "#D8F0B4",
    },
  };
  const m = moods[mood] || moods.morning;
  const cloudDrift = frame * 0.012;

  return (
    <>
      <color attach="background" args={[m.horizon]} />
      <fog attach="fog" args={[m.fog, 24, 68]} />
      <SkyDome topColor={m.skyTop} horizonColor={m.horizon} />

      {/* Warm visible sun disc */}
      <mesh position={[sunPosition[0] * 2.5, sunPosition[1] * 2.0, -sunPosition[2] * 2.6]}>
        <sphereGeometry args={[2.6, 12, 10]} />
        <meshBasicMaterial color="#FFF6D1" />
      </mesh>

      {/* Low-poly fluffy drifting clouds */}
      {[
        [-14, 15, -26, 1.4],
        [4, 17, -30, 1.8],
        [18, 14, -22, 1.2],
        [-2, 12, -36, 1.5],
      ].map(([cx, cy, cz, sc], idx) => (
        <group
          key={idx}
          position={[((cx + cloudDrift * (0.6 + idx * 0.15) + 32) % 64) - 32, cy, cz]}
          scale={sc}
        >
          <mesh position={[0, 0, 0]}>
            <icosahedronGeometry args={[1.6, 0]} />
            <meshBasicMaterial color="#FFFFFF" />
          </mesh>
          <mesh position={[-1.4, -0.25, 0.2]}>
            <icosahedronGeometry args={[1.2, 0]} />
            <meshBasicMaterial color="#F2F8FC" />
          </mesh>
          <mesh position={[1.45, -0.2, -0.1]}>
            <icosahedronGeometry args={[1.25, 0]} />
            <meshBasicMaterial color="#F5FAFE" />
          </mesh>
        </group>
      ))}

      <hemisphereLight args={[m.hemiSky, m.hemiGround, m.hemiIntensity]} />

      <directionalLight
        position={sunPosition}
        intensity={m.sunIntensity}
        color={m.sun}
        castShadow
        shadow-mapSize-width={shadowMapSize}
        shadow-mapSize-height={shadowMapSize}
        shadow-camera-near={1}
        shadow-camera-far={42}
        shadow-camera-left={-14}
        shadow-camera-right={14}
        shadow-camera-top={14}
        shadow-camera-bottom={-14}
        shadow-bias={-0.0005}
      />

      {/* Soft rim light separates characters cleanly from green background */}
      <directionalLight position={[-9, 6, -10]} intensity={0.65} color={m.rim} />
    </>
  );
}
