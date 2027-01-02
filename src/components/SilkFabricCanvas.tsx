import { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  computeCoverUvScale,
  dampingAlpha,
  mapScrollVelocityToWind,
  resolveMotionIntensity,
} from '../utils/silkMotion';

export interface PointerNorm {
  x: number; // -1..1
  y: number; // -1..1
  u: number; // 0..1
  v: number; // 0..1
  active: boolean;
}

interface SilkFabricCanvasProps {
  imageUrl: string;
  pointerRef: React.MutableRefObject<PointerNorm>;
  isActive?: boolean;
  className?: string;
}

const VERTEX_SHADER = `
  uniform float uTime;
  uniform float uScrollWind;
  uniform float uIntensity;
  uniform vec2 uPointer;
  uniform float uPointerInfluence;
  uniform vec2 uUvScale;

  varying vec2 vCoverUv;
  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vNormalApprox;

  float silkWave(vec2 uv, float t, float wind, vec2 ptr, float ptrAmt) {
    // Anchor slightly on the left drape edge; let the right pallu flow more freely
    float pallu = 0.28 + 0.72 * pow(uv.x, 0.75) * (0.62 + 0.38 * (1.0 - uv.y));
    float windBoost = 1.0 + wind * 0.72;

    float w1 = sin(uv.x * 6.0 - t * 1.15 + uv.y * 2.6) * 0.030;
    float w2 = sin(uv.x * 13.8 + uv.y * 4.4 - t * 1.55) * 0.011;
    float w3 = cos(uv.y * 8.6 - t * 2.0 + uv.x * 4.8) * 0.007;

    // Gentle cursor-following silk crease ripple
    float d = distance(uv, ptr);
    float ripple = sin(d * 19.0 - t * 4.2) * exp(-d * 5.2) * 0.032 * ptrAmt;

    return ((w1 + w2 + w3) * pallu * windBoost + ripple) * uIntensity;
  }

  void main() {
    vUv = uv;
    // Map UV identically to CSS object-fit: cover
    vCoverUv = (uv - 0.5) * uUvScale + 0.5;

    float eps = 0.012;
    float z = silkWave(uv, uTime, uScrollWind, uPointer, uPointerInfluence);
    float zx = silkWave(uv + vec2(eps, 0.0), uTime, uScrollWind, uPointer, uPointerInfluence);
    float zy = silkWave(uv + vec2(0.0, eps), uTime, uScrollWind, uPointer, uPointerInfluence);

    // Subtle lateral cloth sway simulating a gentle breeze through the saree
    vec3 pos = position;
    float sway = sin(uTime * 0.85 + uv.y * 3.1) * 0.006 * uIntensity * (1.0 + uScrollWind * 0.5);
    pos.x += sway * uv.x;
    pos.y += cos(uTime * 0.7 + uv.x * 2.4) * 0.004 * uIntensity * uv.x;
    pos.z += z;

    vElevation = z;
    // Approximate perturbed surface normal for physically convincing silk sheen
    vNormalApprox = normalize(vec3((z - zx) / eps * 0.55, (z - zy) / eps * 0.55, 1.0));

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uOpacity;
  uniform float uScrollWind;
  uniform vec2 uPointer;
  uniform float uPointerInfluence;

  varying vec2 vCoverUv;
  varying vec2 vUv;
  varying float vElevation;
  varying vec3 vNormalApprox;

  void main() {
    // Clamp slightly inside border to avoid edge repeat artifacts during wave sway
    vec2 uvOffset = (vNormalApprox.xy) * 0.009 * uIntensity;
    vec2 sampleUv = clamp(vCoverUv + uvOffset, 0.002, 0.998);
    vec4 tex = texture2D(uMap, sampleUv);

    vec3 n = normalize(vNormalApprox);
    // Warm directional silk key light drifting softly with the breeze
    vec3 keyLight = normalize(vec3(
      0.38 + sin(uTime * 0.45) * 0.18 + (uPointer.x - 0.5) * 0.4 * uPointerInfluence,
      0.52 + cos(uTime * 0.35) * 0.12 + (uPointer.y - 0.5) * 0.35 * uPointerInfluence,
      0.85
    ));
    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 halfVec = normalize(keyLight + viewDir);

    // Lustrous anisotropic-feeling silk specular highlight on wave crests
    float diff = dot(n, keyLight) * 0.5 + 0.5;
    float shade = mix(0.955, 1.055, diff);
    float spec = pow(max(dot(n, halfVec), 0.0), 22.0) * 0.13 * uIntensity;

    // Very delicate warm zari glint sweeping diagonally across silk folds
    float diag = vUv.x * 0.8 + vUv.y * 0.45;
    float glintPos = fract(uTime * 0.11) * 2.2 - 0.6;
    float glint = exp(-pow((diag - glintPos) * 7.5, 2.0)) * (0.045 + uScrollWind * 0.035) * uIntensity;

    vec3 warmHighlight = vec3(1.0, 0.94, 0.82);
    vec3 color = tex.rgb * mix(1.0, shade, uIntensity);
    color += warmHighlight * (spec + glint);

    // Subtle elevation fold tinting for organic depth
    color += vec3(0.98, 0.92, 0.80) * clamp(vElevation * 1.4, -0.025, 0.04);

    gl_FragColor = vec4(clamp(color, 0.0, 1.0), uOpacity);
  }
`;

function detectSoftwareGl(): boolean {
  if (typeof document === 'undefined') return true;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function SilkFabricCanvas({
  imageUrl,
  pointerRef,
  isActive = true,
  className = '',
}: SilkFabricCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const textureRef = useRef<THREE.Texture | null>(null);
  const materialRef = useRef<THREE.ShaderMaterial | null>(null);
  const imageAspectRef = useRef<number>(4 / 3);
  const scrollWindRef = useRef<number>(0);
  const isActiveRef = useRef<boolean>(isActive);
  isActiveRef.current = isActive;

  const [textureReady, setTextureReady] = useState(false);
  const [webglFailed, setWebglFailed] = useState(false);

  // Listen for scroll-triggered wind surge emitted by the GSAP scroll hook
  useEffect(() => {
    if (typeof window === 'undefined') return;
    let lastY = window.scrollY;
    let lastTs = performance.now();

    const onScroll = () => {
      const now = performance.now();
      const dt = Math.max(16, now - lastTs);
      const dy = Math.abs(window.scrollY - lastY);
      lastY = window.scrollY;
      lastTs = now;
      const velocity = (dy / dt) * 1000;
      const wind = mapScrollVelocityToWind(velocity);
      scrollWindRef.current = Math.max(scrollWindRef.current, wind);
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Initialize Three.js renderer, scene & loop once
  useEffect(() => {
    const container = containerRef.current;
    if (!container || typeof window === 'undefined') return;

    const reducedMq = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMq.matches) {
      setWebglFailed(true);
      return;
    }

    const isSoftwareGl = detectSoftwareGl();
    const isMobile = window.innerWidth < 768;
    const intensity = resolveMotionIntensity(false, isMobile);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: true,
        powerPreference: 'high-performance',
        premultipliedAlpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setClearColor(0x000000, 0);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-0.5, 0.5, 0.5, -0.5, 0.1, 10);
    camera.position.z = 2;

    const segX = isSoftwareGl ? 32 : isMobile ? 36 : 56;
    const segY = isSoftwareGl ? 24 : isMobile ? 26 : 40;
    const geometry = new THREE.PlaneGeometry(1.04, 1.04, segX, segY);

    const uniforms = {
      uMap: { value: null as THREE.Texture | null },
      uTime: { value: 0 },
      uScrollWind: { value: 0 },
      uIntensity: { value: intensity },
      uOpacity: { value: 0 },
      uPointer: { value: new THREE.Vector2(0.5, 0.5) },
      uPointerInfluence: { value: 0 },
      uUvScale: { value: new THREE.Vector2(1, 1) },
    };

    const material = new THREE.ShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
    });
    materialRef.current = material;

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    const updateSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      renderer.setSize(w, h, false);
      const uvScale = computeCoverUvScale(w / h, imageAspectRef.current);
      uniforms.uUvScale.value.set(uvScale.scaleX, uvScale.scaleY);
    };
    updateSize();

    const ro = new ResizeObserver(updateSize);
    ro.observe(container);

    let frameId = 0;
    let disposed = false;
    let lastTime = performance.now();
    let elapsed = 0;
    let smoothWind = 0;
    let smoothPtrX = 0.5;
    let smoothPtrY = 0.5;
    let smoothPtrAmt = 0;
    let smoothOpacity = 0;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    }

    const tick = () => {
      if (disposed) return;
      if (document.hidden) {
        frameId = window.setTimeout(tick, 250);
        return;
      }

      const now = performance.now();
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      elapsed += dt;
      // Decay scroll wind smoothly back to ambient calm
      scrollWindRef.current = Math.max(0, scrollWindRef.current - dt * 1.45);
      smoothWind += (scrollWindRef.current - smoothWind) * dampingAlpha(6.5, dt);

      const p = pointerRef.current;
      smoothPtrX += (p.u - smoothPtrX) * dampingAlpha(7.5, dt);
      smoothPtrY += (1 - p.v - smoothPtrY) * dampingAlpha(7.5, dt);
      const targetPtrAmt = p.active ? 1 : 0;
      smoothPtrAmt += (targetPtrAmt - smoothPtrAmt) * dampingAlpha(5.0, dt);

      const hasTex = Boolean(uniforms.uMap.value);
      const targetOpacity = hasTex && isActiveRef.current ? 1 : 0;
      smoothOpacity += (targetOpacity - smoothOpacity) * dampingAlpha(6.0, dt);

      // Update UV scale in case image aspect changed
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);
      const cov = computeCoverUvScale(w / h, imageAspectRef.current);
      uniforms.uUvScale.value.set(cov.scaleX, cov.scaleY);

      uniforms.uTime.value = elapsed;
      uniforms.uScrollWind.value = smoothWind;
      uniforms.uPointer.value.set(smoothPtrX, smoothPtrY);
      uniforms.uPointerInfluence.value = smoothPtrAmt;
      uniforms.uOpacity.value = smoothOpacity;

      if (smoothOpacity > 0.01) {
        renderer.render(scene, camera);
      }

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    };

    const onReducedChange = (e: MediaQueryListEvent) => {
      if (e.matches) {
        disposed = true;
        window.cancelAnimationFrame(frameId);
        window.clearTimeout(frameId);
        setWebglFailed(true);
      }
    };
    reducedMq.addEventListener('change', onReducedChange);

    if (isSoftwareGl) frameId = window.setTimeout(tick, 30);
    else frameId = window.requestAnimationFrame(tick);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      ro.disconnect();
      reducedMq.removeEventListener('change', onReducedChange);
      if (textureRef.current) {
        textureRef.current.dispose();
        textureRef.current = null;
      }
      geometry.dispose();
      material.dispose();
      materialRef.current = null;
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [pointerRef]);

  // Swap texture smoothly whenever imageUrl changes
  useEffect(() => {
    if (webglFailed || !imageUrl) return;
    let cancelled = false;
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');

    loader.load(
      imageUrl,
      (tex) => {
        if (cancelled || !materialRef.current) {
          tex.dispose();
          return;
        }
        // Keep raw sRGB bytes intact so photographic colors match the original <img> 1:1
        tex.colorSpace = THREE.NoColorSpace;
        tex.minFilter = THREE.LinearFilter;
        tex.magFilter = THREE.LinearFilter;
        tex.wrapS = THREE.ClampToEdgeWrapping;
        tex.wrapT = THREE.ClampToEdgeWrapping;
        tex.needsUpdate = true;

        const img = tex.image as HTMLImageElement | undefined;
        if (img && img.naturalWidth > 0 && img.naturalHeight > 0) {
          imageAspectRef.current = img.naturalWidth / img.naturalHeight;
        }

        if (textureRef.current) {
          textureRef.current.dispose();
        }
        textureRef.current = tex;
        materialRef.current.uniforms.uMap.value = tex;
        setTextureReady(true);
      },
      undefined,
      () => {
        if (!cancelled && materialRef.current) {
          materialRef.current.uniforms.uMap.value = null;
          setTextureReady(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [imageUrl, webglFailed]);

  if (webglFailed) return null;

  return (
    <div
      ref={containerRef}
      data-testid="silk-fabric-canvas"
      data-ready={textureReady ? 'true' : 'false'}
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-500 ${
        textureReady && isActive ? 'opacity-100' : 'opacity-0'
      } ${className}`}
    />
  );
}
