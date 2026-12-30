/**
 * Fotorealistik qahramonlar (sinov). Yuz, qöl va kiyim teksturasi etalon suratdan modelga proyeksiya qilingan,
 * şuning uçun yumşoq studiya yoruğligi teksturada bor: jonli yoruğlik ustiga yengil qöşiladi, köpaytirilmaydi.
 */
import { Color, DoubleSide, Euler, MeshStandardMaterial, Quaternion, Vector2, Vector3, Vector4, type Material, type Mesh, type Object3D, type Texture } from 'three'
import type { GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { Actor } from './actor'
import type { Who } from './cafeStage'

export const REAL_MAPS = ['head', 'hands', 'cloth'] as const

/** Yumilgan qovoq: tekstura özagida kiprik va soya bor, çözilganda xira doğ bölib qolardi. */
interface Lids {
  /** Köz markazlari (UV) */
  at: [number, number, number, number]
  color: string
  blink: { value: number }
}

/** Suratdagi rang töyinganligi. Kafeda ton korreksiyasi rangni öçiradi — şuning uçun oşiriladi; studiyada 1. */
export const grade = { value: 1.22 }

/** `lit` — jonli yoruğlik ulişi: qolgani teksturadagi studiya yoruğligidan. */
function photo(map: Texture, p: { lit: number; gain: number; rough: number; skin?: boolean; cut?: boolean; side?: typeof DoubleSide; lids?: Lids }): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ map, roughness: p.rough, envMapIntensity: 0.8, ...(p.cut ? { alphaTest: 0.5 } : {}), ...(p.side ? { side: p.side } : {}) })
  m.customProgramCacheKey = () => (p.skin ? 'surat-teri' : 'surat') + (p.lids ? '-qovoq' : '') + (p.side ? '-ikki' : '')
  m.onBeforeCompile = (s) => {
    s.uniforms.uLit = { value: p.lit }
    s.uniforms.uGain = { value: p.gain }
    s.uniforms.uSat = grade
    if (p.lids) {
      s.uniforms.uEyes = { value: new Vector4(...p.lids.at) }
      s.uniforms.uLid = { value: new Color(p.lids.color) }
      s.uniforms.uBlink = p.lids.blink
    }
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uLit; uniform float uGain; uniform float uSat;' + (p.lids ? ' uniform vec4 uEyes; uniform vec3 uLid; uniform float uBlink;' : ''))
      .replace(
        '#include <map_fragment>',
        // sahnaning ton korreksiyasi rangni öçiradi: suratdagi töyinganlik qaytariladi
        '#include <map_fragment>\n' +
          (p.lids
            ? `{ vec2 r = vec2( 0.052, 0.024 ); float d = min( length( ( vMapUv - uEyes.xy ) / r ), length( ( vMapUv - uEyes.zw ) / r ) );
          diffuseColor.rgb = mix( diffuseColor.rgb, uLid * mix( vec3( 1.0 ), vec3( 0.2, 0.14, 0.12 ), smoothstep( 0.42, 0.62, ( vMapUv.y - uEyes.y ) / r.y ) ), 0.9 * uBlink * ( 1.0 - smoothstep( 0.6, 1.0, d ) ) ); }`
            : '') +
          '{ float g = dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ); diffuseColor.rgb = max( mix( vec3( g ), diffuseColor.rgb, uSat ), 0.0 ) * mix( 0.86, 1.0, smoothstep( 0.0, 0.6, g ) ); }' +
          // kiyimning iç tomoni soyada
          (p.side ? ' if ( ! gl_FrontFacing ) diffuseColor.rgb *= 0.5;' : ''),
      )
      .replace(
        '#include <lights_fragment_end>',
        `#include <lights_fragment_end>
        ${p.skin ? `#if NUM_DIR_LIGHTS > 0
        { float n = dot( normal, directionalLights[ 0 ].direction );
          float w = smoothstep( -0.45, 0.1, n ) * ( 1.0 - smoothstep( 0.05, 0.6, n ) );
          reflectedLight.directDiffuse += diffuseColor.rgb * vec3( 0.09, 0.022, 0.01 ) * w * directionalLights[ 0 ].color; }
        #endif` : ''}
        // qora soç va döppi yaltiramaydi: aks holda kulrang bölib ketadi
        float dark = smoothstep( 0.0, 0.12, dot( diffuseColor.rgb, vec3( 0.2126, 0.7152, 0.0722 ) ) );
        reflectedLight.directSpecular *= mix( 0.15, 1.0, dark );
        reflectedLight.indirectSpecular *= mix( 0.12, 1.0, dark );
        reflectedLight.directDiffuse *= uLit;
        reflectedLight.indirectDiffuse = mix( diffuseColor.rgb * uGain, reflectedLight.indirectDiffuse, uLit )${p.skin ? ' * mix( vec3( 1.0 ), vec3( 1.06, 0.99, 0.94 ), ( uSat - 1.0 ) * 4.5 )' : ''};`,
      )
  }
  return m
}

/** Köz: ustki qovoq soyasi va nam yaltiroqlik — busiz köz «şişa» körinadi. */
function eye(map: Texture): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ map, roughness: 0.1, alphaTest: 0.3, envMapIntensity: 0.35 })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace(
      '#include <map_fragment>',
      `#include <map_fragment>
      { vec3 e = normalize( vNormal ); float w = smoothstep( 0.12, 0.4, dot( diffuseColor.rgb, vec3( 0.333 ) ) ); diffuseColor.rgb *= mix( vec3( 1.0 ), vec3( 1.05, 0.8, 0.72 ), w ) * mix( 0.25, 1.0, smoothstep( 0.42, -0.1, e.y ) ) * mix( 0.4, 1.0, smoothstep( 0.4, 0.97, e.z ) ); }`,
    ).replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\nreflectedLight.indirectSpecular *= 0.18;')
  }
  return m
}

/** Döppi: iç tomoni qora astar — pastdan qaralganda boş bilan hoşiya orasidan orqa fon körinmasin. */
function cap(map: Texture, normalMap: Texture): MeshStandardMaterial {
  const m = new MeshStandardMaterial({ map, normalMap, normalScale: new Vector2(1, -1), roughness: 0.88, envMapIntensity: 0.8, side: DoubleSide })
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\nif ( ! gl_FrontFacing ) diffuseColor.rgb = vec3( 0.012 );')
  }
  return m
}

export function dressReal(g: GLTF, w: Who, t: Record<string, Texture>, hat: { map: Texture; normal: Texture }, trash: { dispose(): void }[]): Actor {
  const boy = w === 'boy'
  const cloth = photo(t.cloth!, { lit: 0.38, gain: 1.05, rough: 0.82, cut: true, side: DoubleSide })
  const teeth = photo(t.teeth!, { lit: 0.25, gain: boy ? 1 : 0.12, rough: 0.8 })
  const lids: Lids = { at: boy ? [0.379, 0.177, 0.55, 0.178] : [0.506, 0.172, 0.676, 0.173], color: boy ? '#b98566' : '#b27f68', blink: { value: 0 } }
  const by: Record<string, Material> = {
    head: photo(t.head!, { lit: 0.32, gain: 1.08, rough: 0.62, skin: true, lids }),
    hands: photo(t.hands!, { lit: 0.32, gain: 1.08, rough: 0.65, skin: true }),
    // tangenssiz geometriyada normal xaritaning Y öqi teskari (GLTFLoader ham şunday qiladi)
    doppi: cap(hat.map, hat.normal),
    cloth,
    teeth,
    tongue: new MeshStandardMaterial({ color: '#6b2f2a', roughness: 0.6, envMapIntensity: 0.3 }),
    eyes: eye(t.eye!),
  }
  trash.push(...Object.values(by))
  g.scene.traverse((o: Object3D) => {
    const m = o as Mesh
    if (!m.isMesh) return
    const key = (m.material as Material).name.replace(`${w}_`, '')
    m.material = by[key] ?? cloth
    m.castShadow = !['eyes', 'teeth', 'tongue'].includes(key)
    m.receiveShadow = true
    m.frustumCulled = false
    trash.push(m.geometry)
  })
  // Modelning asosiy pozasi — etalon: bolaning öng qöli köksida. Tinç holatda qöl belboğ yoniga tuşadi.
  const rest = boy ? { drop: new Vector3(-0.09, -0.15, 0.06), turn: new Quaternion().setFromAxisAngle(new Vector3(0, 0, 1), -0.45) } : undefined
  const a = new Actor(g.scene.getObjectByName(w)!, boy ? 1.3 : 4.1, boy ? 3.2 : 4.5, rest)
  a.turnMax = 0.2
  a.mouth = 0.7
  a.lidRest = 0.12
  a.blink = lids.blink
  // Köksidagi kaft idiş ustiga buriladi: barmoqlar oldinga, kaft pastga
  if (!boy) a.grip = new Quaternion().setFromEuler(new Euler(0.55, 0, -1.2, 'XYZ')).multiply(new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), -1.35))
  return a
}
