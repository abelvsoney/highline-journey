import { useState, useEffect, useLayoutEffect } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { Moon, Sun, UserRound, ArrowUpRight, Menu, X } from 'lucide-react'
import { useRide } from '../state/RideStore'
import { nav } from './navigation'

export default function Header() {
  const [night, setNight] = useState(false)
  const { profile } = useRide()
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute('data-night', night)
  }, [night])
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false)
        document.getElementById('menu')?.focus()
      }
    }
    if (open) document.addEventListener('keydown', escape)
    return () => document.removeEventListener('keydown', escape)
  }, [open])
  return (
    <header
      className={pathname === '/' ? 'homeHeader' : undefined}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false)
      }}
    >
      <div
        className="shell navigation"
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a')) setOpen(false)
        }}
      >
        <Link to="/" className="brand" aria-label="Highline home">
          <img src={import.meta.env.BASE_URL + 'highline.png'} alt="Highline Luxury Car Service" />
          <img src={import.meta.env.BASE_URL + 'emblem.png'} alt="" />
        </Link>
        <button
          id="menu"
          aria-label="Menu"
          aria-controls="nav"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
        >
          {open ? <X /> : <Menu />}
        </button>
        <nav id="nav" className={open ? 'expanded' : ''}>
          {nav.map(([to, label]) => (
            <NavLink to={to} key={to}>
              {label}
            </NavLink>
          ))}
          <div className="navTools">
            <Link to="/account" aria-label="My Highline account" title="My Highline">
              <UserRound size={19} />
              <span>{profile ? 'My account' : 'Demo account'}</span>
            </Link>
            <button
              type="button"
              aria-pressed={night}
              aria-label="Dark mode"
              title="Dark mode"
              onClick={() => setNight(!night)}
            >
              {night ? <Sun size={19} /> : <Moon size={18} />}
              <span>Dark mode</span>
            </button>
          </div>
          <div className="mobileTools">
            <Link to="/quote">Custom quote</Link>
            <Link to="/guides">Travel guides</Link>
            <Link to="/#faq">FAQs</Link>
          </div>
        </nav>
        {pathname === '/' ? (
          <a href="#ride" className="btn dark">
            Reserve a Ride <ArrowUpRight size={17} />
          </a>
        ) : (
          <Link className="btn dark" to={pathname === '/reservation' ? '/' : '/reservation'}>
            {pathname === '/reservation' ? 'Back to Home' : 'Reserve a Ride'}
            <ArrowUpRight size={17} />
          </Link>
        )}
      </div>
    </header>
  )
}
