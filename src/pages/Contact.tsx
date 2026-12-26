import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check } from 'lucide-react'
import { validEmail } from '../domain'
import { PhoneLink } from '../components/ContactLinks'

export default function Contact() {
  const [result, set] = useState('')
  return (
    <section className="section shell split">
      <div>
        <div className="eyebrow">Contact Highline</div>
        <h1>How can we help?</h1>
        <p className="lead">Planning a special occasion or a trip with several stops?</p>
        <p>
          Tell us where you’re headed and what you’d like help with. This demo checks your inquiry
          without sending or saving it.
        </p>
        <PhoneLink />
        <div className="actions">
          <Link to="/quote" className="textLink">
            Custom quote <ArrowRight />
          </Link>
          <Link to="/#faq" className="minor">
            Booking FAQs
          </Link>
        </div>
      </div>
      <form
        className="panel"
        autoComplete="off"
        noValidate
        onChange={() => set('')}
        onSubmit={(e) => {
          e.preventDefault()
          const form = new FormData(e.currentTarget)
          const value = (name: string) => String(form.get(name)).trim()
          set(
            value('name').length < 2
              ? 'Enter your name.'
              : !validEmail(value('email'))
                ? 'Enter a valid email address.'
                : value('message').length < 5
                  ? 'Enter a message of at least five characters.'
                  : 'Your inquiry looks complete. No message was sent in this demo.',
          )
        }}
      >
        <label>
          Name
          <input name="name" required maxLength={90} />
        </label>
        <label>
          Email
          <input type="email" name="email" required maxLength={150} />
        </label>
        <label>
          Message
          <textarea name="message" required rows={5} maxLength={1200} />
        </label>
        <button className="btn dark">
          Review inquiry <Check />
        </button>
        <p role="status">{result}</p>
      </form>
    </section>
  )
}
