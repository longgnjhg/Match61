/**
 * Films effects of the Vfx60 repository (github.com/longgnjhg/vfx60) from above and writes them as
 * sheets the game plays in 2D, so players download no 3D engine. Only needed to change a sheet:
 *
 *   node scripts/bake-spells.mjs ../vfx60      (needs Playwright with Chromium, and Python with Pillow)
 *
 * A sheet holds no colour. Its greys are read by `src/game/spells.ts`: black to middle grey is the
 * candy's colour from dark to full, and middle grey to white is that colour turning white.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync, mkdirSync, statSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const source = process.argv[2];
if (!source) throw new Error('Pass the folder of the Vfx60 repository');
const { chromium } = createRequire(import.meta.url)('playwright');
const out = join(fileURLToPath(import.meta.url), '../../public/assets/exported-images/spells');

const COLS = 6;
/** `frames` moments from `from` to `to` seconds. A higher `lead` spends more of them on the start. */
const moments = (frames, from, to, lead) =>
  Array.from({ length: frames }, (_, i) => from + (to - from) * (i / (frames - 1)) ** lead);

// Thin smoke, so the candies under it stay readable, and larger sparks, as a blast is small on a phone
const soft = { smoke: { opacity: 0.5 }, spark: { size: 1.7, bright: 1.3 } };
// `half` is how far the picture reaches from its middle, in the effect's own units
const SHEETS = {
  burst: { effect: 'smoke-crown', half: 7.6, px: 256, times: moments(24, 0.47, 1.75, 1.2), elements: soft },
  quake: { effect: 'void-collapse', half: 9.2, px: 256, times: moments(24, 1.13, 2.45, 1.2), elements: soft },
  nova: { effect: 'nova-rings', half: 8, px: 256, times: moments(24, 0.72, 2.1, 1.2), elements: soft },
  petal: { effect: 'lotus-break', half: 7, px: 192, times: moments(18, 0.35, 1.6, 1.2), elements: { ...soft, smoke: { opacity: 0.1 } } },
  gather: { effect: 'nova-rings', half: 6, px: 192, times: moments(18, 0.05, 0.62, 1), elements: { spark: { size: 1.5 } } },
};

/** Runs in the page. Red carries the tint; green and blue say how white it has turned. */
function film({ effect, half, px, times, elements, cols }) {
  const T = window.THREE;
  const renderer = new T.WebGLRenderer({ alpha: true, preserveDrawingBuffer: true });
  renderer.setSize(px, px);
  const target = new T.WebGLRenderTarget(px, px, { type: T.HalfFloatType, samples: 4 });
  const camera = new T.OrthographicCamera(-half, half, half, -half, 0.1, 100);
  camera.position.set(0, 40, 0);
  camera.up.set(0, 0, -1);
  camera.lookAt(0, 0, 0);
  const finish = new T.ShaderMaterial({
    uniforms: { picture: { value: target.texture } },
    depthTest: false, depthWrite: false, blending: T.NoBlending,
    vertexShader: 'varying vec2 at; void main() { at = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D picture; varying vec2 at;
      vec4 look(vec2 p) { return max(texture2D(picture, p), 0.0); }
      void main() {
        vec4 c = look(at);
        vec3 glow = vec3(0.0); float sum = 0.0;
        for (int i = 0; i < 24; i++) {
          float a = float(i) * 2.399963, r = sqrt(float(i) + 0.5) * 0.0085, w = exp(-float(i) * 0.09);
          glow += min(look(at + vec2(cos(a), sin(a)) * r).rgb, vec3(4.0)) * w; sum += w;
        }
        vec3 x = c.rgb + max(glow / sum - 0.35, 0.0) * 0.2;
        x = pow(1.0 - exp(-x * 0.85), vec3(1.0 / 2.2));
        // The game draws the wide faint halo itself: compressed, it would show steps
        float alpha = clamp(max(c.a, x.r * smoothstep(0.2, 0.55, x.r)), 0.0, 1.0);
        float value = alpha > 0.004 ? min(x.r / alpha, 1.0) : 0.0;
        // Soot has no place in a candy blast, so the darkest smoke is still most of the candy's colour
        // Only what truly shines turns white. Pale smoke and faint light keep the candy's colour.
        float white = x.r > 0.004 ? 0.92 * smoothstep(0.2, 1.0, x.g / x.r) * smoothstep(0.5, 1.0, x.r) : 0.0;
        gl_FragColor = vec4(vec3(mix(max(value, 0.8), 1.0, white) * (0.5 + 0.5 * white)), 1.0) * alpha;
      }`,
  });
  const screen = new T.Scene();
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), finish));
  const scene = new T.Scene();
  const fx = window.GeometryVfx.create(T, effect, {
    palette: { dark: '#8a0000', mid: '#ff1c1c', hot: '#ff9a9a', edge: '#fff0f0', accent: '#ff2020' },
    tune: { elements },
  });
  scene.add(fx.object);

  const canvas = (width, height) => Object.assign(document.createElement('canvas'), { width, height });
  const sheet = canvas(px * cols, px * Math.ceil(times.length / cols));
  const frame = canvas(px, px).getContext('2d');
  const edge = frame.createRadialGradient(px / 2, px / 2, px * 0.4, px / 2, px / 2, px * 0.498);
  edge.addColorStop(0, '#fff');
  edge.addColorStop(1, 'transparent');
  times.forEach((time, i) => {
    fx.seek(time);
    renderer.setRenderTarget(target);
    renderer.setClearColor(0, 0);
    renderer.clear();
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.clear();
    renderer.render(screen, new T.Camera());
    frame.globalCompositeOperation = 'copy';
    frame.drawImage(renderer.domElement, 0, 0);
    frame.globalCompositeOperation = 'destination-in';
    frame.fillStyle = edge;
    frame.fillRect(0, 0, px, px);
    sheet.getContext('2d').drawImage(frame.canvas, (i % cols) * px, Math.floor(i / cols) * px);
  });
  return sheet.toDataURL('image/png');
}

// Browsers keep transparency lossless, which makes these files three times as large
const SQUEEZE = `import io, sys
from PIL import Image
Image.open(io.BytesIO(sys.stdin.buffer.read())).save(sys.argv[1], 'WEBP', quality=60, alpha_quality=45, method=6)`;

mkdirSync(out, { recursive: true });
const browser = await chromium.launch({
  args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'],
});
await Promise.all(Object.entries(SHEETS).map(async ([name, sheet]) => {
  const page = await browser.newPage();
  page.on('pageerror', (error) => { throw error; });
  for (const file of ['three.min.js', 'geometry-vfx.js']) await page.addScriptTag({ content: readFileSync(join(source, file), 'utf8') });
  const url = await page.evaluate(film, { ...sheet, cols: COLS });
  const file = join(out, `${name}.webp`);
  execFileSync('python3', ['-I', '-c', SQUEEZE, file], { input: Buffer.from(url.split(',')[1], 'base64') });
  console.log(`${name}.webp  ${Math.round(statSync(file).size / 1024)} KB`);
}));
await browser.close();
