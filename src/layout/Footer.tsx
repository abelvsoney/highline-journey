import { Link, useLocation } from 'react-router-dom'
import { ArrowUpRight, ChevronDown } from 'lucide-react'
import { PhoneLink } from '../components/ContactLinks'

export default function Footer() {
  const { pathname } = useLocation()
  return (
    <footer>
      <div className="shell">
        <div className="footerLinks">
          <div>
            <Link to="/">
              <img width="164" src={import.meta.env.BASE_URL + 'stacked.png'} alt="Highline Luxury Car Service" />
              <img
                width="84"
                className="nightMark"
                src={import.meta.env.BASE_URL + 'emblem.png'}
                alt="Highline Luxury Car Service"
              />
            </Link>
            <p>Private chauffeur service in Seattle.</p>
            <PhoneLink />
          </div>
          <div>
            <strong>Travel</strong>
            <Link to="/services">Services</Link>
            <Link to="/areas">Service areas &amp; fares</Link>
            <Link to="/fleet">Fleet</Link>
            <Link to="/guides">Seattle travel guides</Link>
          </div>
          <div>
            <strong>Highline</strong>
            <Link to="/about">About us</Link>
            <Link to="/#reviews">Rider reviews</Link>
            <Link to="/#faq">FAQs</Link>
            <Link to="/policies">Booking policies</Link>
          </div>
          <div>
            <strong>Plan a trip</strong>
            <Link to={pathname === '/' ? '/#ride' : '/reservation'}>
              Reserve a Ride <ArrowUpRight size={15} />
            </Link>
            <Link to="/quote">Custom quote</Link>
            <Link to="/quote/multi-city">Multi-city travel</Link>
            <Link to="/account">My Highline</Link>
            <Link to="/contact">Contact</Link>
          </div>
        </div>
        <div className="fine">
          <span>© {new Date().getFullYear()} Highline Luxury Car Service</span>
          <details className="credits">
            <summary>Credits &amp; licences <ChevronDown size={15} /></summary>
            <div>
              <p>
                <a href="https://vinish.dev/free-3d-models/vans#passenger-van">Passenger Van by vinish.dev</a>
                {' · '}<a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>.
                Modifications include black paint, windows, trim, seating, lamps, sliding door, cargo, lighting and camera.
              </p>
              <p>
                Sedan by <a href="https://www.blendkit.com/asset-gallery-detail/b501e06a-f9fa-47b3-a164-de6300c64ac9/">Adam Wiese</a>
                {' · '}SUV by <a href="https://www.blendkit.com/asset-gallery-detail/2dc0cd16-b966-4550-bbc5-d0a20e468941/">AmJViZ</a>
              </p>
              <p>Chauffeur portrait created with AI for Highline.</p>
              <a href={import.meta.env.BASE_URL + 'notices.txt'}>Full licence notices</a>
            </div>
          </details>
        </div>
      </div>
    </footer>
  )
}
