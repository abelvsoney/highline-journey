import { useEffect, useLayoutEffect } from 'react'
import { Routes, Route, Navigate, useLocation } from 'react-router-dom'
import { services } from './domain'
import { useRide } from './state/RideStore'
import { extraTitles, nav } from './layout/navigation'
import Header from './layout/Header'
import Footer from './layout/Footer'
import Home from './pages/Home'
import Booking from './features/booking/Booking'
import Quote from './features/booking/Quote'
import Fleet from './features/fleet/Fleet'
import { Areas } from './features/routes/RouteFares'
import { Services, ServiceDetail } from './pages/Services'
import { AccessDialog } from './features/account/Access'
import { Account } from './pages/Account'
import { Guides } from './pages/Guides'
import { Policies } from './pages/Policies'
import About from './pages/About'
import Contact from './pages/Contact'
import NotFound from './pages/NotFound'

export default function App() {
  const { pathname, search, hash, key, state } = useLocation()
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
  return (
    <>
      <a className="skip" href="#main">
        Skip to content
      </a>
      <Header />
      <main id="main" tabIndex={-1}>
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
      </main>
      <Footer />
      <AccessDialog />
    </>
  )
}
