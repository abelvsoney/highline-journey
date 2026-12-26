import { useLayoutEffect, useRef, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { type Car, type Ride, instant, cars, chosen, fits, count } from '../domain'
import { media, base } from '../journey/media'
import { extras, type Focus } from './booking.mjs'

type Props = { car: Car; r: Ride; focus: Focus; cabin?: boolean; inline?: boolean }
export function Extras({ car, r, focus, cabin, inline = false }: Props) {
  const root = useRef<HTMLDivElement>(null)
  const controller = useRef<ReturnType<typeof extras> | null>(null)
  const [visible, setVisible] = useState(cabin || !('IntersectionObserver' in window))
  useLayoutEffect(() => {
    const node = root.current!
    const preview = extras(node, { base: media, black: base })
    controller.current = preview
    const observer =
      cabin || !('IntersectionObserver' in window)
        ? null
        : new IntersectionObserver(([row]) => setVisible(row.isIntersecting), { rootMargin: '120px' })
    observer?.observe(node)
    return () => {
      observer?.disconnect()
      preview.destroy()
      controller.current = null
    }
  }, [cabin])
  useLayoutEffect(() => {
    if (!visible) return
    controller.current?.update({
      vehicle: car.id,
      focus,
      bags: Number(r.bags),
      bagLimit: car.bags,
      childSeats: Number(r.seats),
      inline,
      pacificHour: Number.isFinite(instant(r.date, r.time)) ? Number(r.time.slice(0, 2)) : undefined,
    })
  }, [car, focus, cabin, inline, visible, r.bags, r.seats, r.time, r.date])
  return <div ref={root} className={cabin ? 'cabinCargo' : inline ? 'preview' : 'summaryVehicle'} />
}

type QuantityProps = {
  kind: 'bags' | 'seats'
  r: Ride
  error?: string
  onChange: (value: string) => void
  bagDetailsActive?: boolean
}

export function QuantityField({ kind, r, error, onChange, bagDetailsActive = false }: QuantityProps) {
  const [focused, setActive] = useState(false)
  const active = focused || bagDetailsActive
  const luggage = kind === 'bags'
  const label = luggage ? 'Bags' : 'Child seats · $15 each'
  const unit = luggage ? 'bag' : 'child seat'
  const max = luggage ? 10 : Number(r.people)
  const value = r[kind]
  const n = Number(value)
  const valid = count(value, 0, max)
  const selected = chosen(r)
  // A capacity example on step one must never assign a class or create a fare.
  const car = selected ?? (luggage ? cars.find((c) => fits(r, c)) : undefined)
  const caption =
    valid && car
      ? luggage
        ? (!active && count(r.people, 1, car.people)
            ? r.people + ' of ' + car.people + ' seats · '
            : '') +
          n +
          ' of ' +
          car.bags +
          ' bags'
        : n + ' child seat' + (n === 1 ? '' : 's') + ' requested'
      : 'Enter a whole number from 0 to ' + max + '.'
  return (
    <div className="quantityField" data-kind={kind}>
      <div
        className="quantityControl"
        onFocus={() => setActive(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) setActive(false)
        }}
      >
        <label htmlFor={kind}>{label}</label>
        <Stepper
          id={kind}
          unit={unit}
          min={0}
          max={max}
          value={value}
          onChange={onChange}
          error={error}
          description={kind + '-caption'}
        />
        {error && <span className="error">{error}</span>}
      </div>
      <div className="quantityArt" data-active={active}>
        {car ? (
          <Extras inline car={car} r={r} focus={!active ? 'front' : luggage ? 'luggage' : 'child'} />
        ) : (
          <div className="emptyPreview" />
        )}
        <div className="quantityCaption" id={kind + '-caption'} aria-live="polite" aria-atomic="true">
          {valid && car && (
            <small>
              {!selected ? 'Preview · ' : ''}
              {car.name}
              {!luggage ? ' · Illustration' : ''}
            </small>
          )}
          {active && !luggage && car && valid && <SeatCount count={n} limit={max} />}
          <span key={luggage && !active ? r.people : value}>
            {!car && valid ? 'Check passenger capacity.' : caption}
          </span>
        </div>
      </div>
    </div>
  )
}

// The supplied cabin view shows one example. Represent each requested seat individually.
function SeatCount({ count, limit }: { count: number; limit: number }) {
  return (
    <div className="seatCount" aria-hidden="true">
      {Array.from({ length: limit }, (_, i) => (
        <svg
          key={i}
          data-filled={i < count}
          viewBox="0 0 24 26"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinejoin="round"
          fill="none"
        >
          <path
            className="seatShell"
            d="M5 17 3 7Q2 2 7 2H17Q22 2 21 7L19 17Q23 17 22 22L21 24H3L2 22Q1 17 5 17Z"
          />
          <path className="seatBelts" d="M7 6 12 14 17 6M12 14V19M5 19H19" />
        </svg>
      ))}
    </div>
  )
}

export function Stepper({
  id,
  unit,
  min,
  max,
  value,
  onChange,
  error,
  description,
}: {
  id: string
  unit: string
  min: number
  max: number
  value: string
  onChange: (value: string) => void
  error?: string
  description?: string
}) {
  const n = Number(value)
  const valid = count(value, min, max)
  function adjust(button: HTMLButtonElement, delta: number) {
    // Touch browsers do not consistently focus buttons. Keep the group active at its limits.
    button.focus({ preventScroll: true })
    if (button.getAttribute('aria-disabled') === 'true') return
    onChange(String(Math.min(max, Math.max(min, Math.trunc(n) + delta))))
  }
  return (
    <div className="quantityStepper">
      <button
        type="button"
        aria-label={(unit === 'hour' ? 'Remove an ' : 'Remove a ') + unit}
        aria-disabled={valid && n === min}
        onClick={(e) => adjust(e.currentTarget, -1)}
      >
        <Minus aria-hidden size={17} />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        step={1}
        required
        id={id}
        value={value}
        aria-invalid={!!error}
        aria-describedby={description}
        onChange={(e) => onChange(e.target.value)}
      />
      <button
        type="button"
        aria-label={(unit === 'hour' ? 'Add an ' : 'Add a ') + unit}
        aria-disabled={valid && n === max}
        onClick={(e) => adjust(e.currentTarget, 1)}
      >
        <Plus aria-hidden size={17} />
      </button>
    </div>
  )
}
