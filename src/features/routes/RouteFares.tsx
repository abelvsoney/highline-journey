import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, ArrowLeftRight, MapPin } from 'lucide-react'
import { blank, cars, places, mileage, fare, modeFields, usd, type Car } from '../../domain'
import { useRide } from '../../state/RideStore'

function Skyline() {
  return (
    <svg
      className="skyline"
      viewBox="0 0 520 148"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.25"
      strokeLinejoin="round"
    >
      <path
        opacity=".45"
        d="M0 117H22V88H38V100H51V83H68V70H76V61H90V105H130V94H148V79H171V97H183V74H202V65H212V40H236V85H249V58H259V51H268V85H282V74H301V103H335V81H353V95H369V113H479V103H498V117H520M0 122H520M44 129H182M192 129H252M290 129H462M122 136H199M352 136H399"
      />
      <path d="M79 117H96Q117 74 103 48L95 44L91 41L102 38L106 32H113L115 5L117 32H124L128 38L139 41L135 44L127 48Q113 74 134 117H156M102 38H128M95 44H135M103 48H127M109 48L113 76L105 117M121 48L117 76L125 117M156 117V89H179V117H193V92H218V117H229V68H247V117H261V98H275V117H291V47L297 44V37L307 31L317 37V44L323 47V117H344V105H362V117H497M291 47H323M298 54V97M307 54V97M316 54V97" />
      <circle cx="425" cy="81" r="34" />
      <circle cx="425" cy="81" r="29" />
      {Array.from({ length: 16 }, (_, i) => (
        <g key={i} transform={'rotate(' + i * 22.5 + ' 425 81)'}>
          <path opacity=".48" d="M425 81V48" />
          <circle cx="425" cy="47" r="1.8" />
        </g>
      ))}
      <path d="M409 117L425 81L441 117" />
    </svg>
  )
}

function routePatch(from: string, to: string, car: string) {
  const mode = [from, to].some((v) => v === places[2] || v === places[3])
    ? 'Cruise'
    : [from, to].includes(places[0])
      ? 'Airport'
      : 'One-way'
  return { ...modeFields(mode), service: '', from, to, car }
}
function routePrice(from: string, to: string, c: Car) {
  const result = fare({ ...blank(), from, to }, c)
  return result ? usd(result.total) : 'Custom quote'
}
const shorter = ['Sedan', 'SUV', 'Van']
export function Popular() {
  const [index, choose] = useState(0)
  const car = cars[index]
  const { plan, busy } = useRide()
  return (
    <section className="journeys" id="fares" aria-label="Popular journeys and fares">
      <div className="section shell fareSpread">
        <div>
          <div className="eyebrow">Seattle · Sample fares</div>
          <h2>
            Seattle’s most requested <em>journeys.</em>
          </h2>
          <p>From Sea-Tac to the city or the waterfront. Select a route to start planning your ride.</p>
          <Skyline />
        </div>
        <div>
          <div className="routeClasses" role="group" aria-label="Fare by vehicle">
            {cars.map((c, i) => (
              <button key={c.id} aria-pressed={index === i} onClick={() => choose(i)}>
                {shorter[i]}
              </button>
            ))}
          </div>
          <div className="rateList" aria-live="polite" key={car.id}>
            {[1, 4, 2, 3].map((id) => (
              <button
                key={id}
                disabled={busy}
                onClick={() => plan(routePatch(places[0], places[id], car.id))}
              >
                <span>
                  Sea-Tac <ArrowRight size={17} /> {places[id]}
                </span>
                <strong>{routePrice(places[0], places[id], car)}</strong>
                <ArrowUpRight size={18} />
              </button>
            ))}
          </div>
          <p className="fareFine">
            One way per {car.name}, before extras. The first 15 miles are included.
          </p>
          <Link className="textLink" to="/areas">
            All service areas &amp; fares <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  )
}

export function Areas() {
  const [from, origin] = useState(places[0]),
    [to, destination] = useState(places[1])
  const { plan, busy } = useRide()
  function picker(start: boolean) {
    const other = start ? to : from
    return (
      <label>
        {start ? 'Pickup' : 'Destination'}
        <select
          value={start ? from : to}
          onChange={(e) => (start ? origin(e.target.value) : destination(e.target.value))}
        >
          {places.map((v) => (
            <option disabled={v === other} key={v}>
              {v}
            </option>
          ))}
        </select>
      </label>
    )
  }
  return (
    <section className="shell section areaLayout">
      <div className="areaText">
        <div className="eyebrow">Greater Seattle</div>
        <h1>Service areas &amp; fares.</h1>
        <p>
          Compare one-way sample fares for six locations. Choose a vehicle to bring the route into your
          reservation.
        </p>
        <div className="placeIndex">
          {places.map((p) => (
            <span key={p}>
              <MapPin size={16} />
              {p}
            </span>
          ))}
        </div>
        <p>Going farther or visiting several cities?</p>
        <div className="actions pairedLinks">
          <Link to="/quote" className="textLink">
            Custom quote <ArrowRight />
          </Link>
          <Link to="/quote/multi-city" className="textLink">
            Multi-city trip <ArrowRight />
          </Link>
        </div>
      </div>
      <div className="panel faresPanel">
        <div className="farePicker">
          {picker(true)}
          <button
            onClick={() => {
              origin(to)
              destination(from)
            }}
            aria-label="Reverse route"
          >
            <ArrowLeftRight size={18} />
          </button>
          {picker(false)}
        </div>
        <div aria-live="polite">
          <div className="eyebrow">One way · {mileage(from, to)} mi</div>
          {cars.map((c) => (
            <button
              className="rateChoice"
              key={c.id}
              disabled={busy}
              onClick={() => plan(routePatch(from, to, c.id))}
            >
              <span>
                {c.name}
                <small>
                  {c.people} passengers · {c.bags} bags
                </small>
              </span>
              <strong>{routePrice(from, to, c)}</strong>
              <ArrowUpRight size={18} />
            </button>
          ))}
        </div>
        <p>
          Sample prices in USD per vehicle. Each transfer includes 15 miles. Extra miles cost{' '}
          {cars.map((c) => usd(c.mile)).join(', ')} for the sedan, SUV and van respectively. Extras and
          gratuity are separate.
        </p>
      </div>
    </section>
  )
}
