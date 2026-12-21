/** The maths behind the opening film. Shares run from 0 to 1. */
export const clamp = (x: number, a = 0, b = 1) => Math.min(Math.max(x, a), b);

/** Where the film rests, one per title. The reader reaches them at even distances of scrolling. */
export const RESTS = [0, 0.37, 0.665, 1];

/** Turns scrolled share into film share: slow around each rest, fast in between. Never stops or runs backwards. */
export function pace(scrolled: number): number {
  const x = clamp(scrolled) * (RESTS.length - 1);
  const i = Math.min(Math.floor(x), RESTS.length - 2);
  const u = x - i;
  const eased = u * u * u * (u * (6 * u - 15) + 10);
  return RESTS[i] + (RESTS[i + 1] - RESTS[i]) * (0.12 * u + 0.88 * eased);
}

export type Motion = { at: number; speed: number };

/** Moves the camera towards the reader's place as if it had weight: it picks up speed, then settles without overshooting. */
export function glide({ at, speed }: Motion, goal: number, seconds: number): Motion {
  const stiffness = 5.5; // higher follows the scroll more tightly
  const gap = at - goal, push = (speed + stiffness * gap) * seconds, fade = Math.exp(-stiffness * seconds);
  return { at: goal + (gap + push) * fade, speed: (speed - stiffness * push) * fade };
}

const VERTEX = `#version 300 es
out vec2 at;
void main() { at = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.; gl_Position = vec4(at.x * 2. - 1., 1. - at.y * 2., 0, 1); }`;

/*
 * Each video frame stacks the picture over a half-size mask of what floats near the reader.
 * Slow currents push every pixel a little and near molecules most, so nothing is ever quite
 * still. The mask is blurred first, so a molecule moves as one body and its surroundings stretch.
 */
const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D film; uniform float time, stir, aspect; uniform bool mask;
in vec2 at; out vec4 color;
vec3 picture(vec2 p) { return textureLod(film, vec2(p.x, min(p.y, .9985) * 2. / 3.), 0.).rgb; }
float near(vec2 p, float blur) { return 1. - textureLod(film, vec2(clamp(p.x, .002, .998) * .5, (2. + clamp(p.y, .003 + blur * .012, .997)) / 3.), blur).r; }
void main() {
  vec2 p = .5 + (at - .5) * .98, q = p * vec2(aspect, 1.) * 4.;
  vec2 current = vec2(
    sin(q.y * 1.3 + time * .8) + .6 * sin(q.x * 1.7 - time * .55 + 2.),
    cos(q.x * 1.1 - time * .65) + .6 * cos(q.y * 1.9 + time * .9 + 1.));
  float body = smoothstep(.02, .3, near(p, 5.));
  p += current * (.0012 + .0052 * body) * (1. + stir) / vec2(aspect, 1.);
  color = vec4(mask ? vec3(1. - near(p, 0.)) : picture(p), 1);
}`;

/** Draws one half of the film (the picture or its mask) into a canvas. Null where WebGL 2 is missing. */
export function painter(canvas: HTMLCanvasElement, mask: boolean) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const uniform = (name: string) => gl.getUniformLocation(program, name);
  const [time, stir, aspect] = [uniform("time"), uniform("stir"), uniform("aspect")];
  gl.uniform1i(uniform("mask"), +mask);
  return {
    load(video: HTMLVideoElement) {
      const w = video.videoWidth, h = Math.round((video.videoHeight * 2) / 3), k = mask ? 0.5 : 1;
      if (canvas.width !== w * k) {
        canvas.width = w * k;
        canvas.height = h * k;
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform1f(aspect, w / h);
      }
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
      gl.generateMipmap(gl.TEXTURE_2D);
      // The picture itself reads the sharp level only; blurred levels would leak the mask into it.
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    },
    paint(seconds: number, wake: number) {
      gl.uniform1f(time, seconds);
      gl.uniform1f(stir, wake);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
}
