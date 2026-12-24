import React from "react";
import { getMechanicalRotation, getVehicleMotion } from "../../core/animation.js";
import { mats } from "../../core/materials.js";
import { ModelAsset } from "../../core/modelLoader.jsx";

// Reusable procedural agricultural machinery (Tractor with rotating wheels, tiller, exhaust puffs).
export function Tractor({
  frame = 0,
  fps = 24,
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  speed = 0, // >0 drives forward along local +Z
  bodyColor = "#D63A2E",
  modelUrl = null,
}) {
  const timeSec = frame / fps;
  const motion = getVehicleMotion(timeSec, speed, 0.56);
  const tillerSpin = getMechanicalRotation(timeSec, speed > 0 ? 110 : 25);
  const bodyMat = mats.lowPoly(bodyColor, 0.45);
  const tireMat = mats.solid("#26282B", 0.9);
  const rimMat = mats.solid("#F1C40F", 0.4, 0.45);
  const metalMat = mats.solid("#5D6670", 0.45, 0.6);

  const Wheel = ({ radius, width, pos }) => (
    <group position={pos} rotation={[motion.wheelAngle, 0, 0]}>
      <mesh castShadow material={tireMat} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius, radius, width, 14]} />
      </mesh>
      <mesh material={rimMat} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[radius * 0.55, radius * 0.55, width + 0.02, 10]} />
      </mesh>
      {/* Spoke bar makes wheel rotation unmistakably visible */}
      <mesh material={metalMat} rotation={[0, 0, Math.PI / 2]}>
        <boxGeometry args={[width + 0.04, radius * 0.16, radius * 0.95]} />
      </mesh>
    </group>
  );

  const travelZ = position[2] + Math.cos(rotationY) * motion.distance;
  const travelX = position[0] + Math.sin(rotationY) * motion.distance;

  const procedural = (
    <group position={[travelX, position[1] + motion.rumble, travelZ]} rotation={[0, rotationY, 0]} scale={scale}>
      {/* Chassis */}
      <mesh castShadow receiveShadow material={metalMat} position={[0, 0.55, 0]}>
        <boxGeometry args={[1.15, 0.35, 2.3]} />
      </mesh>
      {/* Hood */}
      <mesh castShadow material={bodyMat} position={[0, 0.95, 0.55]}>
        <boxGeometry args={[0.92, 0.62, 1.35]} />
      </mesh>
      {/* Grille + Headlights */}
      <mesh material={mats.solid("#2B3036", 0.6)} position={[0, 0.94, 1.24]}>
        <boxGeometry args={[0.72, 0.46, 0.05]} />
      </mesh>
      {[-0.36, 0.36].map((x) => (
        <mesh key={x} material={mats.solid("#FFF4B8", 0.2)} position={[x, 1.0, 1.25]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.1, 0.1, 0.06, 10]} />
        </mesh>
      ))}
      {/* Open Rollbar Cab */}
      <mesh castShadow material={bodyMat} position={[0, 1.15, -0.58]}>
        <boxGeometry args={[1.25, 0.35, 0.95]} />
      </mesh>
      {[
        [-0.55, 1.65, -0.92],
        [0.55, 1.65, -0.92],
        [-0.55, 1.65, -0.22],
        [0.55, 1.65, -0.22],
      ].map((p, i) => (
        <mesh key={i} castShadow material={metalMat} position={p}>
          <boxGeometry args={[0.08, 1.0, 0.08]} />
        </mesh>
      ))}
      <mesh castShadow material={bodyMat} position={[0, 2.18, -0.58]}>
        <boxGeometry args={[1.32, 0.1, 1.02]} />
      </mesh>
      {/* Exhaust pipe + animated smoke puffs */}
      <mesh castShadow material={metalMat} position={[0.38, 1.48, 0.85]}>
        <cylinderGeometry args={[0.06, 0.07, 0.62, 8]} />
      </mesh>
      {[0, 1, 2].map((i) => {
        const p = (timeSec * 0.9 + i * 0.33) % 1;
        return (
          <mesh
            key={i}
            position={[0.38, 1.85 + p * 0.75, 0.85 - p * 0.45]}
            scale={0.12 + p * 0.24}
          >
            <icosahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#E6E9ED" transparent opacity={(1 - p) * 0.55} />
          </mesh>
        );
      })}
      {/* Large rear wheels & smaller front wheels */}
      <Wheel radius={0.56} width={0.34} pos={[0.72, 0.56, -0.55]} />
      <Wheel radius={0.56} width={0.34} pos={[-0.72, 0.56, -0.55]} />
      <Wheel radius={0.36} width={0.22} pos={[0.64, 0.36, 0.88]} />
      <Wheel radius={0.36} width={0.22} pos={[-0.64, 0.36, 0.88]} />
      {/* Rear spinning tiller attachment (demonstrates mechanical rotation) */}
      <group position={[0, 0.34, -1.42]}>
        <mesh material={bodyMat} position={[0, 0.16, 0.1]}>
          <boxGeometry args={[1.55, 0.12, 0.45]} />
        </mesh>
        <group rotation={[tillerSpin, 0, 0]}>
          <mesh material={metalMat} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.06, 0.06, 1.48, 8]} />
          </mesh>
          {[-0.6, -0.3, 0, 0.3, 0.6].map((x) => (
            <mesh key={x} material={metalMat} position={[x, 0, 0]}>
              <boxGeometry args={[0.05, 0.44, 0.08]} />
            </mesh>
          ))}
        </group>
      </group>
    </group>
  );

  return modelUrl ? (
    <ModelAsset url={modelUrl} position={[travelX, position[1], travelZ]} rotation={[0, rotationY, 0]} scale={scale} fallback={procedural} />
  ) : (
    procedural
  );
}
