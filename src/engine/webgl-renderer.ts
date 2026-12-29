import { GLYPHS, PALETTE } from './glyphs';
import {
  drawGlyphSheet,
  GLYPH_BYTES,
  type Grid,
  OUTLINED,
  outlineWidth,
  PARTS_OF_CELL,
  type Renderer,
} from './renderer';

const VERTEX_SHADER = `#version 300 es
layout(location = 0) in uvec2 place;
layout(location = 1) in uvec4 look; // glyph, color, alpha, color on a block + 1 or OUTLINED
uniform vec2 canvasSize, cellSize;
uniform vec3 palette[4];
out vec2 inside;
flat out int glyph;
flat out vec4 color;
flat out vec4 onBlock;
flat out vec2 size;
flat out int isOutlined;

void main() {
  vec2 corner = vec2(gl_VertexID & 1, gl_VertexID >> 1);
  vec2 cell = vec2(place) / ${PARTS_OF_CELL}.;
  vec2 from = floor(cell * cellSize + .5);
  vec2 to = floor((cell + 1.) * cellSize + .5);
  vec2 at = mix(from, to, corner);
  inside = at - from;
  size = to - from;
  isOutlined = int(look.w == ${OUTLINED}u);
  glyph = int(look.x);
  color = vec4(palette[look.y], float(look.z) / 255.);
  onBlock = look.w > 0u && look.w < ${OUTLINED}u ? vec4(palette[look.w - 1u], 1) : vec4(0);
  gl_Position = vec4(at / canvasSize * vec2(2, -2) + vec2(-1, 1), 0, 1);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
uniform sampler2D sheet;
uniform int sheetStep;
uniform float outline;
in vec2 inside;
flat in int glyph;
flat in vec4 color;
flat in vec4 onBlock;
flat in vec2 size;
flat in int isOutlined;
out vec4 result;

void main() {
  float coverage = texelFetch(sheet, ivec2(inside) + ivec2(glyph * sheetStep, 0), 0).a;
  vec2 toEdge = min(inside, size - inside);
  if (isOutlined == 1 && min(toEdge.x, toEdge.y) < outline) coverage = 1.;
  vec4 fill = vec4(color.rgb, 1) * color.a;
  result = onBlock.a > 0. ? mix(fill, onBlock, coverage) : fill * coverage;
}`;

interface Sheet {
  texture: WebGLTexture;
  step: number;
}

function createProgram(gl: WebGL2RenderingContext): WebGLProgram {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'The shaders do not link');
  }
  return program;
}

function isSoftware(gl: WebGL2RenderingContext): boolean {
  const info = gl.getExtension('WEBGL_debug_renderer_info');
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER));
  return /swiftshader|llvmpipe|software/i.test(name);
}

/** Browsers allow only a few WebGL contexts, so all pictures share this one and get copies of what it draws. */
class WebGLRenderer implements Renderer<Sheet> {
  generation = 0;
  private uniforms!: Record<
    'canvasSize' | 'cellSize' | 'sheetStep' | 'outline',
    WebGLUniformLocation | null
  >;

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.setUp();
    gl.canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
    gl.canvas.addEventListener('webglcontextrestored', () => {
      this.setUp();
      this.generation++;
    });
  }

  private setUp(): void {
    const { gl } = this;
    const program = createProgram(gl);
    const uniform = (name: string) => gl.getUniformLocation(program, name);
    this.uniforms = {
      canvasSize: uniform('canvasSize'),
      cellSize: uniform('cellSize'),
      sheetStep: uniform('sheetStep'),
      outline: uniform('outline'),
    };
    gl.useProgram(program);
    gl.uniform3fv(
      uniform('palette'),
      PALETTE.flatMap((color) => [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255)),
    );
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.vertexAttribIPointer(0, 2, gl.UNSIGNED_SHORT, GLYPH_BYTES, 0);
    gl.vertexAttribIPointer(1, 4, gl.UNSIGNED_BYTE, GLYPH_BYTES, 4);
    for (const attribute of [0, 1]) {
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribDivisor(attribute, 1);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  createSheet(grid: Grid, previous?: Sheet): Sheet {
    const { gl } = this;
    const image = drawGlyphSheet(grid, ['#fff']);
    const texture = gl.createTexture();
    if (previous) gl.deleteTexture(previous.texture);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
    return { texture, step: image.width / GLYPHS.length };
  }

  draw(
    target: CanvasRenderingContext2D,
    grid: Grid,
    sheet: Sheet,
    glyphs: Uint8Array,
    count: number,
  ): void {
    const { gl, uniforms } = this;
    const { canvas } = gl;
    const { width, height } = grid;
    if (gl.isContextLost()) return;
    if (canvas.width < width) canvas.width = width;
    if (canvas.height < height) canvas.height = height;
    gl.viewport(0, canvas.height - height, width, height);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(uniforms.canvasSize, width, height);
    gl.uniform2f(uniforms.cellSize, grid.cellWidth, grid.cellHeight);
    gl.uniform1i(uniforms.sheetStep, sheet.step);
    gl.uniform1f(uniforms.outline, outlineWidth(grid));
    gl.bindTexture(gl.TEXTURE_2D, sheet.texture);
    gl.bufferData(gl.ARRAY_BUFFER, glyphs, gl.DYNAMIC_DRAW, 0, count * GLYPH_BYTES);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, count);
    target.clearRect(0, 0, width, height);
    target.drawImage(canvas, 0, 0, width, height, 0, 0, width, height);
  }
}

/** Null without a real graphics card: then plain canvas drawing is faster. */
export function createWebGLRenderer(): Renderer<Sheet> | null {
  const gl = document.createElement('canvas').getContext('webgl2', {
    antialias: false,
    depth: false,
    powerPreference: 'low-power',
    failIfMajorPerformanceCaveat: true,
  });
  if (!gl || isSoftware(gl)) return null;
  try {
    return new WebGLRenderer(gl);
  } catch (error) {
    console.warn('Drawing without WebGL.', error);
    return null;
  }
}
