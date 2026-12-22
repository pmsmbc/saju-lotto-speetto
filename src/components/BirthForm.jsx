import { HOUR_OPTIONS } from '../lib/saju.js'
import { isDate } from '../hooks/useBirth.js'

// 생년월일시 입력 카드. form은 useBirth()의 반환값.
export default function BirthForm({ form, today }) {
  const { value: { birth, hour, cal }, solar, update, reset } = form
  return (
    <div className="saju-form surface-card">
      <div className="person-head">
        <strong>사주 정보</strong>
        <button type="button" className="reset-btn" aria-label="입력 초기화" onClick={reset}>초기화</button>
        <div className="cal-toggle" role="group" aria-label="달력 구분">
          {[['solar', '양력'], ['lunar', '음력']].map(([id, label]) => (
            <button
              key={id}
              type="button"
              className={cal === id ? 'cal-btn active' : 'cal-btn'}
              onClick={() => update({ cal: id })}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <label className="saju-field">
        <span>생년월일</span>
        <input type="date" value={birth} min="1930-01-01" max={today} onChange={(e) => update({ birth: e.target.value })} />
      </label>
      <label className="saju-field">
        <span>태어난 시</span>
        <select value={hour} onChange={(e) => update({ hour: e.target.value })}>
          <option value="">모름</option>
          {HOUR_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>
      </label>
      {cal === 'lunar' && isDate(birth) && (
        <p className={solar ? 'cal-note' : 'cal-note error'}>
          {solar ? `양력 ${solar}으로 계산합니다` : '음력 날짜를 확인해 주세요 (윤달은 양력으로 바꿔 넣어 주세요)'}
        </p>
      )}
    </div>
  )
}
