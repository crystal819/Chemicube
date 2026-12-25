import type { EditionPreset } from '../data/profiles';
import type { CubeState, MoveToken } from '../engine/types';
import type { PendingAnimation } from '../store/useCubeStore';

/**
 * Shared interface between the Procedural Three.js speedcube and the imported
 * Blender `.glb` speedcube renderer so solver playback, arrows, and center rings
 * stay identical across both engines.
 */
export interface CubeRendererProps {
  cubeState: CubeState;
  solvedState: CubeState;
  edition: EditionPreset;
  activeMove: MoveToken | null;
  pendingAnimation: PendingAnimation | null;
  playbackSpeed: number;
  showCenterArrows: boolean;
  showTwistRings: boolean;
  showFaceBorders: boolean;
  showOrientationTicks: boolean;
  highContrastGlow: boolean;
  /** Enable direct mouse/touch drag-to-turn on cube stickers (Free Play virtual cube) */
  allowDirectDrag?: boolean;
  /** Fired when user initiates or ends a face drag so OrbitControls pauses cleanly */
  onDragLockChange?: (dragging: boolean) => void;
  /** Fired when user drags across a sticker to perform a virtual cube turn */
  onDirectMove?: (move: MoveToken) => void;
  onAnimationComplete: () => void;
}
