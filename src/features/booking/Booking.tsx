import { AccountPrompt } from '../account/Access'
import { passenger } from '../../state/membership'
import Location from './Location'
import { Baggage, StopFields, FlightInfo } from './TripTools'
import { flushSync } from 'react-dom'
import { firstName, welcome, leaveCabin, still, type Playback } from '../../media/welcome.mjs'
import { useEffect, useRef, useState } from 'react'
import { useRide } from '../../state/RideStore'
import { base, media, fleetURL } from '../../media/assets'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { ArrowRight, ArrowUpDown, Check, Nfc } from 'lucide-react'
import {
  quantity,
  luggageDetails,
  roundTrip,
  mileage,
  instant,
  types,
  sample,
  samplePassenger,
  services,
  cars,
  modeFields,
  fare,
  meetGreetCents,
  quoteError,
  demoReference,
  errors,
  chosen,
  fits,
  usd,
  type Ride,
} from '../../domain'
import { ScheduleField, scheduleLabel } from './ScheduleField'
import { QuantityField, Stepper } from '../../media/Extras'
import JourneyPass from './JourneyPass'
import Summary from './Summary'
import './booking.css'
import './schedule.css'
const steps = ['Journey', 'Vehicle', 'Extras', 'Passenger', 'Review', 'Payment', 'Pass']
const headings = [
  'Plan your journey.',
  'Choose your vehicle.',
  'Make it yours.',
  'Passenger details.',
  'Review your ride.',
  'Payment.',
]
function Review({ r, edit }: { r: Ride; edit: (i: number) => void }) {
  const sections = [
    [
      r.mode + (r.withReturn ? ' · Round trip' : ''),
      r.from + ' → ' + r.to,
      scheduleLabel(r.date, r.time),
      r.backDate && 'Return ' + scheduleLabel(r.backDate, r.backTime),
      r.hours && r.hours + ' hours',
      r.flight && 'Flight ' + r.flight,
      r.ship && 'Ship ' + r.ship,
      quantity(r.people, 'passenger') + ' · ' + quantity(r.bags, 'bag'),
      luggageDetails(r),
    ],
    [chosen(r)?.name],
    [
      r.meet ? 'Meet & greet' : 'No meet & greet',
      quantity(r.seats, 'child seat') + ' · ' + quantity(r.stops, 'stop'),
      ...r.stopNames.map((v, i) => v.trim() && 'Stop ' + (i + 1) + ' · ' + v),
      r.tip + '% gratuity',
    ],
    [r.name, r.email, r.phone, r.notes],
  ]
  return sections.map((rows, i) => (
    <div className="review" key={i}>
      <div className="row">
        <b>{steps[i]}</b>
        <button
          type="button"
          className="minor"
          aria-label={'Edit ' + steps[i]}
          onClick={() => edit(i)}
        >
          Edit
        </button>
      </div>
      {rows.map((v, j) => v && <div key={j}>{v}</div>)}
    </div>
  ))
}
export default function Booking({ embedded = false }: { embedded?: boolean }) {
  const Heading = embedded ? 'h2' : 'h1'
  const {
    r,
    set,
    step,
    go,
    lastConfirmed,
    reference,
    identify,
    busy,
    wait,
    failed,
    fail,
    previewCar,
    syncSelection,
    profile,
    remember,
    freshRide,
    quote,
  } = useRide()
  const navigate = useNavigate()
  const onHome = () => navigate('/')
  const playback = useRef<Playback | null>(null)
  const [bagDetailsActive, setBagDetailsActive] = useState(false)
  const lastStep = useRef(step)
  const [, setParams] = useSearchParams()
  const [issues, show] = useState<ReturnType<typeof errors>>({})
  const locked = useRef(false),
    timer = useRef(0),
    title = useRef<HTMLHeadingElement>(null)
  const c = quote?.car ?? chosen(r),
    f = quote?.price ?? fare(r),
    service = services.find((s) => s.id === r.service)
  // Only the selected vehicle's entrance poster is needed before confirmation.
  useEffect(() => {
    if (step !== 5 || !c || still() || document.hidden) return
    const poster = new Image()
    poster.fetchPriority = 'low'
    poster.src = media + '/' + c.id + '-start.webp'
  }, [step, c])
  useEffect(
    () => () => {
      playback.current?.destroy()
      clearTimeout(timer.current)
      wait(false)
    },
    [wait],
  )
  useEffect(() => {
    // A same-page route change can invalidate a pending simulation without unmounting the form.
    if (step !== 5 && locked.current) {
      clearTimeout(timer.current)
      locked.current = false
      wait(false)
    }
  }, [step, wait])
  useEffect(() => {
    if (embedded) {
      if (step === lastStep.current) return
      lastStep.current = step
      if (document.activeElement?.closest('#fleet')) return
      document.getElementById('ride')?.scrollIntoView()
    } else window.scrollTo(0, 0)
    title.current?.focus({ preventScroll: true })
  }, [step, embedded])
  function change(patch: Partial<Ride>) {
    const next = { ...r, ...patch }
    if (patch.bags !== undefined && +next.carry > +next.bags) next.carry = next.bags || '0'
    if (patch.stops !== undefined)
      next.stopNames = next.stopNames.slice(0, Math.max(0, +next.stops || 0))
    if (!chosen(next)) next.car = ''
    else previewCar(chosen(next)!.id)
    set(next)
    if (next.car !== r.car || next.service !== r.service) syncSelection(next)
    show({})
  }
  function jump(next: number) {
    if (locked.current || next > step) return
    if (quote && step === 5 && next === 4) {
      navigate(quote.multi ? '/quote/multi-city' : '/quote')
      return
    }
    go(next)
    show({})
    fail(false)
  }
  function submit() {
    if (locked.current || step > 5) return
    if (quote && quoteError(r, quote.multi)) {
      jump(4)
      return
    }
    for (let i = 0; !quote && i <= Math.min(step, 3); i++) {
      const e = errors(r, i)
      if (Object.keys(e).length) {
        show(e)
        go(i)
        requestAnimationFrame(() => {
          const node = document.querySelector<HTMLElement>('[aria-invalid=true],.error')
          node?.focus()
          node?.scrollIntoView({ block: 'center' })
        })
        return
      }
    }
    if (step === 3 && !reference) identify(demoReference())
    if (step < 5) {
      if (step === 4 && !f) return
      go(step + 1)
      return
    }
    if (!f) return
    locked.current = true
    wait(true)
    fail(false)
    const retry = new URLSearchParams(location.search).has('retry') && !failed
    timer.current = window.setTimeout(
      () => {
        if (retry) {
          locked.current = false
          wait(false)
          fail(true)
          return
        }
        // Commit the complete, printable pass before enhancing this single success event.
        flushSync(() => {
          wait(false)
          remember({ reference, r, quote })
          go(6)
        })
        locked.current = false
        if (!c || !title.current || !reference || lastConfirmed.current === reference) return
        lastConfirmed.current = reference
        const pickupLabel =
          new Intl.DateTimeFormat('en-US', {
            timeZone: 'America/Los_Angeles',
            dateStyle: 'medium',
            timeStyle: 'short',
          }).format(instant(r.date, r.time)) + ' PT'
        playback.current = welcome(
          {
            demoConfirmed: true,
            reference,
            vehicle: c.id,
            firstName: firstName(r.name),
            pickup: r.from,
            destination: quote?.multi
              ? (quote.via.length <= 55 ? quote.via : quantity(r.stops, 'stop')) + ' → ' + r.to
              : r.to,
            pickupLabel,
            hourly: r.mode === 'Hourly',
            roundTrip: roundTrip(r),
          },
          { base: media, onHome, target: title.current },
        )
      },
      matchMedia('(prefers-reduced-motion: reduce)').matches ? 40 : 950,
    )
  }
  function reset() {
    locked.current = false
    const previous = c?.id
    flushSync(() => {
      set(freshRide())
      previewCar(previous ?? 'sedan')
      identify('')
      jump(0)
      // Clearing the class query is an in-place selection change. Keep focus on the new form.
      if (!embedded) setParams({}, { replace: true, state: { selection: true } })
    })
    if (previous)
      playback.current = leaveCabin(previous, { base: media, onHome, target: () => title.current })
  }
  function field(
    key: Exclude<keyof Ride, 'meet' | 'withReturn' | 'stopNames'>,
    label: string,
    type = 'text',
    min?: number,
    max?: number,
  ) {
    if (key === 'date' || key === 'time' || key === 'backDate' || key === 'backTime') {
      return (
        <ScheduleField
          field={key}
          label={label}
          r={r}
          error={issues[key]}
          save={(v) => change({ [key]: v })}
        />
      )
    }
    if (type === 'number' && min !== undefined && max !== undefined) {
      return (
        <div className="numericField">
          <label htmlFor={key}>{label}</label>
          <Stepper
            id={key}
            unit={
              key === 'people'
                ? 'passenger'
                : key === 'hours'
                  ? 'hour'
                  : key === 'tip'
                    ? 'percentage point'
                    : 'stop'
            }
            min={min}
            max={max}
            value={r[key]}
            error={issues[key]}
            onChange={(v) => change({ [key]: v })}
          />
          {issues[key] && <span className="error">{issues[key]}</span>}
        </div>
      )
    }
    return (
      <label>
        {label}
        <input
          type={type}
          id={key}
          value={r[key]}
          aria-invalid={!!issues[key]}
          maxLength={key === 'notes' ? 400 : 120}
          required={!['flight', 'ship', 'notes'].includes(key)}
          onChange={(e) => change({ [key]: e.target.value })}
        />
        {issues[key] && <span className="error">{issues[key]}</span>}
      </label>
    )
  }
  const fill = (label: string, patch: Partial<Ride>) => (
    <button type="button" className="minor" onClick={() => change(patch)}>
      {label}
    </button>
  )
  const subtitle = quote ? 'Accepted quote' : (service?.name ?? 'Reservation')
  const progress = quote ? ['Quote', 'Payment', 'Pass'] : steps
  const current = quote ? 1 : step
  if (step === 6) return <JourneyPass titleRef={title} embedded={embedded} reset={reset} />
  return (
    <section className="shell booking">
      <div className="eyebrow">
        {subtitle} {step >= 4 && <span className="demoRef">{reference}</span>}
      </div>
      <Heading key={step} tabIndex={-1} ref={title}>
        {headings[step]}
      </Heading>
      <ol aria-label={'Reservation progress, step ' + (current + 1) + ' of ' + progress.length}>
        {progress.map((s, i) => (
          <li key={s} aria-current={i === current ? 'step' : undefined}>
            <button
              type="button"
              disabled={i >= current || busy}
              onClick={() => jump(quote ? 4 : i)}
            >
              <b>{i < current ? <Check size={14} /> : i + 1}</b>
              <span>{s}</span>
            </button>
          </li>
        ))}
      </ol>
      <div className="columns">
        <form
          className="panel"
          noValidate
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          {(step === 0 || step === 3 || step === 5) && (
            <AccountPrompt r={r} contact={step === 3} change={change} />
          )}
          {step === 0 && (
            <>
              <div className="row">
                <strong>Journey type</strong>
                {fill('Try an example trip', { ...sample(r), ...(profile && passenger(profile)) })}
              </div>
              <div className="modes">
                {types.map((mode) => (
                  <button
                    type="button"
                    key={mode}
                    aria-pressed={mode === r.mode}
                    onClick={() => {
                      if (mode !== r.mode) change({ ...modeFields(mode), service: '' })
                    }}
                  >
                    {mode}
                  </button>
                ))}
              </div>
              <div className="routeActions">
                <Link to="/#fares">
                  Popular routes <ArrowRight size={15} />
                </Link>
                <Link to="/quote/multi-city">
                  Multi-city <ArrowRight size={15} />
                </Link>
                <Link to="/quote">
                  Custom quote <ArrowRight size={15} />
                </Link>
              </div>
              <div className="locations">
                <Location field="from" label="Pickup" r={r} change={change} error={issues.from} />
                <button
                  type="button"
                  className="swap"
                  aria-label="Swap locations"
                  onClick={() => change({ from: r.to, to: r.from })}
                >
                  <ArrowUpDown size={18} />
                </button>
                <Location field="to" label="Destination" r={r} change={change} error={issues.to} />
              </div>
              {r.mode !== 'Hourly' && (
                <p className="note">
                  {r.from.trim() && r.to.trim() && r.from !== r.to && !mileage(r.from, r.to) ? (
                    <>
                      This route needs a custom quote.{' '}
                      <Link className="minor" to="/quote">
                        Include my trip details
                      </Link>
                    </>
                  ) : (
                    'Choose two suggested locations for a sample fare. Other routes need a custom quote.'
                  )}
                </p>
              )}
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
              <div className="fields">
                {field('date', 'Pickup date · PT')}
                {field('time', 'Pickup time · PT')}
                {roundTrip(r) && (
                  <>
                    {field('backDate', 'Return date · PT')}
                    {field('backTime', 'Return time · PT')}
                  </>
                )}
              </div>
              <div className="capacityFields">
                {field('people', 'Passengers', 'number', 1, 12)}
                <QuantityField
                  kind="bags"
                  bagDetailsActive={bagDetailsActive}
                  r={r}
                  error={issues.bags}
                  onChange={(bags) => change({ bags })}
                />
              </div>
              <Baggage r={r} change={change} onBagFocus={setBagDetailsActive} />
              {r.mode === 'Hourly' && field('hours', 'Duration in hours', 'number', 1, 24)}
              {r.mode === 'Airport' && field('flight', 'Flight number (optional)')}
              {r.mode === 'Airport' && <FlightInfo flight={r.flight} />}
              {r.mode === 'Cruise' && field('ship', 'Ship name (optional)')}
              <small>All times are Pacific Time (PT).</small>
            </>
          )}
          {step === 1 && (
            <>
              <p className="note">
                Sample fares are per vehicle. Transfers include 15 miles each way. Hourly fares
                depend on the time reserved.
              </p>
              {cars.map((v) => {
                const price = fare(r, v),
                  ok = fits(r, v)
                return (
                  <button
                    type="button"
                    className="choice"
                    aria-pressed={v === c}
                    key={v.id}
                    disabled={!ok}
                    onClick={() => change({ car: v.id })}
                  >
                    <span className="choicePhoto">
                      <img src={fleetURL(base, v.id)} alt="" />
                    </span>
                    <span>
                      <b>{v.name}</b>{' '}
                      {v === cars.find((car) => fits(r, car)) && <small> · Recommended</small>}
                      <br />
                      {v.people} passengers · {v.bags} bags
                      <br />
                      {!ok
                        ? 'Exceeds capacity'
                        : price
                          ? usd(price.total)
                          : 'Custom quote required'}
                    </span>
                    {v === c && <Check size={18} />}
                  </button>
                )
              })}
              {issues.car && (
                <p className="error" tabIndex={-1}>
                  {issues.car}
                </p>
              )}
            </>
          )}
          {step === 2 && (
            <>
              <p className="note">
                Request a meet and greet, add a child seat or plan an extra stop.
              </p>
              <label className="meet">
                <input
                  type="checkbox"
                  checked={r.meet}
                  onChange={(e) => change({ meet: e.target.checked })}
                />
                Meet & greet · ${meetGreetCents / 100}
              </label>
              <QuantityField
                kind="seats"
                r={r}
                error={issues.seats}
                onChange={(seats) => change({ seats })}
              />
              {field('stops', 'Extra stops · $20 each', 'number', 0, 10)}
              {+r.stops > 0 && +r.stops <= 10 && <StopFields r={r} change={change} />}
              {field('tip', 'Optional gratuity (%)', 'number', 0, 100)}
              <small>
                Extras are charged once per trip. Gratuity is calculated on the fare plus extras.
              </small>
            </>
          )}
          {step === 3 && (
            <>
              <div className="row">
                <strong>Primary passenger</strong>
                {fill('Use sample passenger', samplePassenger)}
              </div>
              <p className="note">Your information stays in this browser.</p>
              {field('name', 'Full name')}
              {field('email', 'Email', 'email')}
              {field('phone', 'Phone', 'tel')}
              {field('notes', 'Notes (optional)')}
            </>
          )}
          {step === 4 && (
            <>
              <Review r={r} edit={jump} />
              {!f && (
                <p className="notice">
                  Review your request, then accept your quote to continue to payment.
                </p>
              )}
            </>
          )}
          {step === 5 && (
            <>
              <h3>Payment method</h3>
              <div className="paymentMethod" aria-busy={busy}>
                <div className="card" aria-hidden="true">
                  <svg className="cardLines" viewBox="0 0 400 240" fill="none">
                    {Array.from({ length: 22 }, (_, i) => (
                      <path
                        key={i}
                        d={`M80 260 Q${240 + i * 6} ${180 - i * 5} 425 ${12 + i * 7}`}
                      />
                    ))}
                  </svg>
                  <div className="row">
                    <img src={import.meta.env.BASE_URL + 'emblem.png'} alt="" />
                    <Nfc strokeWidth={1.4} />
                  </div>
                  <span className="cardChip" />
                  <span className="cardDigits">••••　••••　••••　4242</span>
                  <span className="cardHolder">{r.name}</span>
                </div>
                <div className="paymentTotal">
                  <div>
                    <span>Card ending in 4242</span>
                    <div role="status">{busy ? 'Preparing your journey pass…' : 'Trip total'}</div>
                  </div>
                  <strong>{usd(f!.total)}</strong>
                </div>
              </div>
              {failed && (
                <p role="alert">
                  We couldn’t prepare your pass. Your trip details are still here. Please try again.
                </p>
              )}
            </>
          )}
          <div className="formActions">
            {step > 0 && (
              <button
                type="button"
                className="btn outline"
                disabled={busy}
                onClick={() => jump(step - 1)}
              >
                Back
              </button>
            )}
            {step === 4 && !f ? (
              <Link className="btn dark" to="/quote">
                Prepare quote request <ArrowRight />
              </Link>
            ) : (
              <button type="submit" disabled={busy} className="btn dark">
                {step === 5
                  ? busy
                    ? 'Processing…'
                    : failed
                      ? 'Try again'
                      : 'Create journey pass'
                  : step === 4
                    ? 'Continue to payment'
                    : 'Continue'}
                <ArrowRight />
              </button>
            )}
          </div>
        </form>
        <Summary r={r} step={step} quote={quote} />
      </div>
    </section>
  )
}
