import { describe, test, expect } from 'vitest'
import {
  yearPillar, monthPillar, dayPillar, hourPillar, fourPillars, sajuNumbers, HOUR_OPTIONS,
  folkYearPillar, birthNotices,
} from './saju.js'

describe('yearPillar (입춘 시각 기준)', () => {
  test('한 해의 가운데는 그 해의 갑자', () => {
    expect(yearPillar('2024-06-01').name).toBe('갑진')
    expect(yearPillar('2026-09-02').name).toBe('병오')
  })
  test('설날이 아니라 입춘에 바뀐다 (2026 입춘 2/4 05:02, 설날 2/17)', () => {
    expect(yearPillar('2026-02-03').name).toBe('을사')
    expect(yearPillar('2026-02-05').name).toBe('병오')
    expect(yearPillar('2026-02-04', 1).name).toBe('을사') // 축시 01:30~03:30
    expect(yearPillar('2026-02-04', 4).name).toBe('병오') // 진시 07:30~09:30
  })
  test('설날이 입춘보다 빠른 해도 입춘에 바뀐다 (2025 설날 1/29)', () => {
    expect(yearPillar('2025-01-31').name).toBe('갑진')
  })
})

describe('folkYearPillar (설날 기준 띠)', () => {
  test('설날에 바뀐다', () => {
    expect(folkYearPillar('2026-02-16').name).toBe('을사')
    expect(folkYearPillar('2026-02-17').name).toBe('병오')
  })
})

describe('dayPillar (JDN 60갑자)', () => {
  test('2019-01-27은 갑자일 (앵커)', () => {
    expect(dayPillar('2019-01-27').name).toBe('갑자')
  })

  test('2000-01-01은 무오일', () => {
    expect(dayPillar('2000-01-01').name).toBe('무오')
  })
})

describe('monthPillar (오호둔)', () => {
  test('병오년 9월 2일은 병신월', () => {
    expect(monthPillar('2026-09-02').name).toBe('병신')
  })

  test('입춘 전 1월은 전년 기준 축월', () => {
    expect(monthPillar('2026-01-20').branch.ko).toBe('축')
  })
})

describe('hourPillar (오서둔)', () => {
  test('갑자일 자시는 갑자시', () => {
    expect(hourPillar('2019-01-27', 0).name).toBe('갑자')
  })

  test('시를 모르면 null', () => {
    expect(hourPillar('2019-01-27', '')).toBeNull()
    expect(hourPillar('2019-01-27', null)).toBeNull()
  })
})

describe('fourPillars / sajuNumbers', () => {
  test('네 기둥을 돌려준다', () => {
    const p = fourPillars('1990-05-15', 3)
    expect(p.year.name).toHaveLength(2)
    expect(p.month.name).toHaveLength(2)
    expect(p.day.name).toHaveLength(2)
    expect(p.hour.name).toHaveLength(2)
  })

  test('추천 번호는 1~45 서로 다른 6개 오름차순, 같은 입력이면 동일', () => {
    const nums = sajuNumbers('1990-05-15', 3, '2026-09-02')
    expect(nums).toHaveLength(6)
    expect(new Set(nums).size).toBe(6)
    for (const n of nums) {
      expect(n).toBeGreaterThanOrEqual(1)
      expect(n).toBeLessThanOrEqual(45)
    }
    expect([...nums].sort((a, b) => a - b)).toEqual(nums)
    expect(sajuNumbers('1990-05-15', 3, '2026-09-02')).toEqual(nums)
  })

  test('날짜가 바뀌면 번호도 바뀐다', () => {
    const days = ['2026-09-01', '2026-09-02', '2026-09-03']
    const uniq = new Set(days.map((d) => sajuNumbers('1990-05-15', 3, d).join(',')))
    expect(uniq.size).toBeGreaterThan(1)
  })
})

test('HOUR_OPTIONS는 자시부터 밤 자시까지 13개, 0~11은 지지 순번 그대로', () => {
  expect(HOUR_OPTIONS.map((o) => o.value)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
  expect(HOUR_OPTIONS[0].label).toBe('자시 (00:00~01:30)')
  expect(HOUR_OPTIONS[1].label).toBe('축시 (01:30~03:30)')
  expect(HOUR_OPTIONS[11].label).toBe('해시 (21:30~23:30)')
  expect(HOUR_OPTIONS[12].label).toBe('밤 자시 (23:30~24:00)')
})

describe('monthPillar (절기 시각 기준)', () => {
  test('소한 전 1월은 자월, 소한 뒤는 축월', () => {
    expect(monthPillar('2026-01-03').name).toBe('무자')
    expect(monthPillar('2026-01-07').name).toBe('기축')
  })
  test('입춘이 지나면 새해의 인월', () => {
    expect(monthPillar('2026-02-05').name).toBe('경인')
  })
  test('12월 대설 뒤는 자월', () => {
    expect(monthPillar('2026-12-22').name).toBe('경자')
  })
})

describe('밤 자시 (다음 날 일주)', () => {
  test('일주와 시주가 다음 날 자시와 같다', () => {
    const night = fourPillars('1990-05-15', 12)
    const next = fourPillars('1990-05-16', 0)
    expect(night.day.name).toBe(next.day.name)
    expect(night.hour.name).toBe(next.hour.name)
  })
  test('12월 31일이면 이듬해 1월 1일로 넘어간다', () => {
    expect(fourPillars('1999-12-31', 12).day.name).toBe('무오') // 2000-01-01
  })
})

test('알 수 없는 시 값은 모름으로 다룬다', () => {
  for (const h of [99, 13, -1, 1.5, NaN, '', null, undefined]) expect(fourPillars('1990-05-15', h).hour).toBeNull()
})

test('연도를 치는 도중의 날짜에도 오류가 나지 않는다', () => {
  for (const d of ['0001-05-15', '0019-02-04', '0199-12-31']) {
    expect(fourPillars(d, 12).year.name).toMatch(/^[가-힣]{2}$/)
    expect(() => birthNotices(d, null)).not.toThrow()
  }
})

describe('birthNotices', () => {
  const text = (d, h) => birthNotices(d, h).join('\n')
  test('평범한 날은 안내가 없다', () => {
    expect(birthNotices('1995-06-15', 3)).toEqual([])
  })
  test('절기 당일 시를 모르면 앞뒤 두 경우를 알린다', () => {
    const t = text('2026-02-04', null)
    expect(t).toContain('입춘')
    expect(t).toContain('을사년 기축월')
    expect(t).toContain('병오년 경인월')
  })
  test('절기 당일이라도 시각이 분명히 갈리면 절기 안내가 없다', () => {
    expect(text('2026-02-04', 6)).not.toContain('들었습니다')
  })
  test('설날 띠와 사주 년주가 다르면 알린다', () => {
    expect(text('2026-02-10', 6)).toContain('설날 기준으로는 뱀띠')
    expect(text('2026-02-10', 6)).toContain('말띠')
    expect(text('2025-01-31', 6)).toContain('설날 기준으로는 뱀띠')
  })
  test('서머타임과 옛 표준시 기간을 알린다', () => {
    expect(text('1988-07-01', 3)).toContain('1시간을 빼고')
    expect(text('1957-01-15', 3)).toContain('30분을 더하고')
    expect(text('1957-07-15', 3)).toContain('30분을 빼고')
    expect(text('1990-07-01', 3)).toBe('')
  })
})
