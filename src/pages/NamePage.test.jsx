import { test, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { NamePage } from './NamePage.jsx'
import { nameScore, hangulStrokes } from '../lib/name-score.js'

const DICT = {
  meta: {},
  r: {
    김: [['金', 8, '쇠 김']],
    민: [['民', 5, '백성 민'], ['旻', 8, '하늘 민']],
    준: [['俊', 9, '준걸 준']],
    황: [['黃', 12, '누를 황'], ['皇', 9, '임금 황']],
    보: [['步', 7, '걸음 보'], ['甫', 7, '클 보']],
    빈: [['貧', 11, '가난할 빈'], ['彬', 11, '빛날 빈']],
  },
}
const okDict = () => Promise.resolve(DICT)

function typeName(sur, given) {
  fireEvent.change(screen.getByLabelText('성'), { target: { value: sur } })
  fireEvent.change(screen.getByLabelText('이름'), { target: { value: given } })
}

beforeEach(() => {
  localStorage.clear()
  window.history.replaceState({}, '', '/name/')
})

test('한자를 고르면 점수와 4격 숫자를 보여준다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('김', '민준')
  fireEvent.click(await screen.findByRole('button', { name: /民/ }))
  fireEvent.click(screen.getByRole('button', { name: /俊/ }))
  const result = await screen.findByTestId('name-result')
  expect(result).toHaveTextContent(`${nameScore([8], [5, 9]).score}점`)
  for (const n of [14, 13, 17, 22]) expect(result).toHaveTextContent(String(n))
})

test('성 자리는 첫 성씨 한자가 미리 골라져 접혀 있다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('김', '민준')
  expect(await screen.findByRole('button', { name: '김 한자 바꾸기' })).toHaveTextContent('金')
  expect(screen.queryByRole('button', { name: /^金/ })).toBeNull()
})

test('한 글자씩 고른다: 고르면 접히고 다음 글자가 펼쳐진다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('김', '민준')
  expect(await screen.findByRole('button', { name: /民/ })).toBeInTheDocument()
  expect(screen.queryByRole('button', { name: /俊/ })).toBeNull()
  expect(screen.getByRole('button', { name: '준 한자 고르기' })).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /民/ }))
  expect(screen.getByRole('button', { name: '민 한자 바꾸기' })).toHaveTextContent('民')
  expect(screen.getByRole('button', { name: /俊/ })).toBeInTheDocument()
})

test('접힌 글자를 누르면 다시 펼쳐 바꿀 수 있다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('김', '민준')
  fireEvent.click(await screen.findByRole('button', { name: /民/ }))
  fireEvent.click(screen.getByRole('button', { name: '민 한자 바꾸기' }))
  expect(screen.getByRole('button', { name: /民/ })).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(screen.getByRole('button', { name: /旻/ }))
  expect(screen.getByRole('button', { name: '민 한자 바꾸기' })).toHaveTextContent('旻')
})

test('한자는 더 보기 없이 모두 보여준다', async () => {
  const many = { meta: {}, r: { ...DICT.r, 민: Array.from({ length: 40 }, (_, i) => [String.fromCodePoint(0x4e00 + i), 5, `뜻${i} 민`]) } }
  render(<NamePage loadDict={() => Promise.resolve(many)} />)
  typeName('김', '민준')
  expect(await screen.findByRole('group', { name: '민 한자 선택' })).toBeInTheDocument()
  expect(screen.getByRole('group', { name: '민 한자 선택' }).querySelectorAll('.hanja-chip:not(.unknown)')).toHaveLength(40)
  expect(screen.queryByText(/더 보기/)).toBeNull()
})

test('외자 이름이면 가성수 1 안내를 보여준다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('김', '준')
  fireEvent.click(await screen.findByRole('button', { name: /俊/ }))
  const result = await screen.findByTestId('name-result')
  expect(result).toHaveTextContent('가성수 1')
  expect(result).toHaveTextContent(`${nameScore([8], [9]).score}점`)
})

test('모름을 고르면 한글 획수로 계산하고 참고용으로 표시한다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('김', '민준')
  fireEvent.click(await screen.findByRole('button', { name: '모름' }))
  fireEvent.click(screen.getByRole('button', { name: /俊/ }))
  const result = await screen.findByTestId('name-result')
  expect(result).toHaveTextContent(`${nameScore([8], [hangulStrokes('민'), 9]).score}점`)
  expect(result).toHaveTextContent('참고용')
})

test('사전에 없는 음절은 모름만 고를 수 있다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('김', '똠')
  expect(await screen.findByText(/등록된 인명용 한자가 없어/)).toBeInTheDocument()
  expect(screen.getByTestId('name-result')).toHaveTextContent('참고용')
})

test('성·이름이 1~2자 한글이 아니면 계산하지 않는다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('남궁민', '준')
  expect(screen.getByText(/성과 이름은 각각 한글 1~2자/)).toBeInTheDocument()
  expect(screen.queryByTestId('name-result')).toBeNull()
  typeName('kim', 'min')
  expect(screen.getByText(/성과 이름은 각각 한글 1~2자/)).toBeInTheDocument()
})

test('한자 사전을 못 불러와도 모름으로 점수가 나온다', async () => {
  render(<NamePage loadDict={() => Promise.reject(new Error('x'))} />)
  typeName('김', '민준')
  expect(await screen.findByText(/한자 목록을 불러오지 못해/)).toBeInTheDocument()
  const score = nameScore([hangulStrokes('김')], [hangulStrokes('민'), hangulStrokes('준')]).score
  expect(screen.getByTestId('name-result')).toHaveTextContent(`${score}점`)
})

test('공유 링크로 들어오면 바로 결과를 보여준다', async () => {
  window.history.replaceState({}, '', '/name/?s=%EA%B9%80&g=%EB%AF%BC%EC%A4%80&h=%E9%87%91%E6%B0%91%E4%BF%8A')
  render(<NamePage loadDict={okDict} />)
  expect(await screen.findByTestId('name-result')).toHaveTextContent(`${nameScore([8], [5, 9]).score}점`)
})

test('공유 링크의 한자가 맞지 않으면 한자 선택 없이 시작한다', async () => {
  window.history.replaceState({}, '', '/name/?s=%EA%B9%80&g=%EB%AF%BC%EC%A4%80&h=abc')
  render(<NamePage loadDict={okDict} />)
  expect(await screen.findByRole('button', { name: /民/ })).toHaveAttribute('aria-pressed', 'false')
  expect(screen.queryByTestId('name-result')).toBeNull()
})

test('저장된 한자가 사전에 없으면 고르지 않은 것으로 본다', async () => {
  localStorage.setItem('satto.name', JSON.stringify({ sur: '김', given: '민준', picks: { '1:민': '<b>x</b>', '2:준': '俊' } }))
  render(<NamePage loadDict={okDict} />)
  expect(await screen.findByRole('button', { name: /民/ })).toHaveAttribute('aria-pressed', 'false')
  expect(screen.queryByTestId('name-result')).toBeNull()
})

test('사전을 못 불러오면 저장된 한자 대신 모름으로 계산한다', async () => {
  localStorage.setItem('satto.name', JSON.stringify({ sur: '김', given: '민준', picks: { '0:김': '金', '1:민': '民', '2:준': '俊' } }))
  render(<NamePage loadDict={() => Promise.reject(new Error('x'))} />)
  const result = await screen.findByTestId('name-result')
  expect(result).toHaveTextContent('참고용')
  expect(result).not.toHaveTextContent('金')
})

test('복성은 성 전체로 한자를 미리 고른다 (황보 → 皇甫)', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('황보', '민')
  expect(await screen.findByRole('button', { name: '황 한자 바꾸기' })).toHaveTextContent('皇')
  expect(screen.getByRole('button', { name: '보 한자 바꾸기' })).toHaveTextContent('甫')
})

test('성씨 표에 없는 성은 한자를 미리 고르지 않는다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('빈', '민')
  expect(await screen.findByRole('button', { name: /貧/ })).toHaveAttribute('aria-pressed', 'false')
})

test('성만 입력한 동안에는 글자 수 안내를 띄우지 않는다', () => {
  render(<NamePage loadDict={okDict} />)
  fireEvent.change(screen.getByLabelText('성'), { target: { value: '김' } })
  expect(screen.queryByText(/성과 이름은 각각 한글 1~2자/)).toBeNull()
  fireEvent.change(screen.getByLabelText('이름'), { target: { value: 'ㅁ' } })
  expect(screen.queryByText(/성과 이름은 각각 한글 1~2자/)).toBeNull()
})

test('세 글자 이상이면 바로 안내한다', () => {
  render(<NamePage loadDict={okDict} />)
  fireEvent.change(screen.getByLabelText('성'), { target: { value: '남궁민' } })
  expect(screen.getByText(/성과 이름은 각각 한글 1~2자/)).toBeInTheDocument()
})

test('공유 링크로 들어와도 방문자의 저장값을 덮지 않고, 주소창의 링크 값을 지운다', async () => {
  localStorage.setItem('satto.name', JSON.stringify({ sur: '이', given: '준', picks: {} }))
  window.history.replaceState({}, '', '/name/?s=%EA%B9%80&g=%EB%AF%BC%EC%A4%80&h=%E9%87%91%E6%B0%91%E4%BF%8A')
  render(<NamePage loadDict={okDict} />)
  await screen.findByTestId('name-result')
  expect(window.location.search).toBe('')
  expect(JSON.parse(localStorage.getItem('satto.name')).sur).toBe('이')
  fireEvent.change(screen.getByLabelText('이름'), { target: { value: '민' } })
  expect(JSON.parse(localStorage.getItem('satto.name'))).toMatchObject({ sur: '김', given: '민' })
})

test('저장값 형식이 이상하면 무시한다', () => {
  localStorage.setItem('satto.name', JSON.stringify({ sur: { a: 1 }, given: 3, picks: 'x' }))
  render(<NamePage loadDict={okDict} />)
  expect(screen.getByLabelText('성')).toHaveValue('')
  expect(screen.getByLabelText('이름')).toHaveValue('')
})

test('초기화를 누르면 입력과 선택, 저장값을 모두 지운다', async () => {
  render(<NamePage loadDict={okDict} />)
  typeName('김', '민준')
  fireEvent.click(await screen.findByRole('button', { name: /民/ }))
  fireEvent.click(screen.getByRole('button', { name: '작명점수 입력 초기화' }))
  expect(screen.getByLabelText('성')).toHaveValue('')
  expect(screen.getByLabelText('이름')).toHaveValue('')
  expect(screen.queryByRole('button', { name: /民/ })).toBeNull()
  expect(JSON.parse(localStorage.getItem('satto.name'))).toEqual({ sur: '', given: '', picks: {} })
  typeName('김', '민준')
  expect(await screen.findByRole('button', { name: /民/ })).toHaveAttribute('aria-pressed', 'false')
})
