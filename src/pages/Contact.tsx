import { useRef, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, Check, Mail, Pencil, Send, Plus } from 'lucide-react'
import { validEmail } from '../domain'
import { PhoneLink } from '../components/ContactLinks'
import './contact.css'

type Inquiry = { name: string; email: string; message: string }

export default function Contact() {
  const [error, setError] = useState('')
  const [inquiry, setInquiry] = useState<Inquiry | null>(null)
  const [complete, setComplete] = useState(false)
  const nameField = useRef<HTMLInputElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const message = useRef<HTMLTextAreaElement>(null)

  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    const data = new FormData(form)
    const value = (field: keyof Inquiry) => String(data.get(field) ?? '').trim()
    const name = value('name'),
      email = value('email'),
      message = value('message')
    const invalid =
      name.length < 2
        ? 'name'
        : !validEmail(email)
          ? 'email'
          : message.length < 5
            ? 'message'
            : null
    if (invalid) {
      const errors = {
        name: 'Enter your name.',
        email: 'Enter a valid email address.',
        message: 'Enter a message of at least five characters.',
      }
      setError(errors[invalid])
      form.querySelector<HTMLElement>('[name="' + invalid + '"]')?.focus()
      return
    }
    setError('')
    setInquiry({ name, email, message })
    requestAnimationFrame(() => heading.current?.focus())
  }

  return (
    <section className="section shell split">
      <div>
        <div className="eyebrow">Contact Highline</div>
        <h1>How can we help?</h1>
        <p className="lead">Planning a special occasion or a trip with several stops?</p>
        <p>Tell us where you’re headed and what you’d like help with.</p>
        <PhoneLink />
        <div className="actions pairedLinks">
          <Link to="/quote" className="textLink">
            Custom quote <ArrowRight />
          </Link>
          <Link to="/#faq" className="textLink">
            Booking FAQs <ArrowRight />
          </Link>
        </div>
      </div>
      <form
        className="panel inquiryPanel"
        hidden={!!inquiry}
        autoComplete="off"
        noValidate
        onChange={() => setError('')}
        onSubmit={review}
      >
        <label>
          Name
          <input ref={nameField} name="name" required maxLength={90} />
        </label>
        <label>
          Email
          <input type="email" name="email" required maxLength={150} />
        </label>
        <label>
          Message
          <textarea ref={message} name="message" required rows={5} maxLength={1200} />
        </label>
        <button className="btn dark">
          Review my inquiry <ArrowRight />
        </button>
        <p role="status">{error}</p>
      </form>
      {inquiry && complete && (
        <section className="panel inquiryPanel inquiryComplete" aria-labelledby="thanksTitle">
          <div className="deliveryArt" aria-hidden="true">
            <span className="envelope">
              <Mail size={42} />
            </span>
            <span className="sentMark">
              <Check size={34} />
            </span>
          </div>
          <div className="eyebrow">Contact Highline</div>
          <h2 id="thanksTitle" ref={heading} tabIndex={-1} aria-describedby="thanksStatus">
            Thank you,{' '}
            <em>
              <bdi>{inquiry.name.split(/\s+/)[0]}</bdi>.
            </em>
          </h2>
          <p id="thanksStatus" role="status">
            Your inquiry is complete.
          </p>
          <div className="buttonPair">
            <Link to="/" className="btn dark">
              Back home <ArrowRight />
            </Link>
            <button
              type="button"
              className="btn outline"
              onClick={() => {
                nameField.current?.form?.reset()
                setInquiry(null)
                setComplete(false)
                requestAnimationFrame(() => nameField.current?.focus())
              }}
            >
              <Plus />
              New inquiry
            </button>
          </div>
        </section>
      )}
      {inquiry && !complete && (
        <section className="panel inquiryPanel inquiryReview" aria-labelledby="inquiryTitle">
          <div className="inquiryBanner">
            <span aria-hidden="true">
              <Mail size={26} />
            </span>
            <div>
              <div className="eyebrow">Contact Highline</div>
              <h2 id="inquiryTitle" ref={heading} tabIndex={-1} aria-describedby="inquiryStatus">
                Review your inquiry.
              </h2>
            </div>
          </div>
          <div className="inquiryBody">
            <p id="inquiryStatus" role="status">
              Check your details before sending.
            </p>
            <dl>
              <div>
                <dt>Name</dt>
                <dd>{inquiry.name}</dd>
              </div>
              <div>
                <dt>Email</dt>
                <dd>{inquiry.email}</dd>
              </div>
              <div>
                <dt>Message</dt>
                <dd>{inquiry.message}</dd>
              </div>
            </dl>
            <div className="buttonPair">
              <button
                className="btn dark"
                type="button"
                onClick={() => {
                  setComplete(true)
                  requestAnimationFrame(() => heading.current?.focus())
                }}
              >
                Send inquiry <Send aria-hidden="true" />
              </button>
              <button
                type="button"
                className="btn outline"
                onClick={() => {
                  setInquiry(null)
                  requestAnimationFrame(() => message.current?.focus())
                }}
              >
                <Pencil aria-hidden="true" /> Edit inquiry
              </button>
            </div>
          </div>
        </section>
      )}
    </section>
  )
}
