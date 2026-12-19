import { useEffect, useState } from 'react'
import { ChevronRight, Clock3, Menu, X } from 'lucide-react'
import type { Role, Service } from '../data/catalog'

export function Brand({ onClick }: { onClick?: () => void }) {
  const logoBase =
    typeof window !== 'undefined' && window.location.pathname.startsWith('/WASHMYKICKS-WEB')
      ? '/WASHMYKICKS-WEB'
      : ''
  return (
    <button className="brand" type="button" onClick={onClick}>
      <img
        className="brand-logo"
        src={`${logoBase}/washmykicks-logo.jpg`}
        alt=""
      />
      <span>
        <b>WASHMYKICKS</b>
        <small>SNEAKER CLEANING &amp; RESTORATION</small>
      </span>
    </button>
  )
}

export function Header({
  page,
  setPage,
  activeRole,
}: {
  page: string
  setPage: (page: string) => void
  activeRole: Role | null
}) {
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [open])

  const go = (target: string) => {
    setPage(target)
    setOpen(false)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <header className="header">
      <Brand onClick={() => go('home')} />
      <button
        type="button"
        className="menu"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Toggle navigation"
        aria-expanded={open}
        aria-controls="primary-nav"
      >
        {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
      </button>
      <nav id="primary-nav" className={open ? 'nav nav-open' : 'nav'} aria-label="Primary navigation">
        {[
          ['home', 'Home'],
          ['services', 'Services'],
          ['track', 'Track Shoes'],
          ['branches', 'Branches'],
          ['reviews', 'Reviews'],
          ['about', 'About'],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            className={page === key ? 'active' : ''}
            aria-current={page === key ? 'page' : undefined}
            onClick={() => go(key)}
          >
            {label}
          </button>
        ))}
        {activeRole ? (
          <button type="button" className="nav-cta" onClick={() => go(`dashboard-${activeRole}`)}>
            Return to {activeRole[0].toUpperCase() + activeRole.slice(1)} Dashboard
          </button>
        ) : (
          <button type="button" className="nav-cta" onClick={() => go('login-customer')}>
            Log in
          </button>
        )}
      </nav>
    </header>
  )
}

export function ServiceCard({ service, onClick }: { service: Service; onClick?: () => void }) {
  const cardContent = (
    <>
      <div className="service-id">{service.id}</div>
      <div>
        <h3>{service.title}</h3>
        <p>{service.copy}</p>
      </div>
      <div className="service-meta">
        <b>{service.price}</b>
        <span>
          <Clock3 size={14} aria-hidden="true" />
          {service.duration}
        </span>
      </div>
      <ChevronRight aria-hidden="true" />
    </>
  )

  if (onClick) {
    return (
      <button type="button" className="service-card" onClick={onClick}>
        {cardContent}
      </button>
    )
  }

  return <article className="service-card">{cardContent}</article>
}

export function Footer({ setPage }: { setPage: (page: string) => void }) {
  const go = (target: string) => {
    setPage(target)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
  return (
    <footer>
      <div className="footer-brand">
        <Brand onClick={() => go('home')} />
        <p>We clean, reglue, and restore sneakers across 7 branches in Metro Manila, Rizal, and Cavite.</p>
      </div>
      <div>
        <b>Explore</b>
        <button type="button" onClick={() => go('services')}>
          Services
        </button>
        <button type="button" onClick={() => go('track')}>
          Track Shoes
        </button>
        <button type="button" onClick={() => go('branches')}>
          Branches
        </button>
        <button type="button" onClick={() => go('reviews')}>
          Reviews
        </button>
      </div>
      <div>
        <b>Account</b>
        <button type="button" onClick={() => go('login-customer')}>
          Customer Login
        </button>
        <button type="button" onClick={() => go('book')}>
          Book Appointment
        </button>
        <button type="button" onClick={() => go('about')}>
          About
        </button>
      </div>
      <small className="copyright">© 2026 WashMyKicks. All rights reserved.</small>
    </footer>
  )
}
