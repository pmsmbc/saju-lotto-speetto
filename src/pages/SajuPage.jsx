import { fourPillars, sajuNumbers } from '../lib/saju.js'
import { LottoBall } from '../components/LottoBall.jsx'
import { todayKST } from '../lib/dateformat.js'
import { useBirth } from '../hooks/useBirth.js'
import BirthForm from '../components/BirthForm.jsx'
import BirthNotices from '../components/BirthNotices.jsx'
import PageIntro from '../components/PageIntro.jsx'

const PILLAR_LABELS = { year: '년주', month: '월주', day: '일주', hour: '시주' }

function PillarCard({ label, p }) {
  return (
    <div className="pillar-card">
      <span className="pillar-hanja">{p ? p.hanja : '─'}</span>
      <span className="pillar-name">{p ? p.name : '모름'}</span>
      <span className="pillar-label">{label}</span>
    </div>
  )
}

export function SajuPage({ today = todayKST() }) {
  const form = useBirth()
  const { solar, hour } = form
  const pillars = solar ? fourPillars(solar, hour) : null

  return (
    <section className="saju-page">
      <BirthForm form={form} today={today} />

      {pillars ? (
        <>
          <div className="saju-pillars">
            {['year', 'month', 'day', 'hour'].map((k) => (
              <PillarCard key={k} label={PILLAR_LABELS[k]} p={pillars[k]} />
            ))}
          </div>
          <BirthNotices birth={solar} hour={hour} />
          <div className="saju-result surface-card">
            <h2>오늘의 사주 행운 번호</h2>
            <div className="set-balls">
              {sajuNumbers(solar, hour, today).map((n) => (
                <LottoBall key={n} number={n} />
              ))}
            </div>
            <p className="hint">사주와 오늘 날짜로 뽑는 번호예요. 내일 다시 확인해 보세요!</p>
            <p className="hint"><a href="/palja/">내 사주팔자 여덟 글자의 뜻 보기</a></p>
          </div>
        </>
      ) : (
        <p className="status">생년월일을 입력하면 사주와 행운 번호를 보여드려요</p>
      )}
      <PageIntro id="saju" />
    </section>
  )
}

export default SajuPage
