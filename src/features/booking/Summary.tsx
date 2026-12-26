import { scheduleLabel } from './ScheduleField'
import { drawRoute, lightAt, progress } from '../../media/booking.mjs'
import { base, fleetURL } from '../../media/assets'
import { useId, useState, useRef, useLayoutEffect } from 'react'
import { Check, ChevronDown, Luggage, UsersRound, CircleDot, MapPin, Undo2 } from 'lucide-react'
import {
  roundTrip,
  luggageDetails,
  instant,
  meetGreetCents,
  quantity,
  fare,
  services,
  chosen,
  usd,
  type Ride,
  type QuoteOffer,
} from '../../domain'
export function RouteArt({ r, step, inset = false }: { r: Ride; step: number; inset?: boolean }) {
  const path = inset
    ? 'M21 98 L57 83 Q62 81 62 75 L62 57 Q62 52 67 50 L103 35 Q108 33 112 37 L132 57 Q136 61 142 59 L189 39'
    : 'M16 82 L60 82 Q70 82 76 72 L93 44 Q97 38 105 38 L155 38 Q165 38 172 49 L180 61 Q185 68 196 68 L224 68 Q235 68 242 56 L260 27 Q264 21 275 21 L304 21'
  const outbound = useRef<SVGPathElement>(null),
    inbound = useRef<SVGPathElement>(null)
  const data = {
    pickup: r.from,
    destination: r.to,
    hourly: r.mode === 'Hourly',
    roundTrip: roundTrip(r),
    step: step + 1,
  }
  const offset = progress(data) * 100
  useLayoutEffect(() => {
    drawRoute({ outbound: outbound.current, inbound: inbound.current }, data)
  })
  const end = r.to || (data.hourly ? 'As directed' : 'Destination')
  const pattern = useId()
  return (
    <div className="map">
      <svg
        viewBox={inset ? '0 0 224 132' : '0 0 320 102'}
        role="img"
        aria-label={
          'Illustrative route from ' +
          (r.from || 'pickup') +
          ' to ' +
          end +
          (data.roundTrip ? ' and back' : '')
        }
      >
        {inset ? (
          <g fill="none" stroke="#7b96bd" strokeOpacity=".26">
            <path d="M0 15L35 50V70L58 129M184 140L157 76L185 7M102 143L74 77L106 64L142 139M27 -3L54 24L136 -10M-5 124L250 16M94 -9L115 14L157 4L193 20L224 7" />
            <path
              d="M3 77L110 32L136 58L182 39L237 93M126 -2L114 33L140 56L161 108L230 79M77 -8L92 30L44 50L79 134M215 -7L231 25M122 135L232 89"
              strokeWidth=".8"
            />
          </g>
        ) : (
          <>
            <defs>
              <pattern
                id={pattern}
                width="41"
                height="20"
                patternUnits="userSpaceOnUse"
                patternTransform="rotate(-28)"
              >
                <path d="M41 0H0V20" stroke="#ffffff33" fill="none" />
              </pattern>
            </defs>
            <rect width="320" height="102" fill={'url(#' + pattern + ')'} />
            <path fill="#18325d" d="M218 0L204 33L170 15L149 0ZM80 102L99 68L122 70L150 102Z" />
          </>
        )}
        <path d={path} fill="none" stroke={inset ? '#ffebbb99' : '#ffffff55'} strokeWidth="2" />
        <path
          className="hl-reservation-route"
          ref={outbound}
          d={path}
          fill="none"
          stroke="#f3c95e"
          strokeWidth="2.5"
        />
        <path
          ref={inbound}
          d={
            inset
              ? 'M189 39 L145 72 Q136 78 129 71 L107 49 Q105 47 100 49 L78 58 Q73 60 73 65 V80 Q73 89 66 92 L38 104 L21 98'
              : 'M304 21 L282 21 Q271 21 266 32 L245 68 Q238 79 225 79 H173 Q166 79 160 69 L152 56 Q148 49 140 49 H111 Q104 49 99 57 L82 84 Q78 92 67 92 H32 L16 82'
          }
          fill="none"
          stroke="#fff0bb"
          strokeWidth="1.6"
        />
        {inset ? (
          <>
            <circle cx="21" cy="98" r="5" stroke="white" fill="#000f3b" strokeWidth="2" />
            <circle cx="189" cy="39" r="16" fill="#f3c95e22" stroke="#f3c95e66" strokeWidth=".8" />
            <circle cx="189" cy="39" r="6" stroke="#f3c95e" fill="#000f3b" strokeWidth="2" />
          </>
        ) : (
          <>
            <circle cx="16" cy="82" r="4" fill="white" />
            <circle cx="304" cy="21" r="5" stroke="white" fill="#000f3b" strokeWidth="2" />
          </>
        )}
        <circle
          r={inset ? '5' : '7'}
          fill="#f3c95e"
          stroke="#fff"
          strokeWidth="2"
          style={{
            offsetPath: 'path("' + path + '")',
            offsetDistance: offset + '%',
            transition: 'offset-distance .7s cubic-bezier(.25,.55,.2,1)',
          }}
        />
      </svg>
      {!inset && (
        <div className="row">
          <span>{r.from || 'Pickup'}</span>
          <span>
            {end}
            {data.roundTrip ? ' · Return' : ''}
          </span>
        </div>
      )}
    </div>
  )
}
export function Receipt({
  r,
  compact = false,
  quote,
}: {
  r: Ride
  compact?: boolean
  quote?: QuoteOffer
}) {
  const f = quote?.price ?? fare(r)
  if (!f)
    return (
      <p className="fareHint">
        {chosen(r) ? 'This route needs a custom quote.' : 'Choose a vehicle to see your fare.'}
      </p>
    )
  const lines = f.lines.map((l, i) => (
    <div className="row" key={i}>
      <span>{l.label}</span>
      <span>{usd(l.cents)}</span>
    </div>
  ))
  return (
    <div className="receipt">
      {!compact && lines}
      <div className="row total" aria-live="polite" aria-atomic="true">
        <b>{quote ? 'Quoted total' : 'Estimated total'}</b>
        <b key={f.total}>{usd(f.total)}</b>
      </div>
      {compact && (
        <details>
          <summary>
            Fare breakdown <ChevronDown size={16} aria-hidden="true" />
          </summary>
          <div className="fareLines">{lines}</div>
        </details>
      )}
    </div>
  )
}

function Itinerary({ r, via }: { r: Ride; via?: string }) {
  return (
    <div className="itinerary">
      <div>
        <CircleDot aria-hidden="true" />
        {r.from && <span>Pickup</span>}
        <strong>{r.from || 'Pickup location'}</strong>
        {r.date && <small>{scheduleLabel(r.date, r.time)}</small>}
      </div>
      {via && (
        <div>
          <CircleDot aria-hidden="true" />
          <span>Via</span>
          <strong>{via}</strong>
        </div>
      )}
      <div>
        <MapPin aria-hidden="true" />
        {r.to && <span>Drop-off</span>}
        <strong>{r.to || 'Destination'}</strong>
        {r.mode === 'Hourly' && r.hours && <small>{quantity(r.hours, 'hour')} of service</small>}
      </div>
      {roundTrip(r) && (
        <div>
          <Undo2 aria-hidden="true" />
          {r.backDate && <span>Return pickup</span>}
          <strong>{r.backDate ? scheduleLabel(r.backDate, r.backTime) : 'Return pickup'}</strong>
        </div>
      )}
    </div>
  )
}

export default function Summary({ r, step, quote }: { r: Ride; step: number; quote?: QuoteOffer }) {
  const [open, toggle] = useState(false)
  const c = quote?.car ?? chosen(r),
    f = quote?.price ?? fare(r)
  const panel = useRef<HTMLElement>(null)
  const detailsId = useId()
  // When the itinerary is tall, scroll with the page until the fare is in view.
  useLayoutEffect(() => {
    const el = panel.current!
    const observer = new ResizeObserver(() => {
      el.style.setProperty('--summary-height', el.offsetHeight + 'px')
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [])
  const hour = Number.isFinite(instant(r.date, r.time)) ? Number(r.time.slice(0, 2)) : undefined
  return (
    <aside ref={panel} className={'summary ' + (open ? 'opened' : '')} aria-label="Trip summary">
      <button type="button" aria-expanded={open} aria-controls={detailsId} onClick={() => toggle(!open)}>
        Trip summary <span>{f && usd(f.total)}</span>
        <ChevronDown size={18} aria-hidden="true" />
      </button>
      <div id={detailsId}>
        <div className="summaryHeading">
          <div>
            <span key={r.mode}>
              {quote?.multi ? 'Multi-city' : services.find((s) => s.id === r.service)?.name || r.mode}
              {r.withReturn ? ' · Return' : ''}
            </span>
            <h3>Trip summary</h3>
          </div>
          <RouteArt r={r} step={step} inset />
        </div>
        <div className="summaryBody">
          <Itinerary r={r} via={quote?.via} />
          <div className="summaryRide">
            <div>
              {c && <strong key={c.id}>{quote?.vehicleLabel ?? c.name}</strong>}
              <div className="summaryCounts">
                <span key={r.people + '-people'}>
                  <UsersRound aria-hidden="true" />
                  {quantity(r.people, 'passenger')}
                </span>
                <span key={r.bags + '-bags'}>
                  <Luggage aria-hidden="true" />
                  {quantity(r.bags, 'bag')}
                </span>
              </div>
              {luggageDetails(r) && <div className="bagLine">{luggageDetails(r)}</div>}
              {r.meet && (
                <div className="summaryMeet">
                  <Check aria-hidden="true" /> Meet &amp; greet · ${meetGreetCents / 100}
                </div>
              )}
            </div>
            {c && (
              <div className="thumb hw-extras" data-light={lightAt(hour)}>
                <div className="hw-look">
                  <img key={c.id} src={fleetURL(base, c.id)} alt="" />
                  <div className="hw-light" />
                </div>
              </div>
            )}
          </div>
        </div>
        <Receipt r={r} quote={quote} compact />
      </div>
    </aside>
  )
}
