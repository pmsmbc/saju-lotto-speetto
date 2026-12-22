import { lazy, Suspense, useEffect, useState } from 'react'
import SpeettoPage from './pages/SpeettoPage.jsx'
import LottoPage from './pages/LottoPage.jsx'
import LottoStorePage from './pages/LottoStorePage.jsx'
import ZodiacPage from './pages/ZodiacPage.jsx'
import FortunePage from './pages/FortunePage.jsx'
import GunghapPage from './pages/GunghapPage.jsx'
import SajuPage from './pages/SajuPage.jsx'
import NamePage from './pages/NamePage.jsx'
import Footer from './components/Footer.jsx'
import FloatingShare from './components/FloatingShare.jsx'
import InfoPage from './pages/InfoPage.jsx'
import StaticPage from './pages/StaticPage.jsx'
import { spaClick } from './lib/spa-link.js'
import { PAGE_H1 } from './lib/page-h1.js'
import './App.css'

// 뜻풀이 문안은 이 화면에 들어올 때만 받는다
const PaljaPage = lazy(() => import('./pages/PaljaPage.jsx'))

// 경로 ↔ 화면 매핑 (scripts/make-routes.js 와 함께 유지)
const ROUTES = {
  '/unse': { menu: 'saju', tab: 'fortune' },
  '/palja': { menu: 'saju', tab: 'palja' },
  '/gunghap': { menu: 'saju', tab: 'gunghap' },
  '/name': { menu: 'saju', tab: 'name' },
  '/zodiac': { menu: 'lotto', tab: 'zodiac' },
  '/saju': { menu: 'lotto', tab: 'sajunum' },
  '/lotto': { menu: 'lotto', tab: 'lottorec' },
  '/lotto-stores': { menu: 'lotto', tab: 'lottostore' },
  '/speetto': { menu: 'speetto', tab: 'speetto' },
  '/privacy': { menu: 'page', tab: 'privacy' },
  '/about': { menu: 'page', tab: 'about' },
}
// 주소창에 쓸 때는 반드시 슬래시로 끝낸다.
// GitHub Pages가 /unse → /unse/ 로 301 하므로, 슬래시 없는 주소가 공유되면
// 구글이 "리디렉션이 포함된 페이지"로 보고 색인에서 제외한다.
const PATH_OF = {
  ...Object.fromEntries(Object.entries(ROUTES).map(([path, r]) => [r.tab, `${path}/`])),
  info: '/info/',
}

function stateFromPath(pathname) {
  if (pathname.startsWith('/info')) return { menu: 'info', tab: 'info' }
  // /speetto/1000/109/ 같은 회차별 SEO 페이지도 스피또 화면으로
  if (pathname.startsWith('/speetto')) return { menu: 'speetto', tab: 'speetto' }
  return ROUTES[pathname.replace(/\/$/, '')] ?? ROUTES['/unse']
}

const MENUS = [
  {
    id: 'saju', label: '사주',
    items: [
      { id: 'fortune', label: '오늘의 운세' },
      { id: 'palja', label: '사주팔자' },
      { id: 'gunghap', label: '궁합' },
      { id: 'name', label: '작명점수' },
    ],
  },
  {
    id: 'lotto', label: '로또',
    items: [
      { id: 'zodiac', label: '띠별 번호' },
      { id: 'sajunum', label: '사주 번호' },
      { id: 'lottorec', label: '로또 추천' },
      { id: 'lottostore', label: '1등 배출점' },
    ],
  },
  {
    id: 'speetto', label: '스피또',
    items: [{ id: 'speetto', label: '당첨 지역' }],
  },
  {
    id: 'info', label: '꿈해몽·상식',
    items: [{ id: 'info', label: '꿈해몽' }],
  },
]

export default function App() {
  const initial = stateFromPath(window.location.pathname)
  const [menuId, setMenuId] = useState(initial.menu)
  // 대메뉴별 마지막 선택 하위 메뉴 기억
  const [subByMenu, setSubByMenu] = useState({
    saju: 'fortune', lotto: 'zodiac', speetto: 'speetto', info: 'info', page: 'privacy',
    [initial.menu]: initial.tab,
  })
  const menu = MENUS.find((m) => m.id === menuId)
  const tab = subByMenu[menuId]

  // 주소 반영 + 뒤로가기 지원
  const navigate = (nextMenu, nextTab) => {
    setMenuId(nextMenu)
    setSubByMenu((prev) => ({ ...prev, [nextMenu]: nextTab }))
    const path = PATH_OF[nextTab]
    if (path && window.location.pathname !== path) {
      window.history.pushState({}, '', path + window.location.search)
      // InfoPage 등 하위 라우터가 경로 변화를 인지하도록
      window.dispatchEvent(new PopStateEvent('popstate'))
    }
  }

  useEffect(() => {
    const onPop = () => {
      const st = stateFromPath(window.location.pathname)
      setMenuId(st.menu)
      setSubByMenu((prev) => ({ ...prev, [st.menu]: st.tab }))
    }
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

  return (
    <div className="app">
      <header className="app-header">
        <div className="app-brand">
          <img src="/logo-96.png" alt="" className="app-logo" width="48" height="48" />
          {/* 사이트 이름은 h1이 아니다. h1은 페이지마다 본문 제목 하나만 둔다(글 제목·도구 이름). */}
          <a href="/" className="app-title" aria-label="사또 홈">
            <span className="title-big">사</span>
            <span className="title-small">주 로또 스피</span>
            <span className="title-big">또</span>
          </a>
        </div>
      </header>
      {/* 메뉴는 href가 있는 <a>로 둔다. 구글은 React가 그린 DOM에서 링크를 찾으므로
          <button>이면 하위 페이지로 가는 길이 크롤러에게 보이지 않는다. 클릭은 SPA 전환으로 가로챈다. */}
      <nav className="app-nav">
        {MENUS.map((m) => (
          <a
            key={m.id}
            href={PATH_OF[subByMenu[m.id]]}
            className={m.id === menuId ? 'nav-tab active' : 'nav-tab'}
            aria-current={m.id === menuId ? 'page' : undefined}
            onClick={(e) => spaClick(e, () => navigate(m.id, subByMenu[m.id]))}
          >
            {m.label}
          </a>
        ))}
      </nav>
      {menu && menu.items.length > 1 && (
        <nav className="sub-nav">
          {menu.items.map((t) => (
            <a
              key={t.id}
              href={PATH_OF[t.id]}
              className={t.id === tab ? 'sub-tab active' : 'sub-tab'}
              aria-current={t.id === tab ? 'page' : undefined}
              onClick={(e) => spaClick(e, () => navigate(menuId, t.id))}
            >
              {t.label}
            </a>
          ))}
        </nav>
      )}
      <main className="app-main">
        {PAGE_H1[tab] && <h1 className="page-h1">{PAGE_H1[tab]}</h1>}
        {tab === 'fortune' && <FortunePage />}
        {tab === 'palja' && (
          <Suspense fallback={<p className="status">불러오는 중…</p>}><PaljaPage /></Suspense>
        )}
        {tab === 'gunghap' && <GunghapPage />}
        {tab === 'name' && <NamePage />}
        {tab === 'zodiac' && <ZodiacPage />}
        {tab === 'sajunum' && <SajuPage />}
        {tab === 'lottorec' && <LottoPage />}
        {tab === 'lottostore' && <LottoStorePage />}
        {tab === 'speetto' && <SpeettoPage />}
        {tab === 'info' && <InfoPage />}
        {tab === 'privacy' && <StaticPage slug="privacy" />}
        {tab === 'about' && <StaticPage slug="about" />}
      </main>
      <Footer />
      <FloatingShare />
    </div>
  )
}
