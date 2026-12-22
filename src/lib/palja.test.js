import { describe, test, expect } from 'vitest'
import { tenGod, readPalja } from './palja.js'
import { PILLAR_TEXT, STEM_TEXT, BRANCH_TEXT, TEN_GOD_TEXT } from './palja-text.js'
import { STEMS, BRANCHES } from './saju.js'

test('십성: 갑 일간이 본 열 천간', () => {
  expect(STEMS.map((_, i) => tenGod(0, i))).toEqual(['비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인'])
})
test('십성: 계 일간이 본 열 천간', () => {
  expect(STEMS.map((_, i) => tenGod(9, i))).toEqual(['상관', '식신', '정재', '편재', '정관', '편관', '정인', '편인', '겁재', '비견'])
})

describe('readPalja', () => {
  test('여덟 글자와 십성, 오행 개수 (1990-05-15 진시 = 경오 신사 경진 경진)', () => {
    const { pillars, counts } = readPalja('1990-05-15', 4)
    expect(['year', 'month', 'day', 'hour'].map((k) => pillars[k].name)).toEqual(['경오', '신사', '경진', '경진'])
    expect(pillars.day.stem.god).toBe('나')
    expect(pillars.year.branch.god).toBe('정관') // 오의 본기 정화
    expect(pillars.month.branch.god).toBe('편관') // 사의 본기 병화
    expect(counts).toEqual([0, 2, 2, 4, 0])
  })
  test('시를 모르면 여섯 글자', () => {
    const { pillars, counts } = readPalja('1990-05-15', null)
    expect(pillars.hour).toBeNull()
    expect(counts.reduce((a, b) => a + b, 0)).toBe(6)
  })
})

test('뜻풀이 36개가 모두 있고 금지 문구가 없다', () => {
  expect(Object.keys(STEM_TEXT)).toEqual(STEMS.map((s) => s.ko))
  expect(Object.keys(BRANCH_TEXT)).toEqual(BRANCHES.map((b) => b.ko))
  const all = [...Object.values(PILLAR_TEXT).map((p) => p.text), ...Object.values(STEM_TEXT), ...Object.values(BRANCH_TEXT), ...Object.values(TEN_GOD_TEXT)]
  expect(all).toHaveLength(36)
  for (const t of all) {
    expect(t.length).toBeGreaterThan(15)
    expect(t).not.toMatch(/재미|로또|당첨|성격/)
  }
})
