import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo.tsx'
import './SiteHeader.css'

// 모든 화면에 같은 순서로 나오는 서비스 메뉴. 현재 화면은 NavLink가 aria-current="page"로 표시한다.
const PAGE_LINKS = [
  { to: '/chat', label: 'AI 튜터' },
  { to: '/advisor', label: 'AI 어드바이저' },
  { to: '/results', label: '실험 결과' },
]

type SectionLink = { href: string; label: string }

interface SiteHeaderProps {
  /** 같은 화면 안의 구역으로 가는 링크(소개 화면의 #features 등) */
  sections?: SectionLink[]
  /** 오른쪽 영역(배지, 외부 링크). 좁은 화면에서는 숨긴다. */
  actions?: ReactNode
  /** 본문 위에 떠 있는 헤더. 소개 화면처럼 첫 구역이 헤더 높이만큼 여백을 이미 두고 있을 때 쓴다. */
  overlay?: boolean
}

function MenuIcon({ open }: { open: boolean }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      {open ? (
        <>
          <path d="M18 6 6 18" />
          <path d="m6 6 12 12" />
        </>
      ) : (
        <>
          <path d="M4 7h16" />
          <path d="M4 12h16" />
          <path d="M4 17h16" />
        </>
      )}
    </svg>
  )
}

function SiteHeader({ sections, actions, overlay = false }: SiteHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const headerRef = useRef<HTMLElement>(null)
  const menuButtonRef = useRef<HTMLButtonElement>(null)
  const { pathname } = useLocation()
  const currentPage = PAGE_LINKS.find((link) => link.to === pathname)

  // 모바일 메뉴는 Esc나 헤더 바깥을 누르면 닫는다.
  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false)
        menuButtonRef.current?.focus()
      }
    }
    const onPointerDown = (e: PointerEvent) => {
      if (!headerRef.current?.contains(e.target as Node)) setMenuOpen(false)
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('pointerdown', onPointerDown)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('pointerdown', onPointerDown)
    }
  }, [menuOpen])

  const closeMenu = () => setMenuOpen(false)

  return (
    <header ref={headerRef} className={`site-header${overlay ? ' site-header--overlay' : ''}`}>
      <div className="site-header__inner">
        <Link to="/" className="site-header__brand" onClick={closeMenu}>
          <Logo size={20} className="site-header__logo" />
          <span>Four-Leaf</span>
        </Link>

        {/* 좁은 화면에서는 메뉴가 접히므로 로고 옆에 현재 화면 이름을 보여 준다. */}
        {currentPage && (
          <span className="site-header__current" aria-hidden="true">
            {currentPage.label}
          </span>
        )}

        <nav className="site-header__nav" aria-label="주 메뉴">
          {sections && sections.length > 0 && (
            <>
              <ul className="site-header__links">
                {sections.map((section) => (
                  <li key={section.href}>
                    <a className="site-header__link" href={section.href}>
                      {section.label}
                    </a>
                  </li>
                ))}
              </ul>
              <span className="site-header__divider" aria-hidden="true" />
            </>
          )}
          <ul className="site-header__links">
            {PAGE_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink className="site-header__link" to={link.to}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {actions && <div className="site-header__actions">{actions}</div>}

        <button
          ref={menuButtonRef}
          type="button"
          className="ui-btn ui-btn--ghost ui-btn--icon site-header__menu-button"
          aria-expanded={menuOpen}
          aria-controls="site-header-menu"
          aria-label={menuOpen ? '메뉴 닫기' : '메뉴 열기'}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <MenuIcon open={menuOpen} />
        </button>
      </div>

      {menuOpen && (
        <nav id="site-header-menu" className="site-header__panel" aria-label="모바일 메뉴">
          {sections && sections.length > 0 && (
            <ul className="site-header__panel-group">
              {sections.map((section) => (
                <li key={section.href}>
                  <a className="site-header__panel-link" href={section.href} onClick={closeMenu}>
                    {section.label}
                  </a>
                </li>
              ))}
            </ul>
          )}
          <ul className="site-header__panel-group">
            {PAGE_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink className="site-header__panel-link" to={link.to} onClick={closeMenu}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      )}
    </header>
  )
}

export default SiteHeader
