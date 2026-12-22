import type { SceneContext, SceneEngine } from "@creatorflow/shared";
import { memo } from "react";
import { Foreground, Prism, Ridge, Signal } from "./art";
import { Character } from "./character";
import {
  Airflow,
  ClayPot,
  Courtyard,
  CourtyardForeground,
  Evaporation,
  Pores,
  StudyRoom,
  Tumbler,
} from "./clay-art";
import { Human } from "./human";
import { CinematicHuman } from "./cinematic-human";
import cinematicRig from "./cinematic-rig.json";
import { CinematicCourtyard, CinematicFront, setFor } from "./sets";
import {
  PoreMacro,
  VaporClose,
  TemperaturePlate,
  CompareAir,
  MechanismSteps,
} from "./science";
import humanRig from "./human-rig.json";
import { anchors, distance, prepareScene, rigHash } from "./motion";
import rig from "./rig.json";
import { sceneSchema, type ScenePlan } from "./schema";
import {
  BuoyancyForces,
  BuoyancyGlass,
  DensityBalance,
  EmptyGlass,
  FloatingGlass,
  GlassFloat,
  IceCube,
  MolecularComparison,
} from "./water-art";

const Empty = () => null;
const environments = new Map([
  ["relay-ridge", { Background: memo(Ridge), Foreground: memo(Foreground) }],
  [
    "pottery-courtyard",
    { Background: memo(Courtyard), Foreground: memo(CourtyardForeground) },
  ],
  ["study-room", { Background: memo(StudyRoom), Foreground: Empty }],
  ["gallery-board", { Background: Empty, Foreground: Empty }],
  [
    "cinematic-courtyard",
    { Background: CinematicCourtyard, Foreground: CinematicFront },
  ],
  ["pottery-interior", setFor("interior")],
  ["hillside-outdoors", setFor("outdoors")],
  ["historical-archive", setFor("archive")],
  ["village-street", setFor("village")],
  ["temple-court", setFor("temple")],
  ["product-stage", setFor("demo")],
]);
const propAssets = new Map([
  ["prism", memo(Prism)],
  ["clay-pot", memo(ClayPot)],
  ["steel-tumbler", memo(Tumbler)],
  ["faceted-ice", memo(IceCube)],
]);
const diagramAssets = new Map([
  ["relay-signal", Signal],
  ["pore-flow", Pores],
  ["heat-transfer", Evaporation],
  ["dry-humid", Airflow],
  ["pore-macro", PoreMacro],
  ["vapor-close", VaporClose],
  ["temperature-plate", TemperaturePlate],
  ["compare-air", CompareAir],
  ["mechanism-steps", MechanismSteps],
  ["glass-float", GlassFloat],
  ["glass-empty", EmptyGlass],
  ["glass-floating", FloatingGlass],
  ["molecular-comparison", MolecularComparison],
  ["density-balance", DensityBalance],
  ["buoyancy-forces", BuoyancyForces],
  ["buoyancy-glass", BuoyancyGlass],
]);
const rigs = new Map([
  [rig.id, { design: rig, digest: rigHash, Component: Character }],
  [
    cinematicRig.id,
    {
      design: cinematicRig,
      digest:
        "edda49efa4310e14e48d883287414d6c630994d8d34d2b5e3363735687cafb84",
      Component: CinematicHuman,
    },
  ],
  [
    humanRig.id,
    {
      design: humanRig,
      digest:
        "0caa700523a8f95cf3ff65ad9fdffae71baabf08a8b7bddbc05302a93925df1f",
      Component: Human,
    },
  ],
]);

function requireThat(condition: unknown, reason: string): asserts condition {
  if (!condition) throw new Error(reason);
}

function validateKeys(
  keys: { frame: number }[],
  duration: number,
  label: string,
) {
  requireThat(keys[0]?.frame === 0, `${label} must start at frame zero`);
  keys.forEach(({ frame }, i) =>
    requireThat(
      frame < duration && (i === 0 || frame > keys[i - 1]!.frame),
      `${label} keys must be unique, ordered, and inside the scene`,
    ),
  );
}

function validateRanges(
  ranges: { start: number; end: number }[],
  duration: number,
  label: string,
) {
  const ordered = [...ranges].sort((a, b) => a.start - b.start);
  ordered.forEach(({ start, end }, i) =>
    requireThat(
      start < end && end < duration && (i === 0 || start > ordered[i - 1]!.end),
      `${label} has overlapping or out-of-range tracks`,
    ),
  );
}

function validate(scene: ScenePlan, { cast, duration }: SceneContext) {
  requireThat(
    environments.has(scene.environment),
    `Unknown environment: ${scene.environment}`,
  );
  const actorIds = new Set(scene.actors.map(({ id }) => id));
  const propIds = new Set(scene.props.map(({ id }) => id));
  requireThat(
    actorIds.size === scene.actors.length &&
      propIds.size === scene.props.length,
    "Duplicate actor or prop ID",
  );
  const castIds = new Map(cast.characters.map((entry) => [entry.id, entry]));
  const moves = scene.interactions.map((interaction) => ({
    ...interaction,
    start: interaction.reach,
    end: interaction.retract,
  }));

  const designs = new Map<string, typeof rig>();
  for (const { id, path, expressions, actions } of scene.actors) {
    const entry = castIds.get(id);
    const asset = entry && rigs.get(entry.rig);
    requireThat(
      asset &&
        entry?.rigVersion === asset.design.version &&
        entry.assetHash === asset.digest,
      `Unpinned rig for actor: ${id}`,
    );
    requireThat(
      Boolean(entry.appearance) === (asset.design.id === cinematicRig.id),
      `Invalid appearance configuration for ${id}`,
    );
    requireThat(
      entry.appearance ||
        !actions.some(({ kind }) => ["sit", "stand", "turn"].includes(kind)),
      `Advanced actions require a cinematic rig for ${id}`,
    );
    designs.set(id, asset.design);
    validateKeys(path, duration, `${id} path`);
    validateKeys(expressions, duration, `${id} expressions`);
    requireThat(
      path.every(
        ({ value }) =>
          value.x >= 28 && value.x <= 510 && value.y >= 270 && value.y <= 850,
      ),
      `${id} path puts the actor outside world bounds`,
    );
    const isGesture = ({ kind }: { kind: string }) =>
      kind === "wave" || kind === "point";
    validateRanges(
      actions.filter((action) => !isGesture(action)),
      duration,
      `${id} locomotion`,
    );
    validateRanges(
      [
        ...actions.filter(isGesture),
        ...moves.filter(({ actor }) => actor === id),
      ],
      duration,
      `${id} hand`,
    );
  }
  for (const { id, asset, anchor, visibleUntil } of scene.props) {
    requireThat(
      propAssets.has(asset) && anchors.has(anchor),
      `Unknown asset or anchor for prop: ${id}`,
    );
    validateRanges(
      moves.filter(({ prop }) => prop === id),
      duration,
      `${id} ownership`,
    );
    requireThat(
      visibleUntil === undefined ||
        (visibleUntil < duration &&
          moves.every(
            ({ prop, release }) => prop !== id || release <= visibleUntil,
          )),
      `Prop visibility ends before its release or outside the scene: ${id}`,
    );
  }
  for (const {
    actor,
    prop,
    reach,
    grip,
    release,
    retract,
    place,
    carry,
    drink,
  } of moves) {
    requireThat(
      actorIds.has(actor) && propIds.has(prop) && anchors.has(place),
      "Interaction refers to an unknown actor, prop, or anchor",
    );
    requireThat(
      reach < grip && grip < release && release < retract && retract < duration,
      "Invalid interaction handoff order",
    );
    const { armUpper, armLower } = designs.get(actor)!.joints;
    const height = castIds.get(actor)?.appearance?.height ?? 1;
    requireThat(
      !drink ||
        (drink.start >= grip + 8 &&
          drink.end > drink.start &&
          drink.end <= release - 8 &&
          scene.props.find(({ id }) => id === prop)?.asset === "steel-tumbler"),
      "Drink action must be timed inside a tumbler carry",
    );
    requireThat(
      Math.hypot(carry.x, carry.y) <= (armUpper + armLower) * height,
      "Carry pose is outside the rig reach",
    );
  }
  validateKeys(scene.camera, duration, "Camera");
  requireThat(
    scene.camera.every(
      ({ value }) => !value.follow || actorIds.has(value.follow),
    ),
    "Camera has unknown follow actor",
  );
  for (const { asset, anchor, start, end, visibleUntil } of scene.diagrams) {
    requireThat(
      diagramAssets.has(asset) &&
        anchors.has(anchor) &&
        start < end &&
        end < duration &&
        (visibleUntil === undefined ||
          (end <= visibleUntil && visibleUntil < duration)),
      "Invalid diagram asset, anchor, or range",
    );
  }
  return designs;
}

export function compilePolygon(input: unknown, context: SceneContext) {
  const scene = sceneSchema.parse(input);
  const designs = validate(scene, context);
  const evaluate = prepareScene(scene, context, designs);
  // Reject tracks whose pickup, carry, placement, or retract exceeds the pinned rig's reach.
  for (const interaction of scene.interactions) {
    for (let frame = interaction.reach; frame <= interaction.retract; frame++) {
      const actor = evaluate(frame).actors.find(
        ({ id }) => id === interaction.actor,
      )!;
      requireThat(
        distance(actor.shoulder, actor.hand) <=
          (actor.rig.joints.armUpper + actor.rig.joints.armLower) *
            (actor.appearance?.height ?? 1) +
            0.001,
        `Prop ${interaction.prop} exceeds ${interaction.actor}'s reach at frame ${frame}`,
      );
    }
  }
  return { scene, evaluate, designs };
}

export const polygonEngine: SceneEngine = {
  id: "polygon-2d",
  compile(input, context) {
    const { scene, evaluate, designs } = compilePolygon(input, context);
    const { Background: Environment, Foreground: Front } = environments.get(
      scene.environment,
    )!;
    const assetIds = new Set([scene.environment]);
    for (const design of designs.values())
      assetIds.add(`${design.id}@${design.version}`);
    scene.props.forEach(({ asset }) => assetIds.add(asset));
    scene.diagrams.forEach(({ asset }) => assetIds.add(asset));
    const props = new Map(
      scene.props.map(({ id, asset }) => [id, propAssets.get(asset)!]),
    );

    return {
      assetIds: [...assetIds],
      render(frame, { width, height }) {
        const state = evaluate(frame);
        const { x, y, zoom } = state.camera;
        return (
          <svg
            width={width}
            height={height}
            viewBox="0 0 540 960"
            style={{ display: "block" }}
            role="img"
          >
            <g
              transform={`translate(${270 + x} ${480 + y}) scale(${zoom}) translate(-270 -480)`}
            >
              <Environment
                lit={state.diagrams.some(({ progress }) => progress > 0.08)}
              />
              {state.actors.map((actor) => {
                const ActorComponent = rigs.get(actor.rig.id)!.Component;
                return <ActorComponent key={actor.id} actor={actor} />;
              })}
              {state.props
                .filter(({ hidden }) => !hidden)
                .map(({ id, position, tilt }) => {
                  const Prop = props.get(id)!;
                  return tilt ? (
                    <g
                      key={id}
                      transform={`rotate(${tilt} ${position.x} ${position.y})`}
                    >
                      <Prop position={position} />
                    </g>
                  ) : (
                    <Prop key={id} position={position} />
                  );
                })}
              {state.diagrams.map(
                ({ asset, anchor, position, progress, start }) => {
                  const Diagram = diagramAssets.get(asset)!;
                  return (
                    <Diagram
                      key={`${asset}-${anchor}-${start}`}
                      position={position}
                      progress={progress}
                      frame={frame}
                      fps={context.viewport.fps}
                    />
                  );
                },
              )}
              <Front />
            </g>
          </svg>
        );
      },
    };
  },
};
