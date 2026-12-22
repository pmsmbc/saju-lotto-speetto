import { test, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { PaljaPage } from './PaljaPage.jsx'

beforeEach(() => localStorage.clear())
const enter = (birth, hour) => {
  render(<PaljaPage today="2026-12-22" />)
  fireEvent.change(screen.getByLabelText('생년월일'), { target: { value: birth } })
  if (hour != null) fireEvent.change(screen.getByLabelText('태어난 시'), { target: { value: String(hour) } })
}
const hanja = () => [...document.querySelectorAll('.palja-hanja')].map((e) => e.textContent).join('')

test('여덟 글자를 시·일·월·년 순서로 보여준다', () => {
  enter('1990-05-15', 4)
  expect(hanja()).toBe('庚辰庚辰辛巳庚午')
  expect(document.querySelectorAll('.palja-elems li')).toHaveLength(5)
  expect(screen.getByText(/년주 경오/)).toBeInTheDocument()
})
test('시를 모르면 여섯 글자와 안내를 보여준다', () => {
  enter('1990-05-15')
  expect(hanja()).toHaveLength(6)
  expect(screen.getByText(/시주를 뺀 여섯 글자/)).toBeInTheDocument()
})
test('절기 당일 시를 모르면 두 경우를 안내한다', () => {
  enter('2026-02-04')
  expect(screen.getByText(/을사년 기축월.*병오년 경인월/)).toBeInTheDocument()
})
test('연도를 치는 도중의 날짜와 미래 날짜는 계산하지 않는다', () => {
  enter('0019-05-15')
  expect(screen.getByText(/1930년부터 오늘까지/)).toBeInTheDocument()
  fireEvent.change(screen.getByLabelText('생년월일'), { target: { value: '2027-01-01' } })
  expect(document.querySelector('.saju-pillars')).toBeNull()
})
test.each(['{"birth":5,"hour":{},"cal":[]}', 'null', '{깨짐', '"문자열"'])('손상된 저장값 %s 이면 빈 입력으로 시작한다', (raw) => {
  localStorage.setItem('satto.saju', raw)
  render(<PaljaPage today="2026-12-22" />)
  expect(screen.getByLabelText('생년월일').value).toBe('')
})
test('사주 번호 화면의 저장값을 이어 쓰고, 생년월일은 주소에 싣지 않는다', () => {
  localStorage.setItem('satto.saju', JSON.stringify({ birth: '1990-05-15', hour: '4', cal: 'solar' }))
  render(<PaljaPage today="2026-12-22" />)
  expect(hanja()).toBe('庚辰庚辰辛巳庚午')
  expect(window.location.href).not.toContain('1990')
  expect(document.body.innerHTML).not.toMatch(/href="[^"]*1990-05-15/)
})
