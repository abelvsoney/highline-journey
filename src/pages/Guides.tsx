import { Link, useParams } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { base } from '../media/assets'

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
