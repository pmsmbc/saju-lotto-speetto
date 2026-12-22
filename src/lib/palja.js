import { fourPillars, STEMS, BRANCHES } from './saju.js'
import { STEM_ELEM, BRANCH_ELEM } from './fortune.js'

export const PILLAR_KEYS = ['year', 'month', 'day', 'hour']

// 지지의 본기(대표 천간): 자=계, 축=기, 인=갑, 묘=을, 진=무, 사=병, 오=정, 미=기, 신=경, 유=신, 술=무, 해=임
const MAIN_STEM = [9, 5, 0, 1, 4, 2, 3, 5, 6, 7, 4, 8]

// [음양이 같을 때, 다를 때] — 일간에서 본 오행 관계 순서: 같음, 내가 생함, 내가 극함, 나를 극함, 나를 생함
const TEN_GODS = [['비견', '겁재'], ['식신', '상관'], ['편재', '정재'], ['편관', '정관'], ['편인', '정인']]

export function tenGod(dayStem, stem) {
  const relation = (STEM_ELEM[stem] - STEM_ELEM[dayStem] + 5) % 5
  return TEN_GODS[relation][(stem - dayStem) % 2 === 0 ? 0 : 1]
}

// 화면에 그릴 여덟 글자. 일간의 십성은 '나', 시를 모르면 hour는 null.
export function readPalja(birth, hour) {
  const p = fourPillars(birth, hour)
  const stemIdx = (x) => STEMS.findIndex((s) => s.ha === x.stem.ha)
  const branchIdx = (x) => BRANCHES.findIndex((b) => b.ha === x.branch.ha)
  const me = stemIdx(p.day)
  const counts = [0, 0, 0, 0, 0]
  const pillars = {}
  for (const key of PILLAR_KEYS) {
    if (!p[key]) { pillars[key] = null; continue }
    const s = stemIdx(p[key])
    const b = branchIdx(p[key])
    counts[STEM_ELEM[s]]++
    counts[BRANCH_ELEM[b]]++
    pillars[key] = {
      name: p[key].name,
      stem: { ...STEMS[s], elem: STEM_ELEM[s], god: key === 'day' ? '나' : tenGod(me, s) },
      branch: { ...BRANCHES[b], elem: BRANCH_ELEM[b], god: tenGod(me, MAIN_STEM[b]) },
    }
  }
  return { pillars, counts }
}
