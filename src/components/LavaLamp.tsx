import { useEffect, useRef } from 'react';
import { FRAGMENT, PIXEL, VERTEX, frameAt } from '@/lib/lava/lamp';
import { roomDark, wax } from '@/lib/lava/color';
import { getWaxes, mixedAt, subscribeWaxes } from '@/lib/lava/waxes';

/** Frames a second: the mod's rate, plenty for wax. */
const FPS = 30;

function compile(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    console.warn('lava lamp shader:', gl.getShaderInfoLog(shader));
    return null;
  }
  return shader;
}

const GL_OPTIONS: WebGLContextAttributes = { antialias: false, alpha: false, preserveDrawingBuffer: false };

/** Sets up the lamp's program on `canvas`, or returns null where there is no WebGL. */
function setUp(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', GL_OPTIONS) as WebGLRenderingContext | null;
  if (!gl || gl.isContextLost()) return null;
  const vs = compile(gl, gl.VERTEX_SHADER, VERTEX);
  const fs = compile(gl, gl.FRAGMENT_SHADER, FRAGMENT);
  const program = gl.createProgram();
  if (!vs || !fs || !program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);
  const at = (name: string) => gl.getUniformLocation(program, name);
  return {
    gl,
    size: at('uSize'),
    blob: at('uBlob'),
    wave: at('uWave'),
    marble: at('uMarble'),
    mixed: at('uMixed'),
    top: at('uTop'),
    bottom: at('uBottom'),
    room: at('uRoom'),
  };
}

/** The ten shades of a hue's wax, as the shader takes them. */
const shades = (hue: number) => new Float32Array(Array.from({ length: 10 }, (_, i) => wax(hue, i)).flat());

/** The pixel-art lava lamp from the Claude Code backdrop mod, drawn live with WebGL. The two waxes come from
 *  the shared store in lib/lava/waxes, so the picker under the piece can pour new ones. */
export function LavaLamp({ fill = false }: { fill?: boolean }): JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const box = boxRef.current;
    // no WebGL: the box's own dark shade stands in
    if (!canvas || !box || !canvas.getContext('webgl', GL_OPTIONS)) return;
    const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let lamp: ReturnType<typeof setUp> = null;
    let waxes = getWaxes();

    const pour = () => {
      if (!lamp) return;
      const { gl } = lamp;
      gl.uniform3fv(lamp.top, shades(waxes.top));
      gl.uniform3fv(lamp.bottom, shades(waxes.bottom));
      // the liquid takes the top's tint
      gl.uniform3fv(lamp.room, new Float32Array(roomDark(waxes.top)));
    };

    const draw = (now: number) => {
      if (!lamp) return;
      const { gl } = lamp;
      const aspect = canvas.width / Math.max(canvas.height, 1);
      // reduced motion: a still lamp, the waxes half mixed
      const mixed = still ? 0.5 : mixedAt(waxes, now);
      const frame = frameAt(still ? 40 : now / 1000, mixed, aspect);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(lamp.size, canvas.width, canvas.height);
      gl.uniform4fv(lamp.blob, frame.blobs);
      gl.uniform4fv(lamp.wave, frame.waves);
      gl.uniform2fv(lamp.marble, frame.marble);
      gl.uniform1f(lamp.mixed, mixed);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      canvas.classList.add('is-loaded');
    };

    const resize = () => {
      const { width, height } = box.getBoundingClientRect();
      const w = Math.max(1, Math.round(width / PIXEL));
      const h = Math.max(1, Math.round(height / PIXEL));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      }
      draw(Date.now());
    };

    // runs only while the lamp is on screen; the browser pauses it in a hidden tab
    let frame = 0;
    let last = 0;
    let visible = true;
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      if (time - last < 1000 / FPS - 2) return;
      last = time;
      draw(Date.now());
    };
    const run = () => {
      if (lamp && !still && visible && frame === 0) frame = requestAnimationFrame(tick);
    };
    const halt = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };

    const start = () => {
      lamp = setUp(canvas);
      pour();
      resize();
      run();
    };
    // the browser can drop a page's WebGL (a GPU reset, too many contexts):
    // stop, and set the lamp up again when it hands the context back
    const onLost = (e: Event) => {
      e.preventDefault();
      halt();
      lamp = null;
    };
    canvas.addEventListener('webglcontextlost', onLost);
    canvas.addEventListener('webglcontextrestored', start);

    const unsubscribe = subscribeWaxes(() => {
      waxes = getWaxes();
      pour();
      draw(Date.now());
    });
    const sizes = new ResizeObserver(resize);
    sizes.observe(box);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) run();
      else halt();
    });
    seen.observe(box);
    start();

    return () => {
      halt();
      unsubscribe();
      sizes.disconnect();
      seen.disconnect();
      canvas.removeEventListener('webglcontextlost', onLost);
      canvas.removeEventListener('webglcontextrestored', start);
      // the context goes with the canvas: losing it here would break a remount on the same canvas
    };
  }, []);

  return (
    <div
      ref={boxRef}
      className={`relative overflow-hidden bg-[#14030a] ${fill ? 'h-full w-full' : 'w-full rounded-lg shadow-lg shadow-black/30 aspect-[16/10]'}`}
    >
      <canvas
        ref={canvasRef}
        role="img"
        aria-label="A pixel-art lava lamp: two colours of wax slowly rising, sinking and mixing"
        className="absolute inset-0 h-full w-full media-fade"
        style={{ imageRendering: 'pixelated' }}
      />
    </div>
  );
}
