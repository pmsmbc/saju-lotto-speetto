import { readPalja, PILLAR_KEYS } from '../lib/palja.js'
import { PILLAR_TEXT, STEM_TEXT, BRANCH_TEXT, TEN_GOD_TEXT } from '../lib/palja-text.js'
import { ELEM_NAMES } from '../lib/gunghap.js'
import { todayKST } from '../lib/dateformat.js'
import { useBirth } from '../hooks/useBirth.js'
import BirthForm from '../components/BirthForm.jsx'
import BirthNotices from '../components/BirthNotices.jsx'
import ShareButton from '../components/ShareButton.jsx'
import PageIntro from '../components/PageIntro.jsx'

const MIN_BIRTH = '1930-01-01'
const elemShort = (i) => ELEM_NAMES[i].slice(0, 1)

function Letter({ letter }) {
  return (
    <span className={`palja-letter elem-${letter.elem}`}>
      <span className="palja-god">{letter.god}</span>
      <span className="palja-hanja">{letter.ha}</span>
      <span className="palja-ko">{letter.ko} · {elemShort(letter.elem)}</span>
    </span>
  )
}

function LetterMeaning({ letter, text }) {
  return (
    <li>
      <strong>{letter.ko}({letter.ha})</strong>
      <span className="part-name">{letter.god}</span>
      {text}
    </li>
  )
}

export function PaljaPage({ today = todayKST() }) {
  const form = useBirth()
  // 연도를 치는 도중의 값(0019년 등)이나 미래 날짜로는 계산하지 않는다
  const ready = form.solar && form.solar >= MIN_BIRTH && form.solar <= today
  const result = ready ? readPalja(form.solar, form.hour) : null
  const gods = result
    ? Object.keys(TEN_GOD_TEXT).filter((g) => PILLAR_KEYS.some((k) => {
      const p = result.pillars[k]
      return p && (p.stem.god === g || p.branch.god === g)
    }))
    : []
  const total = result ? result.counts.reduce((a, b) => a + b, 0) : 0

  return (
    <section className="saju-page palja-page">
      <BirthForm form={form} today={today} />
      {result ? (
        <>
          <div className="saju-pillars">
            {[...PILLAR_KEYS].reverse().map((k) => {
              const p = result.pillars[k]
              return (
                <div className={k === 'day' ? 'palja-pillar me' : 'palja-pillar'} key={k}>
                  <span className="pillar-label">{PILLAR_TEXT[k].label}</span>
                  {p ? <><Letter letter={p.stem} /><Letter letter={p.branch} /></> : <span className="palja-unknown">모름</span>}
                </div>
              )
            })}
          </div>
          {!result.pillars.hour && (
            <p className="hint palja-hint">태어난 시를 몰라 시주를 뺀 여섯 글자만 보여드립니다.</p>
          )}
          <BirthNotices birth={form.solar} hour={form.hour} />

          <h2 className="palja-title">글자마다 담긴 뜻</h2>
          {PILLAR_KEYS.filter((k) => result.pillars[k]).map((k) => {
            const p = result.pillars[k]
            return (
              <details className="gunghap-info surface-card" key={k} open={k === 'day'}>
                <summary>{PILLAR_TEXT[k].label} {p.name} — {PILLAR_TEXT[k].title}</summary>
                <div className="info-body">
                  <p>{PILLAR_TEXT[k].text}</p>
                  <ul className="gunghap-parts">
                    <LetterMeaning letter={p.stem} text={STEM_TEXT[p.stem.ko]} />
                    <LetterMeaning letter={p.branch} text={BRANCH_TEXT[p.branch.ko]} />
                  </ul>
                </div>
              </details>
            )
          })}
          <details className="gunghap-info surface-card">
            <summary>내 사주에 나온 십성</summary>
            <div className="info-body">
              <p>십성은 나(일간)와 다른 글자의 관계에 붙인 이름입니다.</p>
              <ul className="gunghap-parts palja-gods">
                {gods.map((g) => <li key={g}><strong>{g}</strong>{TEN_GOD_TEXT[g]}</li>)}
              </ul>
            </div>
          </details>

          <h2 className="palja-title">오행 분포</h2>
          <ul className="palja-elems surface-card">
            {ELEM_NAMES.map((name, i) => (
              <li key={name}>
                <span className="palja-elem-name">{name}</span>
                <span className="palja-elem-bar" aria-hidden="true">
                  <span className={`palja-elem-fill elem-${i}`} style={{ width: `${(result.counts[i] / total) * 100}%` }} />
                </span>
                <span className="palja-elem-count">{result.counts[i]}개</span>
              </li>
            ))}
          </ul>
          <div className="share-row">
            <ShareButton title="사또 - 사주팔자 보기" text="내 사주팔자 여덟 글자와 뜻 보기" url={`${window.location.origin}/palja/`} />
            <a className="share-btn" href="/gunghap/">궁합 보기</a>
          </div>
        </>
      ) : (
        <p className="status">
          {form.solar ? '1930년부터 오늘까지의 생년월일을 넣어 주세요' : '생년월일을 입력하면 사주팔자 여덟 글자와 뜻을 보여드려요'}
        </p>
      )}
      <PageIntro id="palja" />
    </section>
  )
}

export default PaljaPage
