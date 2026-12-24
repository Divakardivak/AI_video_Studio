// Pure deterministic frame-based animation primitives (no Math.random, no Date.now, no clock drift).
// Every function maps (frame, fps, params) -> exact reproducible transform/pose.

export const clamp = (v, min = 0, max = 1) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const smoothstep = (t) => {
  const c = clamp(t);
  return c * c * (3 - 2 * c);
};
export const easeInOutCubic = (t) => {
  const c = clamp(t);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

// Deterministic pseudo-random in [0, 1]
export const seededRandom = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

// Find active action segment from a storyboard action timeline
export function sampleAction(actions, timeSec, fallback = "idle") {
  if (!actions || !actions.length) {
    return { type: fallback, localTime: timeSec, duration: 1, progress: 0, params: {} };
  }
  for (const act of actions) {
    const start = act.start ?? 0;
    const end = act.end ?? start + 1;
    if (timeSec >= start && timeSec <= end) {
      const duration = Math.max(0.001, end - start);
      const localTime = timeSec - start;
      return {
        type: act.type || fallback,
        localTime,
        duration,
        progress: clamp(localTime / duration),
        params: act,
      };
    }
  }
  const last = actions[actions.length - 1];
  return {
    type: timeSec < (actions[0].start ?? 0) ? fallback : (last.type || fallback),
    localTime: timeSec,
    duration: 1,
    progress: 1,
    params: last,
  };
}

// Interpolate a 3D waypoint path smoothly over [0, 1]
export function samplePath(points, t) {
  if (!points || points.length === 0) return [0, 0, 0];
  if (points.length === 1) return points[0];
  const scaled = clamp(t) * (points.length - 1);
  const idx = Math.min(points.length - 2, Math.floor(scaled));
  const localT = scaled - idx;
  const a = points[idx];
  const b = points[idx + 1];
  return [lerp(a[0], b[0], localT), lerp(a[1], b[1], localT), lerp(a[2], b[2], localT)];
}

// Facing angle (Y rotation in radians) along a waypoint path
export function pathHeading(points, t) {
  if (!points || points.length < 2) return 0;
  const p0 = samplePath(points, Math.max(0, t - 0.01));
  const p1 = samplePath(points, Math.min(1, t + 0.01));
  const dx = p1[0] - p0[0];
  const dz = p1[2] - p0[2];
  if (Math.hypot(dx, dz) < 0.0001) return 0;
  return Math.atan2(dx, dz);
}

// 1. Walking gait cycle (4-legged quadruped or 2-legged biped)
export function getWalkCycle(timeSec, speed = 1.6) {
  const phase = timeSec * speed * Math.PI * 2;
  return {
    phase,
    bob: Math.abs(Math.sin(phase)) * 0.055,
    sway: Math.sin(phase) * 0.035,
    frontLeft: Math.sin(phase) * 0.45,
    frontRight: Math.sin(phase + Math.PI) * 0.45,
    backLeft: Math.sin(phase + Math.PI) * 0.45,
    backRight: Math.sin(phase) * 0.45,
    leftArm: Math.sin(phase + Math.PI) * 0.35,
    rightArm: Math.sin(phase) * 0.35,
  };
}

// 2. Running gait cycle
export function getRunCycle(timeSec, speed = 3.1) {
  const phase = timeSec * speed * Math.PI * 2;
  return {
    phase,
    bob: Math.abs(Math.sin(phase)) * 0.14,
    lean: 0.14 + Math.sin(phase * 2) * 0.05,
    frontLeft: Math.sin(phase) * 0.78,
    frontRight: Math.sin(phase + 0.45) * 0.78,
    backLeft: Math.sin(phase + Math.PI) * 0.78,
    backRight: Math.sin(phase + Math.PI + 0.45) * 0.78,
  };
}

// 3. Jumping arc (smooth parabolic jump + anticipation squash & stretch)
export function getJumpPose(localTime, duration = 1.0, height = 0.85) {
  const p = clamp(localTime / Math.max(0.001, duration));
  const arc = Math.sin(p * Math.PI);
  const y = Math.pow(arc, 0.85) * height;
  const stretch = 1 + (p > 0.15 && p < 0.85 ? 0.08 * Math.sin((p - 0.15) * Math.PI / 0.7) : -0.06 * Math.sin(p * Math.PI * 5));
  return {
    y,
    scaleY: stretch,
    scaleXZ: 1 / Math.sqrt(Math.max(0.6, stretch)),
    legTuck: arc * 0.55,
  };
}

// 4. Eating grass (smooth bend down, rhythmic nibble, head lift)
export function getEatingPose(localTime, duration = 3.0) {
  const enter = smoothstep(localTime / 0.55);
  const exit = smoothstep((duration - localTime) / 0.55);
  const weight = Math.min(enter, exit);
  const nibble = Math.sin(localTime * 9.5) * 0.06 * weight;
  const jawOpen = Math.max(0, Math.sin(localTime * 11.0)) * 0.22 * weight;
  return {
    weight,
    neckPitch: weight * 0.88 + nibble,
    headPitch: weight * 0.22 + nibble * 0.8,
    headYaw: Math.sin(localTime * 2.1) * 0.16 * weight,
    jawOpen,
    bodyPitch: weight * 0.12,
  };
}

// 5. Blinking (natural deterministic eyelid blink every ~3.2s)
export function getBlinkScale(frame, fps, seed = 0) {
  const period = Math.round(fps * (3.1 + seededRandom(seed) * 1.4));
  const f = (frame + Math.round(seed * 17)) % period;
  if (f < 2) return 0.12;
  if (f < 4) return 0.45;
  return 1.0;
}

// 6. Talking (syllable-driven jaw & gentle head emphasis)
export function getTalkPose(timeSec, speaking = false, intensity = 1.0) {
  if (!speaking) return { jawOpen: 0, headNod: 0 };
  const wave =
    Math.abs(Math.sin(timeSec * 14.0)) * 0.55 +
    Math.abs(Math.sin(timeSec * 23.0)) * 0.35 +
    Math.abs(Math.sin(timeSec * 7.5)) * 0.2;
  return {
    jawOpen: clamp(wave * 0.32 * intensity, 0, 0.38),
    headNod: Math.sin(timeSec * 4.5) * 0.06 * intensity,
  };
}

// 7. Head movement (curious look around, nod, scan)
export function getHeadLookPose(timeSec, mode = "curious") {
  if (mode === "nod") {
    return { pitch: Math.sin(timeSec * 5.2) * 0.18, yaw: Math.sin(timeSec * 1.1) * 0.08, roll: 0 };
  }
  if (mode === "look_camera") {
    return {
      pitch: Math.sin(timeSec * 1.4) * 0.04,
      yaw: Math.sin(timeSec * 0.9) * 0.1,
      roll: Math.sin(timeSec * 1.2) * 0.04,
    };
  }
  return {
    pitch: Math.sin(timeSec * 1.8) * 0.09,
    yaw: Math.sin(timeSec * 1.3) * 0.38,
    roll: Math.sin(timeSec * 0.95) * 0.06,
  };
}

// 8. Character interaction (wave / reach / handoff)
export function getInteractionPose(localTime, kind = "wave") {
  if (kind === "wave") {
    return {
      rightArmRaise: 2.35,
      rightArmWave: Math.sin(localTime * 8.0) * 0.35,
      lean: Math.sin(localTime * 2.5) * 0.04,
    };
  }
  if (kind === "reach" || kind === "pet") {
    const reach = smoothstep(Math.min(localTime / 0.5, 1));
    return {
      rightArmRaise: lerp(0, 1.35, reach),
      rightArmWave: Math.sin(localTime * 4.5) * 0.1 * reach,
      lean: 0.18 * reach,
    };
  }
  return { rightArmRaise: 0, rightArmWave: 0, lean: 0 };
}

// 9. Vehicle movement (forward travel + subtle engine rumble + steering wheel)
export function getVehicleMotion(timeSec, speed = 2.0, wheelRadius = 0.45) {
  const distance = timeSec * speed;
  const wheelAngle = distance / Math.max(0.05, wheelRadius);
  const rumble = Math.sin(timeSec * 28.0) * 0.008;
  return { distance, wheelAngle, rumble };
}

// 10. Mechanical rotation (tiller, windmill, fan, gears)
export function getMechanicalRotation(timeSec, rpm = 60) {
  return (timeSec * rpm * Math.PI * 2) / 60;
}

// 11. Environmental wind sway (trees, grass, crops)
export function getWindSway(timeSec, x = 0, z = 0, strength = 0.08) {
  const wave =
    Math.sin(timeSec * 1.9 + x * 0.55 + z * 0.38) * 0.7 +
    Math.sin(timeSec * 3.1 + x * 0.22 - z * 0.61) * 0.3;
  return wave * strength;
}
