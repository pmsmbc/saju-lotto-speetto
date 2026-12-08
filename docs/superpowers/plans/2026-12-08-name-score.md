# 이름점수 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 사주 메뉴에 `/name/` 이름점수(원형이정 4격, 100점 만점) 화면을 추가한다.

**Architecture:** 순수 계산(`src/lib/name-score.js`)과 한자 사전 조회(`src/lib/hanja.js` + 빌드 산출물 `public/data/hanja.json`)를 분리하고, `NamePage.jsx`가 둘을 엮는다. 라우팅·SEO는 궁합 페이지와 같은 방식.

**Tech Stack:** React 18, Vite 5, Vitest + Testing Library, Node 20 스크립트.

**Spec:** `docs/superpowers/specs/2026-12-08-name-score-design.md`

## Global Constraints
- 풀이 문장 없음. 점수 + 4격 숫자·길흉만.
- 외자 이름은 가성수 1: 원=A+1, 형=S+A, 이=S+1, 정=S+A.
- 관측 43개 수는 측정값 그대로, 나머지는 길 24 / 반길 15 / 흉 9. 81 초과는 −80.
- 등급: 점수 ≥20 길, 13~19 반길, ≤12 흉.
- 한자 데이터는 Unihan(E/N 읽기) + libhangul hanja.txt(BSD). 출처를 JSON `meta`와 설명 섹션에 표기.
- 주소는 슬래시로 끝낸다(`/name/`).

## Review Focus
- 성 3자 이상·이름 3자 이상·한글 아닌 문자 입력 → 계산하지 않고 안내 문구. (Task 3 테스트)
- 한자 사전에 없는 음절(예: '똠') → 그 글자는 "모름"만 선택 가능, 한글 획수로 계산. (Task 3 테스트)
- 공유 링크에 깨진/조작된 파라미터 → 무시하고 빈 폼. (Task 3 테스트)
- 성 자리에서 성씨 한자(훈에 "성 "이 있는 것)가 앞에 온다. (Task 2 테스트)
- hanja.json 로딩 실패 → "한자 모름"으로도 점수는 나온다. (Task 3 테스트)

---

### Task 1: 점수 계산 라이브러리

**Files:**
- Create: `src/lib/name-score.js`, `src/lib/name-score.test.js`, `src/lib/name-score.fixture.json`

**Interfaces:**
- Produces:
  - `NUMBER_POINTS: number[]` (index 1..81)
  - `pointsOf(n: number) => number` (81 초과는 −80 반복)
  - `gradeOf(points: number) => '길'|'반길'|'흉'`
  - `gridsOf(sur: number[], given: number[]) => {won,hyeong,i,jeong}` (sur 1~2개, given 1~2개)
  - `nameScore(sur: number[], given: number[]) => { score, grids: [{ key:'won'|'hyeong'|'i'|'jeong', label:'원격'|'형격'|'이격'|'정격', num, points, grade }] }`
  - `hangulStrokes(syllable: string) => number` (자모 획수 합)

- [ ] **Step 1: 실패 테스트** — fixture(미래작명 표본 129개 `{strokes:[S,A,B], score}`) 전부 `nameScore([S],[A,B]).score === score`; `gridsOf([8],[9])` → `{won:10,hyeong:17,i:9,jeong:17}`; 복성 `gridsOf([7,3],[5,9])` → `{won:14,hyeong:15,i:19,jeong:24}`; 복성+외자 `gridsOf([7,3],[5])` → `{won:6,hyeong:15,i:11,jeong:15}`; `pointsOf(85)===pointsOf(5)`; `gradeOf(25)==='길'`, `gradeOf(15)==='반길'`, `gradeOf(9)==='흉'`; `hangulStrokes('김')===` ㄱ2+ㅣ1+ㅁ4 = 7.
- [ ] **Step 2:** `npx vitest run src/lib/name-score.test.js` → FAIL (모듈 없음)
- [ ] **Step 3:** 구현. 측정값 표(8:25,10:12,11:25,12:8,13:25,14:10,15:25,16:25,17:24,18:24,19:9,20:8,21:25,22:6,23:24,24:25,25:25,26:15,27:8,28:7,29:23,30:10,31:25,32:24,33:24,34:8,35:25,36:10,37:24,38:25,39:24,40:10,41:24,42:10,43:14,44:5,45:24,46:10,47:22,48:25,50:10,52:23,53:8, 그리고 외자 표본에서 6:24, 9:10). 나머지는 81수리 길흉 분류로 채움.
- [ ] **Step 4:** 같은 명령 → PASS
- [ ] **Step 5:** commit `feat(name): 원형이정 4격 점수 계산`

### Task 2: 한자 사전 생성·조회

**Files:**
- Create: `scripts/build-hanja.js`, `public/data/hanja.json`, `src/lib/hanja.js`, `src/lib/hanja.test.js`, `src/lib/hanja.fixture.json`
- Modify: `package.json` (`"hanja": "node scripts/build-hanja.js"`)

**Interfaces:**
- Produces:
  - `hanja.json`: `{ meta:{source,license,generated}, r: { [음절]: [[한자, 원획, 훈음], ...] } }` — 훈음 없으면 `''`.
  - `hanjaOptions(dict, syllable: string, { surname: boolean }) => [{ char, strokes, meaning }]` — surname이면 훈음에 `성 `이 있는 것을 앞으로.
  - `loadHanjaDict() => Promise<dict>` (`/data/hanja.json` fetch, 모듈 캐시)

- [ ] **Step 1: 실패 테스트** — 실제 `public/data/hanja.json`을 읽어: fixture(미래작명 일치 289자 `{char: strokes}`) 각각이 그 음절 목록에서 같은 획수; `hanjaOptions(dict,'민',{surname:false})`에 `{char:'民',strokes:5}` 포함; `hanjaOptions(dict,'김',{surname:true})[0].char==='金'`; `hanjaOptions(dict,'똠',…)` → `[]`.
- [ ] **Step 2:** FAIL 확인
- [ ] **Step 3:** `build-hanja.js` — Unihan.zip·hanja.txt를 임시 폴더에 내려받아 파싱. kHangul 읽기 중 플래그에 E 또는 N이 있는 것만. 원획 = 변형부수 표(85:4,61:4,64:4,94:4,96:5,113:5,145:6,140:6,130:6,162:7,163:7,170:8,122:6,125:6) + kRSUnicode 나머지 획수, 그 외 kTotalStrokes. 호환 한자는 NFC로 정규화. 정렬: hanja.txt 등장 순서, 없는 것은 뒤. 그 다음 `hanja.js` 구현.
- [ ] **Step 4:** `npm run hanja && npx vitest run src/lib/hanja.test.js` → PASS, 파일 크기 확인
- [ ] **Step 5:** commit `feat(name): 인명용 한자 원획 사전`

### Task 3: NamePage 화면

**Files:**
- Create: `src/pages/NamePage.jsx`, `src/pages/NamePage.test.jsx`
- Modify: `src/App.css`

**Interfaces:**
- Consumes: Task 1 `nameScore`, `hangulStrokes`; Task 2 `loadHanjaDict`, `hanjaOptions`
- Produces: `export function NamePage({ loadDict = loadHanjaDict })`, default export.

- [ ] **Step 1: 실패 테스트** (loadDict는 작은 가짜 사전 주입)
  - 성 '김' 이름 '민준' 입력 → 글자별 칩, 金·民·俊 선택 → `nameScore([8],[5,9]).score`(65) 표시, 4격 숫자 14·13·17·22 표시
  - 이름 '준' → "가성수 1" 안내 문구
  - 한 글자 "모름" → "참고용" 표시
  - 성 '남궁민' (3자) 또는 영문 → 계산 안 하고 안내
  - 사전에 없는 음절 → 모름만
  - loadDict reject → 모름으로 점수 표시
  - `?s=김&g=민준&h=金民俊` → 바로 결과; `?h=<깨진값>` → 빈 폼
- [ ] **Step 2:** FAIL 확인
- [ ] **Step 3:** 구현. 공유 파라미터 `s`(성 한글), `g`(이름 한글), `h`(글자별 한자, 모름은 `_`). 입력은 localStorage `satto.name`에 저장. 결과 카드는 궁합의 `.gunghap-score`/`.score-bar` 클래스를 재사용하고 `ShareButton`, `PageIntro id="name"`.
- [ ] **Step 4:** PASS 확인
- [ ] **Step 5:** commit `feat(name): 이름점수 화면`

### Task 4: 라우팅·SEO 연결

**Files:**
- Modify: `src/App.jsx`, `src/lib/page-h1.js`, `src/lib/page-content.js`, `scripts/seo-pages.js`, `src/components/Footer.jsx`, 관련 기존 테스트

- [ ] **Step 1:** 테스트 — `/name/`에서 App이 NamePage와 h1 "이름 점수 보기"를 그림; 사주 하위 탭에 "이름점수"; `staticPages`에 `path:'name/'`; `footerHtml()`에 `/name/`.
- [ ] **Step 2:** FAIL 확인
- [ ] **Step 3:** 구현. ROUTES `'/name': { menu:'saju', tab:'name' }`, PAGE_H1 `name:'이름 점수 보기'`, PAGE_CONTENT `name`(계산 방식·가성수·원획·출처 설명, 풀이 문장 없음).
- [ ] **Step 4:** `npm test && npm run build` → 전체 PASS, `dist/name/index.html` 생성
- [ ] **Step 5:** commit `feat(name): 이름점수 라우트·SEO 연결`
