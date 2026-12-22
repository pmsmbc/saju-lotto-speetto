import { useEffect, useState } from 'react'
import { lunarToSolar } from '../lib/lunar.js'

// 사주 번호와 사주팔자 화면이 함께 쓰는 생년월일시 입력값. 이 브라우저에만 저장한다.
const STORE_KEY = 'satto.saju'
const EMPTY = { birth: '', hour: '', cal: 'solar' }

export const isDate = (v) => /^\d{4}-\d{2}-\d{2}$/.test(v)

// 저장값은 형식이 맞는 것만 쓴다
function loadSaved() {
  try {
    const v = JSON.parse(localStorage.getItem(STORE_KEY))
    return {
      birth: isDate(v?.birth) ? v.birth : '',
      hour: /^\d{1,2}$/.test(v?.hour) ? String(v.hour) : '',
      cal: v?.cal === 'lunar' ? 'lunar' : 'solar',
    }
  } catch {
    return EMPTY
  }
}

export function useBirth() {
  const [value, setValue] = useState(loadSaved)

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(value))
    } catch {
      // 저장 실패는 무시
    }
  }, [value])

  const { birth, hour, cal } = value
  // 음력 입력이면 양력으로 변환해 계산. 입력이 없거나 변환에 실패하면 null
  let solar = null
  if (isDate(birth)) solar = cal === 'lunar' ? lunarToSolar(...birth.split('-').map(Number)) : birth
  return {
    value, solar, hour: hour === '' ? null : Number(hour),
    update: (patch) => setValue((prev) => ({ ...prev, ...patch })),
    reset: () => setValue(EMPTY),
  }
}
