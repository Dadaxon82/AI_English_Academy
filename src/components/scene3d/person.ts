/**
 * Fotorealistik qahramon: yuz va mimika — ICT-FaceKit (USC, MIT), gavda va teri — MakeHuman (CC0),
 * kiyim, soç, döppi — özimizniki. Yuzlar öylab topilgan, heç bir haqiqiy odamniki emas.
 */
import {
  Color, DoubleSide, MeshPhysicalMaterial, RepeatWrapping, ShaderChunk, ShaderMaterial, SRGBColorSpace, TextureLoader, Vector2, Vector3,
  type Group, type Interpolant, type Material, type Mesh, type MeshPhysicalMaterialParameters, type SkinnedMesh, type Texture,
} from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Actor } from './actor'

export type PersonWho = 'boy' | 'waiter'
export const PERSON_MAPS = (w: PersonWho) => [
  `${w}_face`, `${w}_face_n`, `${w}_hand`, `${w}_hand_n`, `${w}_shirt`, `${w}_vest`, ...(w === 'boy' ? ['boy_sash', 'adras'] : []),
  'lash', 'doppi', 'doppi_n', 'weave_n', 'twill_n', 'trim',
]
const LINEAR = /_n$/

export async function personMaps(w: PersonWho, url: (name: string) => string): Promise<Record<string, Texture>> {
  const l = new TextureLoader()
  const list = await Promise.all(PERSON_MAPS(w).map(async (n) => {
    const t = await l.loadAsync(url(n))
    if (!LINEAR.test(n)) t.colorSpace = SRGBColorSpace
    if (/_(face|face_n|hand|hand_n)$/.test(n)) t.flipY = /hand/.test(n)
    if (/^(weave_n|twill_n|trim|adras|doppi|doppi_n)$/.test(n)) t.wrapS = t.wrapT = RepeatWrapping
    t.anisotropy = 8
    return [n, t] as const
  }))
  return Object.fromEntries(list)
}

type Patch = { body?: string; skin?: boolean; ao?: string; rest?: string; cloth?: Texture; gain?: number; twoUv?: boolean }
/** COLOR_0: r — soya (AO); terida g — soç osti; matoda g — çetgaça masofa, b — old çok. */
function patch(m: Material, o: Patch) {
  m.onBeforeCompile = (s) => {
    let vp = `const vec4 REST=vec4(${o.rest ?? '0.,0.,0.,1.'}); ` + 'attribute vec4 color; varying vec4 vK; varying vec3 vP;'
    let vm = 'vK=color; vP=position*REST.w+REST.xyz;'
    let fp = 'varying vec4 vK; varying vec3 vP;'
    let fm = ''
    if (o.cloth) {
      s.uniforms.clothMap = { value: o.cloth }
      vp += 'attribute vec4 _pa, _pb, _pw; varying vec4 vA, vB, vW;'
      vm += 'vA=_pa; vB=_pb; vW=_pw;'
      fp += 'varying vec4 vA, vB, vW; uniform sampler2D clothMap;'
      fm += `{ vec4 w=vW*vW; float t=w.x+w.y+w.z+w.w+1e-5; vec3 c=(texture2D(clothMap,vA.xy).rgb*w.x+texture2D(clothMap,vA.zw).rgb*w.y+texture2D(clothMap,vB.xy).rgb*w.z+texture2D(clothMap,vB.zw).rgb*w.w)/t; diffuseColor.rgb=mix(diffuseColor.rgb,c*${(o.gain ?? 1).toFixed(2)},smoothstep(0.,.12,vW.x+vW.y+vW.z+vW.w)); }`
    }
    if (o.twoUv) {
      vp += 'attribute vec2 uv1; varying float vS;'
      vm += 'vS=uv1.x;'
      fp += 'varying float vS;'
    }
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${vp}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${vm}`)
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${fp}`)
      .replace('#include <map_fragment>', `#include <map_fragment>\n${fm}\n${o.body ?? ''}`)
      .replace('#include <aomap_fragment>', `vec3 aoC=${o.ao ?? 'vec3(vK.r)'}; reflectedLight.indirectDiffuse*=aoC; reflectedLight.indirectSpecular*=smoothstep(.15,.9,vK.r); reflectedLight.directSpecular*=smoothstep(.1,.7,vK.r); reflectedLight.directDiffuse*=mix(vec3(1.),aoC,.45);`)
    // teri osti yoruğligi: nur soyaga qizğiş ötiş bilan kiradi
    if (o.skin) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_pars_fragment>', ShaderChunk.lights_physical_pars_fragment.replace(
      'reflectedLight.directDiffuse += irradiance * BRDF_Lambert( material.diffuseColor );',
      'vec3 wr=vec3(.22,.09,.045); vec3 sNL=pow(clamp((dot(geometryNormal,directLight.direction)+wr)/(1.+wr),0.,1.),vec3(1.15)); reflectedLight.directDiffuse+=sNL*directLight.color*BRDF_Lambert(material.diffuseColor);'))
  }
  m.customProgramCacheKey = () => JSON.stringify([o.body, o.skin, o.ao, o.rest, !!o.cloth, o.gain, o.twoUv])
  return m
}

const EYE = (iris: number) => `
vec2 e=vEye; float R=min(length(e)*${(0.5 / iris).toFixed(3)},2.), A=atan(e.y,e.x); const float I=.5;
float f=.5+.5*sin(A*46.+sin(A*9.)*3.); f=mix(f,.5+.5*sin(A*113.+R*30.),.45);
vec3 ir=mix(vec3(.022,.009,.004),vec3(.085,.037,.015),f*smoothstep(I,.22,R)); ir=mix(ir,vec3(.12,.056,.021),.5*smoothstep(.30,.20,R)*f); ir*=mix(1.,.28,smoothstep(I-.10,I,R)); ir=mix(vec3(.002),ir,smoothstep(.185,.215,R));
float vn=smoothstep(.55,1.2,R)*(.5+.5*sin(A*7.+R*16.)); vec3 sc=mix(vec3(.37,.33,.30),vec3(.34,.23,.19),.35*vn*smoothstep(.6,1.,abs(e.x)));
diffuseColor.rgb=mix(ir,sc,smoothstep(I-.02,I+.035,R))*mix(.28,1.,smoothstep(.12,.75,vK.r))*mix(1.,.34,smoothstep(-.02,.40,e.y));`

/** Soç tolasi: tola böylab çöziluvçan yaltiraş (Kajiya–Kay). uv.x — ildizdan uçgaça, uv.y — tolaning tusi. */
function strand(dark: string, light: string): ShaderMaterial {
  return new ShaderMaterial({
    side: DoubleSide,
    uniforms: { sun: { value: new Vector3(-0.75, 0.95, 1.45) }, power: { value: 1 } },
    vertexShader: `varying vec3 T,Q; varying vec2 u;
#include <morphtarget_pars_vertex>
#include <skinning_pars_vertex>
void main(){
#include <beginnormal_vertex>
#include <skinbase_vertex>
#include <skinnormal_vertex>
#include <begin_vertex>
#include <morphtarget_vertex>
#include <skinning_vertex>
T=normalize(mat3(modelMatrix)*objectNormal); vec4 p=modelMatrix*vec4(transformed,1.); Q=p.xyz; u=uv; gl_Position=projectionMatrix*viewMatrix*p; }`,
    fragmentShader: `varying vec3 T,Q; varying vec2 u; uniform vec3 sun; uniform float power;
void main(){ vec3 V=normalize(cameraPosition-Q), l=normalize(sun), t=normalize(T), h=normalize(l+V); vec3 b=mix(${dark},${light},u.y);
float tl=dot(t,l), tv=dot(t,V), th=dot(t,h)+(u.y-.5)*.12;
vec3 c=b*(sqrt(max(0.,1.-tl*tl))*1.6+.9)*(.35+.65*u.x)+vec3(.13,.12,.115)*pow(sqrt(max(0.,1.-th*th)),70.)*.4*smoothstep(.1,.6,u.x)+b*pow(sqrt(max(0.,1.-pow(dot(t,h)+.09,2.))),18.)*2.2+vec3(.27)*.012*pow(1.-abs(tv),2.)*u.x;
gl_FragColor=vec4(c*power,1.);
#include <tonemapping_fragment>
#include <colorspace_fragment>
}`,
  })
}

const TRIM = (w: string) => `{ float w=${w}, e=vK.g*.03; if(e<w){ vec3 j=texture2D(trimMap,vec2(vS*7.,1.-e/w)).rgb; float g=dot(j,vec3(.3,.5,.2)); diffuseColor.rgb=mix(j,g*vec3(1.12,.92,.66),.7); } diffuseColor.rgb*=1.-.55*smoothstep(.0014,.0007,abs(e-w)); }`

/** Sahnaga moslaş: ton korreksiyasi rangni oqartirsa — yoruğlik va töyinganlik tuzatmasi, soç uçun quyoş yönalişi. */
export interface Look { gain: number; sat: number; sun: Vector3 }

function suit(m: Material, { gain, sat, sun }: Look) {
  if (m instanceof ShaderMaterial) {
    m.uniforms.sun!.value = sun
    m.uniforms.power!.value = gain * 1.7
    return
  }
  const compile = m.onBeforeCompile
  const key = m.customProgramCacheKey()
  m.onBeforeCompile = (s, r) => {
    compile.call(m, s, r)
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight=max(mix(vec3(dot(outgoingLight,vec3(.21,.72,.07))),outgoingLight,${sat.toFixed(2)}),0.)*${gain.toFixed(2)};\n#include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => `${key}|${gain}|${sat}`
}

export function dressPerson(g: GLTF, w: PersonWho, t: Record<string, Texture>, trash: { dispose(): void }[], look?: Look): Actor {
  const boy = w === 'boy'
  const root = g.scene.getObjectByName(w) as Group
  const info = root.userData as { iris: number; eye: [number, number, number] }
  const rep = (n: string, k: number) => { const c = t[n]!.clone(); c.repeat.set(k, k); c.needsUpdate = true; trash.push(c); return c }
  const phys = (o: MeshPhysicalMaterialParameters) => new MeshPhysicalMaterial(o)
  const skinLook = { roughness: 0.41, specularIntensity: 0.6, sheen: 0.28, sheenRoughness: 0.45, sheenColor: new Color('#e8b9a0'), envMapIntensity: 0.9 }
  const skinAo = 'pow(vec3(clamp(vK.r,0.,1.)),vec3(.92,1.,1.04))'
  // GLB nuqtalari siqilgan (kvantlangan): metrdagi tinç holat böğin matritsasi orqali tiklanadi
  root.updateMatrixWorld(true)
  const { bones, boneInverses } = (root.getObjectByName('skin') as SkinnedMesh).skeleton
  const q = root.matrixWorld.clone().invert().multiply(bones[0]!.matrixWorld).multiply(boneInverses[0]!).elements
  const rest = [q[12]!, q[13]!, q[14]!, q[0]!].map((x) => x.toFixed(6)).join(',')
  const e = info.eye.map((x) => x.toFixed(4)).join(',')
  const beard = boy ? '' : `{ vec3 b=vP-vec3(${e}); float j=smoothstep(-.036,-.052,b.y)*smoothstep(-.135,-.10,b.y)*smoothstep(-.10,-.05,b.z+.03); diffuseColor.rgb*=mix(vec3(1.),vec3(.80,.83,.86),j*.75); }`
  // qovoq va quloq oldidagi qizğiş tusni yuzning umumiy tusiga yaqinlaştiradi
  const even = `{ vec3 q=(vP-vec3(${e}))*${boy ? '1.22' : '1.'}; float ax=abs(q.x); float k=max(.75*smoothstep(.034,.014,length(vec2(ax-.031,(q.y-.006)*1.2))),.65*smoothstep(.040,.052,ax)*smoothstep(.074,.066,ax)*smoothstep(-.085,-.06,q.y)*smoothstep(.02,.0,q.y)); diffuseColor.rgb=mix(diffuseColor.rgb,vec3(1.62,.86,.57)*dot(diffuseColor.rgb,vec3(.21,.72,.07)),k); float lip=smoothstep(2.05,2.7,diffuseColor.r/max(diffuseColor.g,.01))*smoothstep(.034,.024,ax)*smoothstep(-.095,-.085,q.y)*smoothstep(-.045,-.055,q.y); diffuseColor.rgb*=mix(vec3(1.),vec3(.86,.72,.80),lip); diffuseColor.rgb*=1.-.32*smoothstep(2.1,2.5,diffuseColor.r/max(diffuseColor.g,.01))*smoothstep(.017,.012,ax)*smoothstep(-.056,-.050,q.y)*smoothstep(-.028,-.036,q.y); }`
  const trim = (m: Material) => { const f = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { f.call(m, s, r); s.uniforms.trimMap = { value: t.trim! }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D trimMap;') }; return m }
  const eyes = patch(phys({ roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.02 }), { body: EYE(info.iris) })
  const eyeCompile = eyes.onBeforeCompile
  eyes.onBeforeCompile = (s, r) => {
    eyeCompile.call(eyes, s, r)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vEye;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvEye=uv;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vEye;')
  }
  const linen = { color: boy ? '#dbcfc1' : '#d4cac0', roughness: 0.9, side: DoubleSide, sheen: 0.25, sheenRoughness: 0.7, sheenColor: new Color('#ffffff'), normalMap: rep('weave_n', 28), normalScale: new Vector2(0.6, 0.6) } satisfies MeshPhysicalMaterialParameters
  const shirt = patch(phys(linen), { cloth: t[`${w}_shirt`], gain: boy ? 0.9 : 1.02, ao: 'vec3(mix(.74,1.,vK.r))' })
  const button = patch(phys({ color: boy ? '#d9d2c4' : '#d9d2c4', roughness: 0.25, clearcoat: 0.6 }), {})
  // uzoqdan lab ostidagi tiş va milk piksellari teşib çiqmasin
  const inner = { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 1500 }
  const by: Record<string, Material> = {
    skin: patch(phys({ map: t[`${w}_face`], normalMap: t[`${w}_face_n`], normalScale: new Vector2(1, 1).multiplyScalar(boy ? 0.38 : 0.52), color: boy ? '#f0eeee' : '#f8f6f4', ...skinLook }), { skin: true, ao: skinAo, rest, body: `diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*vec3(.085,.062,.05),vK.g*.92);${even}${beard}` }),
    hands: patch(phys({ map: t[`${w}_hand`], normalMap: t[`${w}_hand_n`], normalScale: new Vector2(0.55, 0.55), color: boy ? new Color(1.07, 1.13, 1.16) : new Color(1.1, 1.16, 1.18), ...skinLook, roughness: 0.52 }), { skin: true, ao: skinAo }),
    eyes,
    lash: phys({ map: t.lash, color: '#0c0706', alphaTest: 0.05, opacity: 0.85, transparent: true, depthWrite: false, side: DoubleSide, roughness: 0.7 }),
    teeth: patch(phys({ ...inner, color: '#d8c9b2', roughness: 0.28, clearcoat: 0.4, envMapIntensity: 0.6 }), { body: 'diffuseColor.rgb*=1.-.82*vK.g;', ao: 'vec3(.3+.7*smoothstep(0.,.55,vK.r))' }),
    gum: patch(phys({ ...inner, color: '#8c3f3a', roughness: 0.55, side: DoubleSide, envMapIntensity: 0.5 }), { body: 'diffuseColor.rgb*=1.-.8*vK.g;' }),
    mouth: phys({ ...inner, color: '#3a1614', roughness: 0.6, side: DoubleSide, envMapIntensity: 0.1 }),
    hair: strand('vec3(.0052,.0036,.0029)', 'vec3(.0145,.0095,.0070)'),
    brow: strand('vec3(.012,.0075,.0052)', 'vec3(.026,.0165,.0110)'),
    hat: phys({ map: t.doppi, normalMap: t.doppi_n, roughness: 0.92, sheen: 0.3, sheenRoughness: 0.6, sheenColor: new Color('#5a5d66'), envMapIntensity: 0.8 }),
    shirt, collar: shirt, placket: shirt, btn: button,
    vbtn: patch(phys({ color: '#17120f', roughness: 0.3, clearcoat: 0.7 }), {}),
  }
  if (boy) {
    by.chopon = trim(patch(phys({ map: rep('adras', 3.1), normalMap: rep('weave_n', 16), normalScale: new Vector2(0.3, 0.3), roughness: 0.58, side: DoubleSide, sheen: 0.15, sheenRoughness: 0.4, sheenColor: new Color('#6b5a50') }), { cloth: t.boy_vest, gain: 1.35, twoUv: true, body: TRIM('.014') }))
    by.sash = patch(phys({ color: '#7d1220', normalMap: rep('weave_n', 28), normalScale: new Vector2(0.2, 0.2), roughness: 0.8, side: DoubleSide, sheen: 0.25, sheenRoughness: 0.5, sheenColor: new Color('#d06a5a') }), { cloth: t.boy_sash })
  } else {
    by.vest = trim(patch(phys({ color: '#13192d', normalMap: rep('twill_n', 30), normalScale: new Vector2(0.35, 0.35), roughness: 0.8, side: DoubleSide, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new Color('#3a4870') }), { cloth: t.waiter_vest, gain: 1.35, twoUv: true, ao: 'vec3(mix(.7,1.,vK.r))', body: `${TRIM('.012')} diffuseColor.rgb*=1.-.6*smoothstep(.0016,.0008,vK.b*.03);` }))
  }
  if (look) for (const m of new Set(Object.values(by))) suit(m, look)
  trash.push(...Object.values(by), ...Object.values(t))
  g.scene.traverse((o) => {
    const m = o as Mesh
    if (!m.isMesh) return
    const mat = by[m.name]
    if (!mat) throw new Error(`material yöq: ${m.name}`)
    m.material = mat
    m.castShadow = !/^(eyes|lash|teeth|gum|mouth|brow|btn|vbtn)$/.test(m.name)
    m.receiveShadow = m.name !== 'hair'
    m.frustumCulled = false
    trash.push(m.geometry)
  })
  // „qol“ klipi: 0 — qöl tuşgan, 1 — köksida. Mikser emas: u özgarmagan kalitni qayta yozmaydi, Actor esa har kadrda tinç holatga qaytaradi
  const arm = g.animations[0]!.tracks.map((k) => {
    const bone = root.getObjectByName(k.name.split('.')[0]!)!
    const at = (k as unknown as { createInterpolant(): Interpolant }).createInterpolant()
    return (x: number) => void bone.quaternion.fromArray(at.evaluate(x) as Float32Array)
  })
  const sleeves: Mesh[] = []
  root.traverse((o) => { if ((o as Mesh).morphTargetDictionary?.low !== undefined) sleeves.push(o as Mesh) })
  return new Actor(root, boy ? 1.3 : 4.1, boy ? 3.2 : 4.5, (x) => {
    arm.forEach((f) => f(x))
    // qöl tuşganda yeng tirsagidagi ğijim yoyiladi
    for (const m of sleeves) m.morphTargetInfluences![m.morphTargetDictionary!.low!] = Math.min(1, (1 - x) * 2.5)
  })
}
