import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ArrowLeft, Plus } from 'lucide-react'
import { base } from '../../media/assets'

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
