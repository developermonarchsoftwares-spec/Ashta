import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { invalidate, useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { coverTextures, createWallTextures } from './reliefTextures';

/** Light colours from the brief: warm key, cool mauve-making fill, faint warm ambient glow. */
const KEY = '#FFB070';
const FILL = '#8C7AA8';
const GLOW = '#FFD6B8';

/** Resting key-light position: low and to the left, so the relief is raked. */
const KEY_BASE = new THREE.Vector3(-6.2, 2.4, 1.7);
const POINTER_RANGE = { x: 1.8, y: 1.3 };
const LERP = 0.05; // per frame at 60 fps

type Props = { animate: boolean };

/** Phones and tablets get a lighter mesh and shadow map. */
const lite = typeof window !== 'undefined' && window.matchMedia('(pointer: coarse)').matches;
const SEGMENTS: [number, number] = lite ? [200, 112] : [320, 180];
const SHADOW_MAP = lite ? 1024 : 2048;

export function PlasterScene({ animate }: Props) {
  const viewport = useThree((s) => s.viewport);
  const textures = useMemo(() => createWallTextures(), []);
  const key = useRef<THREE.DirectionalLight>(null);
  const pointer = useRef({ x: 0, y: 0 });
  const eased = useRef({ x: 0, y: 0 });

  useEffect(() => () => textures.dispose(), [textures]);

  useLayoutEffect(() => {
    coverTextures(textures, viewport.width / viewport.height);
    invalidate();
  }, [textures, viewport.width, viewport.height]);

  // light follows the pointer, eased
  useEffect(() => {
    if (!animate) return;
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.current.y = -((e.clientY / window.innerHeight) * 2 - 1);
    };
    window.addEventListener('pointermove', onMove, { passive: true });
    return () => window.removeEventListener('pointermove', onMove);
  }, [animate]);

  const place = (t: number, k: number) => {
    const light = key.current;
    if (!light) return;
    eased.current.x += (pointer.current.x - eased.current.x) * k;
    eased.current.y += (pointer.current.y - eased.current.y) * k;
    // slow ambient drift so the light is never perfectly still
    const driftX = animate ? Math.sin(t * 0.13) * 0.9 : 0;
    const driftY = animate ? Math.cos(t * 0.09) * 0.5 : 0;
    const driftZ = animate ? Math.sin(t * 0.07) * 0.25 : 0;
    light.position.set(
      KEY_BASE.x + eased.current.x * POINTER_RANGE.x + driftX,
      KEY_BASE.y + eased.current.y * POINTER_RANGE.y + driftY,
      KEY_BASE.z + driftZ,
    );
  };

  useFrame((state, dt) => {
    if (!animate) return;
    place(state.clock.elapsedTime, 1 - Math.pow(1 - LERP, dt * 60)); // frame-rate independent lerp
  });

  // static placement (reduced motion, or before the first animated frame)
  useLayoutEffect(() => {
    place(0, 0);
    invalidate();
  });

  const reach = Math.max(viewport.width, viewport.height) * 0.85;

  return (
    <>
      <ambientLight color={GLOW} intensity={1.5} />
      <directionalLight
        ref={key}
        color={KEY}
        intensity={5.5}
        position={KEY_BASE.toArray()}
        castShadow
        shadow-mapSize={[SHADOW_MAP, SHADOW_MAP]}
        shadow-camera-left={-reach}
        shadow-camera-right={reach}
        shadow-camera-top={reach}
        shadow-camera-bottom={-reach}
        shadow-camera-near={0.5}
        shadow-camera-far={30}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <directionalLight color={FILL} intensity={2.0} position={[5, -2.5, 6]} />
      <mesh scale={[viewport.width, viewport.height, 1]} castShadow receiveShadow>
        <planeGeometry args={[1, 1, SEGMENTS[0], SEGMENTS[1]]} />
        <meshStandardMaterial
          map={textures.albedo}
          normalMap={textures.normal}
          normalScale={new THREE.Vector2(1.4, 1.4)}
          displacementMap={textures.height}
          displacementScale={0.2}
          roughness={1}
          metalness={0}
        />
      </mesh>
    </>
  );
}
