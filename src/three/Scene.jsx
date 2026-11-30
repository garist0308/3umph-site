import { useRef, useMemo, useEffect, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, MathUtils } from 'three';
import { sampleCover, GRID } from './sampleCover.js';

/** Кэш разобранных обложек: 32 релиза × ~260 КБ съели бы ~8 МБ, поэтому держим окно. */
const CACHE_LIMIT = 10;
/** Частиц тем меньше, чем слабее устройство: на телефоне разница в кадрах заметная. */
function particleCount() {
  if (typeof window === 'undefined') return 9000;
  const narrow = window.matchMedia('(max-width: 720px)').matches;
  const cores = navigator.hardwareConcurrency || 4;
  if (narrow) return 5000;
  return cores <= 4 ? 8000 : 11000;
}

/** Обложка → пиксели GRID×GRID, которые скормим сэмплеру. */
function rasterize(bmp) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = GRID;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  ctx.drawImage(bmp, 0, 0, GRID, GRID);
  return ctx.getImageData(0, 0, GRID, GRID).data;
}

/** Декодирование вне главного потока, если браузер умеет. */
async function decode(src) {
  const res = await fetch(src);
  if (!res.ok) throw new Error(`cover ${src}: ${res.status}`);
  const blob = await res.blob();
  if ('createImageBitmap' in window) return createImageBitmap(blob);
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = URL.createObjectURL(blob);
  });
}

const VERT = /* glsl */ `
  attribute vec3 aPosA; attribute vec3 aPosB;
  attribute vec3 aColA; attribute vec3 aColB;
  attribute float aSeed;
  uniform float uMix, uTime, uSize, uPulse, uMotion;
  varying vec3 vCol; varying float vAlpha;

  void main(){
    float t = smoothstep(0.0, 1.0, uMix);
    float burst = sin(uMix * 3.14159);            // разлёт в середине перехода
    vec3 p = mix(aPosA, aPosB, t);
    vec3 dir = normalize(p + vec3(0.0001));

    p += dir * burst * (0.30 + aSeed * 0.55);
    p.z += sin(uTime * 0.7 + aSeed * 15.0) * 0.035 * uMotion;
    p += dir * uPulse * (0.02 + aSeed * 0.05);

    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;
    gl_PointSize = uSize * (1.0 + burst * 1.2 + uPulse * 0.9) * (1.0 / -mv.z);

    vCol = mix(aColA, aColB, t);
    vAlpha = 0.45 + aSeed * 0.55;
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vCol; varying float vAlpha;
  uniform float uFade;
  void main(){
    vec2 d = gl_PointCoord - 0.5;
    float r = dot(d, d);
    if (r > 0.25) discard;
    gl_FragColor = vec4(vCol, smoothstep(0.25, 0.02, r) * vAlpha * uFade);
  }
`;

// Случайные данные считаются один раз на модуль: внутри рендера Math.random()
// давал бы новый результат на каждом проходе.
const seedCache = new Map();
function seedsFor(count) {
  let a = seedCache.get(count);
  if (!a) {
    a = new Float32Array(count);
    for (let i = 0; i < count; i++) a[i] = Math.random();
    seedCache.set(count, a);
  }
  return a;
}

let dustData = null;
function dust() {
  if (dustData) return dustData;
  const n = 1200;
  const pos = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const r = 4 + Math.random() * 11;
    const th = Math.random() * Math.PI * 2;
    const ph = Math.acos(2 * Math.random() - 1);
    pos[i * 3] = r * Math.sin(ph) * Math.cos(th);
    pos[i * 3 + 1] = r * Math.sin(ph) * Math.sin(th);
    pos[i * 3 + 2] = r * Math.cos(ph) - 6;
    const warm = Math.random() > 0.72;
    col[i * 3] = warm ? 0.78 : 0.55;
    col[i * 3 + 1] = warm ? 0.17 : 0.5;
    col[i * 3 + 2] = warm ? 0.26 : 0.54;
  }
  dustData = { pos, col };
  return dustData;
}

function Cloud({ covers, index, playing, scrollRef, count, reduced }) {
  const points = useRef();
  const material = useRef();
  const geometry = useRef();
  const cache = useRef(new Map());
  const current = useRef(null);
  const mixTarget = useRef(1);
  const { size } = useThree();

  const seeds = useMemo(() => seedsFor(count), [count]);
  const empty = useMemo(() => new Float32Array(count * 3), [count]);

  useEffect(() => {
    let alive = true;
    const src = covers[index];
    if (!src) return undefined;

    (async () => {
      let data = cache.current.get(src);
      if (!data) {
        try {
          const bmp = await decode(src);
          data = sampleCover(rasterize(bmp), count);
          bmp.close?.();
        } catch (err) {
          console.warn('[3umph] обложка не разобрана:', err.message);
          return;
        }
        cache.current.set(src, data);
        // Простой FIFO: самые старые обложки выбрасываем, чтобы не копить память.
        if (cache.current.size > CACHE_LIMIT) {
          cache.current.delete(cache.current.keys().next().value);
        }
      }
      if (!alive || !geometry.current) return;

      const g = geometry.current;
      const prev = current.current || data;
      g.setAttribute('aPosA', new BufferAttribute(prev.pos, 3));
      g.setAttribute('aColA', new BufferAttribute(prev.col, 3));
      g.setAttribute('aPosB', new BufferAttribute(data.pos, 3));
      g.setAttribute('aColB', new BufferAttribute(data.col, 3));
      g.setAttribute('position', new BufferAttribute(data.pos, 3));
      g.computeBoundingSphere();

      if (import.meta.env.DEV) window.__cloud = { points: points.current, material: material.current };
      current.current = data;
      mixTarget.current = 0;
      if (material.current) material.current.uniforms.uMix.value = 0;
    })();

    return () => { alive = false; };
  }, [covers, index, count]);

  useFrame((state, dt) => {
    const m = material.current;
    if (!m) return;

    const t = state.clock.elapsedTime;
    const step = Math.min(dt, 0.05);           // после переключения вкладки dt бывает огромным
    m.uniforms.uTime.value = t;

    mixTarget.current = Math.min(1, mixTarget.current + step * 0.75);
    m.uniforms.uMix.value += (mixTarget.current - m.uniforms.uMix.value) * 0.12;

    const wantPulse = playing && !reduced ? 0.55 + Math.sin(t * 2.6) * 0.3 : 0;
    m.uniforms.uPulse.value += (wantPulse - m.uniforms.uPulse.value) * 0.07;

    const raw = scrollRef.current;
    const p = Math.min(1, Math.max(0, raw));   // 0 — герой, 1 — стенд релизов
    const mx = state.pointer.x;
    const my = state.pointer.y;

    const o = points.current;
    if (o) {
      const wide = size.width > 980;
      o.position.x += (MathUtils.lerp(wide ? 0.95 : 0.1, 0, p) + mx * 0.12 - o.position.x) * 0.06;
      o.position.y += (MathUtils.lerp(0.28, 0.1, p) - my * 0.1 - o.position.y) * 0.06;
      o.rotation.y += (MathUtils.lerp(-0.42, 0, p) + mx * 0.3 - o.rotation.y) * 0.05;
      o.rotation.x += (MathUtils.lerp(0.14, 0, p) + my * 0.2 - o.rotation.x) * 0.05;
      o.rotation.z = reduced ? 0 : Math.sin(t * 0.12) * 0.03;
      o.scale.setScalar(MathUtils.lerp(o.scale.x, MathUtils.lerp(1, 1.16, p), 0.06));
    }

    state.camera.position.z += (MathUtils.lerp(3.35, 2.9, p) - state.camera.position.z) * 0.05;
    m.uniforms.uFade.value += ((raw < 1.75 ? 1 : 0) - m.uniforms.uFade.value) * 0.08;
    m.uniforms.uSize.value =
      Math.min(size.width, size.height) * 0.0105 * (size.width < 720 ? 0.8 : 1);
  });

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry ref={geometry}>
        <bufferAttribute attach="attributes-position" args={[empty, 3]} />
        <bufferAttribute attach="attributes-aPosA" args={[empty, 3]} />
        <bufferAttribute attach="attributes-aPosB" args={[empty, 3]} />
        <bufferAttribute attach="attributes-aColA" args={[empty, 3]} />
        <bufferAttribute attach="attributes-aColB" args={[empty, 3]} />
        <bufferAttribute attach="attributes-aSeed" args={[seeds, 1]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        vertexShader={VERT}
        fragmentShader={FRAG}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
        uniforms={{
          uMix: { value: 1 },
          uTime: { value: 0 },
          uSize: { value: 8 },
          uPulse: { value: 0 },
          uFade: { value: 1 },
          uMotion: { value: reduced ? 0 : 1 }
        }}
      />
    </points>
  );
}

function Dust({ reduced }) {
  const ref = useRef();
  const { pos, col } = dust();

  useFrame((s) => {
    if (ref.current && !reduced) ref.current.rotation.y = s.clock.elapsedTime * 0.012;
  });

  return (
    <points ref={ref} frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[pos, 3]} />
        <bufferAttribute attach="attributes-color" args={[col, 3]} />
      </bufferGeometry>
      <pointsMaterial size={0.035} vertexColors transparent opacity={0.6} sizeAttenuation depthWrite={false} />
    </points>
  );
}

/**
 * 3D-подложка сайта: облако точек, собранное из настоящих пикселей обложки.
 *
 * @param {string[]} covers   пути к обложкам (600px webp)
 * @param {number}   index    какая обложка показана
 * @param {boolean}  playing  играет ли трек — облако начинает пульсировать
 * @param {object}   scrollRef ref с позицией скролла в «экранах»
 * @param {boolean}  active   false — сцена уехала из вида, рендер останавливается
 */
export default function Scene({ covers, index, playing, scrollRef, active = true }) {
  const count = useMemo(() => particleCount(), []);
  const reduced = useMemo(
    () => typeof window !== 'undefined'
      && window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );
  const [lost, setLost] = useState(false);
  if (lost) return null;

  return (
    <div className="scene" aria-hidden="true">
      <Canvas
        dpr={[1, 1.75]}
        frameloop={active ? 'always' : 'never'}
        gl={{ antialias: false, alpha: true, powerPreference: 'high-performance' }}
        camera={{ fov: 46, position: [0, 0, 3.35] }}
        onCreated={(state) => {
          if (import.meta.env.DEV) window.__r3f = state;
          const { gl } = state;
          gl.setClearColor(0x000000, 0);
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
            setLost(true);
          });
        }}
      >
        <Dust reduced={reduced} />
        <Cloud
          covers={covers}
          index={index}
          playing={playing}
          scrollRef={scrollRef}
          count={count}
          reduced={reduced}
        />
      </Canvas>
    </div>
  );
}
