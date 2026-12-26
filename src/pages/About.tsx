import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { base } from '../media/assets'

export default function About() {
  return (
    <section className="section shell split">
      <div>
        <div className="eyebrow">About Highline</div>
        <h1>A more personal way to travel.</h1>
        <p className="lead">
          A quiet ride before an important meeting. A comfortable journey home after a long flight. Space
          for the whole family on the way to the waterfront.
        </p>
        <p>
          Highline brings a private chauffeur experience to Seattle, with vehicle options and journey
          details tailored to the way you travel.
        </p>
        <Link to="/#journey" className="textLink">
          Explore the journey <ArrowRight />
        </Link>
      </div>
      <img src={base + '/lounge.webp'} alt="An illustrative rear cabin in champagne leather" />
    </section>
  )
}
