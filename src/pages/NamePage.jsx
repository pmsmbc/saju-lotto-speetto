import { useEffect, useState } from 'react'
import { nameScore, hangulStrokes } from '../lib/name-score.js'
import { hanjaOptions, loadHanjaDict, surnameDefaults } from '../lib/hanja.js'
import ShareButton from '../components/ShareButton.jsx'
import PageIntro from '../components/PageIntro.jsx'

const STORE_KEY = 'satto.name'
const UNKNOWN = '_'
const LUCK = { won: '초년운', hyeong: '장년운', i: '중년운', jeong: '말년운' }

const isNamePart = (v) => /^[가-힣]{1,2}$/.test(v)

const isText = (v) => typeof v === 'string'

// 저장값은 형식이 맞는 것만 쓴다 (손상·조작된 값은 버림)
function loadSaved() {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY))
    const picks = v?.picks && typeof v.picks === 'object' && !Array.isArray(v.picks)
      ? Object.fromEntries(Object.entries(v.picks).filter(([, c]) => isText(c)))
      : {}
    return { sur: isText(v?.sur) ? v.sur : '', given: isText(v?.given) ? v.given : '', picks }
  } catch {
    return { sur: '', given: '', picks: {} }
  }
}

// 글자 수 안내: 세 글자 이상이면 바로, 아니면 두 칸을 다 채웠고 입력(조합) 중인 자모가 없을 때만
function showLengthHint(sur, given) {
  if (sur.length > 2 || given.length > 2) return true
  if (!sur || !given) return false
  if (/[ㄱ-ㅎㅏ-ㅣ]/.test(sur + given)) return false
  return !(isNamePart(sur) && isNamePart(given))
}

// 공유 링크 (?s=성&g=이름&h=글자별 한자, 모름은 _)
function fromUrl() {
  const q = new URLSearchParams(window.location.search)
  const sur = q.get('s') ?? ''
  const given = q.get('g') ?? ''
  if (!isNamePart(sur) || !isNamePart(given)) return null
  return { sur, given, hanja: q.get('h') ?? '' }
}

// 글자 하나: 위치(성/이름)와 음절
function syllablesOf(sur, given) {
  return [
    ...[...sur].map((syl, i) => ({ key: `${i}:${syl}`, syl, surname: true })),
    ...[...given].map((syl, i) => ({ key: `${sur.length + i}:${syl}`, syl, surname: false })),
  ]
}

// 공유 링크의 한자가 사전과 맞을 때만 선택으로 쓴다
function picksFromHanja(chars, hanja, dict) {
  const list = [...hanja]
  if (list.length !== chars.length) return {}
  const picks = {}
  for (let i = 0; i < chars.length; i++) {
    const c = list[i]
    if (c !== UNKNOWN && !hanjaOptions(dict, chars[i].syl).some((o) => o.char === c)) return {}
    picks[chars[i].key] = c
  }
  return picks
}

// 글자 하나의 한자 선택. 펼친 줄은 한자를 모두 보여주고, 고르면 접혀서 고른 한자만 보여준다.
function HanjaPicker({ syl, surname, options, picked, strokes, open, onOpen, onPick, failed }) {
  const chosen = options.find((o) => o.char === picked)
  return (
    <div className={open ? 'hanja-row open' : 'hanja-row'}>
      {open ? (
        <div className="hanja-row-head">
          <strong className="hanja-syl">{syl}</strong>
          <span className="hanja-role">{surname ? '성' : '이름'} · 한자를 골라 주세요</span>
        </div>
      ) : (
        <button
          type="button"
          className="hanja-summary"
          aria-label={`${syl} 한자 ${picked == null ? '고르기' : '바꾸기'}`}
          onClick={onOpen}
        >
          <strong className="hanja-syl">{syl}</strong>
          {picked == null && <span className="hanja-summary-text muted">고르기 전</span>}
          {chosen && (
            <span className="hanja-summary-text">
              <span className="hanja-summary-char">{chosen.char}</span>
              {chosen.meaning || syl} · {chosen.strokes}획
            </span>
          )}
          {picked === UNKNOWN && <span className="hanja-summary-text">모름 · 한글 {strokes}획</span>}
          <span className="hanja-summary-action">{picked == null ? '고르기' : '바꾸기'}</span>
        </button>
      )}
      {options.length === 0 && !failed && (
        <p className="hint">{`'${syl}'`}에 등록된 인명용 한자가 없어 한글 획수로 계산합니다</p>
      )}
      {open && (
        <div className="hanja-chips" role="group" aria-label={`${syl} 한자 선택`}>
          {options.map((o) => (
            <button
              key={o.char}
              type="button"
              className={picked === o.char ? 'hanja-chip active' : 'hanja-chip'}
              aria-pressed={picked === o.char}
              title={o.meaning}
              onClick={() => onPick(o.char)}
            >
              <span className="hanja-char">{o.char}</span>
              <span className="hanja-meta">{o.meaning || syl}</span>
              <span className="hanja-meta">{o.strokes}획</span>
            </button>
          ))}
          <button
            type="button"
            className={picked === UNKNOWN ? 'hanja-chip unknown active' : 'hanja-chip unknown'}
            aria-pressed={picked === UNKNOWN}
            onClick={() => onPick(UNKNOWN)}
          >
            모름
          </button>
        </div>
      )}
    </div>
  )
}

export function NamePage({ loadDict = loadHanjaDict }) {
  const [shared] = useState(fromUrl)
  const [saved] = useState(loadSaved)
  const [sur, setSur] = useState(shared?.sur ?? saved.sur)
  const [given, setGiven] = useState(shared?.given ?? saved.given)
  const [picks, setPicks] = useState(shared ? {} : saved.picks)
  // 공유 링크로 들어온 이름은 방문자가 손대기 전까지 저장하지 않는다
  const [touched, setTouched] = useState(!shared)

  useEffect(() => {
    // 링크 값을 주소창에서 지워, 이름을 고친 뒤 새로고침해도 공유된 이름으로 돌아가지 않게 한다
    if (shared) window.history.replaceState(window.history.state, '', window.location.pathname)
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  const [dict, setDict] = useState(null)
  const [failed, setFailed] = useState(false)
  // 펼쳐 둔 글자. 없으면 아직 고르지 않은 첫 글자를 펼친다
  const [openKey, setOpenKey] = useState(null)

  useEffect(() => {
    let alive = true
    loadDict().then(
      (d) => {
        if (!alive) return
        setDict(d)
        if (shared?.hanja) setPicks(picksFromHanja(syllablesOf(shared.sur, shared.given), shared.hanja, d))
      },
      () => alive && setFailed(true),
    )
    return () => {
      alive = false
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!touched) return
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify({ sur, given, picks }))
    } catch {
      // 저장 실패는 무시
    }
  }, [sur, given, picks, touched])

  const valid = isNamePart(sur) && isNamePart(given)
  const loading = !dict && !failed
  const chars = valid ? syllablesOf(sur, given) : []
  const surDefaults = valid ? surnameDefaults(sur) : []
  const rows = chars.map((c, i) => {
    const options = dict ? hanjaOptions(dict, c.syl, { surname: c.surname }) : []
    // 저장·공유된 선택이라도 지금 사전에 있는 한자(또는 모름)일 때만 쓴다
    let picked = picks[c.key]
    if (picked !== UNKNOWN && !options.some((o) => o.char === picked)) picked = null
    // 고르지 않은 글자: 한자가 없으면 모름, 성은 성씨 표에 있는 한자
    if (picked == null && (failed || (dict && options.length === 0))) picked = UNKNOWN
    if (picked == null && c.surname && options.some((o) => o.char === surDefaults[i])) picked = surDefaults[i]
    const option = options.find((o) => o.char === picked)
    return { ...c, options, picked, strokes: option ? option.strokes : hangulStrokes(c.syl) }
  })
  const openRow = rows.find((r) => r.key === openKey) ?? rows.find((r) => r.picked == null)
  const ready = valid && !loading && rows.every((r) => r.picked != null)
  const result = ready
    ? nameScore(rows.filter((r) => r.surname).map((r) => r.strokes), rows.filter((r) => !r.surname).map((r) => r.strokes))
    : null
  const anyUnknown = rows.some((r) => r.picked === UNKNOWN)
  const hanjaText = rows.map((r) => r.picked ?? UNKNOWN).join('')

  return (
    <section className="name-page">
      <div className="saju-form surface-card">
        <div className="person-head">
          <strong>이름 입력</strong>
          <button
            type="button"
            className="reset-btn"
            aria-label="작명점수 입력 초기화"
            onClick={() => {
              setTouched(true)
              setSur('')
              setGiven('')
              setPicks({})
              setOpenKey(null)
            }}
          >
            초기화
          </button>
        </div>
        <label className="saju-field">
          <span>성</span>
          <input type="text" value={sur} maxLength={3} placeholder="김" autoComplete="off" onChange={(e) => { setTouched(true); setSur(e.target.value.trim()) }} />
        </label>
        <label className="saju-field">
          <span>이름</span>
          <input type="text" value={given} maxLength={3} placeholder="민준" autoComplete="off" onChange={(e) => { setTouched(true); setGiven(e.target.value.trim()) }} />
        </label>
        {showLengthHint(sur, given) && <p className="hint">성과 이름은 각각 한글 1~2자로 입력해 주세요</p>}
        {valid && loading && <p className="status">한자 목록을 불러오는 중…</p>}
        {valid && failed && <p className="hint">한자 목록을 불러오지 못해 한글 획수로 계산합니다</p>}
        {valid && !loading && rows.map((r) => (
          <HanjaPicker
            key={r.key}
            syl={r.syl}
            surname={r.surname}
            options={r.options}
            picked={r.picked}
            strokes={r.strokes}
            failed={failed}
            open={r === openRow}
            onOpen={() => setOpenKey(r.key)}
            onPick={(c) => {
              setTouched(true)
              setPicks((p) => ({ ...p, [r.key]: c }))
              setOpenKey(null)
            }}
          />
        ))}
      </div>

      {result ? (
        <div className="gunghap-result surface-card" data-testid="name-result">
          <p className="name-title">
            {sur}{given} <span className="name-hanja">{rows.map((r) => (r.picked === UNKNOWN ? r.syl : r.picked)).join('')}</span>
          </p>
          <div className="gunghap-score">
            <span className="score-num">{result.score}<em>점</em></span>
            {anyUnknown && <span className="score-grade">참고용</span>}
          </div>
          <div className="score-bar" aria-hidden="true">
            <div className="score-fill" style={{ width: `${result.score}%` }} />
          </div>
          <ul className="name-grids">
            {result.grids.map((g) => (
              <li key={g.key} className={`name-grid grade-${g.grade}`}>
                <span className="name-grid-label">{g.label}<small>{LUCK[g.key]}</small></span>
                <span className="name-grid-num">{g.num}</span>
                <span className="name-grid-grade">{g.grade}</span>
              </li>
            ))}
          </ul>
          <p className="name-strokes">
            획수 {rows.map((r) => `${r.picked === UNKNOWN ? r.syl : r.picked} ${r.strokes}`).join(' · ')}
          </p>
          {given.length === 1 && <p className="hint">외자 이름은 가성수 1을 더해 원격·이격을 계산합니다</p>}
          {anyUnknown && <p className="hint">한자를 모르는 글자는 한글 획수로 계산한 참고용 점수입니다</p>}
          <div className="share-row">
            <ShareButton
              title="사또 - 작명점수"
              text={`${sur}${given} 작명점수 ${result.score}점`}
              url={`${window.location.origin}/name/?s=${encodeURIComponent(sur)}&g=${encodeURIComponent(given)}&h=${encodeURIComponent(hanjaText)}`}
            />
          </div>
        </div>
      ) : (
        valid && !loading && <p className="status">글자마다 한자를 고르면 점수가 나와요</p>
      )}
      {!valid && !sur && !given && <p className="status">성과 이름을 입력하면 작명점수를 보여드려요</p>}
      <p className="hint zodiac-hint">수리성명학 원형이정 4격으로 계산한 점수로, 참고용입니다.</p>
      <PageIntro id="name" />
    </section>
  )
}

export default NamePage
