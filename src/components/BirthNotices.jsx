import { birthNotices } from '../lib/saju.js'

// 절기 당일·설날과 입춘 사이·옛 표준시처럼 결과가 달라질 수 있는 출생일의 안내.
// who: 궁합처럼 여러 사람이 있을 때 앞에 붙일 이름
export default function BirthNotices({ birth, hour, who }) {
  const notices = birthNotices(birth, hour)
  if (notices.length === 0) return null
  return (
    <ul className="birth-notices surface-card" aria-label={who ? `${who} 출생일 안내` : '출생일 안내'}>
      {notices.map((n) => <li key={n}>{who && <strong>{who} · </strong>}{n}</li>)}
    </ul>
  )
}
