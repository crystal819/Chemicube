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

/** Tracks camera position inside R3F to update dynamic F/B/L/R mapping, handle base recenter & arrow-key orbiting */
function CameraOrientationRig({
  baseFaceKey,
  onFrameChange,
  recenterNonce,
  dragLocked,
  allowArrowOrbit = true,
  invertArrowX = false,
  invertArrowY = false,
}: {
  baseFaceKey: FaceKey | null;
  onFrameChange?: (frame: ReturnType<typeof computeOrientationFrame>) => void;
  recenterNonce?: number;
  dragLocked: boolean;
  allowArrowOrbit?: boolean;
  invertArrowX?: boolean;
  invertArrowY?: boolean;
}) {
  const { camera, controls } = useThree();
  const lastFrameRef = useState(() => ({
    current: computeOrientationFrame(baseFaceKey, [5.6, 4.4, 6.2], [0, 1, 0]),
  }))[0];
  const targetPosRef = useState<{ vec: THREE.Vector3 | null }>({ vec: null })[0];
  const targetUpRef = useState<{ vec: THREE.Vector3 | null }>({ vec: null })[0];
  const initializedRef = useState({ val: false })[0];
  const lastNonceRef = useState({ val: recenterNonce ?? 0 })[0];
  const pressedKeysRef = useState<Set<string>>(() => new Set())[0];
  const tmpRight = useState(() => new THREE.Vector3())[0];
  const tmpUp = useState(() => new THREE.Vector3())[0];
  const tmpQuat = useState(() => new THREE.Quaternion())[0];
  const tmpNext = useState(() => new THREE.Vector3())[0];

  useEffect(() => {
    if (!allowArrowOrbit) {
      pressedKeysRef.clear();
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (
        e.key === 'ArrowLeft' ||
        e.key === 'ArrowRight' ||
        e.key === 'ArrowUp' ||
        e.key === 'ArrowDown'
      ) {
        e.preventDefault();
        pressedKeysRef.add(e.key);
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      pressedKeysRef.delete(e.key);
    };
    const onBlur = () => pressedKeysRef.clear();

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [allowArrowOrbit, pressedKeysRef]);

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
    // Cancel camera tween if user grabs the orbit controls or presses an arrow key
    if ((dragLocked || pressedKeysRef.size > 0) && targetPosRef.vec) {
      targetPosRef.vec = null;
      targetUpRef.vec = null;
    }

    // Smooth arrow-key camera orbiting around the cube (sideways & up/down)
    if (allowArrowOrbit && pressedKeysRef.size > 0) {
      const dt = Math.min(delta, 0.05);
      const rotSpeed = 2.1; // rad/s
      const dirX = invertArrowX ? -1 : 1;
      const dirY = invertArrowY ? -1 : 1;
      let yaw = 0;
      let pitch = 0;
      // Right arrow rotates camera RIGHT (+yaw around +Y) to reveal the right side;
      // Left arrow rotates camera LEFT (-yaw) to reveal the left side.
      if (pressedKeysRef.has('ArrowRight')) yaw += rotSpeed * dt * dirX;
      if (pressedKeysRef.has('ArrowLeft')) yaw -= rotSpeed * dt * dirX;
      // Screen-right axis = cross(up, cameraPos) (+X when looking from +Z toward origin).
      // Negative rotation around +X raises camera (+Z -> +Y), revealing the face ABOVE.
      if (pressedKeysRef.has('ArrowUp')) pitch -= rotSpeed * dt * dirY;
      if (pressedKeysRef.has('ArrowDown')) pitch += rotSpeed * dt * dirY;

      if (yaw !== 0) {
        tmpUp.copy(camera.up).normalize();
        tmpQuat.setFromAxisAngle(tmpUp, yaw);
        camera.position.applyQuaternion(tmpQuat);
      }

      if (pitch !== 0) {
        tmpUp.copy(camera.up).normalize();
        tmpRight.crossVectors(tmpUp, camera.position);
        if (tmpRight.lengthSq() > 1e-6) {
          tmpRight.normalize();
          tmpQuat.setFromAxisAngle(tmpRight, pitch);
          tmpNext.copy(camera.position).applyQuaternion(tmpQuat);
          // Prevent crossing straight over the poles (keeps orbiting smooth and predictable)
          const cosAngle = Math.abs(
            tmpNext.clone().normalize().dot(tmpUp)
          );
          if (cosAngle < 0.96) {
            camera.position.copy(tmpNext);
          }
        }
      }

      camera.lookAt(0, 0, 0);
      if (controls && 'update' in controls) {
        (controls as { update: () => void }).update();
      }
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
  const playTier = useCubeStore((s) => s.playTier);
  const invertArrowX = useCubeStore((s) => s.invertArrowX);
  const invertArrowY = useCubeStore((s) => s.invertArrowY);
  const activeMove = !compact && mode === 'solve' ? solution?.moves[stepIndex] ?? null : null;
  const effectiveTwistRings =
    compact ? false : mode === 'play' && playTier === 'strict' ? false : showTwistRings;

  const cubeProps = {
    cubeState: displayState,
    solvedState,
    edition,
    activeMove,
    pendingAnimation: compact ? null : pendingAnimation,
    playbackSpeed,
    showCenterArrows: compact ? false : showCenterArrows,
    showTwistRings: effectiveTwistRings,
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
      gl={{
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 0.9,
      }}
    >
      {/* Ultra-soft, glare-free studio lighting so element text stays crisp at all rotation angles */}
      <ambientLight intensity={1.08} />
      <hemisphereLight args={['#f1f5f9', '#1e293b', 0.36]} />
      <directionalLight position={[7, 9, 8]} intensity={0.28} color="#f8fafc" />
      <directionalLight position={[-7, -5, -6]} intensity={0.18} color="#cbd5e1" />

      <Environment preset="studio" environmentIntensity={0.05} />

      {!compact && interactive && (
        <CameraOrientationRig
          baseFaceKey={orientationBaseFace}
          onFrameChange={onOrientationFrameChange}
          recenterNonce={cameraRecenterNonce}
          dragLocked={dragLocked}
          allowArrowOrbit={true}
          invertArrowX={invertArrowX}
          invertArrowY={invertArrowY}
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
