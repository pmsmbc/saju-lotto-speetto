// 12절기(월주가 바뀌는 절기) 시각표 생성기 → src/lib/solar-terms.js
// 결과는 커밋돼 있어 평소에는 돌릴 필요가 없다. 다시 만들 때만:
//   npm i --no-save astronomy-engine && node scripts/build-solar-terms.js
import { writeFileSync } from 'node:fs'
import * as astronomy from 'astronomy-engine'

const { SearchSunLongitude } = astronomy.default ?? astronomy
const FROM = 1929
const TO = 2050
const KST = 9 * 60 // 표는 모두 UTC+9 한 가지로 적는다

const rows = []
for (let y = FROM; y <= TO; y++) {
  const row = []
  for (let i = 0; i < 12; i++) {
    // 소한(1월)=황경 285도, 이후 30도 간격. 절기는 매달 3~9일 사이에 든다.
    const t = SearchSunLongitude((285 + 30 * i) % 360, new Date(Date.UTC(y, i, 1)), 15)
    const min = Math.floor(t.date.getTime() / 60000) + KST
    row.push(min - Date.UTC(y, i, 1) / 60000)
  }
  rows.push(`  '${row.join(' ')}', // ${y}`)
}

writeFileSync(new URL('../src/lib/solar-terms.js', import.meta.url), `// 자동 생성: scripts/build-solar-terms.js (직접 고치지 말 것)
// 줄마다 한 해, 값은 그 달 1일 0시(UTC+9)부터 절기 시각까지의 분. 1월 소한부터 12월 대설까지 12개.
export const TERM_NAMES = ['소한', '입춘', '경칩', '청명', '입하', '망종', '소서', '입추', '백로', '한로', '입동', '대설']
const FROM = ${FROM}
const ROWS = [
${rows.join('\n')}
]

// year년 i번째(0=소한) 절기의 시각. 그 해 1월 1일 0시(UTC+9)부터의 분.
// 표 밖의 해는 가장 가까운 해의 값으로 어림한다(연도를 입력하는 도중의 값에도 오류가 나지 않게).
export function termMinutes(year, i) {
  const row = ROWS[Math.max(0, Math.min(ROWS.length - 1, year - FROM))].split(' ')
  return monthStart(year, i) + Number(row[i])
}

function monthStart(year, i) {
  const at = (m) => new Date(0).setUTCFullYear(year, m, 1)
  return (at(i) - at(0)) / 60000
}
`)
