// Pictures made of small letters, drawn by the graphics card, or with a plain canvas where the browser has WebGL turned off.
export const INK = 0, GREEN = 1, AMBER = 2, PALE = 3;
const COLORS = ['#0b0d0f', '#4ade80', '#fbbf24', '#f2f3f5'];
const TEXT = '~/.npm/_cacache/~/.cargo/registry/~/.cache/pip/node_modules/target/debug/~/Downloads/~/.gradle/caches/';
// Every letter that can be written: those of the wall, and those of the labels on it.
const SIGNS = [...new Set(TEXT + ' …-.0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')].join(''), INDEX = Uint8Array.from(TEXT, (sign) => SIGNS.indexOf(sign));

/** The same "random" number between 0 and 1 for the same two numbers. */
export function hash(a: number, b: number): number {
  let h = Math.imul(a + 7, 374761393) + Math.imul(b + 3, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** The letter at a place, or another one for every `beat`. */
const sign = (x: number, y: number, beat?: number) => INDEX[beat === undefined ? (x + y * 37) % TEXT.length : Math.floor(hash(x + beat, y * 5) * TEXT.length)];

export abstract class Letters {
  /** Size of one cell in pixels of the page. */
  cell = 1;
  /** Size of the letters, in cells. */
  size = 1.18;
  /** Size of one cell in pixels of the canvas. */
  protected w = 1;
  protected h = 1;

  constructor(readonly canvas: HTMLCanvasElement, public cols: number, readonly ratio: number) {}

  /** Fits the letters to the size the canvas has on the page, or to that of another element. */
  fit(box: Element = this.canvas): void {
    const scale = Math.min(2, devicePixelRatio || 1), { clientWidth: width, clientHeight: height } = box;
    if (!width) return;
    this.canvas.width = Math.round(width * scale);
    this.canvas.height = Math.round(height * scale);
    this.cell = width / this.cols;
    this.w = this.canvas.width / this.cols;
    this.h = this.w * this.ratio;
    this.prepare();
  }

  /** Every letter once, side by side, one row for each colour. */
  protected sheet(colors: string[]): HTMLCanvasElement {
    const sheet = document.createElement('canvas'), w = Math.ceil(this.w) + 1, h = Math.ceil(this.h) + 1;
    sheet.width = w * SIGNS.length;
    sheet.height = h * colors.length;
    const c = sheet.getContext('2d')!;
    c.font = `600 ${this.w * this.size}px "JetBrains Mono", monospace`;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    colors.forEach((color, y) => {
      c.fillStyle = color;
      for (let x = 0; x < SIGNS.length; x++) c.fillText(SIGNS[x], x * w + this.w / 2, y * h + this.h / 2);
    });
    return sheet;
  }

  protected abstract prepare(): void;
  /** Starts a new picture. */
  abstract clear(): void;
  /** One letter: `beat` changes which one it is. A solid one is a filled block with the letter in ink. */
  put(x: number, y: number, color: number, alpha: number, solid: boolean, beat?: number): void { this.stamp(x, y, color, alpha, solid, sign(x, y, beat)); }
  /** The same with a letter of your choice. */
  write(x: number, y: number, color: number, alpha: number, solid: boolean, letter: string): void { this.stamp(x, y, color, alpha, solid, SIGNS.indexOf(letter)); }
  protected abstract stamp(x: number, y: number, color: number, alpha: number, solid: boolean, letter: number): void;
  /** Shows the picture. */
  abstract done(): void;
}

class Plain extends Letters {
  private c = this.canvas.getContext('2d')!;
  private all!: HTMLCanvasElement;

  protected prepare(): void { this.all = this.sheet(COLORS); }
  clear(): void { this.c.clearRect(0, 0, this.canvas.width, this.canvas.height); }
  protected stamp(x: number, y: number, color: number, alpha: number, solid: boolean, letter: number): void {
    const c = this.c, left = Math.round(x * this.w), top = Math.round(y * this.h);
    c.globalAlpha = alpha;
    if (solid) {
      c.fillStyle = COLORS[color];
      c.fillRect(left, top, Math.round((x + 1) * this.w) - left, Math.round((y + 1) * this.h) - top);
      c.globalAlpha = 1;
      color = INK;
    }
    const w = this.all.width / SIGNS.length, h = this.all.height / COLORS.length;
    c.drawImage(this.all, letter * w, color * h, w, h, left, top, w, h);
  }
  done(): void {}
}

const VERTEX = `#version 300 es
layout(location=0) in uvec2 place;
layout(location=1) in uvec4 look; // letter, colour, alpha, solid
uniform vec2 size, cell;
uniform vec3 colors[4];
out vec2 inside;
flat out int letter;
flat out vec4 color;
flat out float solid;
void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1), from = floor(vec2(place) * cell + .5), to = floor((vec2(place) + 1.) * cell + .5);
  vec2 at = mix(from, to, corner);
  inside = at - from;
  letter = int(look.x);
  color = vec4(colors[look.y], float(look.z) / 255.);
  solid = float(look.w);
  gl_Position = vec4(at / size * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D sheet;
uniform int wide;
uniform vec3 colors[4];
in vec2 inside;
flat in int letter;
flat in vec4 color;
flat in float solid;
out vec4 result;
void main() {
  float ink = texelFetch(sheet, ivec2(inside) + ivec2(letter * wide, 0), 0).a;
  vec4 block = vec4(color.rgb, 1) * color.a;
  result = solid > .5 ? mix(block, vec4(colors[0], 1), ink) : block * ink;
}`;
const BYTES = 8;

class Fast extends Letters {
  private data = new Uint8Array(BYTES * 4096);
  private count = 0;
  private program!: WebGLProgram;
  private lost = false;

  constructor(canvas: HTMLCanvasElement, cols: number, ratio: number, private gl: WebGL2RenderingContext) {
    super(canvas, cols, ratio);
    this.build();
    // The system can take the graphics card away, for example after sleep.
    canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.lost = true; });
    canvas.addEventListener('webglcontextrestored', () => { this.lost = false; this.build(); this.fit(); });
  }

  private build(): void {
    const gl = this.gl, program = this.program = gl.createProgram();
    for (const [kind, code] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
      const shader = gl.createShader(kind)!;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(program) ?? 'WebGL');
    gl.useProgram(program);
    gl.uniform3fv(gl.getUniformLocation(program, 'colors'), COLORS.flatMap((c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16) / 255)));
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.vertexAttribIPointer(0, 2, gl.UNSIGNED_SHORT, BYTES, 0);
    gl.vertexAttribIPointer(1, 4, gl.UNSIGNED_BYTE, BYTES, 4);
    for (const i of [0, 1]) { gl.enableVertexAttribArray(i); gl.vertexAttribDivisor(i, 1); }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const side of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, side, gl.NEAREST);
  }

  protected prepare(): void {
    const gl = this.gl, sheet = this.sheet(['#fff']), at = (name: string) => gl.getUniformLocation(this.program, name);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.uniform2f(at('size'), this.canvas.width, this.canvas.height);
    gl.uniform2f(at('cell'), this.w, this.h);
    gl.uniform1i(at('wide'), sheet.width / SIGNS.length);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
  }

  clear(): void { this.count = 0; }
  protected stamp(x: number, y: number, color: number, alpha: number, solid: boolean, letter: number): void {
    const at = this.count++ * BYTES;
    if (at === this.data.length) { const more = new Uint8Array(at * 2); more.set(this.data); this.data = more; }
    const d = this.data;
    d[at] = x; d[at + 1] = x >> 8; d[at + 2] = y; d[at + 3] = y >> 8;
    d[at + 4] = letter; d[at + 5] = color; d[at + 6] = alpha * 255; d[at + 7] = solid ? 1 : 0;
  }
  done(): void {
    if (this.lost) return;
    const gl = this.gl;
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.bufferData(gl.ARRAY_BUFFER, this.data, gl.DYNAMIC_DRAW, 0, this.count * BYTES);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.count);
  }
}

// Without a real graphics card the plain drawing is the faster one.
const WISH: WebGLContextAttributes = { antialias: false, depth: false, powerPreference: 'low-power', failIfMajorPerformanceCaveat: true };
// Tried once on a spare canvas: one that has had WebGL can't go back to plain drawing.
const able = (() => {
  const spare = document.createElement('canvas'), gl = spare.getContext('webgl2', WISH);
  if (!gl) return false;
  const card = String(gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER));
  if (/swiftshader|llvmpipe|software/i.test(card)) return false;
  try { new Fast(spare, 1, 1, gl); return true; }
  catch { return false; }
  finally { gl.getExtension('WEBGL_lose_context')?.loseContext(); }
})();

export function letters(canvas: HTMLCanvasElement, cols: number, ratio: number): Letters {
  const gl = able && canvas.getContext('webgl2', WISH);
  return gl ? new Fast(canvas, cols, ratio, gl) : new Plain(canvas, cols, ratio);
}
