# 사주팔자 보기 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox (`- [ ]`) syntax.

**Goal:** `/palja/`에서 생년월일시로 여덟 글자와 뜻을 보여주고, 네 기둥 계산을 입춘·절기 시각 기준으로 바로잡는다.
**Architecture:** 절기 시각을 표로 커밋하고 `saju.js`가 UTC+9 분 단위로 비교한다. 화면은 lazy 로딩하는 `PaljaPage`, 입력 폼과 안내문은 사주 번호 화면과 공유한다.
**Tech Stack:** React 18, Vite 5, Vitest. 런타임 의존성 추가 없음.
**Spec:** docs/superpowers/specs/2026-12-22-saju-palja-design.md

## Global Constraints
- 시 값: 0~11은 기존 뜻 유지, 12 = 밤 자시(23:30~24:00, 다음 날 일주). 그 밖의 값은 모름으로 처리.
- 생년월일을 URL·외부로 보내지 않는다(palja). 성격·운을 단정하는 문장과 "재미" 문구 금지.
- 배포(push)는 사용자 확인 뒤에 한다.

## Review Focus
- 연도를 치는 도중의 값(0019-05-15): 오류 없이 안내문만 보인다. (Task 2, 3)
- 궁합 공유 링크의 잘못된 시(mh=99): 시 모름으로 처리한다. (Task 2)
- 12월 31일 밤 자시: 일주가 이듬해 1월 1일로 넘어간다. (Task 2)
- 절기 당일 시 모름: 앞뒤 두 경우를 안내한다. (Task 2, 3)
- 손상된 `satto.saju` 저장값: 빈 입력으로 시작한다. (Task 3)

### Task 1: 절기 시각표
Files: `scripts/build-solar-terms.js`(생성기), `src/lib/solar-terms.js`(결과), `src/lib/solar-terms.test.js`
Produces: `TERM_NAMES`(소한부터 12개), `termMinutes(year, i): number`(그 해 1월 1일 0시 UTC+9부터의 분; 표 밖 연도는 가장 가까운 연도 값)
- [ ] 공개된 입춘 시각과 2분 이내인지 테스트 작성 → 실패 확인 → 생성 → 통과 → 커밋

### Task 2: 네 기둥 계산 (`src/lib/saju.js`)
Produces: `HOUR_OPTIONS`(13개), `yearPillar(date, hour?)`, `monthPillar(date, hour?)`, `fourPillars(date, hour)`,
`folkYearPillar(date)`, `birthNotices(date, hour): string[]`(절기 당일·설날 띠 차이·옛 표준시)
- [ ] 입춘 전후, 절기 전후, 밤 자시, 서머타임, 잘못된 값 테스트 → 실패 → 구현 → 전체 테스트 → 커밋

### Task 3: 화면
Files: `src/lib/palja.js`(`tenGod`, `readPalja`), `src/lib/palja-text.js`(문안 36개), `src/hooks/useBirth.js`,
`src/components/BirthForm.jsx`, `src/components/BirthNotices.jsx`, `src/pages/PaljaPage.jsx`; 수정 `SajuPage`, `GunghapPage`, `App`, `App.css`
- [ ] 십성·오행 개수·문안 빈칸·화면 테스트 → 실패 → 구현 → 통과 → 커밋

### Task 4: 사이트 반영
Files: `scripts/seo-pages.js`, `Footer.jsx`, `page-h1.js`, `page-content.js`, `content/pages/*.md`, `content/guides/{gapja,iljin,ohaeng,chung}.md`
- [ ] SEO 테스트 추가 → 구현 → 테스트·린트·빌드 → 320px·PC 화면 확인 → 커밋
