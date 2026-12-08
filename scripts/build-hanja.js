// 인명용 한자 원획 사전(public/data/hanja.json)을 만든다. 결과 파일은 커밋하고, 데이터를 갱신할 때만 다시 돌린다.
//   npm run hanja
// 출처
//  - Unicode Unihan Database: 읽기(kHangul), 부수·나머지 획수(kRSUnicode), 총획(kTotalStrokes)
//  - libhangul hanja.txt (BSD, Copyright (c) 2005,2006 Choe Hwanjin): 훈음
// 수록 기준: kHangul 읽기 가운데 교육용(E) 또는 인명용(N) 표시가 하나라도 있는 한자.
//   그런 한자는 두음법칙 읽기(李 → 리·이)까지 모두 싣는다.
// 원획: 변형 부수(氵忄扌犭王礻衤艹月辶阝罒耂)는 원래 글자의 획수 + 나머지 획수로, 그 밖은 총획으로 센다.
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const UNIHAN_URL = 'https://www.unicode.org/Public/UCD/latest/ucd/Unihan.zip'
const HANJA_TXT_URL = 'https://raw.githubusercontent.com/libhangul/libhangul/main/data/hanja/hanja.txt'
const OUT = 'public/data/hanja.json'

// 부수 번호 → 원래 글자의 획수
export const ORIGINAL_RADICAL = {
  61: 4, // 忄 心
  64: 4, // 扌 手
  85: 4, // 氵 水
  94: 4, // 犭 犬
  96: 5, // 王 玉
  113: 5, // 礻 示
  122: 6, // 罒 网
  125: 6, // 耂 老
  130: 6, // 月 肉
  140: 6, // 艹 艸
  145: 6, // 衤 衣
  162: 7, // 辶 辵
  163: 7, // 阝(오른쪽) 邑
  170: 8, // 阝(왼쪽) 阜
}

export function wonhoek(rsUnicode, totalStrokes) {
  const [rad, rest] = rsUnicode.split(' ')[0].split('.')
  const r = Number.parseInt(rad, 10)
  if (ORIGINAL_RADICAL[r] != null) return ORIGINAL_RADICAL[r] + Number(rest)
  return totalStrokes
}

// 두음법칙 읽기: 림→임, 려→여, 라→나, 녀→여 처럼 첫소리가 바뀐 꼴로도 찾을 수 있게 한다.
// (Unihan은 李처럼 일부 한자에만 두음 읽기를 싣는다)
const Y_VOWELS = new Set([2, 6, 7, 12, 17, 20]) // ㅑ ㅕ ㅖ ㅛ ㅠ ㅣ
export function dueumVariant(syl) {
  const code = syl.charCodeAt(0) - 0xac00
  if (!(code >= 0 && code < 11172)) return null
  const cho = Math.floor(code / 588)
  const jung = Math.floor((code % 588) / 28)
  let next = null
  if (cho === 5) next = Y_VOWELS.has(jung) ? 11 : 2 // ㄹ → ㅇ / ㄴ
  else if (cho === 2 && Y_VOWELS.has(jung)) next = 11 // ㄴ → ㅇ
  if (next == null) return null
  return String.fromCharCode(0xac00 + next * 588 + (code % 588))
}

// 호환 한자(金의 U+F90A 등)는 정규형으로 바뀌므로 뺀다. 호환 블록에 있어도 정규형이 같은 통합 한자(﨑 등)는 둔다.
export const isCanonical = (c) => c.normalize('NFC') === c

// 두음 읽기로 실을 때 훈음 끝의 음을 바뀐 음으로 고친다 (아름다운 옥 림 → 아름다운 옥 임)
export function altMeaning(meaning, from, to) {
  return meaning.endsWith(from) ? meaning.slice(0, -from.length) + to : meaning
}

// 원래 읽기 목록과 두음 읽기 목록을 각자의 상대 위치(index/total)로 고르게 섞는다. 같으면 원래 읽기가 먼저.
// 항목: [값, 자기 목록에서의 순서, 자기 목록 길이]
export function interleave(natives, alts) {
  const tagged = [...natives.map((e) => [...e, 0]), ...alts.map((e) => [...e, 1])]
  tagged.sort((a, b) => a[1] / a[2] - b[1] / b[2] || a[3] - b[3])
  return tagged.map((e) => e[0])
}

function readUnihan(dir) {
  const chars = new Map() // char -> { rs, total, readings: [[syl, flags]] }
  for (const file of ['Unihan_Readings.txt', 'Unihan_IRGSources.txt', 'Unihan_RadicalStrokeCounts.txt', 'Unihan_DictionaryLikeData.txt']) {
    const path = join(dir, file)
    if (!existsSync(path)) continue
    for (const line of readFileSync(path, 'utf-8').split('\n')) {
      if (!line.startsWith('U+')) continue
      const [cpHex, key, value] = line.split('\t')
      if (!['kHangul', 'kRSUnicode', 'kTotalStrokes'].includes(key)) continue
      const cp = Number.parseInt(cpHex.slice(2), 16)
      const c = String.fromCodePoint(cp)
      if (!isCanonical(c)) continue
      const e = chars.get(c) ?? { readings: [] }
      if (key === 'kHangul') e.readings = value.split(' ').map((r) => r.split(':'))
      if (key === 'kRSUnicode') e.rs = value
      if (key === 'kTotalStrokes') e.total = Number.parseInt(value, 10)
      chars.set(c, e)
    }
  }
  return chars
}

function readHanjaTxt(text) {
  const bySylChar = new Map() // `${syl}:${char}` -> 훈음
  const byChar = new Map()
  const order = new Map() // `${syl}:${char}` -> 등장 순서
  let i = 0
  for (const line of text.split('\n')) {
    const m = /^([가-힣]):(.):(.*)$/u.exec(line)
    if (!m) continue
    const [, syl, char, meaning] = m
    const k = `${syl}:${char}`
    const first = meaning.split(',')[0].trim()
    if (!bySylChar.has(k)) bySylChar.set(k, first)
    if (!byChar.has(char)) byChar.set(char, first)
    if (!order.has(k)) order.set(k, i++)
  }
  return { bySylChar, byChar, order }
}

function main() {
  const tmp = mkdtempSync(join(tmpdir(), 'hanja-'))
  execFileSync('curl', ['-sSfL', '-o', join(tmp, 'Unihan.zip'), UNIHAN_URL])
  execFileSync('unzip', ['-q', '-o', join(tmp, 'Unihan.zip'), '-d', tmp])
  const hanjaTxt = execFileSync('curl', ['-sSfL', HANJA_TXT_URL], { maxBuffer: 64 * 1024 * 1024 }).toString('utf-8')

  const chars = readUnihan(tmp)
  const { bySylChar, byChar, order } = readHanjaTxt(hanjaTxt)
  // 1) Unihan 읽기 그대로의 목록 (hanja.txt 등장 순서)
  const native = {} // syl -> [[char, strokes, meaning]]
  const altOf = [] // [syl(바뀐 음), 원래 음, char]
  for (const [char, e] of chars) {
    if (!e.rs || !e.total || !e.readings.length) continue
    if (!e.readings.some(([, flags = '']) => /[EN]/.test(flags))) continue
    const strokes = wonhoek(e.rs, e.total)
    const syls = e.readings.map(([syl]) => syl)
    for (const syl of syls) {
      const meaning = bySylChar.get(`${syl}:${char}`) ?? byChar.get(char) ?? ''
      ;(native[syl] ??= []).push([char, strokes, meaning])
      const alt = dueumVariant(syl)
      if (alt && !syls.includes(alt)) altOf.push([alt, syl, char])
    }
  }
  for (const [syl, list] of Object.entries(native)) {
    const rank = (c) => order.get(`${syl}:${c}`) ?? Number.MAX_SAFE_INTEGER
    list.sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].codePointAt(0) - b[0].codePointAt(0))
  }
  // 2) 두음 읽기(림 → 임)는 원래 음 목록에서의 상대 위치대로 섞어 넣는다
  const alts = {} // syl -> [[entry, index, total]]
  for (const [alt, from, char] of altOf) {
    const src = native[from]
    const index = src.findIndex((x) => x[0] === char)
    const [, strokes, meaning] = src[index]
    ;(alts[alt] ??= []).push([[char, strokes, altMeaning(meaning, from, alt)], index, src.length])
  }
  const r = {}
  for (const syl of new Set([...Object.keys(native), ...Object.keys(alts)])) {
    const own = native[syl] ?? []
    r[syl] = interleave(own.map((x, i) => [x, i, own.length]), alts[syl] ?? [])
  }
  const sorted = Object.fromEntries(Object.keys(r).sort().map((k) => [k, r[k]]))
  const meta = {
    source: 'Unicode Unihan Database (kHangul E/N, kRSUnicode, kTotalStrokes) + libhangul hanja.txt',
    license: 'Unihan: Unicode License v3. hanja.txt: BSD 3-Clause, Copyright (c) 2005,2006 Choe Hwanjin. All rights reserved.',
    generated: new Date().toISOString().slice(0, 10),
  }
  writeFileSync(OUT, JSON.stringify({ meta, r: sorted }))
  const count = Object.values(sorted).reduce((a, l) => a + l.length, 0)
  console.log(`${OUT}: 음절 ${Object.keys(sorted).length}개, 항목 ${count}개`)
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) main()
