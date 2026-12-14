import { test, expect } from 'vitest'
import { hanjaOptions } from './hanja.js'
import fixture from './hanja.fixture.json'
import dict from '../../public/data/hanja.json'


test('사전에 출처 정보가 있다', () => {
  expect(dict.meta.source).toMatch(/Unihan/)
  expect(dict.meta.source).toMatch(/libhangul/)
})

test('원획이 미래작명 표시 획수 288자와 같다', () => {
  const entries = Object.entries(fixture.chars)
  expect(entries).toHaveLength(288)
  const wrong = entries.filter(([char, { syl, strokes }]) => {
    const found = hanjaOptions(dict, syl, { surname: false }).find((o) => o.char === char)
    return !found || found.strokes !== strokes
  })
  expect(wrong).toEqual([])
})

test('음절로 한자 후보를 찾는다', () => {
  const opts = hanjaOptions(dict, '민', { surname: false })
  expect(opts).toContainEqual(expect.objectContaining({ char: '民', strokes: 5 }))
  expect(opts[0].meaning).not.toBe(undefined)
})

test('성 자리에서는 성씨 한자가 앞에 온다', () => {
  expect(hanjaOptions(dict, '김', { surname: true })[0].char).toBe('金')
  expect(hanjaOptions(dict, '이', { surname: true })[0].char).toBe('李')
  expect(hanjaOptions(dict, '박', { surname: true })[0].char).toBe('朴')
})

test('두음법칙 읽기로도 찾는다', () => {
  expect(hanjaOptions(dict, '임', { surname: false }).map((o) => o.char)).toContain('琳')
  expect(hanjaOptions(dict, '여', { surname: false }).map((o) => o.char)).toContain('麗')
  expect(hanjaOptions(dict, '나', { surname: true })[0].char).toBe('羅')
})

test('사전에 없는 음절은 빈 목록', () => {
  expect(hanjaOptions(dict, '똠', { surname: false })).toEqual([])
  expect(hanjaOptions(null, '민', { surname: false })).toEqual([])
})

test('후보는 획수 오름차순이다 (성 자리는 성씨 한자 다음부터)', () => {
  const strokes = (opts) => opts.map((o) => o.strokes)
  const sorted = (a) => [...a].sort((x, y) => x - y)
  const given = hanjaOptions(dict, '민', { surname: false })
  expect(strokes(given)).toEqual(sorted(strokes(given)))
  const sur = hanjaOptions(dict, '정', { surname: true })
  expect(sur.slice(0, 3).map((o) => o.char)).toEqual(['鄭', '丁', '程'])
  expect(strokes(sur.slice(3))).toEqual(sorted(strokes(sur.slice(3))))
})
