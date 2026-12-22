import { describe, test, expect } from 'vitest'
import { TERM_NAMES, termMinutes } from './solar-terms.js'

const at = (y, i) => new Date(Date.UTC(y, 0, 1) + termMinutes(y, i) * 60000).toISOString().slice(0, 16).replace('T', ' ')
const minutes = (s) => Date.parse(`${s.replace(' ', 'T')}:00Z`) / 60000

describe('termMinutes', () => {
  // 역서에 실린 입춘 시각(한국표준시). 표는 반올림하지 않으므로 2분까지 허용한다.
  test.each([
    '1950-02-04 18:22', '1965-02-04 09:46', '1970-02-04 14:46', '1975-02-04 19:59', '1980-02-05 01:10',
    '1985-02-04 06:12', '1990-02-04 11:14', '1995-02-04 16:13', '2000-02-04 21:40', '2005-02-04 02:43',
    '2010-02-04 07:48', '2015-02-04 12:58', '2021-02-03 23:59',
  ])('입춘 %s', (published) => {
    const y = Number(published.slice(0, 4))
    expect(Math.abs(minutes(at(y, 1)) - minutes(published))).toBeLessThanOrEqual(2)
  })

  test('해마다 12개가 달 순서대로 있고 3~9일 사이에 든다', () => {
    expect(TERM_NAMES).toHaveLength(12)
    for (let y = 1929; y <= 2050; y++) {
      for (let i = 0; i < 12; i++) {
        const s = at(y, i)
        expect(Number(s.slice(5, 7))).toBe(i + 1)
        expect(Number(s.slice(8, 10))).toBeGreaterThanOrEqual(3)
        expect(Number(s.slice(8, 10))).toBeLessThanOrEqual(9)
      }
    }
  })

  test('표 밖의 해도 오류 없이 어림값을 준다', () => {
    for (const y of [1, 19, 199, 1900, 2100]) expect(Number.isFinite(termMinutes(y, 1))).toBe(true)
  })
})
