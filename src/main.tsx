import { useEffect, useLayoutEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  Link,
  NavLink,
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router-dom'
import {
  Moon,
  Sun,
  UserRound,
  ArrowRight,
  ArrowUpRight,
  Menu,
  X,
  UsersRound,
  Luggage,
  Check,
} from 'lucide-react'
import { services, cars, usd, validEmail } from './domain'
import './styles.css'

import { base, serviceURL } from './journey/media'
import { Shot } from './journey/Shot'
import { RideProvider, useRide } from './RideStore'
import Journey from './journey/Journey'
import FleetDrive from './journey/FleetDrive'
import FleetGallery from './journey/FleetGallery'
import ClassComparison from './journey/ClassComparison'
import Booking from './Booking'
import './welcome/booking.css'
import './welcome/welcome.css'
import { Popular, Experience, FAQ, Reviews, Areas } from './Journeys'
import { Help, PhoneLink, Account, Guides, Policies } from './Concierge'
import Quote from './Quote'
import './travel.css'
import './night.css'
const extraTitles: Record<string, string> = {
  '/quote': 'Custom quote',
  '/quote/multi-city': 'Multi-city quote',
  '/guides': 'Seattle travel guides',
  '/account': 'My Highline',
  '/areas': 'Service areas & fares',
  '/policies': 'Booking policies',
}
const nav = [
  ['/', 'Home'],
  ['/services', 'Services'],
  ['/areas', 'Routes'],
  ['/fleet', 'Fleet'],
  ['/about', 'About'],
  ['/contact', 'Contact'],
]
function Header() {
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
          <img src="/highline.png" alt="Highline Luxury Car Service" />
          <img src="/emblem.png" alt="" />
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
function Footer() {
  const { pathname } = useLocation()
  return (
    <footer>
      <div className="shell">
        <div className="footerLinks">
          <div>
            <Link to="/">
              <img width="164" src="/stacked.png" alt="Highline Luxury Car Service" />
              <img
                width="84"
                className="nightMark"
                src="/emblem.png"
                alt="Highline Luxury Car Service"
              />
            </Link>
            <PhoneLink />
          </div>
          <div>
            <strong>Travel</strong>
            <Link to="/services">Services</Link>
            <Link to="/areas">Service areas &amp; fares</Link>
            <Link to="/fleet">Fleet</Link>
            <Link to="/guides">Seattle travel guides</Link>
          </div>
          <div>
            <strong>Highline</strong>
            <Link to="/about">About us</Link>
            <Link to="/#reviews">Rider reviews</Link>
            <Link to="/#faq">FAQs</Link>
            <Link to="/policies">Booking policies</Link>
          </div>
          <div>
            <strong>Plan a trip</strong>
            <Link to={pathname === '/' ? '/#ride' : '/reservation'}>
              Reserve a Ride <ArrowUpRight size={15} />
            </Link>
            <Link to="/quote">Custom quote</Link>
            <Link to="/quote/multi-city">Multi-city travel</Link>
            <Link to="/account">My Highline</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>
        <div className="fine">
          Demo only. Vehicles and fares are examples. No rides are booked.
          <br />
          <a href="https://vinish.dev/free-3d-models/vans#passenger-van">
            Passenger Van by vinish.dev
          </a>{' '}
          · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> · Modified black paint,
          windows, trim, seating, lamps, sliding door, cargo, lighting and camera. Sedan by{' '}
          <a href="https://www.blendkit.com/asset-gallery-detail/b501e06a-f9fa-47b3-a164-de6300c64ac9/">
            Adam Wiese
          </a>{' '}
          · SUV by{' '}
          <a href="https://www.blendkit.com/asset-gallery-detail/2dc0cd16-b966-4550-bbc5-d0a20e468941/">
            AmJViZ
          </a>
          . <a href="/notices.txt">Licenses</a>
        </div>
      </div>
    </footer>
  )
}
function Services({ home = false }) {
  const [active, set] = useState(0)
  const s = services[active],
    Title = home ? 'h2' : 'h1'
  return (
    <section className="section shell services" id="services">
      <div>
        <div className="eyebrow">Highline Seattle</div>
        <Title>Chauffeur services.</Title>
        <div className="options">
          {services.map((v, i) => (
            <button
              key={v.id}
              aria-pressed={active === i}
              onClick={() => {
                set(i)
                if (matchMedia('(max-width:680px)').matches)
                  document.querySelector('.setting')?.scrollIntoView({ block: 'nearest' })
              }}
            >
              <small>0{i + 1}</small>
              {v.name}
              <ArrowUpRight />
            </button>
          ))}
        </div>
      </div>
      <div className="setting">
        <Shot service={s.id} className="show" src={serviceURL(base, s.id)} alt={s.name} />
        <div key={s.id} aria-live="polite">
          <p>{s.copy}</p>
          <Link className="textLink" to={'/services/' + s.id}>
            Explore {s.name.toLowerCase()} <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  )
}
function ServiceDetail() {
  const { id } = useParams(),
    s = services.find((s) => s.id === id)
  if (!s) return <Missing />
  return (
    <section className="section shell split">
      <div>
        <Link className="eyebrow" to="/services">
          All services
        </Link>
        <h1>{s.name}.</h1>
        <p className="lead">{s.copy}</p>
        <p>{s.detail}</p>
        <div className="actions">
          <Link to={'/reservation?service=' + s.id} className="btn dark">
            Reserve a Ride <ArrowRight />
          </Link>
          <Link className="textLink" to={'/fleet?service=' + s.id}>
            Compare vehicles <ArrowRight />
          </Link>
        </div>
      </div>
      <img src={serviceURL(base, s.id)} alt={s.name} />
    </section>
  )
}
function Fleet({ home = false }) {
  const [params] = useSearchParams(),
    s = services.find((s) => s.id === params.get('service'))
  const { car: c, selectCar, busy } = useRide()
  const reserve = (car: string) => '/reservation?car=' + car + (s ? '&service=' + s.id : '')
  const id = c.id,
    Title = home ? 'h2' : 'h1'
  return (
    <section id="fleet" className="fleet">
      <div className="section shell">
        <div className="eyebrow">{s ? s.name : 'Our fleet'}</div>
        <Title>Choose your vehicle.</Title>
        <div className="tabs">
          {cars.map((v) => (
            <button key={v.id} aria-pressed={v === c} disabled={busy} onClick={() => selectCar(v.id)}>
              {v.name}
            </button>
          ))}
        </div>
        <div className="fleetBody">
          {home ? (
            <div className="carPhoto">
              <FleetDrive car={c} />
            </div>
          ) : (
            <FleetGallery />
          )}
          <div aria-live="polite">
            <h3>{c.name}</h3>
            <p>{c.copy}</p>
            <div className="capacity">
              <UsersRound />
              {c.people} passengers <Luggage />
              {c.bags} bags
            </div>
            <p>
              From <b>{usd(c.base)}</b> · {usd(c.hour)} per hour
              <br />
              <small>
                Sample fares per vehicle. Transfers include 15 miles each way, then {usd(c.mile)} per
                extra mile.
              </small>
            </p>
            <Link className="btn dark" to={reserve(id)}>
              Select {c.name} <ArrowRight />
            </Link>
          </div>
        </div>
        <ClassComparison reserve={reserve} />
      </div>
    </section>
  )
}
function About() {
  return (
    <section className="section shell split">
      <div>
        <div className="eyebrow">About Highline</div>
        <h1>A more personal way to travel.</h1>
        <p className="lead">
          A quiet ride before an important meeting. A comfortable journey home after a long flight. Space
          for the whole family on the way to the waterfront.
        </p>
        <p>
          Highline brings a private chauffeur experience to Seattle, with vehicle options and journey
          details tailored to the way you travel.
        </p>
        <Link to="/#journey" className="textLink">
          Explore the journey <ArrowRight />
        </Link>
      </div>
      <img src={base + '/lounge.webp'} alt="An illustrative rear cabin in champagne leather" />
    </section>
  )
}
function Contact() {
  const [result, set] = useState('')
  return (
    <section className="section shell split">
      <div>
        <div className="eyebrow">Contact Highline</div>
        <h1>How can we help?</h1>
        <p className="lead">Planning a special occasion or a trip with several stops?</p>
        <p>
          Tell us where you’re headed and what you’d like help with. This demo checks your inquiry
          without sending or saving it.
        </p>
        <PhoneLink />
        <div className="actions">
          <Link to="/quote" className="textLink">
            Custom quote <ArrowRight />
          </Link>
          <Link to="/#faq" className="minor">
            Booking FAQs
          </Link>
        </div>
      </div>
      <form
        className="panel"
        autoComplete="off"
        noValidate
        onChange={() => set('')}
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const value = (name: string) => String(form.get(name)).trim()
          set(
            value('name').length < 2
              ? 'Enter your name.'
              : !validEmail(value('email'))
                ? 'Enter a valid email address.'
                : value('message').length < 5
                  ? 'Enter a message of at least five characters.'
                  : 'Your inquiry looks complete. No message was sent in this demo.',
          )
        }}
      >
        <label>
          Name
          <input name="name" required maxLength={90} />
        </label>
        <label>
          Email
          <input type="email" name="email" required maxLength={150} />
        </label>
        <label>
          Message
          <textarea name="message" required rows={5} maxLength={1200} />
        </label>
        <button className="btn dark">
          Review inquiry <Check />
        </button>
        <p role="status">{result}</p>
      </form>
    </section>
  )
}
function Missing() {
  return (
    <div className="section shell">
      <div className="eyebrow">404</div>
      <h1>Page not found.</h1>
      <Link to="/" className="btn dark">
        Return home <ArrowRight />
      </Link>
    </div>
  )
}
function Site() {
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
          <Route
            path="/"
            element={
              <>
                <Journey />
                <div id="ride" tabIndex={-1}>
                  <Booking embedded />
                </div>
                <Services home />
                <Popular />
                <Fleet home />
                <Experience />
                <Reviews />
                <FAQ />
                <Help />
              </>
            }
          />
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
          <Route path="*" element={<Missing />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <RideProvider>
      <Site />
    </RideProvider>
  </BrowserRouter>,
)
