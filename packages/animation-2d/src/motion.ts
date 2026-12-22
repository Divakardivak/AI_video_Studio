import type { Appearance, Point, SceneContext } from "@creatorflow/shared";
import rig from "./rig.json";
import type { Actor, Interaction, ScenePlan } from "./schema";

export const rigHash =
  "9705cdace8a496019cd9006b3061d0587ff278ba3dae04d60915d6dc9f62ba2f";
export const anchors: ReadonlyMap<string, Point> = new Map([
  ["supply", { x: 337, y: 624 }],
  ["beacon", { x: 427, y: 578 }],
  ["signal", { x: 427, y: 547 }],
  ["courtyard-pot", { x: 376, y: 636 }],
  ["courtyard-cup", { x: 322, y: 632 }],
  ["courtyard-cup-back", { x: 346, y: 632 }],
  ["wall-study", { x: 270, y: 470 }],
  ["detail-study", { x: 270, y: 435 }],
  ["ledge-left", { x: 175, y: 635 }],
  ["ledge-right", { x: 236, y: 635 }],
  ["table-high", { x: 350, y: 584 }],
  ["table-high-right", { x: 373, y: 584 }],
  ["glass-table", { x: 391, y: 641 }],
  ["ice-on-table", { x: 341, y: 602 }],
  ["ice-over-glass", { x: 351, y: 478 }],
]);

export const clamp = (value: number) => Math.max(0, Math.min(1, value));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const blend = (a: Point, b: Point, t: number): Point => ({
  x: lerp(a.x, b.x, t),
  y: lerp(a.y, b.y, t),
});
export const ease = (t: number) => {
  const bounded = clamp(t);
  return bounded ** 2 * (3 - 2 * bounded);
};
export const progress = (frame: number, start: number, end: number) =>
  clamp((frame - start) / (end - start));
export const distance = (a: Point, b: Point) =>
  Math.hypot(b.x - a.x, b.y - a.y);

function sample<T>(
  track: readonly { frame: number; value: T }[],
  frame: number,
  mixer: (a: T, b: T, t: number) => T,
) {
  let previous = track[0]!;
  for (let index = 1; index < track.length; index++) {
    const next = track[index]!;
    if (frame < next.frame)
      return mixer(
        previous.value,
        next.value,
        progress(frame, previous.frame, next.frame),
      );
    previous = next;
  }
  return previous.value;
}

export function actorPose(
  actor: Actor,
  frame: number,
  fps: number,
  design: typeof rig = rig,
  appearance?: Appearance,
) {
  const position = sample(actor.path, frame, blend);
  const expression = sample(actor.expressions, frame, (a) => a);
  const gait = actor.actions.find(
    ({ kind, start, end }) =>
      (kind === "walk" || kind === "run") && start <= frame && frame <= end,
  );
  const fast = gait?.kind === "run";
  const cycle = gait
    ? ((frame - gait.start) / fps) * (fast ? 2.8 : 1.65) * Math.PI * 2
    : 0;
  const strength = gait
    ? ease(Math.min((frame - gait.start) / 5, (gait.end - frame) / 5))
    : 0;
  const stride = Math.sin(cycle) * strength;
  const bob = strength * (1 - Math.cos(cycle * 2)) * (fast ? 4 : 2);
  const look = appearance ? humanControls(actor, frame, fps) : undefined;
  const height = appearance?.height ?? 1;
  const side = look?.direction ?? 1;
  const root = {
    x: position.x + (look?.seat ?? 0) * (-10 * side),
    y: position.y - bob + (look?.seat ?? 0) * 40 * height,
  };
  const shoulder = {
    x:
      root.x +
      design.joints.shoulder.x * height * side +
      (look?.seat ?? 0) * 8 * side,
    y: root.y + design.joints.shoulder.y * height + (look?.breath ?? 0),
  };
  const resting = {
    x: shoulder.x + (15 + stride * 14) * side * height,
    y: shoulder.y + 77 * height,
  };
  const gesture = actor.actions.find(
    ({ kind, start, end }) =>
      (kind === "wave" || kind === "point") && start <= frame && frame <= end,
  );
  const gestureAmount = gesture
    ? ease(Math.min((frame - gesture.start) / 8, (gesture.end - frame) / 8))
    : 0;
  const gestureHand =
    gesture?.kind === "wave"
      ? {
          x:
            shoulder.x +
            (43 + Math.sin((frame / fps) * 15) * 13) * side * height,
          y: shoulder.y - 35 * height,
        }
      : { x: shoulder.x + 79 * side * height, y: shoulder.y - 27 * height };
  return {
    root,
    shoulder,
    stride,
    strength,
    fast,
    expression,
    resting: blend(resting, gestureHand, gestureAmount),
    look,
    appearance,
  };
}

function humanControls(actor: Actor, frame: number, fps: number) {
  let seat = actor.posture === "seated" ? 1 : 0;
  let direction = actor.facing === "left" ? -1 : 1;
  let facing = direction;
  for (const action of actor.actions) {
    if (action.start > frame) continue;
    const p = ease(progress(frame, action.start, action.end));
    if (action.kind === "sit") seat = p;
    else if (action.kind === "stand") seat = 1 - p;
    else if (action.kind === "turn") {
      facing = direction * Math.cos(p * Math.PI);
      if (p >= 1) direction = -direction;
    }
  }
  const blink = (frame + actor.id.length * 11) % (fps * 3.73);
  return {
    seat,
    direction: Math.sign(facing) || direction,
    facing,
    eyeOpen: 1 - 0.94 * Math.max(0, 1 - Math.abs(blink - 8) / 2.6),
    breath: Math.sin((frame / fps) * 2.2) * 1.6,
  };
}

export function interactionHand(
  interaction: Interaction,
  pickup: Point,
  rest: Point,
  shoulder: Point,
  frame: number,
): Point {
  const place = anchors.get(interaction.place)!;
  const sip = drinkBlend(interaction, frame);
  const carry = {
    x: shoulder.x + interaction.carry.x,
    y: shoulder.y + interaction.carry.y - 17 * sip,
  };
  if (frame <= interaction.grip)
    return blend(
      rest,
      pickup,
      ease(progress(frame, interaction.reach, interaction.grip)),
    );
  const blendFrames = Math.min(
    12,
    (interaction.release - interaction.grip) / 2,
  );
  if (frame <= interaction.grip + blendFrames)
    return blend(
      pickup,
      carry,
      ease(progress(frame, interaction.grip, interaction.grip + blendFrames)),
    );
  if (frame <= interaction.release)
    return blend(
      carry,
      place,
      ease(
        progress(frame, interaction.release - blendFrames, interaction.release),
      ),
    );
  return blend(
    place,
    rest,
    ease(progress(frame, interaction.release, interaction.retract)),
  );
}

function drinkBlend(interaction: Interaction, frame: number) {
  const sip = interaction.drink;
  if (!sip) return 0;
  return ease(Math.min((frame - sip.start) / 7, (sip.end - frame) / 7));
}

function cameraAt(
  track: ScenePlan["camera"],
  frame: number,
  positionFor: (id: string) => Point,
) {
  const resolve = (cue: ScenePlan["camera"][number]["value"]) => {
    if (!cue.follow) return cue;
    const root = positionFor(cue.follow);
    if (cue.shot)
      return {
        ...cue,
        x: cue.x + (270 - root.x) * cue.zoom,
        y:
          cue.y +
          (480 - (root.y - (cue.shot === "close-up" ? 185 : 120))) * cue.zoom,
      };
    return { ...cue, x: Math.max(-90, Math.min(90, cue.x + 270 - root.x)) };
  };
  const camera = sample(track, frame, (a, b, t) => {
    const from = resolve(a);
    const to = resolve(b);
    const weight = ease(t);
    return {
      x: lerp(from.x, to.x, weight),
      y: lerp(from.y, to.y, weight),
      zoom: lerp(from.zoom, to.zoom, weight),
    };
  });
  const { x, y, zoom } = resolve(camera);
  // Clamp the visible world to its edges. Environments provide room for reframing as zoom increases.
  return {
    x: Math.max(-270 * (zoom - 1), Math.min(270 * (zoom - 1), x)),
    y: Math.max(-480 * (zoom - 1), Math.min(480 * (zoom - 1), y)),
    zoom,
  };
}

export function prepareScene(
  plan: ScenePlan,
  context: SceneContext,
  designs: ReadonlyMap<string, typeof rig>,
) {
  const cast = new Map(
    context.cast.characters.map(({ id, appearance }) => [id, appearance]),
  );
  const actors = plan.actors.map((actor) => ({
    ...actor,
    actions: cast.get(actor.id)
      ? [...actor.actions].sort((a, b) => a.start - b.start)
      : actor.actions,
    rig: designs.get(actor.id)!,
    appearance: cast.get(actor.id),
  }));
  const actorIndices = new Map(actors.map(({ id }, index) => [id, index]));
  const props = plan.props.map((prop) => {
    let location = anchors.get(prop.anchor)!;
    const moves = plan.interactions
      .filter(({ prop: id }) => id === prop.id)
      .sort((a, b) => a.grip - b.grip)
      .map((interaction) => {
        const pickup = location;
        location = anchors.get(interaction.place)!;
        return {
          interaction,
          actorIndex: actorIndices.get(interaction.actor)!,
          pickup,
          destination: location,
        };
      });
    return { ...prop, origin: anchors.get(prop.anchor)!, moves };
  });
  const diagrams = plan.diagrams.map((diagram) => ({
    ...diagram,
    position: anchors.get(diagram.anchor)!,
  }));

  return (frame: number) => {
    const poses = actors.map((actor) => {
      const pose = actorPose(
        actor,
        frame,
        context.viewport.fps,
        actor.rig,
        actor.appearance,
      );
      return { id: actor.id, rig: actor.rig, ...pose, hand: pose.resting };
    });

    const movingProps = props.map((prop) => {
      let position = prop.origin;
      let tilt = 0;
      for (const {
        interaction,
        actorIndex,
        pickup,
        destination,
      } of prop.moves) {
        if (frame < interaction.reach) break;
        if (frame <= interaction.retract) {
          const pose = poses[actorIndex]!;
          pose.hand = interactionHand(
            interaction,
            pickup,
            pose.resting,
            pose.shoulder,
            frame,
          );
          if (frame >= interaction.grip && frame <= interaction.release) {
            position = pose.hand;
            tilt = -32 * drinkBlend(interaction, frame);
          }
        }
        if (frame >= interaction.release) position = destination;
        if (frame <= interaction.retract) break;
      }
      return {
        id: prop.id,
        position,
        ...(prop.visibleUntil !== undefined && frame > prop.visibleUntil
          ? { hidden: true }
          : {}),
        ...(tilt ? { tilt } : {}),
      };
    });

    return {
      actors: poses,
      props: movingProps,
      camera: cameraAt(
        plan.camera,
        frame,
        (id) => poses[actorIndices.get(id)!]!.root,
      ),
      diagrams: diagrams
        .filter(
          ({ start, visibleUntil }) =>
            frame >= start &&
            (visibleUntil === undefined || frame <= visibleUntil),
        )
        .map((diagram) => ({
          ...diagram,
          progress: ease(progress(frame, diagram.start, diagram.end)),
        })),
    };
  };
}
