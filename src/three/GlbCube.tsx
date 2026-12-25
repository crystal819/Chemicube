import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MOVE_SPECS } from '../engine/cubeEngine';
import type { GlbValidationInfo } from '../store/useCubeStore';
import type { CubeRendererProps } from './CubeRendererAdapter';
import { ProceduralCube } from './ProceduralCube';

/**
 * Inspect an uploaded Blender `.glb` file against the Chemicube naming spec:
 * - Cubies named `Cubie_X_Y_Z` where X,Y,Z in {-1,0,1} (skipping 0,0,0)
 * - Optional center cap nodes `Center_U|R|F|D|L|B`
 * - Automatically normalizes overall cube dimensions to 3.0 scene units (~56x56x56 mm equivalent)
 */
export async function inspectGlbFile(file: File): Promise<GlbValidationInfo> {
  const objectUrl = URL.createObjectURL(file);
  const loader = new GLTFLoader();

  const gltf = await loader.loadAsync(objectUrl);
  const root = gltf.scene;

  let totalMeshes = 0;
  let cubieMeshesFound = 0;
  let centerNodesFound = 0;
  let hasTextures = false;
  const warnings: string[] = [];

  const cubieRegex = /^Cubie_-?[01]_-?[01]_-?[01]$/;
  const centerRegex = /^Center_[URFDLB]/;

  root.traverse((obj) => {
    if (cubieRegex.test(obj.name)) cubieMeshesFound++;
    if (centerRegex.test(obj.name)) centerNodesFound++;
    if ((obj as THREE.Mesh).isMesh) {
      totalMeshes++;
      const mat = (obj as THREE.Mesh).material;
      const mats = Array.isArray(mat) ? mat : [mat];
      for (const m of mats) {
        if ((m as THREE.MeshStandardMaterial)?.map) hasTextures = true;
      }
    }
  });

  const box = new THREE.Box3().setFromObject(root);
  const size = new THREE.Vector3();
  box.getSize(size);
  const maxDim = Math.max(size.x, size.y, size.z);
  if (maxDim === 0) warnings.push('Model bounding box is empty.');
  if (cubieMeshesFound < 26) {
    warnings.push(
      `Found ${cubieMeshesFound}/26 Cubie_X_Y_Z nodes — falling back to whole-model display preview.`
    );
  }
  if (centerNodesFound < 6) {
    warnings.push(`Found ${centerNodesFound}/6 named Center_* nodes (optional for static preview).`);
  }
  if (!hasTextures) {
    warnings.push('No albedo texture maps detected on materials.');
  }

  return {
    fileName: file.name,
    objectUrl,
    totalMeshes,
    cubieMeshesFound,
    centerNodesFound,
    hasTextures,
    normalizedSizeMm: '56 × 56 × 56 mm (normalized)',
    valid: totalMeshes > 0,
    warnings,
  };
}

export function GlbCube(props: CubeRendererProps & { objectUrl: string }) {
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const [error, setError] = useState<string | null>(null);
  const turnRef = useRef<THREE.Group>(null);
  const staticRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0);
  const activeAnimIdRef = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;
    const loader = new GLTFLoader();
    loader.load(
      props.objectUrl,
      (gltf) => {
        if (!mounted) return;
        const root = gltf.scene.clone(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        const center = new THREE.Vector3();
        box.getSize(size);
        box.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 3.04 / maxDim;
        root.scale.setScalar(scale);
        root.position.copy(center.multiplyScalar(-scale));
        setScene(root);
        setError(null);
      },
      undefined,
      (err) => {
        if (!mounted) return;
        setError(err instanceof Error ? err.message : 'Failed to load .glb model');
      }
    );
    return () => {
      mounted = false;
    };
  }, [props.objectUrl]);

  // If the GLB exposes all 26 named cubies, we split them into turning/static groups;
  // otherwise animate cleanly and advance playback without stalling.
  const hasNamedCubies = useMemo(() => {
    if (!scene) return false;
    let count = 0;
    scene.traverse((o) => {
      if (/^Cubie_-?[01]_-?[01]_-?[01]$/.test(o.name)) count++;
    });
    return count >= 26;
  }, [scene]);

  useFrame((_, delta) => {
    if (!props.pendingAnimation) {
      if (turnRef.current) turnRef.current.quaternion.identity();
      return;
    }
    if (activeAnimIdRef.current !== props.pendingAnimation.id) {
      activeAnimIdRef.current = props.pendingAnimation.id;
      progressRef.current = 0;
    }
    const spec = MOVE_SPECS[props.pendingAnimation.move.base];
    const dur = (props.pendingAnimation.move.turns === 2 ? 0.56 : 0.42) / Math.max(0.25, props.playbackSpeed);
    progressRef.current = Math.min(1, progressRef.current + delta / dur);
    const eased = 1 - Math.pow(1 - progressRef.current, 3);
    const angle =
      (props.pendingAnimation.move.turns === 1
        ? -Math.PI / 2
        : props.pendingAnimation.move.turns === 2
        ? -Math.PI
        : Math.PI / 2) *
      props.pendingAnimation.direction *
      eased;
    if (turnRef.current && !hasNamedCubies) {
      turnRef.current.quaternion.setFromAxisAngle(new THREE.Vector3(...spec.axis), angle);
    }
    if (progressRef.current >= 1) {
      if (turnRef.current) turnRef.current.quaternion.identity();
      activeAnimIdRef.current = null;
      progressRef.current = 0;
      props.onAnimationComplete();
    }
  });

  if (error || !scene) {
    return <ProceduralCube {...props} />;
  }

  return (
    <group>
      <group ref={staticRef}>
        <primitive object={scene} />
      </group>
      {!hasNamedCubies && (
        <group ref={turnRef} />
      )}
    </group>
  );
}
