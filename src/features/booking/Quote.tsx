import { useState, useRef, useEffect } from 'react'
import { AccountPrompt } from '../account/Access'
import { withPreferences, passenger } from '../../state/membership'
import { Link, useLocation } from 'react-router-dom'
import { ArrowRight, Copy, Check, Plus } from 'lucide-react'
import {
  blank,
  cars,
  quoteError,
  makeOffer,
  type QuoteOffer,
  types,
  modeFields,
  luggageDetails,
  roundTrip,
  quantity,
  sample,
  type Ride,
  type Mode,
} from '../../domain'
import { useRide } from '../../state/RideStore'
import { ScheduleField, scheduleLabel } from './ScheduleField'
import { RouteArt, Receipt } from './Summary'
import { base } from '../../media/assets'
import { Baggage, StopFields, FlightInfo } from './TripTools'

function quoteLines(r: Ride, multi: boolean) {
  return [
    ['Service', multi ? 'Multi-city' : r.mode + (r.withReturn ? ' · Round trip' : '')],
    ['Pickup', r.from],
    ['Pickup time', scheduleLabel(r.date, r.time)],
    ...r.stopNames.map((v, i) => ['Stop ' + (i + 1), v.trim() || 'Address to follow']),
    ['Destination', r.to],
    ['Return pickup', roundTrip(r) ? scheduleLabel(r.backDate, r.backTime) : ''],
    ['Flight', r.flight],
    ['Ship', r.ship],
    ['Duration', r.hours ? quantity(r.hours, 'hour') : ''],
    ['Party', quantity(r.people, 'passenger') + ' · ' + quantity(r.bags, 'bag')],
    ['Luggage', luggageDetails(r)],
    ['Vehicle preference', cars.find((c) => c.id === r.car)?.name || 'Help me choose'],
    [
      'Extras',
      [
        r.meet ? 'Meet & greet' : '',
        +r.seats ? quantity(r.seats, 'child seat') : '',
        +r.tip ? r.tip + '% gratuity' : '',
      ]
        .filter(Boolean)
        .join(' · '),
    ],
    ['Passenger', r.name],
    ['Email', r.email],
    ['Phone', r.phone],
    ['Notes', r.notes],
  ].filter(([, value]) => value)
}

export default function Quote({ multi = false }: { multi?: boolean }) {
  const { r: ride, step, profile, quote, acceptQuote, quoteDraft, saveQuoteDraft } = useRide()
  const { state } = useLocation()
  const resume = state?.resumeQuote && quoteDraft?.multi === multi ? quoteDraft : null
  const existing = step === 5 && quote?.multi === multi ? quote : undefined
  const expired = existing && quoteError(existing.ride, multi)
  const [r, set] = useState<Ride>(() => {
    if (resume) return resume.ride
    if (existing) return existing.ride
    const current = step === 6 ? blank() : ride
    const stops = Math.max(multi ? 1 : 0, Math.min(10, Math.floor(+current.stops) || 0))
    return {
      ...(profile ? withPreferences(current, profile) : current),
      ...(multi ? { ...modeFields('One-way'), service: '' } : {}),
      car: current.car || profile?.car || '',
      stops: String(stops),
      stopNames: Array.from({ length: stops }, (_, i) => current.stopNames[i] || ''),
    }
  })
  const [stage, show] = useState<'form' | 'review' | QuoteOffer>(
    resume?.stage ?? (existing && !expired ? existing : 'form'),
  )
  const [previous, setPrevious] = useState(profile)
  if (previous !== profile) {
    setPrevious(profile)
    if (!previous && profile && stage === 'form') set(withPreferences(r, profile))
  }
  useEffect(() => {
    saveQuoteDraft({ ride: r, multi, stage })
  }, [r, multi, stage, saveQuoteDraft])
  const offer = typeof stage === 'object' ? stage : null
  const review = stage === 'review'
  const [error, warn] = useState(expired || '')
  const [copied, copy] = useState('')
  const title = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (stage !== 'form') {
      title.current?.focus()
      window.scrollTo(0, 0)
    }
  }, [stage])
  function change(patch: Partial<Ride>) {
    set({ ...r, ...patch })
    warn('')
    copy('')
  }
  function edit() {
    show('form')
    copy('')
    title.current?.focus({ preventScroll: true })
    window.scrollTo(0, 0)
  }
  function submit() {
    const question = quoteError(r, multi)
    if (question) {
      warn(question)
      if (stage !== 'form') edit()
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>('.quoteLayout .error')?.focus(),
      )
      return
    }
    if (offer) acceptQuote(offer)
    else if (review) show(makeOffer(r, multi))
    else show('review')
  }
  const lines = review ? quoteLines(r, multi) : []
  const text = [
    'Highline · Quote request',
    ...lines.map(([label, value]) => label + ' — ' + value),
  ].join('\n')
  async function share() {
    try {
      await navigator.clipboard.writeText(text)
      copy('Copied to clipboard.')
    } catch {
      copy('Select and copy the text below.')
    }
  }
  function field(
    k:
      | 'from'
      | 'to'
      | 'name'
      | 'phone'
      | 'email'
      | 'flight'
      | 'ship'
      | 'notes'
      | 'people'
      | 'bags'
      | 'hours'
      | 'seats'
      | 'tip',
    label: string,
    max?: number,
  ) {
    return (
      <label>
        {label}
        <input
          type={max ? 'number' : k === 'email' ? 'email' : k === 'phone' ? 'tel' : 'text'}
          min={max ? (k === 'people' || k === 'hours' ? 1 : 0) : undefined}
          max={max}
          maxLength={k === 'notes' ? 400 : 120}
          value={r[k]}
          onChange={(e) => {
            const v = e.target.value
            change({ [k]: v, ...(k === 'bags' && +v < +r.carry ? { carry: '0' } : {}) })
          }}
        />
      </label>
    )
  }
  function schedule(k: 'date' | 'time' | 'backDate' | 'backTime', label: string) {
    return (
      <ScheduleField
        field={k}
        label={label}
        r={r}
        error={undefined}
        save={(v) => change({ [k]: v })}
      />
    )
  }
  return (
    <section className="shell section quoteLayout">
      <div className="quoteIntro">
        <div className="eyebrow">Private travel</div>
        <h1 tabIndex={-1} ref={title}>
          {offer
            ? 'Your private fare.'
            : review
              ? 'Your quote request.'
              : multi
                ? 'A multi-city journey.'
                : 'A custom quote.'}
        </h1>
        <p>
          {offer
            ? 'Review your vehicle and fare, then accept your quote to continue to payment.'
            : review
              ? 'Check your pickup, passenger count and extras. Get your fare or copy the request for your records.'
              : 'Traveling with a larger group, extra luggage or several stops? Tell us what you need for the journey.'}
        </p>
        <div className="quoteRoute">
          <div className="row">
            <span className="eyebrow">{multi ? 'Multi-city' : r.mode}</span>
            <span>{quantity(r.stops, 'stop')}</span>
          </div>
          <RouteArt r={r} step={offer ? 6 : review ? 4 : 0} />
        </div>
        <Link to="/#ride" className="textLink">
          Back to my ride <ArrowRight />
        </Link>
      </div>
      {offer ? (
        <div className="panel quoteSheet offerSheet" key="offer">
          <div className="offerVehicle">
            <img src={base + '/drive/' + offer.car.id + '-front.webp'} alt="" />
            <div>
              <div className="eyebrow">Your quote</div>
              <h2>{offer.vehicleLabel}</h2>
              <span>
                {quantity(r.people, 'passenger')} · {quantity(r.bags, 'bag')}
              </span>
            </div>
          </div>
          <div className="offerBody">
            <div className="offerTrip">
              <strong>{[r.from, offer.via, r.to].filter(Boolean).join(' → ')}</strong>
              <span>
                {scheduleLabel(r.date, r.time)}
                {roundTrip(r) && ' · Return ' + scheduleLabel(r.backDate, r.backTime)}
              </span>
            </div>
            <Receipt r={r} quote={offer} />
            <div className="offerNotes">
              {offer.flat && <p>A flat rate applies to each vehicle, each way.</p>}
              {(offer.vehicles > 1 || (r.car && r.car !== offer.car.id)) && (
                <p>We selected {offer.vehicleLabel} for your group and luggage.</p>
              )}
              {r.oversized && (
                <p>
                  {r.oversized} × {r.oversizeCount} · Allow two bag spaces per item. Please confirm
                  the dimensions before travel.
                </p>
              )}
            </div>
            <button type="button" className="btn dark offerNext" onClick={submit}>
              Accept quote &amp; continue to payment <ArrowRight />
            </button>
            <div className="actions">
              <button className="minor" onClick={() => show('review')}>
                Review request
              </button>
              <button className="minor" onClick={edit}>
                Edit details
              </button>
            </div>
          </div>
        </div>
      ) : review ? (
        <div className="panel quoteSheet" key="review">
          <h2>Trip details</h2>
          <dl>
            {lines.map(([k, v]) => (
              <div key={k}>
                <dt>{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
          </dl>
          <button type="button" className="btn dark offerNext" onClick={submit}>
            View my quote <ArrowRight />
          </button>
          <div className="actions">
            <button className="minor copyRequest" onClick={share}>
              <Copy />
              Copy request
            </button>
            <button className="minor" onClick={edit}>
              Edit details
            </button>
          </div>
          <p role="status">{copied}</p>
          {copied.startsWith('Select') && (
            <textarea
              ref={(node) => {
                node?.focus()
                node?.select()
              }}
              aria-label="Request text"
              rows={8}
              readOnly
              value={text}
            />
          )}
        </div>
      ) : (
        <form
          autoComplete="off"
          className="panel"
          noValidate
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <div className="row">
            <h2>Trip details</h2>
            <button
              type="button"
              className="minor"
              onClick={() =>
                change({
                  ...sample(multi ? { ...r, service: '' } : r),
                  ...(profile && passenger(profile)),
                  ...(multi ? { stops: '1', stopNames: ['Bellevue'] } : {}),
                })
              }
            >
              Try an example trip
            </button>
          </div>
          {!multi && (
            <label>
              Journey type
              <select
                value={r.mode}
                onChange={(e) => change({ ...modeFields(e.target.value as Mode), service: '' })}
              >
                {types.map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </label>
          )}
          {field('from', 'Pickup')}
          <StopFields r={r} change={change} multi={multi} />
          {+r.stops < 10 && (
            <button
              className="minor addStop"
              type="button"
              onClick={() =>
                change({ stops: String(+r.stops + 1), stopNames: [...r.stopNames, ''] })
              }
            >
              <Plus size={15} /> {multi ? 'Add city' : 'Add stop'}
            </button>
          )}
          {field('to', 'Destination')}
          <div className="fields">
            {schedule('date', 'Pickup date · PT')}
            {schedule('time', 'Pickup time · PT')}
          </div>
          {r.mode === 'Airport' && (
            <>
              {field('flight', 'Flight number (optional)')}
              <FlightInfo flight={r.flight} />
            </>
          )}
          {r.mode === 'Cruise' && field('ship', 'Ship name (optional)')}
          {r.mode === 'Hourly' && field('hours', 'Hours', 24)}
          {(r.mode === 'Airport' || r.mode === 'Cruise') && (
            <label className="meet">
              <input
                type="checkbox"
                checked={r.withReturn}
                onChange={(e) =>
                  change({ withReturn: e.target.checked, backDate: '', backTime: '' })
                }
              />
              Include a return ride
            </label>
          )}
          {roundTrip(r) && (
            <div className="fields">
              {schedule('backDate', 'Return date · PT')}
              {schedule('backTime', 'Return time · PT')}
            </div>
          )}
          <div className="fields">
            {field('people', 'Passengers', 99)}
            {field('bags', 'Bags', 99)}
          </div>
          <Baggage r={r} change={change} quote />
          <label>
            Vehicle preference
            <select value={r.car} onChange={(e) => change({ car: e.target.value })}>
              <option value="">Help me choose</option>
              {cars.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <div className="fields">
            {field('seats', 'Child seats', 99)}
            {field('tip', 'Optional gratuity (%)', 100)}
          </div>
          <label className="meet">
            <input
              type="checkbox"
              checked={r.meet}
              onChange={(e) => change({ meet: e.target.checked })}
            />
            Meet &amp; greet
          </label>
          <h2>Passenger</h2>
          <AccountPrompt contact r={r} change={change} />
          {field('name', 'Full name')}
          <div className="fields">
            {field('email', 'Email')}
            {field('phone', 'Phone')}
          </div>
          {field('notes', 'Notes (optional)')}
          {error && (
            <p role="alert" tabIndex={-1} className="error">
              {error}
            </p>
          )}
          <button className="btn dark">
            <Check />
            Review request
          </button>
        </form>
      )}
    </section>
  )
}
