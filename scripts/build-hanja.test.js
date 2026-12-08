import { test, expect } from 'vitest'
import { wonhoek, dueumVariant, isCanonical, altMeaning, interleave } from './build-hanja.js'
import dict from '../public/data/hanja.json'

test('원획: 변형 부수는 원래 글자 획수 + 나머지 획수', () => {
  expect(wonhoek('85.5', 8)).toBe(9) // 河 = 氵(水 4) + 5
  expect(wonhoek('140.13', 16)).toBe(19) // 薰 = 艹(艸 6) + 13
  expect(wonhoek('96.4', 8)).toBe(9) // 玟 = 王(玉 5) + 4
  expect(wonhoek('170.8', 11)).toBe(16) // 陳 = 阝(阜 8) + 8
  expect(wonhoek('163.4', 7)).toBe(11) // 那 = 阝(邑 7) + 4
  expect(wonhoek('9.7', 9)).toBe(9) // 俊: 변형 부수가 아니면 총획
  expect(wonhoek("85'.5", 9)).toBe(9) // 부수 표기에 ' 가 붙어도 읽는다
})

test('두음법칙 변형', () => {
  expect(dueumVariant('림')).toBe('임')
  expect(dueumVariant('려')).toBe('여')
  expect(dueumVariant('리')).toBe('이')
  expect(dueumVariant('류')).toBe('유')
  expect(dueumVariant('라')).toBe('나')
  expect(dueumVariant('로')).toBe('노')
  expect(dueumVariant('녀')).toBe('여')
  expect(dueumVariant('니')).toBe('이')
  expect(dueumVariant('나')).toBe(null)
  expect(dueumVariant('민')).toBe(null)
  expect(dueumVariant('a')).toBe(null)
})

test('호환 한자는 정규형이 다를 때만 뺀다', () => {
  expect(isCanonical('金')).toBe(false) // 金의 호환 글자
  expect(isCanonical('﨑')).toBe(true) // 﨑: 호환 블록에 있는 통합 한자
  expect(isCanonical('金')).toBe(true)
})

test('두음 읽기 훈음은 바뀐 음으로 끝낸다', () => {
  expect(altMeaning('아름다운 옥 림', '림', '임')).toBe('아름다운 옥 임')
  expect(altMeaning('', '림', '임')).toBe('')
})

test('원래 읽기와 두음 읽기를 각자 순서대로 고르게 섞는다', () => {
  const merged = interleave([['a', 0, 4], ['b', 1, 4], ['c', 2, 4], ['d', 3, 4]], [['X', 0, 2], ['Y', 1, 2]])
  expect(merged).toEqual(['a', 'X', 'b', 'c', 'Y', 'd'])
})

test('사전: 두음으로만 찾는 한자도 앞쪽에 나오고 훈음이 바뀐 음이다', () => {
  const im = dict.r['임'].map(([c]) => c)
  expect(im.indexOf('琳')).toBeGreaterThanOrEqual(0)
  expect(im.indexOf('琳')).toBeLessThan(24)
  expect(dict.r['임'].find(([c]) => c === '琳')[2]).toBe('아름다운 옥 임')
  expect(dict.r['영'].map(([c]) => c).indexOf('玲')).toBeLessThan(24)
})
