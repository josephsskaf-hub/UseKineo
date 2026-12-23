// KINEO-HOME-LUZ-2212 [dono 22/12 22:28, por voz: "Eu quero o que tem de mais moderno, o que faz mais sentido"] — a onda de pontos de
// luz que sai do botão e revela o filme da casa. WebGL puro, sem biblioteca, carregado só depois da página pronta. Lê apenas o filme e
// a capa que já estão na tela. Sem WebGL, com movimento reduzido ou economia de dados, a abertura fica como sempre foi.
export type LightSource = HTMLVideoElement | HTMLImageElement
type Scene = { from: LightSource | null; to: LightSource; origin: readonly [number, number]; focus: readonly [number, number] }

const VERTEX = 'attribute vec2 q;varying vec2 v;void main(){v=vec2(q.x*.5+.5,.5-q.y*.5);gl_Position=vec4(q,0.,1.);}'
const FRAGMENT = `precision highp float;
uniform sampler2D a,b;uniform vec2 res,fa,fb,o,at,lens;uniform float p,cell,lit;varying vec2 v;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
vec2 cover(vec2 u,vec2 f){return u*f+(1.-f)*at;}
void main(){
  vec2 px=v*res,id=floor(px/cell),cu=(id+.5)*cell/res,asp=vec2(res.x/res.y,1.);float n=h(id),d=length(fract(px/cell)-.5);
  vec3 C=texture2D(b,cover(cu,fb)).rgb;float l=dot(C,vec3(.3,.59,.11));
  if(lit>=0.){
    float f=(1.-smoothstep(0.,1.,distance(px,lens)/(res.y*.24)))*lit,r=.12+.46*sqrt(l),k=smoothstep(r,r-.16,d);
    gl_FragColor=vec4((C*1.9+vec3(.95,.62,.28)*.16)*k*f,f);return;
  }
  float far=distance(cu*asp,o*asp)/length(asp),q=far*.95+n*.13,w=.24,k=clamp((p*(1.12+w)-q)/w,0.,1.),bell=sin(3.14159*k);
  vec2 push=normalize(cu-o+1e-4)*bell*.022*(n-.3);
  vec3 A=texture2D(a,cover(v+push,fa)).rgb,B=texture2D(b,cover(v,fb)).rgb;
  float hot=smoothstep(0.,.3,k)*(1.-smoothstep(.3,.72,k)),r=.13+.1*hot+.46*sqrt(l)*(.35+.65*k),s=smoothstep(r,r-.17,d);
  vec3 base=mix(A,B,smoothstep(.35,.95,k)),pt=(C*1.75+vec3(1.,.66,.3)*(.12+1.05*hot))*s;
  gl_FragColor=vec4(mix(base,pt+base*.16,smoothstep(0.,.55,bell)),1.);
}`

export function createFilmLight(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' })
  if (!gl) return null
  const program = gl.createProgram()
  if (!program) return null
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)
    if (!shader) return null
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, 'q')
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  const at = Object.fromEntries(['a', 'b', 'res', 'fa', 'fb', 'o', 'at', 'lens', 'p', 'cell', 'lit'].map(n => [n, gl.getUniformLocation(program, n)]))
  const textures = [0, 1].map(unit => {
    const texture = gl.createTexture()
    gl.activeTexture(gl.TEXTURE0 + unit)
    gl.bindTexture(gl.TEXTURE_2D, texture)
    for (const [key, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, key, value)
    return texture
  })
  gl.uniform1i(at.a, 0)
  gl.uniform1i(at.b, 1)

  let run = 0
  let busy = false
  let ratio = 1
  const isReady = (s: LightSource) => 'videoWidth' in s ? s.readyState > 1 && s.videoWidth > 0 : s.complete && s.naturalWidth > 0
  function fit() {
    ratio = Math.min(1.25, window.devicePixelRatio || 1)
    const w = Math.max(1, Math.round(canvas.clientWidth * ratio)), h = Math.max(1, Math.round(canvas.clientHeight * ratio))
    if (w !== canvas.width || h !== canvas.height) { canvas.width = w; canvas.height = h }
    gl!.viewport(0, 0, w, h)
  }
  function load(unit: 0 | 1, source: LightSource) {
    const w = 'videoWidth' in source ? source.videoWidth : source.naturalWidth, h = 'videoWidth' in source ? source.videoHeight : source.naturalHeight
    gl!.activeTexture(gl!.TEXTURE0 + unit)
    gl!.bindTexture(gl!.TEXTURE_2D, textures[unit])
    gl!.texImage2D(gl!.TEXTURE_2D, 0, gl!.RGB, gl!.RGB, gl!.UNSIGNED_BYTE, source)
    const k = (w / h) / (canvas.width / canvas.height)
    gl!.uniform2f(unit ? at.fb : at.fa, k > 1 ? 1 / k : 1, k > 1 ? 1 : k)
  }
  function draw(scene: Pick<Scene, 'to' | 'focus'>, progress: number, lens?: readonly [number, number, number]) {
    load(1, scene.to)
    gl!.uniform2f(at.res, canvas.width, canvas.height)
    gl!.uniform2f(at.at, scene.focus[0], scene.focus[1])
    gl!.uniform1f(at.p, progress)
    gl!.uniform1f(at.cell, 9 * ratio)
    gl!.uniform1f(at.lit, lens ? lens[2] : -1)
    gl!.uniform2f(at.lens, (lens?.[0] ?? 0) * ratio, (lens?.[1] ?? 0) * ratio)
    gl!.clearColor(0, 0, 0, 0)
    gl!.clear(gl!.COLOR_BUFFER_BIT)
    gl!.drawArrays(gl!.TRIANGLES, 0, 3)
  }
  const hide = () => { canvas.style.opacity = '0' }
  return {
    get busy() { return busy },
    /** Reveals `to` over `from`. `swap` returns the film once it can be drawn, so the wave ends on the moving picture. */
    play(scene: Scene, ms: number, swap: () => LightSource) {
      const from = scene.from && isReady(scene.from) ? scene.from : scene.to
      if (!isReady(scene.to) || !isReady(from)) return false
      const mine = ++run
      const start = performance.now()
      let last = 0
      let slow = 0
      busy = true
      const frame = (now: number) => {
        if (mine !== run) return
        // A device that cannot keep up skips the effect instead of stuttering.
        slow = last && now - last > 140 ? slow + 1 : 0
        last = now
        if (slow > 2) { busy = false; hide(); return }
        const x = Math.min(1, Math.max(0, (now - start) / ms))
        try {
          if (x === 0 || canvas.style.opacity !== '1') { fit(); load(0, from); gl.uniform2f(at.o, scene.origin[0], scene.origin[1]) }
          const live = swap()
          draw({ to: isReady(live) ? live : scene.to, focus: scene.focus }, x * x * (3 - 2 * x))
          canvas.style.opacity = '1'
        } catch { busy = false; hide(); return }
        if (x < 1) requestAnimationFrame(frame)
        else { busy = false; hide() }
      }
      requestAnimationFrame(frame)
      return true
    },
    /** Points of light around the mouse. Returns false when there is nothing to draw. */
    lens(film: LightSource, focus: readonly [number, number], x: number, y: number, lit: number) {
      if (busy || !isReady(film)) return false
      try { fit(); draw({ to: film, focus }, 1, [x, y, lit]); canvas.style.opacity = '1' } catch { hide(); return false }
      return true
    },
    rest() { if (!busy) hide() },
    stop() { run++; busy = false; hide() },
  }
}
export type FilmLight = NonNullable<ReturnType<typeof createFilmLight>>
