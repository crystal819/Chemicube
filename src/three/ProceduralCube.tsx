import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { ThreeEvent, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {
  FACE_BASIS,
  MOVE_SPECS,
  Vec3,
  getCenterOffsets,
  parseMove,
  slotToPosNormal,
} from '../engine/cubeEngine';
import { BaseMove, FACE_KEYS, FaceKey, MoveToken } from '../engine/types';
import type { CubeRendererProps } from './CubeRendererAdapter';
import { getCenterRingTexture, getTileTexture } from './tileTexture';

const LAYER_SPACING = 1.02;
const CUBIE_SIZE = 0.985;
const STICKER_SIZE = 0.885;
const STICKER_OFFSET = CUBIE_SIZE / 2 + 0.004;

interface StickerDescriptor {
  face: FaceKey;
  index: number;
  elementId: string;
  rot: 0 | 1 | 2 | 3;
  quaternion: THREE.Quaternion;
  localOffset: [number, number, number];
}

interface CubieDescriptor {
  key: string;
  pos: Vec3;
  stickers: StickerDescriptor[];
}

interface ActiveDrag {
  startX: number;
  startY: number;
  cubiePos: Vec3;
  faceNormal: Vec3;
  triggered: boolean;
}

function makeStickerQuaternion(face: FaceKey, rot: 0 | 1 | 2 | 3): THREE.Quaternion {
  const b = FACE_BASIS[face];
  const m = new THREE.Matrix4().makeBasis(
    new THREE.Vector3(...b.right),
    new THREE.Vector3(...b.up),
    new THREE.Vector3(...b.normal)
  );
  const qFace = new THREE.Quaternion().setFromRotationMatrix(m);
  const qRot = new THREE.Quaternion().setFromAxisAngle(
    new THREE.Vector3(0, 0, 1),
    -rot * (Math.PI / 2)
  );
  return qFace.multiply(qRot);
}

/** Precompute the 26 permanent cubie slots in fixed order so React never unmounts/remounts them */
const CANONICAL_SLOTS: { key: string; pos: Vec3; faces: { face: FaceKey; index: number; normal: Vec3 }[] }[] = (() => {
  const map = new Map<string, { key: string; pos: Vec3; faces: { face: FaceKey; index: number; normal: Vec3 }[] }>();
  for (const face of FACE_KEYS) {
    const normal = FACE_BASIS[face].normal;
    for (let i = 0; i < 9; i++) {
      const { pos } = slotToPosNormal(face, i);
      const key = `${pos[0]},${pos[1]},${pos[2]}`;
      let entry = map.get(key);
      if (!entry) {
        entry = { key, pos, faces: [] };
        map.set(key, entry);
      }
      entry.faces.push({ face, index: i, normal });
    }
  }
  return Array.from(map.values());
})();

const UNIT_AXES: Vec3[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

/** Compute the exact MoveToken produced by dragging a sticker at `cubiePos` on `faceNormal` along `dragDirWorld` */
function resolveMoveFromDrag(
  cubiePos: Vec3,
  faceNormal: Vec3,
  dragDirWorld: THREE.Vector3
): MoveToken | null {
  let bestTangent: Vec3 | null = null;
  let bestDot = -Infinity;

  for (const axis of UNIT_AXES) {
    // Tangent must be orthogonal to faceNormal
    if (axis[0] * faceNormal[0] + axis[1] * faceNormal[1] + axis[2] * faceNormal[2] !== 0) {
      continue;
    }
    const dot = dragDirWorld.x * axis[0] + dragDirWorld.y * axis[1] + dragDirWorld.z * axis[2];
    if (dot > bestDot) {
      bestDot = dot;
      bestTangent = axis;
    }
  }

  if (!bestTangent || bestDot < 0.25) return null;

  // Right-hand angular velocity vector ω = faceNormal × tangent
  const wx = faceNormal[1] * bestTangent[2] - faceNormal[2] * bestTangent[1];
  const wy = faceNormal[2] * bestTangent[0] - faceNormal[0] * bestTangent[2];
  const wz = faceNormal[0] * bestTangent[1] - faceNormal[1] * bestTangent[0];
  const omega: Vec3 = [wx, wy, wz];

  // Find matching BaseMove whose layer contains cubiePos and axis aligns with ±omega
  const bases: BaseMove[] = ['U', 'D', 'R', 'L', 'F', 'B', 'M', 'E', 'S'];
  for (const base of bases) {
    const spec = MOVE_SPECS[base];
    if (cubiePos[spec.coordIndex] !== spec.layerValue) continue;
    const dot = spec.axis[0] * omega[0] + spec.axis[1] * omega[1] + spec.axis[2] * omega[2];
    if (dot === -1) return parseMove(base, 1); // CW around +axis === angular velocity -axis
    if (dot === 1) return parseMove(`${base}'`, 1); // CCW around +axis === angular velocity +axis
  }
  return null;
}

/** Glowing 3D curved move arc arrow hovering outside the active face or slice */
function MoveArrow3D({ move }: { move: MoveToken }) {
  const spec = MOVE_SPECS[move.base];
  const isSlice = spec.layerValue === 0;
  const color = move.stage === 2 ? '#f59e0b' : '#22d3ee';

  const { geometry, headPos, headQuat, qOrient } = useMemo(() => {
    const axisVec = new THREE.Vector3(...spec.axis).normalize();
    const helper = Math.abs(axisVec.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    const u = new THREE.Vector3().crossVectors(helper, axisVec).normalize();
    const v = new THREE.Vector3().crossVectors(axisVec, u).normalize();
    const q = new THREE.Quaternion().setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(u, v, axisVec)
    );

    const radius = isSlice ? 2.24 : 1.32;
    const zOffset = isSlice ? 0 : 1.88;
    const sweep = move.turns === 2 ? Math.PI * 1.15 : Math.PI * 0.72;
    const dirSign = move.turns === 3 ? 1 : -1;
    const startAngle = Math.PI * 0.5 - (sweep * dirSign) / 2;

    const pts: THREE.Vector3[] = [];
    const segments = 32;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      const a = startAngle + dirSign * sweep * t;
      pts.push(new THREE.Vector3(Math.cos(a) * radius, Math.sin(a) * radius, zOffset));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const tube = new THREE.TubeGeometry(curve, 32, 0.048, 12, false);

    const endPt = pts[pts.length - 1];
    const prevPt = pts[pts.length - 2];
    const tangent = new THREE.Vector3().subVectors(endPt, prevPt).normalize();
    const coneQ = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), tangent);

    return { geometry: tube, headPos: endPt, headQuat: coneQ, qOrient: q };
  }, [move.base, move.turns, isSlice, spec.axis]);

  useEffect(() => {
    return () => {
      geometry.dispose();
    };
  }, [geometry]);

  return (
    <group quaternion={qOrient}>
      <mesh geometry={geometry}>
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.65}
          transparent
          opacity={0.92}
          roughness={0.2}
        />
      </mesh>
      <mesh position={headPos} quaternion={headQuat}>
        <coneGeometry args={[0.135, 0.34, 16]} />
        <meshStandardMaterial
          color={color}
          emissive={color}
          emissiveIntensity={1.85}
          transparent
          opacity={0.95}
          roughness={0.2}
        />
      </mesh>
    </group>
  );
}

/** Flush center-cap orientation dial ring */
function CenterRingOverlay({
  face,
  offset,
  isTurning,
}: {
  face: FaceKey;
  offset: 0 | 1 | 2 | 3;
  isTurning: boolean;
}) {
  const matRef = useRef<THREE.MeshBasicMaterial>(null);
  const tex = useMemo(() => getCenterRingTexture(offset), [offset]);
  const b = FACE_BASIS[face];
  const quat = useMemo(() => makeStickerQuaternion(face, 0), [face]);
  const pos: [number, number, number] = [
    b.normal[0] * (LAYER_SPACING + STICKER_OFFSET + 0.022),
    b.normal[1] * (LAYER_SPACING + STICKER_OFFSET + 0.022),
    b.normal[2] * (LAYER_SPACING + STICKER_OFFSET + 0.022),
  ];

  // Smooth fade instead of mount/unmount strobing during rotations
  useFrame((_, delta) => {
    const m = matRef.current;
    if (!m) return;
    const target = isTurning ? 0.08 : 1.0;
    const next = THREE.MathUtils.lerp(m.opacity, target, Math.min(1, delta * 18));
    if (Math.abs(next - m.opacity) > 0.002) {
      m.opacity = next;
    }
  });

  return (
    <mesh position={pos} quaternion={quat} renderOrder={4}>
      <planeGeometry args={[0.92, 0.92]} />
      <meshBasicMaterial
        ref={matRef}
        map={tex}
        transparent
        opacity={1}
        depthWrite={false}
      />
    </mesh>
  );
}

export function ProceduralCube({
  cubeState,
  solvedState,
  edition,
  activeMove,
  pendingAnimation,
  playbackSpeed,
  showCenterArrows,
  showTwistRings,
  showFaceBorders,
  showOrientationTicks,
  highContrastGlow,
  allowDirectDrag = false,
  onDragLockChange,
  onDirectMove,
  onAnimationComplete,
}: CubeRendererProps) {
  const { camera, gl } = useThree();

  // Single persistent ref map for all 26 cubie groups — NEVER unmounted or reparented!
  const cubieRefs = useRef<Map<string, THREE.Group>>(new Map());
  const progressRef = useRef(0);
  const activeAnimIdRef = useRef<number | null>(null);
  const completedAnimIdRef = useRef<number | null>(null);

  // Reusable scratch objects inside useFrame (zero GC churn during animation!)
  const tmpAxis = useRef(new THREE.Vector3());
  const tmpQuat = useRef(new THREE.Quaternion());
  const tmpVec = useRef(new THREE.Vector3());
  const dragRef = useRef<ActiveDrag | null>(null);
  const tmpCamRight = useRef(new THREE.Vector3());
  const tmpCamUp = useRef(new THREE.Vector3());
  const tmpDragWorld = useRef(new THREE.Vector3());

  // Shared geometries & body material — created once, disposed on unmount
  const sharedCubieGeom = useMemo(
    () => new RoundedBoxGeometry(CUBIE_SIZE, CUBIE_SIZE, CUBIE_SIZE, 4, 0.095),
    []
  );
  const sharedStickerGeom = useMemo(
    () => new THREE.PlaneGeometry(STICKER_SIZE, STICKER_SIZE),
    []
  );
  const sharedCoreGeom = useMemo(() => new THREE.SphereGeometry(1.42, 24, 24), []);
  const sharedBodyMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: edition.bodyColor,
        roughness: Math.max(0.42, edition.roughness + 0.24),
        metalness: 0.04,
        clearcoat: 0.08,
        clearcoatRoughness: 0.55,
      }),
    [edition.bodyColor, edition.roughness]
  );

  useEffect(() => {
    return () => {
      sharedCubieGeom.dispose();
      sharedStickerGeom.dispose();
      sharedCoreGeom.dispose();
    };
  }, [sharedCubieGeom, sharedStickerGeom, sharedCoreGeom]);

  useEffect(() => {
    return () => {
      sharedBodyMat.dispose();
    };
  }, [sharedBodyMat]);

  // Map current cubeState onto our fixed 26 canonical cubie descriptors
  const cubies = useMemo<CubieDescriptor[]>(() => {
    return CANONICAL_SLOTS.map((slot) => ({
      key: slot.key,
      pos: slot.pos,
      stickers: slot.faces.map((f) => {
        const st = cubeState.stickers[f.face][f.index];
        return {
          face: f.face,
          index: f.index,
          elementId: st.elementId,
          rot: st.rot,
          quaternion: makeStickerQuaternion(f.face, st.rot),
          localOffset: [
            f.normal[0] * STICKER_OFFSET,
            f.normal[1] * STICKER_OFFSET,
            f.normal[2] * STICKER_OFFSET,
          ] as [number, number, number],
        };
      }),
    }));
  }, [cubeState]);

  const centerOffsets = useMemo(
    () => getCenterOffsets(cubeState, solvedState),
    [cubeState, solvedState]
  );

  /**
   * ATOMIC ZERO-FLASH RESET:
   * Whenever React commits a new `cubeState` (or clears `pendingAnimation`),
   * reset all 26 cubie groups to their canonical rest position & identity rotation
   * synchronously in `useLayoutEffect` BEFORE the browser paints the next frame!
   */
  useLayoutEffect(() => {
    if (!pendingAnimation) {
      for (const slot of CANONICAL_SLOTS) {
        const g = cubieRefs.current.get(slot.key);
        if (!g) continue;
        g.position.set(
          slot.pos[0] * LAYER_SPACING,
          slot.pos[1] * LAYER_SPACING,
          slot.pos[2] * LAYER_SPACING
        );
        g.quaternion.identity();
      }
      activeAnimIdRef.current = null;
      completedAnimIdRef.current = null;
      progressRef.current = 0;
    } else if (activeAnimIdRef.current !== pendingAnimation.id) {
      // Starting a brand new move (including chained rapid Free Play moves):
      // Snap all cubies to rest right before the new turn begins!
      for (const slot of CANONICAL_SLOTS) {
        const g = cubieRefs.current.get(slot.key);
        if (!g) continue;
        g.position.set(
          slot.pos[0] * LAYER_SPACING,
          slot.pos[1] * LAYER_SPACING,
          slot.pos[2] * LAYER_SPACING
        );
        g.quaternion.identity();
      }
      activeAnimIdRef.current = pendingAnimation.id;
      completedAnimIdRef.current = null;
      progressRef.current = 0;
    }
  }, [cubeState, pendingAnimation]);

  // Direct pointer drag-to-turn on the canvas window (handles dragging off the sticker cleanly)
  useEffect(() => {
    if (!allowDirectDrag) return;

    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragRef.current;
      if (!drag || drag.triggered) return;

      const dx = e.clientX - drag.startX;
      const dy = e.clientY - drag.startY;
      const dist = Math.hypot(dx, dy);
      if (dist < 18) return;

      drag.triggered = true;
      // Camera basis in world space
      tmpCamRight.current.set(1, 0, 0).applyQuaternion(camera.quaternion).normalize();
      tmpCamUp.current.set(0, 1, 0).applyQuaternion(camera.quaternion).normalize();

      tmpDragWorld.current
        .set(0, 0, 0)
        .addScaledVector(tmpCamRight.current, dx)
        .addScaledVector(tmpCamUp.current, -dy)
        .normalize();

      const move = resolveMoveFromDrag(drag.cubiePos, drag.faceNormal, tmpDragWorld.current);
      if (move && onDirectMove) {
        onDirectMove(move);
      }
    };

    const handlePointerUp = () => {
      if (dragRef.current) {
        dragRef.current = null;
        onDragLockChange?.(false);
        gl.domElement.style.cursor = 'grab';
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [allowDirectDrag, camera, gl, onDirectMove, onDragLockChange]);

  const handleStickerPointerDown = (
    e: ThreeEvent<PointerEvent>,
    cubiePos: Vec3,
    face: FaceKey
  ) => {
    if (!allowDirectDrag || e.button !== 0) return;
    e.stopPropagation();
    dragRef.current = {
      startX: e.clientX,
      startY: e.clientY,
      cubiePos,
      faceNormal: FACE_BASIS[face].normal,
      triggered: false,
    };
    onDragLockChange?.(true);
    gl.domElement.style.cursor = 'grabbing';
  };

  // Drive layer rotation directly on the 9 cubie Object3Ds without touching React state
  useFrame((_, delta) => {
    if (!pendingAnimation) return;

    // Wait for `useLayoutEffect` commit if React just triggered completion
    if (completedAnimIdRef.current === pendingAnimation.id) return;

    const animSpec = MOVE_SPECS[pendingAnimation.move.base];
    const isManual = pendingAnimation.source === 'manual';
    const baseDuration = pendingAnimation.move.turns === 2 ? (isManual ? 0.24 : 0.5) : (isManual ? 0.17 : 0.38);
    const speed = isManual ? Math.max(1.0, playbackSpeed) : Math.max(0.25, playbackSpeed);
    const duration = baseDuration / speed;

    // Clamp delta so tab-switching never causes huge jumps
    const dt = Math.min(delta, 0.05);
    progressRef.current = Math.min(1, progressRef.current + dt / duration);

    const t = progressRef.current;
    const eased = 1 - Math.pow(1 - t, 3);
    const turns = pendingAnimation.move.turns;
    const signedAngle =
      (turns === 1 ? -Math.PI / 2 : turns === 2 ? -Math.PI : Math.PI / 2) *
      pendingAnimation.direction;

    tmpAxis.current.set(...animSpec.axis).normalize();
    tmpQuat.current.setFromAxisAngle(tmpAxis.current, signedAngle * eased);

    for (const slot of CANONICAL_SLOTS) {
      if (slot.pos[animSpec.coordIndex] !== animSpec.layerValue) continue;
      const g = cubieRefs.current.get(slot.key);
      if (!g) continue;

      tmpVec.current
        .set(
          slot.pos[0] * LAYER_SPACING,
          slot.pos[1] * LAYER_SPACING,
          slot.pos[2] * LAYER_SPACING
        )
        .applyQuaternion(tmpQuat.current);
      g.position.copy(tmpVec.current);
      g.quaternion.copy(tmpQuat.current);
    }

    if (progressRef.current >= 1) {
      // IMPORTANT: Keep cubies visually resting at `signedAngle` until React commits the new `cubeState`
      // inside `useLayoutEffect`. This completely eliminates the 1-frame snapback flash!
      completedAnimIdRef.current = pendingAnimation.id;
      onAnimationComplete();
    }
  });

  const isTurning = !!pendingAnimation;
  const displayArrowMove =
    pendingAnimation?.showArrow === false ? null : pendingAnimation?.move ?? activeMove;

  return (
    <group>
      {/* Inner core sphere so corners never expose empty background */}
      <mesh geometry={sharedCoreGeom}>
        <meshStandardMaterial color="#040507" roughness={0.6} />
      </mesh>

      {/* All 26 cubies mounted permanently in one flat list — zero unmount/remount! */}
      {cubies.map((cubie) => (
        <group
          key={cubie.key}
          ref={(el) => {
            if (el) cubieRefs.current.set(cubie.key, el);
            else cubieRefs.current.delete(cubie.key);
          }}
          position={[
            cubie.pos[0] * LAYER_SPACING,
            cubie.pos[1] * LAYER_SPACING,
            cubie.pos[2] * LAYER_SPACING,
          ]}
        >
          <mesh geometry={sharedCubieGeom} material={sharedBodyMat} />

          {cubie.stickers.map((st) => {
            const tex = getTileTexture({
              elementId: st.elementId,
              edition,
              showFaceBorder: showFaceBorders,
              showOrientationTick: showOrientationTicks,
              highContrastGlow,
            });
            return (
              <mesh
                key={`${st.face}-${st.index}`}
                geometry={sharedStickerGeom}
                position={st.localOffset}
                quaternion={st.quaternion}
                onPointerDown={(e) => handleStickerPointerDown(e, cubie.pos, st.face)}
              >
                <meshPhysicalMaterial
                  map={tex}
                  roughness={Math.max(0.48, edition.roughness + 0.22)}
                  metalness={0.0}
                  clearcoat={Math.min(0.12, edition.clearcoat * 0.25)}
                  clearcoatRoughness={0.62}
                  envMapIntensity={0.45}
                />
              </mesh>
            );
          })}
        </group>
      ))}

      {/* Flush center-cap alignment rings (smoothly fade during turns instead of strobing) */}
      {showTwistRings && (
        <group>
          {FACE_KEYS.map((f) => (
            <CenterRingOverlay key={f} face={f} offset={centerOffsets[f]} isTurning={isTurning} />
          ))}
        </group>
      )}

      {/* Glowing 3D move arc arrow */}
      {showCenterArrows && displayArrowMove && <MoveArrow3D move={displayArrowMove} />}
    </group>
  );
}
