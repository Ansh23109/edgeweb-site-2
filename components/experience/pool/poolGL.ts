// Minimal, dependency-free WebGL plumbing for the underwater footer band.
// Deliberately raw WebGL (no three.js) per the brief: this effect is a single
// fullscreen-quad fragment shader, not a 3D scene, so a scene graph library
// would be pure overhead here.

export const VERTEX_SHADER_SRC = `
attribute vec2 aPosition;
varying vec2 vUv;
void main() {
  vUv = aPosition * 0.5 + 0.5;
  gl_Position = vec4(aPosition, 0.0, 1.0);
}
`;

export const FRAGMENT_SHADER_SRC = `
precision highp float;
varying vec2 vUv;

uniform float uTime;
uniform vec2 uResolution;
uniform vec4 uRipples[16];
uniform sampler2D uTextTex;
uniform vec4 uInputRect; // x, y, w, h in pixels (bottom-left origin); w<=0 = inactive
uniform sampler2D uInputTex;
uniform float uInputActive;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
}

void main() {
  vec2 pixelPos = vUv * uResolution;

  vec2 wobble = vec2(
    sin(pixelPos.y * 0.045 + uTime * 1.3),
    cos(pixelPos.x * 0.045 + uTime * 1.05)
  ) * 3.2;

  vec2 rippleOffset = vec2(0.0);
  float rippleGlow = 0.0;
  for (int i = 0; i < 16; i++) {
    vec4 r = uRipples[i];
    float age = uTime - r.z;
    if (r.z < -0.5 || age < 0.0 || age > 3.2) continue;
    vec2 center = r.xy * uResolution;
    vec2 d = pixelPos - center;
    float dist = length(d);
    float speedPx = 220.0;
    float ringDist = abs(dist - age * speedPx);
    float ring = exp(-ringDist * ringDist * 0.0025);
    float envelope = exp(-age * 1.6) * r.w;
    vec2 dir = d / max(dist, 1.0);
    rippleOffset += dir * ring * envelope * 10.0;
    rippleGlow += ring * envelope * 0.35;
  }
  rippleGlow = min(rippleGlow, 0.55);

  vec2 distortedPixel = pixelPos + wobble + rippleOffset;

  float tileSize = 48.0;
  vec2 tileUv = fract(distortedPixel / tileSize);
  vec2 tileId = floor(distortedPixel / tileSize);
  float edge = min(min(tileUv.x, 1.0 - tileUv.x), min(tileUv.y, 1.0 - tileUv.y));
  float grout = smoothstep(0.0, 0.05, edge);
  float shade = hash(tileId);
  vec3 tileA = vec3(0.56, 0.80, 0.87);
  vec3 tileB = vec3(0.68, 0.89, 0.94);
  vec3 tileColor = mix(tileA, tileB, shade);
  vec3 groutColor = vec3(0.34, 0.62, 0.72);
  vec3 floorColor = mix(groutColor, tileColor, grout);

  vec2 cu = distortedPixel * 0.012;
  float c1 = sin(cu.x * 3.0 + uTime * 0.6) + sin(cu.y * 3.4 - uTime * 0.5);
  float c2 = sin((cu.x + cu.y) * 2.1 + uTime * 0.9) + sin((cu.x - cu.y) * 2.6 - uTime * 0.7);
  float caustic = pow(max(0.0, (c1 + c2) * 0.25 + 0.5), 3.0);
  floorColor += caustic * 0.22;
  floorColor += rippleGlow;

  vec2 textUv = distortedPixel / uResolution;
  if (textUv.x > 0.0 && textUv.x < 1.0 && textUv.y > 0.0 && textUv.y < 1.0) {
    vec4 textSample = texture2D(uTextTex, textUv);
    vec3 textColor = vec3(0.09, 0.16, 0.37);
    floorColor = mix(floorColor, textColor, textSample.a * 0.92);
  }

  if (uInputActive > 0.5 && uInputRect.z > 0.0) {
    vec2 local = (distortedPixel - uInputRect.xy) / uInputRect.zw;
    if (local.x > 0.0 && local.x < 1.0 && local.y > 0.0 && local.y < 1.0) {
      vec4 inputSample = texture2D(uInputTex, vec2(local.x, 1.0 - local.y));
      floorColor = mix(floorColor, inputSample.rgb, inputSample.a * 0.85);
    }
  }

  gl_FragColor = vec4(clamp(floorColor, 0.0, 1.0), 1.0);
}
`;

export function compileShader(gl: WebGLRenderingContext | WebGL2RenderingContext, type: number, source: string) {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createProgram(gl: WebGLRenderingContext | WebGL2RenderingContext) {
  const vertexShader = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER_SRC);
  const fragmentShader = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER_SRC);
  if (!vertexShader || !fragmentShader) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }
  return program;
}

export const RIPPLE_SLOTS = 16;
