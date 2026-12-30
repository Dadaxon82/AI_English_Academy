import { describe, expect, it } from 'vitest'
import { guestDayIds, isGuestAllowedPath } from '../lib/guest'

describe('mehmon rejimi (A0.1 va A1.1)', () => {
  it('A0.1 va A1.1 kunlari', () => {
    expect([...guestDayIds()].sort()).toEqual(['a0-day-01', 'a0-day-02', 'a0-day-03', 'a0-day-04', 'a1-day-01', 'a1-day-02', 'a1-day-03', 'a1-day-04'])
  })

  it('asosiy sahifalar ochiq', () => {
    for (const p of ['/', '/dashboard', '/path', '/sections', '/settings', '/mobile-app', '/onboarding', '/login', '/dashboard/', '/lang/de', '/lang/ko', '/today', '/practice', '/league', '/profile', '/alphabet/a0-letter-a']) {
      expect(isGuestAllowedPath(p)).toBe(true)
    }
  })

  it('A0.1 va A1.1 darslari ochiq, boshqa bölim darslari yopiq', () => {
    expect(isGuestAllowedPath('/lesson/a0-day-01/vocabulary')).toBe(true)
    expect(isGuestAllowedPath('/day/a0-day-01')).toBe(true)
    expect(isGuestAllowedPath('/lesson/a1-day-01/vocabulary')).toBe(true)
    expect(isGuestAllowedPath('/lesson/a1-day-04/grammar')).toBe(true)
    expect(isGuestAllowedPath('/lesson/a1-day-05/vocabulary')).toBe(false)
    expect(isGuestAllowedPath('/lesson/a2-day-01/vocabulary')).toBe(false)
  })

  it('qolgan sahifalar yopiq', () => {
    for (const p of ['/vocabulary', '/grammar', '/mock-exam', '/progress', '/errors', '/quick', '/shorts', '/admin', '/nomalum']) {
      expect(isGuestAllowedPath(p)).toBe(false)
    }
  })
})
