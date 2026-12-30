/** Bitta qahramon: skelet, mimika, nigoh, lab harakati va qöl (ikki böğinli IK). */
import { MathUtils, Quaternion, Vector3, type Bone, type Mesh, type Object3D } from 'three'
import { timeOfChar, visemes, type Mouth, type VisemeKey } from './visemes'

const MOUTHS: Mouth[] = ['jawOpen', 'v_E', 'v_O', 'v_U', 'v_M', 'v_F']
const damp = MathUtils.damp
const A = new Vector3()
const B = new Vector3()
const C = new Vector3()
const D = new Vector3()
const Q = new Quaternion()
const P = new Quaternion()

export type Mood = 'calm' | 'happy' | 'sorry'

export class Actor {
  private bones = new Map<string, Bone>()
  private rest = new Map<string, Quaternion>()
  private faces: Mesh[] = []
  private face: Record<string, number> = {}
  private keys: VisemeKey[] = []
  private clock = -1
  private talkEnd = 0
  private rate = 1
  private blinkAt = 1.5
  private nod = 0
  private yaw = 0
  private pitch = 0
  private lean = 0
  readonly root: Object3D
  /** Salomlaşiş klipi: 0 — öng qöl tuşgan, 1 — köksida. */
  private arm: (k: number) => void
  private seed: number
  private armSpeed: number
  private home: Vector3
  mood: Mood = 'calm'
  /** Nigoh nuqtasi (dunyo koordinatasi). */
  readonly look = new Vector3()
  /** Öng qöl maqsadi va kuçi (0 — tinç holat). */
  readonly reach = new Vector3()
  reachTo = 0
  /** 1 — qöl köksida, 0 — tuşirilgan. */
  heartTo = 0
  private heart = 0
  private reachW = 0
  leanTo = 0
  readonly stepTo = new Vector3()

  constructor(
    root: Object3D,
    seed: number,
    armSpeed: number,
    arm: (k: number) => void,
  ) {
    this.arm = arm
    this.root = root
    this.seed = seed
    this.armSpeed = armSpeed
    root.traverse((o) => {
      if ((o as Bone).isBone) {
        this.bones.set(o.name, o as Bone)
        this.rest.set(o.name, o.quaternion.clone())
      }
      const m = o as Mesh
      if (m.isMesh && m.morphTargetDictionary) this.faces.push(m)
    })
    this.home = root.position.clone()
  }

  /** Model joyiga qöyilgaç: şu nuqta — uyi. */
  settle() {
    this.home.copy(this.root.position)
  }

  bone(name: string): Bone {
    const b = this.bones.get(name)
    if (!b) throw new Error(`suyak yöq: ${name}`)
    return b
  }

  headPos(out: Vector3): Vector3 {
    return this.bone('head').getWorldPosition(out)
  }

  /** Kaft örtasi — buyum şu yerda turadi. */
  palm(out: Vector3): Vector3 {
    return this.bone('finger3-1R').getWorldPosition(out)
  }

  talk(text: string, rate: number) {
    const v = visemes(text)
    this.keys = v.keys
    this.talkEnd = v.duration
    this.rate = rate
    this.clock = 0
  }

  /** Ovoz `char` harfiga yetdi. */
  word(char: number) {
    if (this.clock >= 0) this.clock = timeOfChar(this.keys, char)
  }

  hush() {
    this.clock = -1
  }

  get talking(): boolean {
    return this.clock >= 0
  }

  bow() {
    this.nod = 1
  }

  private turn(bone: Bone, world: Quaternion) {
    bone.parent!.getWorldQuaternion(P)
    bone.quaternion.premultiply(P.clone().invert().multiply(world).multiply(P))
    bone.updateWorldMatrix(false, true)
  }

  update(dt: number, t: number, still: boolean) {
    for (const [n, q] of this.rest) this.bone(n).quaternion.copy(q)
    this.heart = damp(this.heart, this.heartTo, 3.2, dt)
    this.arm(MathUtils.smoothstep(this.heart, 0.02, 0.98))
    this.root.position.x = damp(this.root.position.x, this.home.x + this.stepTo.x, 3, dt)
    this.root.position.z = damp(this.root.position.z, this.home.z + this.stepTo.z, 3, dt)
    this.root.updateWorldMatrix(true, true)

    // nafas va oldinga egiliş — dunyo öqlarida
    const breath = still ? 0 : Math.sin(t * 1.5 + this.seed)
    this.lean = damp(this.lean, this.leanTo, 3.2, dt)
    A.set(1, 0, 0).applyQuaternion(this.root.quaternion)
    this.turn(this.bone('spine04'), Q.setFromAxisAngle(A, this.lean * 0.55))
    this.turn(this.bone('spine02'), Q.setFromAxisAngle(A, this.lean * 0.45 - breath * 0.012))
    if (!still) this.turn(this.bone('spine03'), Q.setFromAxisAngle(B.set(0, 1, 0), Math.sin(t * 0.43 + this.seed * 2) * 0.018))

    // Boş nigohga yarim buriladi, qolganini közlar qoplaydi: yuz tomoşabinga ham körinib turadi
    const head = this.bone('head')
    this.headPos(B)
    C.copy(this.look).sub(B)
    D.copy(C).applyQuaternion(P.copy(this.root.quaternion).invert())
    const wantYaw = MathUtils.clamp(Math.atan2(D.x, D.z), -0.36, 0.36)
    const wantPitch = MathUtils.clamp(-Math.atan2(D.y, Math.hypot(D.x, D.z)), -0.45, 0.5)
    this.yaw = damp(this.yaw, wantYaw, 4, dt)
    this.pitch = damp(this.pitch, wantPitch, 4, dt)
    this.nod = Math.max(0, this.nod - dt * 1.4)
    const talkBob = this.clock >= 0 && !still ? Math.sin(t * 5.1) * 0.02 + Math.sin(t * 2.3) * 0.02 : 0
    const extra = Math.sin(this.nod * Math.PI) * 0.22 + talkBob - this.lean * 0.5
    for (const [n, k] of [['neck02', 0.35], ['head', 0.5]] as const) {
      const b = this.bone(n)
      this.turn(b, Q.setFromAxisAngle(A.set(0, 1, 0), this.yaw * k))
      A.set(1, 0, 0).applyQuaternion(this.root.quaternion).applyAxisAngle(B.set(0, 1, 0), this.yaw * k)
      this.turn(b, Q.setFromAxisAngle(A, (this.pitch + extra) * k))
    }
    // közlar qolgan burçakni qoplaydi
    for (const n of ['eyeL', 'eyeR']) {
      const e = this.bone(n)
      A.set(0, 0, 1).applyQuaternion(head.getWorldQuaternion(P).multiply(this.headRestInv()))
      e.getWorldPosition(B)
      C.copy(this.look).sub(B).normalize()
      Q.setFromUnitVectors(A, C)
      const ang = 2 * Math.acos(Math.min(1, Math.abs(Q.w)))
      if (ang > 0.38) Q.slerp(P.identity(), 1 - 0.38 / ang)
      this.turn(e, Q.clone())
    }

    this.reachW = damp(this.reachW, this.reachTo, this.armSpeed, dt)
    if (this.reachW > 0.004) {
      // yöl örtasida qöl oldinga çiqadi — nimça içiga kirmaydi
      A.set(0, 0, 0.1 * Math.sin(this.reachW * Math.PI)).applyQuaternion(this.root.quaternion).add(this.reach)
      this.ik(A, this.reachW)
    }
    this.expression(dt, t, still)
  }

  private headInv: Quaternion | null = null
  /** Boşning modeldagi (tinç) burilişi teskarisi: köz «oldi»ni topiş uçun. */
  private headRestInv(): Quaternion {
    if (!this.headInv) {
      const cur = new Map([...this.bones].map(([n, b]) => [n, b.quaternion.clone()]))
      for (const [n, q] of this.rest) this.bone(n).quaternion.copy(q)
      this.root.updateWorldMatrix(true, true)
      this.headInv = this.bone('head').getWorldQuaternion(new Quaternion()).invert().multiply(this.root.getWorldQuaternion(new Quaternion()))
      for (const [n, q] of cur) this.bone(n).quaternion.copy(q)
      this.root.updateWorldMatrix(true, true)
    }
    return this.headInv
  }

  private ik(target: Vector3, weight: number) {
    const s = this.bone('upperarm01R')
    const e = this.bone('lowerarm01R')
    const S = s.getWorldPosition(new Vector3())
    const E = e.getWorldPosition(new Vector3())
    const W = this.palm(new Vector3()) // zanjir uçi — kaft: panja bilakning davomi bölib qoladi
    const a = S.distanceTo(E)
    const b = E.distanceTo(W)
    const T = W.clone().lerp(target, weight)
    const dir = T.clone().sub(S)
    const d = MathUtils.clamp(dir.length(), Math.abs(a - b) + 0.01, a + b - 0.004)
    dir.normalize()
    T.copy(S).addScaledVector(dir, d)
    const pole = E.clone().sub(S)
    pole.addScaledVector(dir, -pole.dot(dir))
    pole.y -= 0.05 // tirsak pastga qaraydi
    pole.addScaledVector(dir, -pole.dot(dir)).normalize()
    const x = (a * a - b * b + d * d) / (2 * d)
    const E2 = S.clone().addScaledVector(dir, x).addScaledVector(pole, Math.sqrt(Math.max(0, a * a - x * x)))
    this.turn(s, new Quaternion().setFromUnitVectors(E.sub(S).normalize(), E2.clone().sub(S).normalize()))
    e.getWorldPosition(E)
    this.palm(W)
    this.turn(e, new Quaternion().setFromUnitVectors(W.sub(E).normalize(), T.sub(E).normalize()))
  }

  private expression(dt: number, t: number, still: boolean) {
    const want: Record<string, number> = { smile: 0, smileOpen: 0, blink: 0, browUp: 0, browSad: 0, squint: 0 }
    if (this.mood === 'happy') Object.assign(want, { smile: 0.55, smileOpen: 0.45, squint: 0.25, browUp: 0.15 })
    if (this.mood === 'sorry') Object.assign(want, { smile: 0, browSad: 0.8 })
    for (const m of MOUTHS) want[m] = 0
    if (this.clock >= 0) {
      this.clock += dt * this.rate
      let k = this.keys.length - 1
      while (k > 0 && this.keys[k]!.t > this.clock + 0.03) k--
      const key = this.keys[k]
      if (key?.shape && this.clock < this.talkEnd) want[key.shape] = key.weight
      want.smile! *= 0.45
      want.smileOpen! *= 0.12
      want.browUp! += 0.25 * Math.max(0, Math.sin(t * 1.9))
    }
    if (t > this.blinkAt) {
      want.blink = 1
      if (t > this.blinkAt + 0.13) this.blinkAt = t + (still ? 5 : 2.2 + ((this.seed * 7.3 + t * 3.1) % 2.6))
    }
    for (const n in want) this.face[n] = damp(this.face[n] ?? 0, want[n]!, n === 'blink' ? 32 : n.startsWith('v_') || n === 'jawOpen' ? 20 : 6, dt)
    for (const m of this.faces) for (const n in this.face) {
      const i = m.morphTargetDictionary![n]
      if (i !== undefined) m.morphTargetInfluences![i] = this.face[n]!
    }
  }
}
