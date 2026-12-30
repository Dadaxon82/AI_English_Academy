/**
 * Kafe sahnasi (three.js). React'dan tașqarida işlaydi: `CafeLesson` buyruq beradi, sahna çizadi.
 *
 * Telefon uçun yengillik: xona va dasturxonning yoruğligi oldindan hisoblangan (teksturada),
 * jonli yoritiladigani — faqat qahramonlar va buyumlar. Rejimlar `applyQuality` da.
 */
import {
  AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, CustomToneMapping, DirectionalLight, DoubleSide, EquirectangularReflectionMapping,
  Group, MathUtils, Mesh, MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, MultiplyBlending, PCFSoftShadowMap, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Points,
  Raycaster, RepeatWrapping, Scene, ShaderChunk, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3, WebGLRenderer, type Material, type Object3D, type Texture,
} from 'three'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js'
import type { CafeItemId } from '../../content/cafeScene'
import { Actor } from './actor'
import { dressReal, REAL_MAPS } from './realPeople'
import type { Quality } from './quality'

/** Oldindan hisoblangan yoruğlik teksturasining ölçovi (`tools/scene3d/pub.sh` dagi SC). */
const BAKE_SCALE = 3
const SUN = new Vector3(-1, 0.4, 0.45).normalize()

// Rang korreksiyasi: AgX + biroz kontrast va töyinganlik. Alohida post-process bosqiçi yöq — telefonda bepul.
ShaderChunk.tonemapping_pars_fragment = ShaderChunk.tonemapping_pars_fragment.replace(
  'vec3 CustomToneMapping( vec3 color ) { return color; }',
  `vec3 CustomToneMapping( vec3 color ) {
    color = pow( max( AgXToneMapping( color ), 0.0 ), vec3( 1.22 ) ) * 1.14;
    float l = dot( color, vec3( 0.2126, 0.7152, 0.0722 ) );
    return clamp( mix( vec3( l ), color, 1.1 ), 0.0, 1.0 );
  }`,
)

export type Who = 'boy' | 'waiter'

export interface StageEvents {
  onPick(id: CafeItemId): void
  onProgress(pct: number): void
  /** Ölçangan kadr tezligi, taxminan soniyada bir marta. */
  onFps(fps: number): void
}

export interface CafeStage {
  talk(who: Who, text: string, rate: number): void
  word(char: number): void
  hush(): void
  react(correct: boolean): void
  greet(): void
  serve(item: 'cup' | 'soup'): void
  focus(id: CafeItemId | null): void
  setQuality(q: Quality): void
  setStill(still: boolean): void
  /** Buyumlar ustidagi HTML belgilar: har kadrda örni yangilanadi. */
  setMarkers(m: Map<CafeItemId, HTMLElement>): void
  resize(): void
  dispose(): void
}

const ITEMS: CafeItemId[] = ['teapot', 'cup', 'soup', 'bread', 'apple', 'water', 'menu', 'spoon', 'samovar']
/** Ofitsiant qöyadigan joylar: bola oldida, qöl yetadigan masofada. */
const PLACES = { cup: new Vector3(-0.19, 0.757, 0.1), soup: new Vector3(-0.44, 0.757, 0.06) }
/** Fotorealistik ofitsiantning qöli kaltaroq: idiş bolaga yaqinroq qöyiladi. */
const PLACES_REAL = { cup: new Vector3(-0.17, 0.757, -0.16), soup: new Vector3(-0.33, 0.757, -0.18) }
const GRIPS_REAL = { cup: new Vector3(0.02, 0.09, -0.05), soup: new Vector3(0.05, 0.105, -0.07) }
const FROM = new Vector3(0.3, 0.86, -0.5)
const FROM_REAL = new Vector3(0, 0.92, -0.3)
const GRIPS = { cup: new Vector3(0.045, 0.045, -0.01), soup: new Vector3(0.095, 0.075, -0.02) }

async function loadGlb(loader: GLTFLoader, url: string): Promise<GLTF> {
  const res = await fetch(url)
  if (!res.ok) throw new Error(`${url}: ${res.status}`)
  let buf = await res.arrayBuffer()
  const head = new Uint8Array(buf, 0, 2)
  // Server özi oçib bergan bölsa (Content-Encoding) — qayta oçilmaydi.
  if (head[0] === 0x1f && head[1] === 0x8b) buf = await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return loader.parseAsync(buf, '')
}

export async function createCafeStage(canvas: HTMLCanvasElement, base: string, quality: Quality, ev: StageEvents, signal: AbortSignal, real = false): Promise<CafeStage> {
  const dir = `${base}scene3d/cafe/`
  const PLACE = real ? PLACES_REAL : PLACES
  const GRIP = real ? GRIPS_REAL : GRIPS
  const renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = CustomToneMapping
  renderer.toneMappingExposure = 1.05
  renderer.shadowMap.type = PCFSoftShadowMap
  const scene = new Scene()
  const camera = new PerspectiveCamera(34, 1, 0.1, 30)
  const trash: { dispose(): void }[] = [renderer]
  let dead = false

  let done = 0
  let total = 0
  const track = <T,>(p: Promise<T>): Promise<T> => {
    total++
    return p.then((v) => {
      ev.onProgress(Math.round((++done / total) * 100))
      return v
    })
  }
  const texLoader = new TextureLoader()
  const tex = (name: string, opt: { srgb?: boolean; flip?: boolean; rep?: number } = {}): Promise<Texture> =>
    track(
      texLoader.loadAsync(`${dir}${name}.webp`).then((t) => {
        t.flipY = false // glTF UV
        if (opt.srgb !== false) t.colorSpace = SRGBColorSpace
        t.wrapS = t.wrapT = RepeatWrapping
        if (opt.rep) t.repeat.set(opt.rep, opt.rep)
        t.anisotropy = 4
        trash.push(t)
        return t
      }),
    )
  const free = () => {
    dead = true
    for (const t of trash) t.dispose()
    renderer.forceContextLoss()
  }

  try {
    const gl = new GLTFLoader()
    const half = quality === 'low' ? '_s' : ''
    const people = real ? '../cafe-real/' : ''
    const parts = real ? [...REAL_MAPS.map((n) => n + half), 'teeth', 'eye'] : ['skin', 'eye', 'hair', 'brow', 'lash', 'teeth', 'shirt']
    const person = (w: Who) => Promise.all([track(loadGlb(gl, `${dir}${people}${w}.glb.gz`)), ...parts.map((n) => tex(`${people}${w}_${n}`))] as const)
    const [boyL, waiterL, propsG, roomG, env, roomT, clothT, gardenT, maps] = await Promise.all([
      person('boy'),
      person('waiter'),
      track(loadGlb(gl, `${dir}props.glb.gz`)),
      track(loadGlb(gl, `${dir}room.glb.gz`)),
      track(new RGBELoader().loadAsync(`${dir}env.hdr`)),
      tex(`room${half}`),
      tex(real ? `${people}table${half}` : `cloth${half}`),
      tex('garden'),
      Promise.all([
        ...[...(real ? [] : ['ikat', 'trim', 'sash', 'apron', 'vest', 'doppi']), 'china', 'non', 'soup', 'apple', 'menu'].map((n) => tex(n).then((t) => [n, t] as const)),
        tex('non_n', { srgb: false }).then((t) => ['non_n', t] as const),
        ...(real ? ['doppi', 'doppi_n'] : []).map((n) => tex(`${people}${n}${half}`, { srgb: n === 'doppi' }).then((t) => [n, t] as const)),
        ...(real ? [] : ([['doppi_n'], ['shirt_n'], ['weave_n', 24], ['pore_n', 26]] as [string, number?][])).map(([n, rep]) => tex(n, { srgb: false, ...(rep ? { rep } : {}) }).then((t) => [n, t] as const)),
      ]).then((e) => new Map<string, Texture>(e)),
    ])
    if (signal.aborted) throw new DOMException('bekor', 'AbortError')
    const T = (n: string): Texture => maps.get(n)!

    // ---- tabiiy muhit yoruğligi: şu xonaning özidan olingan HDR
    env.mapping = EquirectangularReflectionMapping
    const pm = new PMREMGenerator(renderer)
    const envRT = pm.fromEquirectangular(env)
    scene.environment = envRT.texture
    trash.push(env, envRT, pm)

    const sun = new DirectionalLight('#ffd9a8', 5.2)
    sun.position.copy(SUN).multiplyScalar(4).add(new Vector3(0, 1, -0.3))
    sun.target.position.set(0, 1, -0.3)
    Object.assign(sun.shadow.camera, { left: -1.3, right: 1.3, top: 1.1, bottom: -0.9, near: 1, far: 7 })
    sun.shadow.bias = -0.0006
    sun.shadow.normalBias = 0.012
    sun.shadow.radius = 5
    scene.add(sun, sun.target)

    // ---- xona va dasturxon: yoruğligi teksturada
    for (const [name, map] of [['room', roomT], ['cloth', clothT]] as const) {
      const o = roomG.scene.getObjectByName(name) as Mesh
      const m = new MeshBasicMaterial({ map })
      m.color.setScalar(BAKE_SCALE)
      o.material = m
      trash.push(m)
    }
    scene.add(roomG.scene)
    // Deraza ortidagi boğ: HDR suratdan 8 m naridagi 90° körinişi
    const garden = new Mesh(new PlaneGeometry(16, 8), new MeshBasicMaterial({ map: gardenT }))
    garden.material.color.setScalar(BAKE_SCALE)
    garden.position.set(0, 1.44, -5.7)
    garden.scale.y = -1 // flipY oçiq — boşqa teksturalar bilan bir xil
    garden.material.side = DoubleSide
    trash.push(garden.geometry, garden.material)
    scene.add(garden)

    // ---- materiallar
    const mats: { m: MeshStandardMaterial; normal: Texture | null; k: number }[] = []
    const std = (p: ConstructorParameters<typeof MeshPhysicalMaterial>[0], normal: Texture | null = null, k = 0.6): MeshStandardMaterial => {
      const physical = p && ('clearcoat' in p || 'sheen' in p)
      const m = physical ? new MeshPhysicalMaterial(p) : new MeshStandardMaterial(p)
      mats.push({ m, normal, k })
      trash.push(m)
      return m
    }
    /** Teri: yoruğ-soya çegarasida nur teri ostidan qizğiş ötadi (sirt ostida soçiliş). */
    const skin = (map: Texture) => {
      const m = std({ map, color: '#e6dcd6', roughness: 0.5, envMapIntensity: 0.85 }, T('pore_n'), 0.25)
      m.onBeforeCompile = (s) => {
        s.fragmentShader = s.fragmentShader.replace(
          '#include <lights_fragment_end>',
          `#include <lights_fragment_end>
          #if NUM_DIR_LIGHTS > 0
          { float n = dot( normal, directionalLights[ 0 ].direction );
            float w = smoothstep( -0.4, 0.15, n ) * ( 1.0 - smoothstep( 0.05, 0.6, n ) );
            reflectedLight.directDiffuse += diffuseColor.rgb * vec3( 0.12, 0.03, 0.015 ) * w * directionalLights[ 0 ].color; }
          #endif`,
        )
      }
      return m
    }
    const dress = (g: GLTF, w: Who, t: readonly Texture[]): Actor => {
      if (real) {
        scene.add(g.scene)
        return dressReal(g, w, Object.fromEntries(parts.map((n, i) => [n.replace('_s', ''), t[i]!])), { map: T('doppi'), normal: T('doppi_n') }, trash)
      }
      const [sk, eye, hair, brow, lash, teeth, shirt] = t as [Texture, Texture, Texture, Texture, Texture, Texture, Texture]
      const boy = w === 'boy'
      const skinM = skin(sk)
      const teethM = std({ map: teeth, roughness: 0.3, envMapIntensity: 0.45 })
      const by: Record<string, Material | Material[]> = {
        head: skinM,
        hands: skinM,
        eyes: std({ map: eye, roughness: 0.08, alphaTest: 0.3 }), // şaffof şox parda çizilmaydi — aks holda köz olmasini yopadi,
        teeth: teethM,
        tongue: teethM,
        brows: std({ map: brow, roughness: 0.9, transparent: true, depthWrite: false }),
        lashes: std({ map: lash, roughness: 0.9, transparent: true, depthWrite: false, side: DoubleSide }),
        hair: std({ map: hair, roughness: 0.45, alphaTest: 0.45, side: DoubleSide }),
        shirt: std({ map: shirt, roughness: 0.85, side: DoubleSide }, T('shirt_n'), 0.9),
        robe: std({ map: T(boy ? 'ikat' : 'vest'), roughness: boy ? 0.45 : 0.75, sheen: 0.5, sheenRoughness: 0.45 }, T('weave_n'), 0.35),
        robe1: std({ map: T(boy ? 'trim' : 'ikat'), roughness: 0.6 }, T('weave_n'), 0.35),
        sash: std({ map: T(boy ? 'sash' : 'apron'), roughness: 0.6, side: DoubleSide }, T('weave_n'), 0.35),
        doppi: std({ map: T('doppi'), roughness: 0.72 }, T('doppi_n'), 0.9),
      }
      g.scene.traverse((o) => {
        const m = o as Mesh
        if (!m.isMesh) return
        // Kötarilgan nom: "boy_robe" yoki material böyiça bölingan "boy_robe_1"
        const key = (m.material as Material).name.replace(`${w}_`, '').replace(/\.\d+$/, '')
        m.material = by[key] ?? skinM
        m.castShadow = !['brows', 'lashes', 'eyes', 'teeth', 'tongue'].includes(key)
        m.receiveShadow = true
        m.frustumCulled = false
        if (key === 'lashes') m.renderOrder = 3
        if (key === 'brows') m.renderOrder = 2
        trash.push(m.geometry)
      })
      scene.add(g.scene)
      return new Actor(g.scene.getObjectByName(w)!, boy ? 1.3 : 4.1, boy ? 4 : 5)
    }
    const boy = dress(boyL[0], 'boy', boyL.slice(1) as Texture[])
    const waiter = dress(waiterL[0], 'waiter', waiterL.slice(1) as Texture[])

    // ---- buyumlar
    const pm2: Record<string, Material> = {
      china: std({ map: T('china'), roughness: 0.16, clearcoat: 0.8, clearcoatRoughness: 0.06 }),
      chinaIn: std({ color: '#e9e7df', roughness: 0.15 }),
      non: std({ map: T('non'), roughness: 0.62 }, T('non_n'), 0.9),
      apple: std({ map: T('apple'), roughness: 0.25 }),
      stem: std({ color: '#3a2814', roughness: 0.8 }),
      menu: std({ map: T('menu'), roughness: 0.7, side: DoubleSide }),
      soup: std({ map: T('soup'), roughness: 0.12 }),
      tea: std({ color: '#8a4308', roughness: 0.04 }),
      brass: std({ color: '#d9a94e', roughness: 0.2, metalness: 1 }),
      steel: std({ color: '#d5d5d5', roughness: 0.18, metalness: 1 }),
      glass: std({ color: '#ffffff', roughness: 0.02, metalness: 0, transparent: true, opacity: 0.13, depthWrite: false, side: DoubleSide }),
      water: std({ color: '#cfe6ee', roughness: 0.02, transparent: true, opacity: 0.3, depthWrite: false }),
    }
    const items = new Map<CafeItemId, Object3D>()
    propsG.scene.traverse((o) => {
      const m = o as Mesh
      if (!m.isMesh) return
      m.material = pm2[(m.material as Material).name.replace(/\.\d+$/, '')] ?? pm2.china!
      const clear = m.material === pm2.glass || m.material === pm2.water
      m.castShadow = !clear
      m.receiveShadow = !clear
      trash.push(m.geometry)
    })
    for (const id of ITEMS) items.set(id, propsG.scene.getObjectByName(id)!)
    scene.add(propsG.scene)
    const centers = new Map<CafeItemId, number>([['teapot', 0.12], ['cup', 0.05], ['soup', 0.08], ['bread', 0.07], ['apple', 0.1], ['water', 0.07], ['menu', 0.15], ['spoon', 0.02], ['samovar', 0.3]])

    // ---- kontakt soya: keltirilgan idiş ostida (qolganlariniki dasturxon teksturasida)
    const blobC = document.createElement('canvas')
    blobC.width = blobC.height = 64
    const bg = blobC.getContext('2d')!
    const gr = bg.createRadialGradient(32, 32, 8, 32, 32, 32)
    gr.addColorStop(0, '#6f6258')
    gr.addColorStop(0.55, '#a89c90')
    gr.addColorStop(1, '#ffffff')
    bg.fillStyle = gr
    bg.fillRect(0, 0, 64, 64)
    const blobT = new CanvasTexture(blobC)
    const blobM = new MeshBasicMaterial({ map: blobT, blending: MultiplyBlending, transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2 })
    const blobG = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
    trash.push(blobT, blobM, blobG)

    // ---- buğ
    const steamM = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { t: { value: 0 }, a: { value: 0 } },
      vertexShader: 'varying vec2 u; void main(){ u=uv; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy; gl_Position=projectionMatrix*p; }',
      fragmentShader: `varying vec2 u; uniform float t; uniform float a;
        float h(vec2 p){ return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+1.),f.x),f.y); }
        void main(){ vec2 p=vec2(u.x*3.+sin(u.y*4.-t)*.35*u.y,u.y*3.2-t*.75); float d=n(p)*.6+n(p*2.1)*.4;
          float m=smoothstep(.5,.12,abs(u.x-.5)*(1.3-.45*u.y))*smoothstep(0.,.12,u.y)*smoothstep(1.,.25,u.y);
          gl_FragColor=vec4(vec3(1.,.97,.92),smoothstep(.42,.85,d)*m*.5*a); }`,
    })
    const steamG = new PlaneGeometry(0.16, 0.3).translate(0, 0.15, 0)
    trash.push(steamM, steamG)
    const steams = new Map<CafeItemId, Mesh>()
    const served = new Map<'cup' | 'soup', Mesh>()
    for (const [id, y] of [['cup', 0.05], ['soup', 0.08]] as const) {
      const m = steamM.clone()
      trash.push(m)
      const s = new Mesh(steamG, m)
      s.scale.setScalar(id === 'soup' ? 1.25 : 0.8)
      s.position.y = y
      s.renderOrder = 5
      const o = items.get(id)!
      o.add(s)
      steams.set(id, s)
      const b = new Mesh(blobG, blobM)
      b.scale.setScalar(id === 'soup' ? 0.24 : 0.14)
      b.position.copy(PLACE[id]).y += 0.0015
      b.visible = false
      scene.add(b)
      served.set(id, b)
      o.visible = false
    }

    // ---- hajmli yoruğlik: derazadan tuşgan nur ustunlari + undagi çang
    const air = new Group()
    const rayM = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: DoubleSide,
      vertexShader: 'varying vec2 u; void main(){ u=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: 'varying vec2 u; void main(){ float e=smoothstep(0.,.35,u.x)*smoothstep(1.,.65,u.x); gl_FragColor=vec4(vec3(1.,.82,.55),e*(1.-u.y)*(1.-u.y)*.05); }',
    })
    trash.push(rayM)
    const into = SUN.clone().negate()
    for (let i = 0; i < 4; i++) {
      const z = -1.05 + i * 0.52
      for (const flip of [0, 1]) {
        const o0 = new Vector3(-2.18, 0.8, z)
        const o1 = flip ? new Vector3(-2.18, 2.6, z + 0.46) : new Vector3(-2.18, 2.6, z)
        if (!flip) o0.z = z + 0.46
        const far = into.clone().multiplyScalar(2.9)
        const v = [o0, o1, o0.clone().add(far), o1.clone().add(far)].flatMap((p) => [p.x, p.y, p.z])
        const g = new BufferGeometry()
        g.setAttribute('position', new BufferAttribute(new Float32Array(v), 3))
        g.setAttribute('uv', new BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2))
        g.setIndex([0, 1, 2, 1, 3, 2])
        trash.push(g)
        air.add(new Mesh(g, rayM))
      }
    }
    const N = 140
    const dust = new Float32Array(N * 3)
    for (let i = 0; i < N; i++) dust.set([-2.1 + Math.random() * 2.6, 0.85 + Math.random() * 1.5, -1.3 + Math.random() * 1.7], i * 3)
    const dustG = new BufferGeometry()
    dustG.setAttribute('position', new BufferAttribute(dust, 3))
    const dustM = new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { t: { value: 0 }, px: { value: 1 } },
      vertexShader: `uniform float t; uniform float px; varying float a; void main(){ vec3 p=position; p.x+=sin(t*.13+p.y*9.)*.08; p.y+=sin(t*.1+p.x*7.)*.07; p.z+=cos(t*.11+p.y*5.)*.08;
        a=.35+.65*abs(sin(t*.5+p.x*31.)); vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=px*3./-q.z; }`,
      fragmentShader: 'varying float a; void main(){ float d=length(gl_PointCoord-.5); gl_FragColor=vec4(1.,.86,.62,smoothstep(.5,.1,d)*a*.22); }',
    })
    trash.push(dustG, dustM)
    air.add(new Points(dustG, dustM))
    scene.add(air)

    // ---- rejimlar
    let q: Quality = quality
    let W = 0
    let H = 0
    const resize = () => {
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (!w || !h) return
      const dpr = Math.min(window.devicePixelRatio || 1, q === 'low' ? 1 : q === 'medium' ? 1.5 : 2)
      renderer.setPixelRatio(dpr)
      renderer.setSize(w, h, false)
      dustM.uniforms.px!.value = dpr * h * 0.004
      W = w
      H = h
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    const applyQuality = (next: Quality) => {
      q = next
      renderer.shadowMap.enabled = q !== 'low'
      sun.castShadow = q !== 'low'
      sun.shadow.mapSize.setScalar(q === 'high' ? 2048 : 1024)
      sun.shadow.map?.dispose()
      sun.shadow.map = null
      sun.intensity = q === 'low' ? 3.4 : 5.2 // soyasiz rejimda yuz oqarib ketmasin
      air.visible = q !== 'low'
      dustG.setDrawRange(0, q === 'high' ? N : N / 2)
      for (const { m, normal, k } of mats) {
        m.normalMap = q === 'low' ? null : normal
        m.normalScale = new Vector2(k, k)
        if (m instanceof MeshPhysicalMaterial) {
          m.clearcoat = q === 'high' && m.map === T('china') ? 0.8 : 0
          m.sheen = q === 'high' && m.map !== T('china') ? 0.5 : 0
        }
        m.needsUpdate = true
      }
      resize()
    }
    applyQuality(q)

    // ---- boşqaruv: suriş — qaraş burçagi, bosiş — buyum
    const ray = new Raycaster()
    let drag: { x: number; y: number; moved: boolean } | null = null
    let ax = 0
    let ay = 0
    const at = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect()
      ray.setFromCamera(new Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera)
      const hit = ray.intersectObjects([...items.values()].filter((o) => o.visible), true)[0]
      if (!hit) return null
      for (const [id, o] of items) {
        let p: Object3D | null = hit.object
        while (p && p !== o) p = p.parent
        if (p) return id
      }
      return null
    }
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, y: e.clientY, moved: false }
    }
    const move = (e: PointerEvent) => {
      if (!drag) {
        if (e.pointerType === 'mouse') canvas.style.cursor = at(e) ? 'pointer' : 'grab'
        return
      }
      const dx = e.clientX - drag.x
      const dy = e.clientY - drag.y
      if (Math.abs(dx) + Math.abs(dy) > 6) drag.moved = true
      if (!drag.moved) return
      ax = MathUtils.clamp(ax - dx * 0.0022, -0.36, 0.36)
      if (e.pointerType === 'mouse') ay = MathUtils.clamp(ay + dy * 0.0016, -0.1, 0.22)
      drag.x = e.clientX
      drag.y = e.clientY
    }
    const upFn = (e: PointerEvent) => {
      if (drag && !drag.moved) {
        const id = at(e)
        if (id) ev.onPick(id)
      }
      drag = null
    }
    const cancel = () => {
      drag = null
    }
    canvas.addEventListener('pointerdown', down)
    canvas.addEventListener('pointermove', move)
    window.addEventListener('pointerup', upFn)
    window.addEventListener('pointercancel', cancel)

    // ---- suhbat holati
    let still = false
    let speaker: Who | null = null
    let moodUntil = 0
    let time = 0
    let focus: CafeItemId | null = null
    let markers = new Map<CafeItemId, HTMLElement>()
    let serving: { id: 'cup' | 'soup'; t: number } | null = null
    const queue: ('cup' | 'soup')[] = []
    let greetUntil = 0
    const v = new Vector3()
    const u = new Vector3()
    const lookAt = new Vector3(0, 1.14, -0.3)
    const lookNow = lookAt.clone()
    let distK = 1

    const put = (id: 'cup' | 'soup') => {
      const o = items.get(id)!
      o.position.copy(PLACE[id])
      o.visible = true
      served.get(id)!.visible = true
    }
    const stepServe = (dt: number) => {
      if (!serving && queue.length) serving = { id: queue.shift()!, t: 0 }
      if (!serving) {
        waiter.reachTo = 0
        waiter.leanTo = 0
        waiter.stepTo.set(0, 0, 0)
        return
      }
      serving.t += still ? 9 : dt
      const { id, t } = serving
      const o = items.get(id)!
      const place = PLACE[id]
      if (real) waiter.stepTo.set(id === 'soup' ? -0.27 : -0.1, 0, 0.2)
      else waiter.stepTo.set(id === 'soup' ? -0.4 : -0.24, 0, 0.05)
      if (t < 3) {
        // olib keliş: pastdan kötarib, yoy böylab bola oldiga
        const k = MathUtils.smootherstep(t, 0.5, 2.9)
        waiter.leanTo = 0.38 * MathUtils.smoothstep(t, 0.9, 2.6)
        waiter.reachTo = 1
        u.copy(real ? FROM_REAL : FROM).lerp(place, k)
        u.y += Math.sin(k * Math.PI) * 0.16 + (t < 0.5 ? (0.5 - t) * -0.5 : 0)
        o.position.copy(u)
        o.visible = t > 0.35
        waiter.reach.copy(u).add(GRIP[id])
      } else {
        put(id)
        waiter.reach.copy(place).add(GRIP[id])
        waiter.reach.y += Math.min(0.12, (t - 3) * 0.25)
        waiter.leanTo = 0.2
        if (t > 3.4) waiter.reachTo = 0
        if (t > 4) {
          serving = null
          waiter.bow()
        }
      }
    }

    let raf = 0
    let last = performance.now()
    let frames = 0
    let since = last
    const visible = { now: true }
    const io = new IntersectionObserver((es) => {
      visible.now = es[es.length - 1]!.isIntersecting
      if (visible.now) wake()
    })
    io.observe(canvas)
    const wake = () => {
      if (raf || dead || document.hidden || !visible.now) return
      last = since = performance.now()
      frames = 0
      raf = requestAnimationFrame(frame)
    }
    document.addEventListener('visibilitychange', wake)

    function frame(now: number) {
      raf = 0
      if (dead) return
      if (document.hidden || !visible.now) return
      const dt = Math.min((now - last) / 1000, 0.1)
      last = now
      time += dt
      frames++
      if (now - since > 1000) {
        ev.onFps(Math.round((frames * 1000) / (now - since)))
        frames = 0
        since = now
      }
      stepServe(dt)
      // nigoh: gapirayotganga yoki keltirilayotgan idişga
      if (serving && serving.t < 3.2) {
        v.copy(items.get(serving.id)!.position)
        boy.look.lerp(v, 0.12)
        waiter.look.lerp(v, 0.12)
      } else {
        const f = focus ? items.get(focus)! : null
        boy.look.lerp(f?.visible && !speaker ? f.getWorldPosition(v) : waiter.headPos(v).setY(v.y + 0.05), 0.1)
        waiter.look.lerp(boy.headPos(v).setY(v.y + 0.05), 0.1)
      }
      if (time > moodUntil) boy.mood = waiter.mood = 'calm'
      boy.heartTo = time < greetUntil ? 1 : 0
      if (time < greetUntil && !real) {
        // qöl köksida — özbekça salom
        boy.reachTo = 1
        boy.bone('spine01').getWorldPosition(boy.reach)
        v.set(0.02, -0.02, 0.17).applyQuaternion(boy.root.quaternion)
        boy.reach.add(v)
      } else boy.reachTo = 0
      boy.update(dt, time, still)
      waiter.update(dt, time, still)
      for (const [id, s] of steams) {
        const m = s.material as ShaderMaterial
        m.uniforms.t!.value = time
        m.uniforms.a!.value = q !== 'low' && !still && items.get(id)!.visible ? 1 : 0
        s.visible = m.uniforms.a!.value > 0
      }
      dustM.uniforms.t!.value = still ? 0 : time
      for (const [id, o] of items) {
        const k = MathUtils.damp(o.scale.x, id === focus ? 1.14 : 1, 9, dt)
        o.scale.setScalar(k)
      }

      // kamera: tor ekranda uzoqroq; gapirayotganga sal yaqinlaşadi
      const aspect = camera.aspect
      const fit = Math.max(1, 1.42 / aspect)
      lookAt.set(speaker === 'boy' ? -0.12 : speaker === 'waiter' ? 0.1 : 0, 1.14 - (fit - 1) * 0.05, -0.3)
      if (still) lookAt.x = 0
      const kd = speaker && !still ? 0.93 : 1
      distK = MathUtils.damp(distK, kd, 1.6, dt)
      lookNow.x = MathUtils.damp(lookNow.x, lookAt.x, 1.6, dt)
      lookNow.y = lookAt.y
      const sway = still ? 0 : Math.sin(time * 0.21) * 0.018
      const dist = 2.62 * fit * distK
      const a = ax + sway
      camera.position.set(lookNow.x + Math.sin(a) * dist, lookNow.y + 0.3 + ay * dist, lookNow.z + Math.cos(a) * dist)
      camera.lookAt(lookNow)
      for (const [id, el] of markers) {
        const o = items.get(id)!
        o.getWorldPosition(v)
        v.y += centers.get(id)!
        v.project(camera)
        el.style.display = o.visible && Math.abs(v.x) < 0.97 && Math.abs(v.y) < 0.97 ? '' : 'none'
        el.style.transform = `translate(${((v.x + 1) / 2) * W}px, ${((1 - v.y) / 2) * H}px) translate(-50%, -50%)`
      }
      renderer.render(scene, camera)
      raf = requestAnimationFrame(frame)
    }
    // Birinçi kadr hammasi tayyor bölganda çiqadi (şeyderlar oldindan yiğiladi).
    resize()
    waiter.look.set(-0.4, 1.3, -0.5)
    boy.look.set(0.4, 1.5, -0.7)
    await renderer.compileAsync(scene, camera)
    if (signal.aborted) throw new DOMException('bekor', 'AbortError')
    wake()

    const who = { boy, waiter }
    return {
      talk(w, text, rate) {
        for (const a of [boy, waiter]) a.hush()
        speaker = w
        who[w].talk(text, rate)
      },
      word(c) {
        if (speaker) who[speaker].word(c)
      },
      hush() {
        speaker = null
        boy.hush()
        waiter.hush()
      },
      react(ok) {
        boy.mood = ok ? 'happy' : 'sorry'
        waiter.mood = ok ? 'happy' : 'calm'
        moodUntil = time + (ok ? 4 : 2.6)
        if (ok) waiter.bow()
      },
      greet() {
        greetUntil = time + (real ? 3.4 : 2.4)
        if (real) {
          boy.mood = 'happy'
          moodUntil = greetUntil
        }
        boy.bow()
      },
      serve(id) {
        if (!served.get(id)!.visible && serving?.id !== id && !queue.includes(id)) queue.push(id)
      },
      focus(id) {
        focus = id
      },
      setQuality: applyQuality,
      setStill(s) {
        still = s
      },
      setMarkers(m) {
        markers = m
      },
      resize,
      dispose() {
        cancelAnimationFrame(raf)
        io.disconnect()
        document.removeEventListener('visibilitychange', wake)
        window.removeEventListener('pointerup', upFn)
        window.removeEventListener('pointercancel', cancel)
        canvas.removeEventListener('pointerdown', down)
        canvas.removeEventListener('pointermove', move)
        free()
      },
    }
  } catch (e) {
    free()
    throw e
  }
}
