import Journey from '../features/journey/Journey'
import Fleet from '../features/fleet/Fleet'
import Booking from '../features/booking/Booking'
import { Services } from './Services'
import { Popular } from '../features/routes/RouteFares'
import { Experience, Reviews, FAQ } from '../features/home/TravelSections'
import { Help } from '../components/ContactLinks'

export default function Home() {
  return (
    <>
      <Journey />
      <div id="ride" tabIndex={-1}>
        <Booking embedded />
      </div>
      <Services home />
      <Popular />
      <Fleet home />
      <Experience />
      <Reviews />
      <FAQ />
      <Help />
    </>
  )
}
