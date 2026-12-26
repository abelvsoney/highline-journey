import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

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
