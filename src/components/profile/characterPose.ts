import type { characterMotion } from './characterMotion'

const vertexSource = `
attribute vec2 a_point;
uniform float u_time;
uniform float u_look;
uniform float u_gesture;
uniform vec4 u_prop;
uniform vec4 u_travel;
uniform vec2 u_turn;
uniform vec4 u_style;
uniform float u_scarf;
varying vec2 v_uv;
varying float v_light;

void main() {
  vec2 uv = a_point;
  float y = uv.y;
  float x = uv.x - .5;
  float feet = 1. - smoothstep(.73, .90, y);
  float clock = u_time * u_style.w;
  float breath = sin(clock * 1.38);
  float weight = sin(clock * .83 - .7);
  vec2 position = uv;
  position.x += feet * (.006 * weight + u_look * (.013 - abs(x) * .032));
  position.y -= feet * (.005 * breath + .006 * u_gesture);

  float head = (1. - smoothstep(.14, .27, abs(x))) * (1. - smoothstep(.12, .25, y));
  position.y += head * u_style.y * u_gesture;

  float scarf = (1. - smoothstep(.20, .38, uv.x))
              * smoothstep(.23, .36, y) * (1. - smoothstep(.53, .60, y)) * u_scarf;
  float coat = smoothstep(.10, .23, abs(x)) * smoothstep(.53, .75, y)
             * (1. - smoothstep(.81, .89, y)) * u_style.x;
  position.x += scarf * .013 * sin(clock * 2.15 + uv.x * 12.);
  position.y += scarf * .029 * sin(clock * 2.15 + uv.x * 12.);
  position.x += sign(x) * coat * .018 * sin(clock * 1.44 - y * 7.);
  position.y += coat * .006 * sin(clock * 1.44 - y * 7.);

  // Move the core of the prop as one piece, blending the motion at its edges.
  vec2 relative = uv - u_prop.xy;
  float zone = 1. - smoothstep(.47, 1., length(relative / u_prop.zw));
  float propSway = sin(clock * 1.58 - .6);
  float angle = propSway * u_turn.x + u_gesture * u_turn.y;
  mat2 turn = mat2(cos(angle), sin(angle), -sin(angle), cos(angle));
  vec2 prop = turn * relative - relative + u_travel.xy * vec2(propSway, breath) + u_travel.zw * u_gesture;
  position += zone * feet * prop;

  float rim = (1. - smoothstep(.17, .73, uv.x)) * .014 * sin(clock * 2.7);
  v_light = rim + zone * u_style.z * (.22 + .24 * sin(clock * 2.6) + .52 * u_gesture);
  v_uv = uv;
  gl_Position = vec4(position.x * 2. - 1., 1. - position.y * 2., 0., 1.);
}
`

const fragmentSource = `
precision mediump float;
uniform sampler2D u_art;
varying vec2 v_uv;
varying float v_light;

void main() {
  vec4 art = texture2D(u_art, v_uv);
  gl_FragColor = vec4(art.rgb * (1. + v_light * vec3(1., .60, .31)), art.a);
}
`

const divisions = 32
const vertices = new Float32Array((divisions + 1) ** 2 * 2)
const triangles = new Uint16Array(divisions ** 2 * 6)

for (let row = 0; row <= divisions; row++) {
  for (let col = 0; col <= divisions; col++) {
    const vertex = row * (divisions + 1) + col
    vertices.set([col / divisions, row / divisions], vertex * 2)
    if (row < divisions && col < divisions) {
      const below = vertex + divisions + 1
      triangles.set([vertex, vertex + 1, below, vertex + 1, below + 1, below], (row * divisions + col) * 6)
    }
  }
}

function shader(gl: WebGLRenderingContext, type: number, source: string) {
  const result = gl.createShader(type)
  if (!result) return null
  gl.shaderSource(result, source)
  gl.compileShader(result)
  if (gl.getShaderParameter(result, gl.COMPILE_STATUS)) return result
  gl.deleteShader(result)
  return null
}

export function createCharacterPose(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: false, antialias: false })
  if (!gl) return null
  const vertex = shader(gl, gl.VERTEX_SHADER, vertexSource)
  const fragment = shader(gl, gl.FRAGMENT_SHADER, fragmentSource)
  const program = gl.createProgram()
  const texture = gl.createTexture()
  const points = gl.createBuffer()
  const indices = gl.createBuffer()

  function dispose() {
    if (vertex) gl?.deleteShader(vertex)
    if (fragment) gl?.deleteShader(fragment)
    gl?.deleteProgram(program)
    gl?.deleteTexture(texture)
    gl?.deleteBuffer(points)
    gl?.deleteBuffer(indices)
    if (!canvas.isConnected) gl?.getExtension('WEBGL_lose_context')?.loseContext()
  }

  if (!vertex || !fragment || !program || !texture || !points || !indices) {
    dispose()
    return null
  }
  gl.attachShader(program, vertex)
  gl.attachShader(program, fragment)
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    dispose()
    return null
  }
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, points)
  gl.bufferData(gl.ARRAY_BUFFER, vertices, gl.STATIC_DRAW)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indices)
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, triangles, gl.STATIC_DRAW)
  const point = gl.getAttribLocation(program, 'a_point')
  gl.enableVertexAttribArray(point)
  gl.vertexAttribPointer(point, 2, gl.FLOAT, false, 0, 0)
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
  const time = gl.getUniformLocation(program, 'u_time')
  const look = gl.getUniformLocation(program, 'u_look')
  const gesture = gl.getUniformLocation(program, 'u_gesture')
  const prop = gl.getUniformLocation(program, 'u_prop')
  const travel = gl.getUniformLocation(program, 'u_travel')
  const turn = gl.getUniformLocation(program, 'u_turn')
  const style = gl.getUniformLocation(program, 'u_style')
  const cloth = gl.getUniformLocation(program, 'u_scarf')

  return {
    setCharacter(art: HTMLImageElement, motion: ReturnType<typeof characterMotion>, scarf: boolean) {
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, art)
      gl.uniform4f(prop, ...motion.prop)
      gl.uniform4f(travel, ...motion.idle, ...motion.equip)
      gl.uniform2f(turn, ...motion.turn)
      gl.uniform4f(style, motion.fabric, motion.nod, motion.glint, motion.cadence)
      gl.uniform1f(cloth, Number(scarf))
    },
    resize(size: number) {
      if (canvas.width !== size || canvas.height !== size) {
        canvas.width = size
        canvas.height = size
      }
      gl.viewport(0, 0, size, size)
    },
    draw(seconds: number, glance: number, reaction: number) {
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform1f(time, seconds)
      gl.uniform1f(look, glance)
      gl.uniform1f(gesture, reaction)
      gl.drawElements(gl.TRIANGLES, triangles.length, gl.UNSIGNED_SHORT, 0)
    },
    dispose,
  }
}
