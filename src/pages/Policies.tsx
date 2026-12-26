import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export function Policies() {
  return (
    <section className="shell section reading">
      <div className="eyebrow">Highline</div>
      <h1>Booking policies.</h1>
      <p className="lead">
        Rider reviews and fares are illustrative examples to help you plan your trip.
      </p>
      {[
        [
          'Pricing and quotes',
          'Rates are per vehicle. Each direction includes 15 miles. Additional miles depend on vehicle class. Hourly fares use the selected duration. Custom routes and multi-city transfers use a flat rate per vehicle and direction plus extras. Accept your quote to continue to payment.',
        ],
        [
          'Changes and cancellation',
          'Edit the trip before payment. Start over on the journey pass to clear the draft. Your journey pass is a personal itinerary. Confirm your ride and payment separately.',
        ],
        [
          'Pickup and flights',
          'Times are shown in Pacific Time. Check live flight updates with your airline. Confirm pickup instructions, waiting time and any delay charges with the operator before travel.',
        ],
        [
          'Children and luggage',
          'Count every passenger, including children, and every bag that needs trunk space. Seat requests and cargo views illustrate the configuration. Oversized items require a separate quote.',
        ],
        [
          'Privacy',
          'Ride drafts and profiles are held in browser memory and cleared on refresh. This browser remembers your theme and whether you’ve seen the full introduction. If you copy a quote or print a pass, that copy remains under your control.',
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
