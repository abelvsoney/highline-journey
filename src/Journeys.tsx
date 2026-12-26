import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowUpRight, Plus, ArrowLeft, ArrowLeftRight, MapPin } from 'lucide-react'
import { blank, cars, places, mileage, fare, modeFields, usd, type Car } from './domain'
import { useRide } from './RideStore'
import { base } from './journey/media'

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
            Popular <em>journeys.</em>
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
        <div className="actions">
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

const benefits = [
  [
    'A private ride',
    'Choose a sedan, SUV or van for your party and compare luggage space before you leave.',
  ],
  ['Pickup on your terms', 'Add a flight number or cruise terminal and request a meet and greet.'],
  ['A clear fare', 'Review your route, optional stops and extras together before the payment demo.'],
]
const steps = [
  ['Plan your route', 'Choose your pickup, destination and time. Add a return trip if you need one.'],
  [
    'Choose your ride',
    'Compare fares and space, then add child seats, extra stops or a meet and greet.',
  ],
  ['Review your trip', 'Check each detail and try the payment demo to see your printable journey pass.'],
]
export function Experience() {
  const [active, set] = useState(0)
  return (
    <section className="experience" id="experience">
      <div className="section shell">
        <div className="benefits">
          <div>
            <div className="eyebrow">The Highline experience</div>
            <h2>
              From pickup <em>to arrival.</em>
            </h2>
            {benefits.map(([name, info], i) => (
              <div key={name} className="benefit">
                <button
                  aria-expanded={i === active}

                  aria-controls={'perk' + i}
                  onClick={() => set(i === active ? -1 : i)}
                >
                  {name}
                  <Plus size={20} />
                </button>
                <p id={'perk' + i} hidden={active !== i}>
                  {info}
                </p>
              </div>
            ))}
          </div>
          <figure>
            <img
              loading="lazy"
              key={Math.max(0, active)}
              src={
                base +
                ['/lounge.webp', '/services/airport.webp', '/drive/sedan-front.webp'][
                  Math.max(0, active)
                ]
              }
              alt={
                [
                  'Rear cabin with champagne leather seats',
                  'Airport arrival setting',
                  'Executive sedan at the entrance',
                ][Math.max(0, active)]
              }
            />
          </figure>
        </div>
        <div className="how">
          <div className="eyebrow">How booking works</div>
          <div>
            {steps.map(([name, detail], i) => (
              <div key={name}>
                <span>0{i + 1}</span>
                <h3>{name}</h3>
                <p>{detail}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

const reviews = [
  [
    'We had six suitcases for the cruise. Seeing how they fit before we chose the van made the decision easy.',
    'Family trip to Pier 91',
  ],
  [
    'I could compare the cost of an afternoon with a chauffeur and a single ride between offices.',
    'Business travel in Bellevue',
  ],
  [
    'I added a child seat and could see the new total right away. One less detail to worry about before our flight.',
    'Family transfer to Sea-Tac',
  ],
]
export function Reviews() {
  const [i, set] = useState(0)
  return (
    <section className="voices" id="reviews" aria-label="Sample customer reviews">
      <div className="shell">
        <div className="eyebrow">Rider reviews · Fictional examples</div>
        <div aria-live="polite" key={i}>
          <blockquote>“{reviews[i][0]}”</blockquote>
          <p>{reviews[i][1]}</p>
        </div>
        <div className="reviewTurn">
          <button
            aria-label="Previous review"
            onClick={() => set((i + reviews.length - 1) % reviews.length)}
          >
            <ArrowLeft />
          </button>
          0{i + 1} / 0{reviews.length}
          <button aria-label="Next review" onClick={() => set((i + 1) % reviews.length)}>
            <ArrowRight />
          </button>
        </div>
      </div>
    </section>
  )
}
const questions = [
  [
    'Which vehicle fits my party?',
    'An Executive Sedan fits three passengers and two bags. A Luxury SUV fits six passengers and five bags. A Private Van fits twelve passengers and ten bags. For more space or oversized items, prepare a custom quote.',
  ],
  [
    'How is my fare calculated?',
    'Each direction includes 15 miles. Longer routes add a per-mile charge for your vehicle. Hourly rides use the reserved hours. Optional extras appear in the breakdown before payment.',
  ],
  [
    'Can I add a child seat?',
    'Yes. In Extras, choose the number of seats, up to one per passenger. Each adds $15 to the sample fare.',
  ],
  [
    'What if my flight is delayed?',
    'Select Airport and enter the flight number to preview an on-time or delayed arrival. This demo does not monitor flights or change pickup times automatically. You can edit your pickup before review.',
  ],
  [
    'Can I book the ride back?',
    'Choose Round trip or select Include a return ride under Airport or Cruise. Enter a later pickup at your destination. All times use Seattle time.',
  ],
  [
    'Which cruise pier should I choose?',
    'Check the terminal on your cruise documents. Select Pier 66 or Pier 91 as your pickup or destination and add the name of your ship.',
  ],
  [
    'Can we stop along the way?',
    'Add up to ten extra stops under Extras at $20 each. Addresses are optional. For a multi-city itinerary, use the custom quote form.',
  ],
]
export function FAQ() {
  return (
    <section id="faq" className="section shell faqLayout">
      <div>
        <div className="eyebrow">Frequently asked questions</div>
        <h2>
          Before you <em>ride.</em>
        </h2>
        <Link className="textLink" to="/guides">
          Seattle travel guides <ArrowRight />
        </Link>
      </div>
      <div>
        {questions.map(([title, body]) => (
          <details key={title} name="help">
            <summary>
              {title}
              <Plus size={19} />
            </summary>
            <p>{body}</p>
          </details>
        ))}
      </div>
    </section>
  )
}
