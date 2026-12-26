import { useCallback, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { EDITION_BY_ID } from '../data/profiles';
import {
  computeOrientationFrame,
  framesEqual,
  getCameraPosForBase,
} from '../engine/orientation';
import type { FaceKey, MoveToken } from '../engine/types';
import { useCubeStore } from '../store/useCubeStore';
import { ProceduralCube } from '../three/ProceduralCube';
import { GlbCube } from '../three/GlbCube';

interface CubeCanvasProps {
  compact?: boolean;
  interactive?: boolean;
  allowDirectDrag?: boolean;
  onDirectMove?: (move: MoveToken) => void;
  /** Optional base face key to derive camera-relative F/B/L/R mapping in Free Play */
  orientationBaseFace?: FaceKey | null;
  /** Triggered whenever the active orientation frame changes while orbiting */
  onOrientationFrameChange?: (frame: ReturnType<typeof computeOrientationFrame>) => void;
  /** Increment to smoothly snap camera over the chosen base face */
  cameraRecenterNonce?: number;
}

/** Tracks camera position inside R3F to update dynamic F/B/L/R mapping & handle smooth base recenter */
function CameraOrientationRig({
  baseFaceKey,
  onFrameChange,
  recenterNonce,
  dragLocked,
}: {
  baseFaceKey: FaceKey | null;
  onFrameChange?: (frame: ReturnType<typeof computeOrientationFrame>) => void;
  recenterNonce?: number;
  dragLocked: boolean;
}) {
  const { camera, controls } = useThree();
  const lastFrameRef = useState(() => ({
    current: computeOrientationFrame(baseFaceKey, [5.6, 4.4, 6.2], [0, 1, 0]),
  }))[0];
  const targetPosRef = useState<{ vec: THREE.Vector3 | null }>({ vec: null })[0];
  const targetUpRef = useState<{ vec: THREE.Vector3 | null }>({ vec: null })[0];
  const initializedRef = useState({ val: false })[0];
  const lastNonceRef = useState({ val: recenterNonce ?? 0 })[0];

  useEffect(() => {
    if (recenterNonce !== undefined && recenterNonce !== lastNonceRef.val) {
      lastNonceRef.val = recenterNonce;
      const [x, y, z] = getCameraPosForBase(baseFaceKey);
      targetPosRef.vec = new THREE.Vector3(x, y, z);
      // Set camera up vector nicely aligned with the selected base's opposite U face
      if (baseFaceKey === 'U') targetUpRef.vec = new THREE.Vector3(0, -1, 0);
      else if (baseFaceKey === 'F') targetUpRef.vec = new THREE.Vector3(0, 0, -1);
      else if (baseFaceKey === 'B') targetUpRef.vec = new THREE.Vector3(0, 0, 1);
      else if (baseFaceKey === 'R') targetUpRef.vec = new THREE.Vector3(-1, 0, 0);
      else if (baseFaceKey === 'L') targetUpRef.vec = new THREE.Vector3(1, 0, 0);
      else targetUpRef.vec = new THREE.Vector3(0, 1, 0);
    }
  }, [recenterNonce, baseFaceKey, targetPosRef, targetUpRef, lastNonceRef]);

  useFrame((_, delta) => {
    // Cancel camera tween if user grabs the orbit controls
    if (dragLocked && targetPosRef.vec) {
      targetPosRef.vec = null;
      targetUpRef.vec = null;
    }

    if (targetPosRef.vec) {
      const k = Math.min(1, delta * 6.5);
      camera.position.lerp(targetPosRef.vec, k);
      if (targetUpRef.vec) {
        camera.up.lerp(targetUpRef.vec, k).normalize();
      }
      if (controls && 'update' in controls) {
        (controls as { update: () => void }).update();
      }
      if (camera.position.distanceTo(targetPosRef.vec) < 0.06) {
        targetPosRef.vec = null;
        targetUpRef.vec = null;
      }
    }

    if (onFrameChange) {
      const next = computeOrientationFrame(
        baseFaceKey,
        [camera.position.x, camera.position.y, camera.position.z],
        [camera.up.x, camera.up.y, camera.up.z]
      );
      if (!initializedRef.val || !framesEqual(lastFrameRef.current, next)) {
        initializedRef.val = true;
        lastFrameRef.current = next;
        onFrameChange(next);
      }
    }
  });

  return null;
}

export function CubeCanvas({
  compact = false,
  interactive = true,
  allowDirectDrag = false,
  onDirectMove,
  orientationBaseFace = null,
  onOrientationFrameChange,
  cameraRecenterNonce,
}: CubeCanvasProps) {
  const displayState = useCubeStore((s) => s.displayState);
  const solvedState = useCubeStore((s) => s.solvedState);
  const editionId = useCubeStore((s) => s.editionId);
  const solution = useCubeStore((s) => s.solution);
  const stepIndex = useCubeStore((s) => s.stepIndex);
  const pendingAnimation = useCubeStore((s) => s.pendingAnimation);
  const playbackSpeed = useCubeStore((s) => s.playbackSpeed);
  const showCenterArrows = useCubeStore((s) => s.showCenterArrows);
  const showTwistRings = useCubeStore((s) => s.showTwistRings);
  const showFaceBorders = useCubeStore((s) => s.showFaceBorders);
  const showOrientationTicks = useCubeStore((s) => s.showOrientationTicks);
  const highContrastGlow = useCubeStore((s) => s.highContrastGlow);
  const completePendingAnimation = useCubeStore((s) => s.completePendingAnimation);
  const renderEngine = useCubeStore((s) => s.renderEngine);
  const glbInfo = useCubeStore((s) => s.glbInfo);
  const mode = useCubeStore((s) => s.mode);

  const [dragLocked, setDragLocked] = useState(false);

  const handleDragLockChange = useCallback((dragging: boolean) => {
    setDragLocked(dragging);
  }, []);

  const edition = EDITION_BY_ID[editionId];
  const activeMove = !compact && mode === 'solve' ? solution?.moves[stepIndex] ?? null : null;

  const cubeProps = {
    cubeState: displayState,
    solvedState,
    edition,
    activeMove,
    pendingAnimation: compact ? null : pendingAnimation,
    playbackSpeed,
    showCenterArrows: compact ? false : showCenterArrows,
    showTwistRings: compact ? false : showTwistRings,
    showFaceBorders,
    showOrientationTicks,
    highContrastGlow,
    allowDirectDrag: !compact && allowDirectDrag,
    onDragLockChange: handleDragLockChange,
    onDirectMove,
    onAnimationComplete: completePendingAnimation,
  };

  return (
    <Canvas
      dpr={[1, 2]}
      camera={{ position: compact ? [4.9, 4.0, 5.2] : [5.6, 4.4, 6.2], fov: 36 }}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
    >
      {/* Soft, glare-free studio lighting so element text stays crisp at all rotation angles */}
      <ambientLight intensity={0.82} />
      <hemisphereLight args={['#f1f5f9', '#1e293b', 0.45]} />
      <directionalLight position={[7, 9, 8]} intensity={0.62} color="#f8fafc" />
      <directionalLight position={[-7, -5, -6]} intensity={0.34} color="#cbd5e1" />

      <Environment preset="studio" environmentIntensity={0.2} />

      {!compact && (onOrientationFrameChange || cameraRecenterNonce !== undefined) && (
        <CameraOrientationRig
          baseFaceKey={orientationBaseFace}
          onFrameChange={onOrientationFrameChange}
          recenterNonce={cameraRecenterNonce}
          dragLocked={dragLocked}
        />
      )}

      {renderEngine === 'glb' && glbInfo ? (
        <GlbCube {...cubeProps} objectUrl={glbInfo.objectUrl} />
      ) : (
        <ProceduralCube {...cubeProps} />
      )}

      {!compact && (
        <ContactShadows
          position={[0, -2.18, 0]}
          opacity={0.44}
          scale={10}
          blur={2.4}
          far={5}
          frames={1}
          resolution={256}
          color="#020617"
        />
      )}

      {interactive && (
        <OrbitControls
          makeDefault
          enabled={!dragLocked}
          enablePan={false}
          minDistance={compact ? 5.2 : 5.0}
          maxDistance={13.5}
          dampingFactor={0.07}
          enableDamping
        />
      )}
    </Canvas>
  );
}
