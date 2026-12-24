import React, { Component, Suspense, useEffect, useMemo } from "react";
import { useGLTF } from "@react-three/drei";
import { staticFile } from "remotion";

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  render() {
    if (this.state.hasError) return this.props.fallback ?? null;
    return this.props.children;
  }
}

function LoadedGLB({ url, position = [0, 0, 0], rotation = [0, 0, 0], scale = 1, castShadow = true }) {
  const src = url.startsWith("http") ? url : staticFile(url);
  const { scene } = useGLTF(src);
  const cloned = useMemo(() => scene.clone(true), [scene]);

  useEffect(() => {
    cloned.traverse((obj) => {
      if (obj.isMesh) {
        obj.castShadow = castShadow;
        obj.receiveShadow = true;
      }
    });
  }, [cloned, castShadow]);

  return <primitive object={cloned} position={position} rotation={rotation} scale={scale} />;
}

// Reusable GLB / GLTF model importer (Blender optional!)
// Automatically falls back to procedural geometry if no GLB asset is supplied or fails to load.
export function ModelAsset({ url, fallback = null, ...rest }) {
  if (!url) return fallback;
  return (
    <ModelErrorBoundary fallback={fallback}>
      <Suspense fallback={fallback}>
        <LoadedGLB url={url} {...rest} />
      </Suspense>
    </ModelErrorBoundary>
  );
}
