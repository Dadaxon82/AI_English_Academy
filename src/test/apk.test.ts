import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { parseChanges, parseReleases } from '../lib/apk'

const apk = [{ name: 'app-release.apk' }]
const rel = (tag_name: string, extra = {}) => ({ tag_name, published_at: '2026-12-30T03:14:58Z', body: '', assets: apk, ...extra })

describe('APK relizlari', () => {
  it('navbatdagi reliz izohidan yangiliklar öqiladi (sahifa şu şaklga tayanadi)', () => {
    const items = parseChanges(readFileSync('mobile/RELEASE_NOTES.md', 'utf8'))
    expect(items.length).toBeGreaterThan(0)
    // «Örnatiş» bölimi yangilik emas
    expect(items.join()).not.toMatch(/imzo kaliti|app-release\.apk/)
  })

  it('CRLF, qalin yozuv; bölim yöq bölsa böş', () => {
    expect(parseChanges('## Örnatiş\r\n- fayl\r\n## 1.0.0 dan keyin nima özgardi\r\n\r\n- **Bir** `x`\r\n- Ikki\r\n\r\n---\r\nSHA')).toEqual(['Bir x', 'Ikki'])
    expect(parseChanges('- band')).toEqual([])
  })

  it('faqat yuklab olsa böladigan Android relizlari', () => {
    const list = parseReleases([
      rel('v2.0.0-mobile', { draft: true }),
      rel('v1.9.0-mobile', { assets: [] }),
      rel('v3.0.0'),
      rel('v1.8.0-mobile', { prerelease: true }),
      rel('v1.7.2-mobile'),
    ])
    expect(list.map((r) => r.version)).toEqual(['1.7.2'])
    expect(parseReleases({ message: 'rate limit' })).toEqual([])
  })
})
