// 인명용 한자 사전 조회. 사전 파일은 scripts/build-hanja.js 가 만든 public/data/hanja.json.

// 성씨로 많이 쓰는 한자. 성 자리에서는 이 순서대로 맨 앞에 둔다.
const SURNAME_HANJA = {
  김: '金', 이: '李', 리: '李', 박: '朴', 최: '崔', 정: '鄭丁程', 강: '姜康江', 조: '趙曺', 윤: '尹', 장: '張蔣章',
  임: '林任', 림: '林', 한: '韓', 오: '吳', 서: '徐', 신: '申辛愼', 권: '權', 황: '黃', 안: '安', 송: '宋',
  전: '全田錢', 홍: '洪', 유: '柳劉兪庾', 류: '柳劉', 고: '高', 문: '文', 양: '梁楊', 손: '孫', 배: '裵', 백: '白',
  허: '許', 남: '南', 심: '沈', 노: '盧魯', 하: '河夏', 곽: '郭', 성: '成', 차: '車', 주: '朱周', 우: '禹',
  구: '具丘', 민: '閔', 나: '羅', 라: '羅', 진: '陳秦晉', 지: '池', 엄: '嚴', 채: '蔡', 원: '元', 천: '千',
  방: '方房', 공: '孔', 현: '玄', 함: '咸', 변: '卞邊', 염: '廉', 여: '呂', 추: '秋', 도: '都', 소: '蘇',
  석: '石', 선: '宣鮮', 설: '薛', 마: '馬', 길: '吉', 연: '延', 위: '魏', 표: '表', 명: '明', 기: '奇',
  반: '潘', 왕: '王', 금: '琴', 옥: '玉', 육: '陸', 인: '印', 맹: '孟', 제: '諸', 모: '牟', 탁: '卓',
  국: '鞠', 어: '魚', 은: '殷', 편: '片', 용: '龍', 예: '芮', 경: '景', 봉: '奉', 사: '史', 부: '夫',
  궁: '宮', 갈: '葛', 독: '獨',
}

// 두 글자 성(복성)은 글자마다가 아니라 성 전체로 한자가 정해진다
const COMPOUND_SURNAME = {
  남궁: '南宮', 황보: '皇甫', 제갈: '諸葛', 선우: '鮮于', 사공: '司空', 서문: '西門', 독고: '獨孤', 동방: '東方',
}

// 성 자리에 미리 골라 둘 한자(글자별). 확실하지 않은 글자는 null로 두어 사용자가 고르게 한다.
export function surnameDefaults(sur) {
  const syls = [...sur]
  if (COMPOUND_SURNAME[sur]) return [...COMPOUND_SURNAME[sur]]
  if (syls.length !== 1) return syls.map(() => null)
  return [SURNAME_HANJA[sur]?.[0] ?? null]
}

export function hanjaOptions(dict, syllable, { surname = false } = {}) {
  const list = dict?.r?.[syllable]
  if (!list) return []
  const options = list.map(([char, strokes, meaning]) => ({ char, strokes, meaning }))
  // 획수 오름차순(같으면 사전 순서). 성 자리에서는 성씨 한자를 그보다 앞에 둔다.
  const preferred = surname ? [...(SURNAME_HANJA[syllable] ?? '')] : []
  const rank = (o) => {
    const i = preferred.indexOf(o.char)
    return i === -1 ? preferred.length : i
  }
  return options
    .map((o, i) => [o, i])
    .sort((a, b) => rank(a[0]) - rank(b[0]) || a[0].strokes - b[0].strokes || a[1] - b[1])
    .map(([o]) => o)
}

let cache = null
export function loadHanjaDict() {
  cache ??= fetch('/data/hanja.json').then((res) => {
    if (!res.ok) throw new Error(`hanja.json ${res.status}`)
    return res.json()
  }).catch((err) => {
    cache = null
    throw err
  })
  return cache
}
