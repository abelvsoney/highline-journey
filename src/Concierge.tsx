import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, Phone, UserRound, Check } from 'lucide-react'
import { cars, places, modeFields } from './domain'
import { useRide } from './RideStore'
import { base } from './journey/media'

export function PhoneLink() {
  return (
    <a className="demoPhone" href="tel:+12065550100">
      <Phone size={17} /> (206) 555-0100 <small>Demo number</small>
    </a>
  )
}

export function Help() {
  return (
    <section className="helpStrip" aria-label="Contact and quotes">
      <div className="shell">
        <div>
          <h2>Planning something special?</h2>
          <PhoneLink />
        </div>
        <div className="actions">
          <Link className="textLink" to="/contact">
            Contact Highline <ArrowRight />
          </Link>
          <Link className="btn gold" to="/quote">
            Prepare a quote <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  )
}

export function Account() {
  const { profile, setProfile, plan, busy } = useRide()
  const [editing, edit] = useState(!profile)
  const [name, setName] = useState(profile?.name || '')
  const [car, choose] = useState(profile?.car || cars[0].id)
  const [home, pickup] = useState(profile?.home || places[0])
  return (
    <section className="section shell split accountLayout">
      <div>
        <div className="eyebrow">My Highline · Demo account</div>
        <h1>{profile ? 'Welcome, ' + profile.name + '.' : 'Your travel preferences.'}</h1>
        <p className="lead">Start your next ride with a favorite pickup and vehicle.</p>
        <p>
          Use a sample name. This profile lives in this tab until you refresh or delete it. No password
          or sign-in is required.
        </p>
        <Link to="/#ride" className="textLink">
          Continue as a guest <ArrowRight />
        </Link>
      </div>
      {editing || !profile ? (
        <form
          className="panel"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            setProfile({ name: name.trim(), car, home })
            edit(false)
          }}
        >
          <h2>{profile ? 'Edit preferences' : 'Create demo account'}</h2>
          <label>
            Display name
            <input
              required
              maxLength={32}
              pattern=".*\S.*"
              placeholder="Alex Morgan"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Favorite pickup
            <select value={home} onChange={(e) => pickup(e.target.value)}>
              {places.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Preferred vehicle
            <select value={car} onChange={(e) => choose(e.target.value)}>
              {cars.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn dark">
            <Check /> {profile ? 'Save changes' : 'Create demo account'}
          </button>
        </form>
      ) : (
        <div className="panel profilePreview">
          <UserRound />
          <h2>{profile.name}</h2>
          <p>
            {profile.home} · {cars.find((c) => c.id === profile.car)?.name}
          </p>
          <button
            disabled={busy}
            className="btn dark"
            onClick={() =>
              plan({
                ...modeFields('One-way'),
                service: '',
                from: profile.home,
                to: '',
                car: profile.car,
              })
            }
          >
            Use my preferences <ArrowRight />
          </button>
          <div className="actions">
            <button className="minor" onClick={() => edit(true)}>
              Edit preferences
            </button>
            <button
              className="minor"
              onClick={() => {
                setProfile(null)
                setName('')
                choose(cars[0].id)
                pickup(places[0])
                edit(true)
              }}
            >
              Delete account
            </button>
          </div>
        </div>
      )}
    </section>
  )
}

const guides = [
  {
    id: 'airport',
    category: 'Airport arrivals',
    title: 'From Sea-Tac to downtown.',
    intro: 'Plan a pickup that leaves time to collect your bags and meet your party.',
    sections: [
      [
        'Begin with your arrival',
        'Choose Airport and enter Sea-Tac as your pickup. Use Seattle time, especially when a late flight lands the day after departure. Add your flight number for the tracking preview.',
      ],
      [
        'Count the whole party',
        'Include children in your passenger count. Add each checked bag and carry-on, then list any oversized luggage for a separate space check.',
      ],
      [
        'Compare before you leave',
        'Select Downtown Seattle to see the sample rate. For a specific hotel address outside the rate list, prepare a quote.',
      ],
    ],
  },
  {
    id: 'cruise',
    category: 'Cruise transfers',
    title: 'Pier 66 or Pier 91?',
    intro:
      'Start with the pier on your boarding documents. The two terminals are separate pickup points.',
    sections: [
      [
        'Match your terminal',
        'Choose Cruise, enter the pier listed for your sailing and include your ship’s name. Check the terminal again if the cruise line updates your itinerary.',
      ],
      [
        'Plan for your luggage',
        'Count suitcases for everyone in your group. Compare the SUV and van with your bag count before deciding whether everyone fits in one vehicle.',
      ],
      [
        'Arrange the ride home',
        'Select Include a return ride and set the pickup after disembarkation. For a different final destination, prepare a separate itinerary.',
      ],
    ],
  },
  {
    id: 'corporate',
    category: 'Business travel',
    title: 'A day of meetings in Seattle.',
    intro: 'Decide when a single transfer works and when it makes sense to plan by the hour.',
    sections: [
      [
        'One meeting',
        'Compare a transfer between downtown and Bellevue. The sample rate is per vehicle, so include every colleague traveling with you.',
      ],
      [
        'Several meetings',
        'Select Hourly and enter your first pickup, final destination and the number of hours to reserve. Add stops under Extras. Each stop adds $20 to the sample total.',
      ],
      [
        'Across cities',
        'For a longer itinerary, prepare a multi-city quote. Enter the cities in order and add timing details to the notes.',
      ],
    ],
  },
]
export function Guides() {
  const { id } = useParams()
  const guide = guides.find((g) => g.id === id)
  if (guide)
    return (
      <article className="section shell reading">
        <Link to="/guides" className="eyebrow">
          Seattle travel guides
        </Link>
        <h1>{guide.title}</h1>
        <p className="lead">{guide.intro}</p>
        <img src={base + '/services/' + guide.id + '.webp'} alt="" />
        {guide.sections.map(([name, body]) => (
          <div key={name}>
            <h2>{name}</h2>
            <p>{body}</p>
          </div>
        ))}
        <Link className="btn dark" to={'/reservation?service=' + guide.id}>
          Plan your ride <ArrowRight />
        </Link>
      </article>
    )
  return (
    <section className="section shell guides">
      <div className="eyebrow">Highline journal</div>
      <h1>Seattle travel guides.</h1>
      <div>
        {guides.map((g) => (
          <Link key={g.id} to={'/guides/' + g.id}>
            <img alt="" src={base + '/services/' + g.id + '.webp'} />
            <div className="eyebrow">{g.category}</div>
            <h2>{g.title}</h2>
            <p>{g.intro}</p>
            <span className="textLink">
              Read guide <ArrowRight />
            </span>
          </Link>
        ))}
      </div>
    </section>
  )
}

export function Policies() {
  return (
    <section className="shell section reading">
      <div className="eyebrow">Highline · Demo</div>
      <h1>Booking policies.</h1>
      <p className="lead">
        This site is a reservation preview. No vehicle is dispatched, payment taken or email sent.
      </p>
      {[
        [
          'Pricing and quotes',
          'The preview uses example mileage between six suggested locations. Rates are per vehicle. Each direction includes 15 miles. Additional miles depend on vehicle class. Hourly fares use the selected duration. Custom routes and multi-city transfers use a flat demo rate per vehicle and direction plus extras. Accept the example quote to try simulated payment.',
        ],
        [
          'Changes and cancellation',
          'Edit the trip before simulated payment. Start over on the journey pass to clear the draft. There is no real reservation to cancel or payment to refund.',
        ],
        [
          'Pickup and flights',
          'Times are shown in Pacific Time. Flight status examples do not use live airline data. Confirm pickup instructions, waiting time and any delay charges with the operator before real travel.',
        ],
        [
          'Children and luggage',
          'Count every passenger, including children, and every bag that needs trunk space. Seat requests and cargo views illustrate the configuration. Oversized items require a separate quote.',
        ],
        [
          'Privacy',
          'Use fictional details. Ride drafts and demo profiles are held in browser memory and cleared on refresh. Nothing is sent to a booking service. If you copy a quote or print a pass, that copy remains under your control. The displayed phone number is fictional.',
        ],
      ].map(([title, body]) => (
        <div key={title}>
          <h2>{title}</h2>
          <p>{body}</p>
        </div>
      ))}
      <Link to="/contact" className="textLink">
        Contact Highline <ArrowRight />
      </Link>
    </section>
  )
}
