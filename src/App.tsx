import { lazy, Suspense, useEffect, useLayoutEffect, type ComponentType } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { services } from './domain'
import { useRide } from './state/RideStore'
import { extraTitles, nav } from './layout/navigation'
import Header from './layout/Header'
import Footer from './layout/Footer'
import Home from './pages/Home'
import Booking from './features/booking/Booking'
import Fleet from './features/fleet/Fleet'
import { Areas } from './features/routes/RouteFares'
import { Services, ServiceDetail } from './pages/Services'
import { AccessDialog } from './features/account/Access'
import NotFound from './pages/NotFound'
import './features/account/account.css'

// Desktop still requests every route at startup. On mobile the first visit
// to each secondary route starts its import, without remounting RideProvider.
function secondaryPage<T extends ComponentType>(load: () => Promise<{ default: T }>) {
  if (!document.documentElement.hasAttribute('data-mobile-start')) void load().catch(() => {})
  return lazy(load)
}
const Quote = secondaryPage(() => import('./features/booking/Quote'))
const Account = secondaryPage(() => import('./pages/Account').then(m => ({ default: m.Account })))
const Guides = secondaryPage(() => import('./pages/Guides').then(m => ({ default: m.Guides })))
const Policies = secondaryPage(() => import('./pages/Policies').then(m => ({ default: m.Policies })))
const About = secondaryPage(() => import('./pages/About'))
const Contact = secondaryPage(() => import('./pages/Contact'))

export default function App() {
  const { pathname, search } = useLocation()
  const { step } = useRide()
  useEffect(() => {
    const page =
      step === 6 && (pathname === '/' || pathname === '/reservation')
        ? 'Journey pass'
        : (services.find((s) => pathname === '/services/' + s.id)?.name ??
          nav.find(([p]) => p === pathname)?.[1] ??
          extraTitles[pathname] ??
          (pathname.startsWith('/guides/')
            ? 'Travel guide'
            : pathname === '/reservation'
              ? 'Reservation'
              : 'Page not found'))
    document.title = page + ' | Highline Luxury Car Service'
  }, [pathname, step])
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
        <Suspense fallback={<div className="section shell" role="status">Loading…</div>}>
          <RouteFocus />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/quote" element={<Quote key="trip" />} />
            <Route path="/quote/multi-city" element={<Quote key="multi" multi />} />
            <Route path="/areas" element={<Areas />} />
            <Route path="/policies" element={<Policies />} />
            <Route path="/guides/:id?" element={<Guides />} />
            <Route path="/account" element={<Account />} />
            <Route path="/services" element={<Services />} />
            <Route path="/services/:id" element={<ServiceDetail />} />
            <Route path="/fleet" element={<Fleet />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
            <Route path="/experience" element={<Navigate to={'/' + search} replace />} />
            <Route path="/reservation" element={<Booking />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </Suspense>
      </main>
      <Footer />
      <AccessDialog />
    </>
  )
}

// Wait for the route to mount before resolving a fragment or moving focus.
function RouteFocus() {
  const { pathname, search, hash, key, state } = useLocation()
  useLayoutEffect(() => {
    if (state?.selection) return
    if (!hash) window.scrollTo(0, 0)
    else if (hash === '#bags') {
      const bags = document.getElementById('bags')
      bags?.focus({ preventScroll: true })
      bags?.scrollIntoView({ block: 'center' })
    } else document.getElementById(hash.slice(1))?.scrollIntoView()
    if (!hash) document.querySelector('main')?.focus({ preventScroll: true })
  }, [pathname, search, hash, key, state])
  return null
}
