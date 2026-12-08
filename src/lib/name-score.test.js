import { test, expect } from 'vitest'
import { nameScore, gridsOf, pointsOf, gradeOf, hangulStrokes, NUMBER_POINTS } from './name-score.js'
import fixture from './name-score.fixture.json'

test('미래작명 표본 129개와 점수가 모두 같다 (외자 성 + 두 자 이름)', () => {
  expect(fixture.samples).toHaveLength(129)
  for (const { strokes: [s, a, b], score } of fixture.samples) {
    expect(nameScore([s], [a, b]).score, `${s}-${a}-${b}`).toBe(score)
  }
})

test('두 자 이름: 원=A+B, 형=S+A, 이=S+B, 정=S+A+B', () => {
  expect(gridsOf([8], [5, 9])).toEqual({ won: 14, hyeong: 13, i: 17, jeong: 22 })
})

test('외자 이름은 가성수 1을 더한다', () => {
  expect(gridsOf([8], [9])).toEqual({ won: 10, hyeong: 17, i: 9, jeong: 17 })
})

test('복성은 두 글자 획수 합을 성으로 쓴다', () => {
  expect(gridsOf([7, 3], [5, 9])).toEqual({ won: 14, hyeong: 15, i: 19, jeong: 24 })
  expect(gridsOf([7, 3], [5])).toEqual({ won: 6, hyeong: 15, i: 11, jeong: 15 })
})

test('81을 넘는 수는 80을 뺀다', () => {
  expect(pointsOf(85)).toBe(pointsOf(5))
  expect(pointsOf(161)).toBe(pointsOf(1))
})

test('1~81 모든 수에 점수가 있다', () => {
  for (let n = 1; n <= 81; n++) expect(NUMBER_POINTS[n], String(n)).toBeGreaterThan(0)
})

test('등급: 20 이상 길, 13~19 반길, 12 이하 흉', () => {
  expect(gradeOf(25)).toBe('길')
  expect(gradeOf(20)).toBe('길')
  expect(gradeOf(15)).toBe('반길')
  expect(gradeOf(13)).toBe('반길')
  expect(gradeOf(12)).toBe('흉')
  expect(gradeOf(9)).toBe('흉')
})

test('nameScore는 4격 상세를 돌려준다', () => {
  const r = nameScore([8], [5, 9])
  expect(r.score).toBe(65)
  expect(r.grids.map((g) => [g.key, g.label, g.num])).toEqual([
    ['won', '원격', 14], ['hyeong', '형격', 13], ['i', '이격', 17], ['jeong', '정격', 22],
  ])
  expect(r.grids[0]).toMatchObject({ points: 10, grade: '흉' })
})

test('한글 자모 획수', () => {
  expect(hangulStrokes('김')).toBe(7) // ㄱ2 ㅣ1 ㅁ4
  expect(hangulStrokes('민')).toBe(7) // ㅁ4 ㅣ1 ㄴ2
  expect(hangulStrokes('아')).toBe(3) // ㅇ1 ㅏ2
  expect(hangulStrokes('A')).toBe(0)
})
