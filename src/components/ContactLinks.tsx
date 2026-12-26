import { Link } from 'react-router-dom'
import { ArrowRight, Phone } from 'lucide-react'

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
