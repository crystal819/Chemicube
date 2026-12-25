import { useCallback, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, OrbitControls } from '@react-three/drei';
import { EDITION_BY_ID } from '../data/profiles';
import type { MoveToken } from '../engine/types';
import { useCubeStore } from '../store/useCubeStore';
import { ProceduralCube } from '../three/ProceduralCube';
import { GlbCube } from '../three/GlbCube';

interface CubeCanvasProps {
  compact?: boolean;
  interactive?: boolean;
  allowDirectDrag?: boolean;
  onDirectMove?: (move: MoveToken) => void;
}

export function CubeCanvas({
  compact = false,
  interactive = true,
  allowDirectDrag = false,
  onDirectMove,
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
      <ambientLight intensity={0.62} />
      <directionalLight position={[6, 8, 7]} intensity={1.35} color="#f8fafc" />
      <directionalLight position={[-6, -4, -5]} intensity={0.55} color="#38bdf8" />
      <pointLight position={[0, 5, -6]} intensity={0.75} color="#22d3ee" distance={18} />

      <Environment preset="studio" environmentIntensity={0.42} />

      {renderEngine === 'glb' && glbInfo ? (
        <GlbCube {...cubeProps} objectUrl={glbInfo.objectUrl} />
      ) : (
        <ProceduralCube {...cubeProps} />
      )}

      {!compact && (
        <ContactShadows
          position={[0, -2.18, 0]}
          opacity={0.46}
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
