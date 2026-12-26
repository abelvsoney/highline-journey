import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronDown, Plane, ArrowUp, ArrowDown, Trash2 } from 'lucide-react'
import type { Ride } from '../../domain'

type Props = { r: Ride; change: (patch: Partial<Ride>) => void }

function Count({
  label,
  value,
  max,
  save,
  min = 0,
}: {
  label: string
  value: string
  max: number
  save: (value: string) => void
  min?: number
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(e) => save(e.target.value)}>
        {Array.from({ length: max - min + 1 }, (_, i) => (
          <option key={i} value={i + min}>
            {i + min}
          </option>
        ))}
      </select>
    </label>
  )
}
export function Baggage({
  r,
  change,
  quote = false,
  onBagFocus,
}: Props & { quote?: boolean; onBagFocus?: (active: boolean) => void }) {
  const limit = quote ? 99 : 10
  const total = Math.min(limit, Math.max(0, Math.floor(+r.bags) || 0))
  const carry = Math.min(total, +r.carry)
  const [expanded, toggle] = useState(Boolean(r.oversized || +r.carry || +r.personal))
  const checked = total - carry
  return (
    <details className="bagOptions" open={expanded} onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>
        Bag types &amp; oversized items <ChevronDown size={17} />
      </summary>
      <p>Checked bags and carry-ons count toward trunk space. List small personal items separately.</p>
      <div
        className="fields"
        onFocus={() => onBagFocus?.(true)}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) onBagFocus?.(false)
        }}
      >
        <Count
          label="Checked bags"
          value={String(checked)}
          max={limit - carry}
          save={(v) => change({ bags: String(+v + carry) })}
        />
        <Count
          label="Carry-on bags"
          value={String(carry)}
          max={limit - checked}
          save={(v) => change({ carry: v, bags: String(checked + +v) })}
        />
        <Count
          label="Personal items"
          value={r.personal}
          max={24}
          save={(personal) => change({ personal })}
        />
        <label>
          Oversized item
          <select
            value={r.oversized}
            onChange={(e) => change({ oversized: e.target.value, oversizeCount: '1', dimensions: '' })}
          >
            <option value="">None</option>
            {[
              'Golf clubs',
              'Skis or snowboard',
              'Stroller',
              'Mobility aid',
              'Extra-large case',
              'Other',
            ].map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        </label>
      </div>
      {r.oversized && (
        <>
          <div className="fields">
            <Count
              label="Quantity"
              value={r.oversizeCount}
              min={1}
              max={10}
              save={(oversizeCount) => change({ oversizeCount })}
            />
            <label>
              Size or notes
              <input
                value={r.dimensions}
                maxLength={100}
                onChange={(e) => change({ dimensions: e.target.value })}
              />
            </label>
          </div>
          <p>
            Oversized items need a space check and a custom quote.{' '}
            {!quote && (
              <Link to="/quote" className="minor">
                Prepare quote request
              </Link>
            )}
          </p>
        </>
      )}
    </details>
  )
}

export function StopFields({ r, change, multi = false }: Props & { multi?: boolean }) {
  const list = Array.from({ length: +r.stops }, (_, i) => r.stopNames[i] || '')
  const update = (stopNames: string[]) => change({ stopNames, stops: String(stopNames.length) })
  function move(i: number, j: number) {
    const next = [...list]
    next.splice(j, 0, ...next.splice(i, 1))
    update(next)
  }
  return (
    <div className="waypoints">
      {list.map((v, i) => (
        <div key={i}>
          <label htmlFor={'waypoint' + i}>
            {multi ? 'City' : 'Stop'} {i + 1}
            {!multi && ' (optional)'}
          </label>
          <div>
            <input
              id={'waypoint' + i}
              value={v}
              maxLength={90}
              placeholder={multi ? 'City or address' : 'Stop address'}
              onChange={(e) => update(list.map((a, k) => (k === i ? e.target.value : a)))}
            />
            {list.length > 1 && (
              <>
                <button
                  type="button"
                  aria-label={'Move stop ' + (i + 1) + ' up'}
                  disabled={!i}
                  onClick={() => move(i, i - 1)}
                >
                  <ArrowUp size={16} />
                </button>
                <button
                  type="button"
                  aria-label={'Move stop ' + (i + 1) + ' down'}
                  disabled={i === list.length - 1}
                  onClick={() => move(i, i + 1)}
                >
                  <ArrowDown size={16} />
                </button>
              </>
            )}
            {(!multi || list.length > 1) && (
              <button
                type="button"
                aria-label={'Remove stop ' + (i + 1)}
                onClick={() => update(list.filter((_, k) => k !== i))}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}

export function FlightInfo({ flight }: { flight: string }) {
  const [delay, set] = useState(0)
  return (
    <details className="flightInfo">
      <summary>
        <Plane size={18} />
        Flight tracking <ChevronDown size={17} />
      </summary>
      <p>
        Simulate an arrival at Sea-Tac with sample times. This preview leaves your pickup unchanged and
        uses no live flight data.
      </p>
      {flight.trim() ? (
        <>
          <div className="flightReadout" aria-live="polite">
            <strong>{flight}</strong>
            <span>{delay ? 'Delayed 30 min' : 'On time'}</span>
            <span>Scheduled 10:00 AM PT</span>
            <span>Estimated {delay ? '10:30' : '10:00'} AM PT</span>
          </div>
          <button type="button" className="minor" onClick={() => set(delay ? 0 : 30)}>
            {delay ? 'Reset arrival' : 'Simulate a delay'}
          </button>
        </>
      ) : (
        <p>Enter your flight number above to try the preview.</p>
      )}
    </details>
  )
}
