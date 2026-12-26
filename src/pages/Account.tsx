import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import {
  ArrowRight,
  ArrowUpRight,
  CalendarDays,
  CarFront,
  CircleDot,
  LogOut,
  MapPin,
  Pencil,
  RotateCcw,
} from 'lucide-react'
import { validPhone, blank, cars, chosen, instant, places, roundTrip, type Ride } from '../domain'
import { base } from '../media/assets'
import { useRide } from '../state/RideStore'
import { withPreferences, type Journey, type Profile } from '../state/membership'
import { Access } from '../features/account/Access'
import { scheduleLabel } from '../features/booking/ScheduleField'
import JourneyPass from '../features/booking/JourneyPass'
import '../features/account/account.css'

function Preferences({ profile: p, done }: { profile: Profile; done: () => void }) {
  const { updateProfile } = useRide()
  const [error, warn] = useState('')
  function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const value = (key: string) => String(data.get(key) ?? '').trim()
    const name = value('name'),
      phone = value('phone'),
      home = value('home'),
      destination = value('destination')
    if (name.length < 2) return warn('Enter your full name.')
    if (phone && !validPhone(phone)) return warn('Enter a phone number with 7–15 digits.')
    if (home && home === destination) return warn('Choose two different locations.')
    updateProfile({ ...p, name, phone, home, destination, car: value('car') })
    done()
  }
  return (
    <form autoComplete="off" onSubmit={save}>
      <h2>Edit preferences</h2>
      <label>
        Full name
        <input name="name" defaultValue={p.name} maxLength={120} required />
      </label>
      <label>
        Phone (optional)
        <input name="phone" type="tel" defaultValue={p.phone} maxLength={30} />
      </label>
      {(['home', 'destination'] as const).map((key) => (
        <label key={key}>
          {key === 'home' ? 'Favorite pickup' : 'Favorite destination'}
          <select name={key} defaultValue={p[key]}>
            <option value="">Choose each time</option>
            {places.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      ))}
      <label>
        Preferred vehicle
        <select name="car" defaultValue={p.car}>
          <option value="">Choose each time</option>
          {cars.map((v) => (
            <option key={v.id} value={v.id}>
              {v.name}
            </option>
          ))}
        </select>
      </label>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      <div className="accountActions">
        <button className="btn dark">Save changes</button>
        <button type="button" className="accountText" onClick={done}>
          Cancel
        </button>
      </div>
    </form>
  )
}

function ProfileCard({ profile: p }: { profile: Profile }) {
  const { signOut, startRide } = useRide()
  const [editing, edit] = useState(false)
  const [confirm, ask] = useState(false)
  return (
    <aside className="memberCard panel">
      {editing ? (
        <Preferences profile={p} done={() => edit(false)} />
      ) : (
        <>
          <h2>Your preferences</h2>
          <div className="memberContact">
            <strong>{p.name}</strong>
            <span>{p.email}</span>
            {p.phone && <span>{p.phone}</span>}
          </div>
          <dl>
            <div>
              <dt>
                <CircleDot />
                Favorite pickup
              </dt>
              <dd>{p.home || 'Choose each time'}</dd>
            </div>
            <div>
              <dt>
                <MapPin />
                Favorite destination
              </dt>
              <dd>{p.destination || 'Choose each time'}</dd>
            </div>
            <div>
              <dt>
                <CarFront />
                Preferred vehicle
              </dt>
              <dd>{cars.find((c) => c.id === p.car)?.name || 'Choose each time'}</dd>
            </div>
          </dl>
          <button className="accountText" onClick={() => edit(true)}>
            <Pencil size={15} /> Edit preferences
          </button>
          <button
            className="btn dark"
            onClick={() => startRide(withPreferences(blank(), p), '/#ride')}
          >
            Use my preferences <ArrowRight />
          </button>
          <small>Starts a new ride. Your account stays in this tab until refresh.</small>
          {confirm ? (
            <div className="deleteConfirm">
              <p>Delete this profile, its saved rides and the current trip?</p>
              <div className="accountActions">
                <button className="accountText" onClick={() => signOut(true)}>
                  Yes, delete account
                </button>
                <button className="accountText" onClick={() => ask(false)}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <button className="accountText deleteLink" onClick={() => ask(true)}>
              Delete account
            </button>
          )}
        </>
      )}
    </aside>
  )
}

function TripCard({ trip }: { trip: Journey }) {
  const { rebook } = useRide()
  const { r, quote, reference } = trip
  const vehicle = quote?.car ?? chosen(r)!
  return (
    <article className="memberTrip panel">
      <div className="tripTop">
        <span>
          <CalendarDays size={17} />
          {scheduleLabel(r.date, r.time)}
        </span>
        <span>{reference}</span>
      </div>
      <div className="tripRoute">
        <div>
          <h3>
            {r.from} → {r.to}
          </h3>
          {quote?.via && <span>Via {quote.via}</span>}
          {roundTrip(r) && <span>Return · {scheduleLabel(r.backDate, r.backTime)}</span>}
          <span>
            {quote?.vehicleLabel ?? vehicle.name} · {quote?.multi ? 'Multi-city' : r.mode}
          </span>
        </div>
        <img src={base + '/drive/' + vehicle.id + '-front.webp'} alt="" />
      </div>
      <div className="accountActions">
        <Link className="accountText" to={'/account?pass=' + reference}>
          View journey pass <ArrowUpRight size={16} />
        </Link>
        <button className="accountText" onClick={() => rebook(trip)}>
          <RotateCcw size={15} /> Book again
        </button>
      </div>
    </article>
  )
}
function pickup(r: Ride) {
  return instant(r.date, r.time)
}
function Dashboard({ profile: p }: { profile: Profile }) {
  const { r, step, signOut, quoteDraft, rebook, startRide } = useRide()
  const { search } = useLocation()
  const nav = useNavigate()
  const [past, setPast] = useState(false)
  const pass = p.journeys.find((j) => j.reference === new URLSearchParams(search).get('pass'))
  if (pass)
    return <JourneyPass saved={pass} embedded={false} titleRef={null} reset={() => rebook(pass)} />
  const now = Date.now()
  const upcoming = (r: Ride) => (roundTrip(r) ? instant(r.backDate, r.backTime) : pickup(r)) >= now
  const trips = p.journeys
    .filter((t) => upcoming(t.r) !== past)
    .sort((a, b) => (pickup(a.r) - pickup(b.r)) * (past ? -1 : 1))
  const defaults = withPreferences(blank(), p)
  const changed = (Object.keys(defaults) as (keyof Ride)[]).some((key) =>
    key === 'stopNames' ? r.stopNames.length > 0 : r[key] !== defaults[key],
  )
  const resume = step !== 6 && (step > 0 || changed)
  function book() {
    if (quoteDraft)
      nav(quoteDraft.multi ? '/quote/multi-city' : '/quote', { state: { resumeQuote: true } })
    else if (resume) nav('/reservation')
    else startRide(withPreferences(blank(), p), '/#ride')
  }
  return (
    <section className="accountLayout shell memberHome">
      <div
        className="memberHero"
        style={{
          backgroundImage:
            'linear-gradient(90deg,#000d30 2%,#000d30d9 37%,#000d3010 92%),url(' +
            base +
            '/arrival.webp)',
        }}
      >
        <div className="eyebrow">My Highline</div>
        <h1>
          Welcome, <em>{p.name.split(' ')[0]}.</em>
        </h1>
        <button className="btn gold" onClick={book}>
          {quoteDraft ? 'Resume quote' : resume ? 'Resume reservation' : 'Plan a ride'}{' '}
          <ArrowRight />
        </button>
        <button className="signOut" onClick={() => signOut()}>
          <LogOut size={16} /> Sign out
        </button>
      </div>
      <div className="memberGrid">
        <div>
          <h2>Your journeys</h2>
          <div className="accountSwitch">
            <button aria-pressed={!past} onClick={() => setPast(false)}>
              Upcoming
            </button>
            <button aria-pressed={past} onClick={() => setPast(true)}>
              Previous
            </button>
          </div>
          {trips.length ? (
            trips.map((trip) => <TripCard key={trip.reference} trip={trip} />)
          ) : (
            <div className="panel emptyTrips">
              <CalendarDays size={32} />
              <h3>{past ? 'No previous journeys.' : 'Where to next?'}</h3>
              <p>
                {past
                  ? 'Past rides will appear here for easy rebooking.'
                  : 'Your upcoming rides will appear here once you create a journey pass.'}
              </p>
              {!past && (
                <button className="accountText" onClick={book}>
                  {quoteDraft
                    ? 'Continue your quote'
                    : resume
                      ? 'Continue planning'
                      : 'Reserve your next ride'}{' '}
                  <ArrowRight size={16} />
                </button>
              )}
            </div>
          )}
        </div>
        <ProfileCard profile={p} />
      </div>
    </section>
  )
}
export function Account() {
  const { profile } = useRide()
  if (profile) return <Dashboard profile={profile} />
  return (
    <section className="accountLayout shell accountEntry">
      <div
        className="accountArt"
        style={{
          backgroundImage:
            'linear-gradient(0deg,#000d30 1%,#000d3080 34%,transparent 70%),url(' +
            base +
            '/lounge.webp)',
        }}
      >
        <img src={import.meta.env.BASE_URL + 'emblem.png'} alt="" />
        <p>
          Your next ride,
          <br />
          <em>already familiar.</em>
        </p>
        <span>Save your favorite routes, revisit a journey pass or book the same ride again.</span>
      </div>
      <div className="panel">
        <Access />
      </div>
    </section>
  )
}
