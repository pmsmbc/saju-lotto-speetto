// 작명점수: 수리성명학 원형이정(元亨利貞) 4격.
// 점수 = 원격·형격·이격·정격 네 수의 수별 점수 합(격당 최대 25점, 100점 만점).
//
// 수별 점수는 미래작명 무료이름풀이 결과 표본 129개를 역산한 값이다.
// 표본 전부가 "네 수의 점수 합"과 오차 0으로 맞았다(위치 가중치 없음).
// 표본에 나오지 않은 수는 81수리 길흉 분류에 따라 길 24 / 반길 15 / 흉 9로 채웠다.

const MEASURED = {
  6: 24, 8: 25, 9: 10, 10: 12, 11: 25, 12: 8, 13: 25, 14: 10, 15: 25, 16: 25, 17: 24, 18: 24,
  19: 9, 20: 8, 21: 25, 22: 6, 23: 24, 24: 25, 25: 25, 26: 15, 27: 8, 28: 7, 29: 23, 30: 10,
  31: 25, 32: 24, 33: 24, 34: 8, 35: 25, 36: 10, 37: 24, 38: 25, 39: 24, 40: 10, 41: 24,
  42: 10, 43: 14, 44: 5, 45: 24, 46: 10, 47: 22, 48: 25, 50: 10, 52: 23, 53: 8,
}

// 표본에 없던 수의 81수리 길흉 분류
const GIL = [1, 3, 5, 7, 57, 61, 63, 65, 67, 68, 81]
const BANGIL = [51, 55, 58, 71, 73, 75, 77, 78]
const FILL = { gil: 24, bangil: 15, hyung: 9 }

export const NUMBER_POINTS = Array.from({ length: 82 }, (_, n) => {
  if (n === 0) return 0
  if (MEASURED[n] != null) return MEASURED[n]
  if (GIL.includes(n)) return FILL.gil
  if (BANGIL.includes(n)) return FILL.bangil
  return FILL.hyung
})

export function pointsOf(n) {
  let k = n
  while (k > 81) k -= 80
  return NUMBER_POINTS[k] ?? 0
}

export function gradeOf(points) {
  if (points >= 20) return '길'
  if (points >= 13) return '반길'
  return '흉'
}

const sum = (xs) => xs.reduce((a, b) => a + b, 0)

// sur: 성 글자별 획수(1~2개), given: 이름 글자별 획수(1~2개)
export function gridsOf(sur, given) {
  const S = sum(sur)
  if (given.length === 1) {
    // 외자 이름은 가성수 1을 더해 빈 자리를 채운다
    const [a] = given
    return { won: a + 1, hyeong: S + a, i: S + 1, jeong: S + a }
  }
  const [a, b] = given
  return { won: a + b, hyeong: S + a, i: S + b, jeong: S + a + b }
}

const GRID_LABELS = [['won', '원격'], ['hyeong', '형격'], ['i', '이격'], ['jeong', '정격']]

export function nameScore(sur, given) {
  const g = gridsOf(sur, given)
  const grids = GRID_LABELS.map(([key, label]) => {
    const points = pointsOf(g[key])
    return { key, label, num: g[key], points, grade: gradeOf(points) }
  })
  return { score: sum(grids.map((x) => x.points)), grids }
}

// 한자를 모를 때 쓰는 한글 자모 획수
const CHO = [2, 4, 2, 3, 6, 5, 4, 4, 8, 2, 4, 1, 3, 6, 4, 3, 4, 4, 3]
const JUNG = [2, 3, 3, 4, 2, 3, 3, 4, 2, 4, 5, 3, 3, 2, 4, 5, 3, 3, 1, 2, 1]
const JONG = [0, 2, 4, 4, 2, 5, 5, 3, 5, 7, 9, 9, 7, 9, 9, 8, 4, 4, 6, 2, 4, 1, 3, 4, 3, 4, 4, 3]

export function hangulStrokes(syllable) {
  const code = (syllable ?? '').charCodeAt(0) - 0xac00
  if (!(code >= 0 && code < 11172)) return 0
  return CHO[Math.floor(code / 588)] + JUNG[Math.floor((code % 588) / 28)] + JONG[code % 28]
}
