import { hashSeed, mulberry32 } from './seed.js'
import { randomSet } from './lotto.js'
import { TERM_NAMES, termMinutes } from './solar-terms.js'

export const STEMS = [
  { ko: '갑', ha: '甲' }, { ko: '을', ha: '乙' }, { ko: '병', ha: '丙' }, { ko: '정', ha: '丁' },
  { ko: '무', ha: '戊' }, { ko: '기', ha: '己' }, { ko: '경', ha: '庚' }, { ko: '신', ha: '辛' },
  { ko: '임', ha: '壬' }, { ko: '계', ha: '癸' },
]
export const BRANCHES = [
  { ko: '자', ha: '子' }, { ko: '축', ha: '丑' }, { ko: '인', ha: '寅' }, { ko: '묘', ha: '卯' },
  { ko: '진', ha: '辰' }, { ko: '사', ha: '巳' }, { ko: '오', ha: '午' }, { ko: '미', ha: '未' },
  { ko: '신', ha: '申' }, { ko: '유', ha: '酉' }, { ko: '술', ha: '戌' }, { ko: '해', ha: '亥' },
]

// 태어난 시 선택지. 서울의 태양시에 맞춰 시진이 30분에 바뀐다.
// 0~11은 지지 순번, 12는 밤 자시(자정 전 30분)로 일주를 다음 날로 본다.
export const NIGHT_JA = 12
const DAY = 1440
// 시 값이 가리키는 시간대 [시작, 끝) — 그날 0시부터의 분. 모르면 하루 전체.
function hourRange(hour) {
  if (hour == null) return [0, DAY]
  if (hour === 0) return [0, 90]
  if (hour === NIGHT_JA) return [DAY - 30, DAY]
  return [hour * 120 - 30, hour * 120 + 90]
}
const clock = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`
export const HOUR_OPTIONS = [...BRANCHES.map((b) => `${b.ko}시`), '밤 자시'].map((name, value) => {
  const [start, end] = hourRange(value)
  return { value, label: `${name} (${clock(start)}~${clock(end)})` }
})

// 빈 값이나 범위를 벗어난 값(손상된 저장값·공유 링크)은 모름(null)
function normalizeHour(hour) {
  if (hour == null || hour === '') return null
  const h = Number(hour)
  return Number.isInteger(h) && h >= 0 && h <= NIGHT_JA ? h : null
}

function pillar(stemIdx, branchIdx) {
  const s = STEMS[((stemIdx % 10) + 10) % 10]
  const b = BRANCHES[((branchIdx % 12) + 12) % 12]
  return { stem: s, branch: b, name: `${s.ko}${b.ko}`, hanja: `${s.ha}${b.ha}` }
}

// 음력(설날) 기준 연도의 60갑자 — 민속에서 말하는 띠. 사주 년주(입춘 기준)와 다를 수 있다.
export function folkYearPillar(dateStr) {
  const parts = new Intl.DateTimeFormat('ko-KR-u-ca-dangi', {
    timeZone: 'Asia/Seoul', year: 'numeric',
  }).formatToParts(new Date(`${dateStr}T12:00:00+09:00`))
  const name = parts.find((p) => p.type === 'yearName')?.value ?? ''
  const si = STEMS.findIndex((s) => s.ko === name[0])
  const bi = BRANCHES.findIndex((b) => b.ko === name[1])
  return pillar(si, bi)
}

const dayNumber = (dateStr) => Date.parse(`${dateStr}T00:00:00Z`) / 86400000

// 그날 minute분(UTC+9)에 이미 지난 그 해 절기 수. 0이면 소한 전, 2면 입춘이 지났다.
function termsPassed(dateStr, minute) {
  const year = Number(dateStr.slice(0, 4))
  const now = (dayNumber(dateStr) - dayNumber(`${dateStr.slice(0, 4)}-01-01`)) * DAY + minute
  let n = 0
  while (n < 12 && now >= termMinutes(year, n)) n++
  return n
}

function yearMonthAt(dateStr, minute) {
  const n = termsPassed(dateStr, minute)
  const y = Number(dateStr.slice(0, 4)) - (n < 2 ? 1 : 0) // 입춘 전이면 전년
  const year = pillar(y - 4, y - 4) // 서기 4년 = 갑자년
  // 월주: 인월=0 … 축월=11. 인월의 천간은 년간이 정한다(오호둔).
  const m = (n + 10) % 12
  const ys = STEMS.findIndex((s) => s.ko === year.stem.ko)
  return { year, month: pillar((ys % 5) * 2 + 2 + m, 2 + m) }
}

// 시진의 가운데 시각으로 판정한다(모르면 정오). 경계에 걸리는 경우는 birthNotices가 알린다.
function yearMonth(dateStr, hour) {
  const [start, end] = hourRange(normalizeHour(hour))
  return yearMonthAt(dateStr, (start + end) / 2)
}

// 년주: 입춘 시각 기준
export const yearPillar = (dateStr, hour = null) => yearMonth(dateStr, hour).year
// 월주: 12절기 시각 기준
export const monthPillar = (dateStr, hour = null) => yearMonth(dateStr, hour).month

// 일주: JDN 기반 60갑자 (2019-01-27 = 갑자일 앵커, JDN 2458511)
export function dayPillar(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number)
  const jdn = Math.floor(Date.UTC(y, m - 1, d) / 86400000) + 2440588
  const idx = (((jdn - 2458511) % 60) + 60) % 60
  return pillar(idx % 10, idx % 12)
}

// 시주: 일간에 따른 자시의 천간(오서둔) + 시지
export function hourPillar(dateStr, hourBranch, dPillar = dayPillar(dateStr)) {
  if (hourBranch == null || hourBranch === '') return null
  const ds = STEMS.findIndex((s) => s.ko === dPillar.stem.ko)
  const startStem = ((ds % 5) * 2) % 10
  return pillar(startStem + Number(hourBranch), Number(hourBranch))
}

const nextDate = (dateStr) => new Date((dayNumber(dateStr) + 1) * 86400000).toISOString().slice(0, 10)

// 사주 네 기둥 (시주는 모르면 null)
export function fourPillars(birthDateStr, hour) {
  const h = normalizeHour(hour)
  const { year, month } = yearMonth(birthDateStr, h)
  const dayStr = h === NIGHT_JA ? nextDate(birthDateStr) : birthDateStr
  const day = dayPillar(dayStr)
  return { year, month, day, hour: hourPillar(dayStr, h === NIGHT_JA ? 0 : h, day) }
}

const ANIMALS = ['쥐', '소', '호랑이', '토끼', '용', '뱀', '말', '양', '원숭이', '닭', '개', '돼지']
const animalOf = (p) => ANIMALS[BRANCHES.findIndex((b) => b.ha === p.branch.ha)]

// 그날 정오 한국 시계가 UTC+9보다 몇 분 빠른가 (서머타임 +60, 1954~61년 표준시 -30 등)
function clockOffset(dateStr) {
  const noon = new Date(`${dateStr}T12:00:00+09:00`)
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Seoul', hour: '2-digit', minute: '2-digit',
  }).formatToParts(noon)
  const get = (t) => Number(parts.find((p) => p.type === t).value)
  return get('hour') * 60 + get('minute') - 720
}

// 결과가 달라질 수 있는 출생일에 보여줄 안내문
export function birthNotices(birthDateStr, hour) {
  const h = normalizeHour(hour)
  const notices = []
  const [start, end] = hourRange(h)
  const from = termsPassed(birthDateStr, start)
  const to = termsPassed(birthDateStr, end - 1)
  if (from !== to) {
    const year = Number(birthDateStr.slice(0, 4))
    const at = termMinutes(year, from) - (dayNumber(birthDateStr) - dayNumber(`${birthDateStr.slice(0, 4)}-01-01`)) * DAY
    const name = ({ year: y, month: m }) => `${y.name}년 ${m.name}월`
    notices.push(`태어나신 날 ${clock(at)} 무렵 ${TERM_NAMES[from]} 절기가 들었습니다. 그 전에 태어나셨으면 ${name(yearMonthAt(birthDateStr, start))}, 그 뒤면 ${name(yearMonthAt(birthDateStr, end - 1))}입니다.`)
  }
  const saju = yearPillar(birthDateStr, h)
  const folk = folkYearPillar(birthDateStr)
  if (/^[1-9]/.test(birthDateStr) && folk.name !== saju.name) {
    notices.push(`설날 기준으로는 ${animalOf(folk)}띠(${folk.name}년)이고, 입춘을 기준으로 하는 사주 년주는 ${saju.name}년(${animalOf(saju)}띠)입니다.`)
  }
  const offset = Number(birthDateStr.slice(0, 4)) >= 1930 ? clockOffset(birthDateStr) : 0
  if (offset !== 0) {
    const size = Math.abs(offset) === 60 ? '1시간' : `${Math.abs(offset)}분`
    const why = offset === -30 ? '한국 표준시가 지금보다 30분 늦던 때' : '서머타임을 쓰던 때'
    notices.push(`${why}에 태어나셨습니다. 태어난 시각${offset > 0 ? '에서' : '에'} ${size}을 ${offset > 0 ? '빼고' : '더하고'} 시를 골라 주세요. 자정을 넘기면 날짜도 함께 바꿔 주세요.`)
  }
  return notices
}

// 사주 + 오늘 날짜 기반 결정적 추천 번호 6개
export function sajuNumbers(birthDateStr, hourBranch, todayStr) {
  const p = fourPillars(birthDateStr, hourBranch)
  const key = `${p.year.name}${p.month.name}${p.day.name}${p.hour ? p.hour.name : '?'}:${todayStr}`
  return randomSet(mulberry32(hashSeed(key)))
}
