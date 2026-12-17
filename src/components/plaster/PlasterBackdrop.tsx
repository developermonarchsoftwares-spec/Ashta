import { Component, useEffect, useRef, useState, type ReactNode } from 'react';
import { Canvas } from '@react-three/fiber';
import { PlasterScene } from './PlasterScene';

/**
 * Full-bleed plaster-wall backdrop. Render it as the first child of a positioned container;
 * it fills the container and sits behind the content. The container should paint its own CSS
 * gradient (the fallback): this component fades in over it once the WebGL scene is ready, and
 * renders nothing at all when WebGL is unavailable.
 */
class Guard extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? null : this.props.children; }
}

const webglAvailable = () => {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch { return false; }
};

export default function PlasterBackdrop() {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const [supported] = useState(webglAvailable);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [inView, setInView] = useState(true);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setReduced(mq.matches);
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  // stop rendering while the hero is off screen
  useEffect(() => {
    const el = host.current;
    if (!el || !('IntersectionObserver' in window)) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  if (!supported) return null;
  const animate = !reduced && inView;

  return (
    <div ref={host} aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', opacity: ready ? 1 : 0, transition: reduced ? 'none' : 'opacity .8s ease' }}>
      <Guard>
        <Canvas
          flat
          shadows="percentage"
          dpr={[1, 2]}
          frameloop={animate ? 'always' : 'demand'}
          camera={{ position: [0, 0, 10], fov: 30, near: 0.1, far: 60 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          onCreated={() => setReady(true)}
          style={{ position: 'absolute', inset: 0 }}
        >
          <PlasterScene animate={!reduced} />
        </Canvas>
      </Guard>
    </div>
  );
}
