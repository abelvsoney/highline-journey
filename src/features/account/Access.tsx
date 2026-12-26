import { useEffect, useRef, useState, type FormEvent } from 'react'
import { ArrowRight, Eye, EyeOff, UserRound, X } from 'lucide-react'
import { Link, useLocation } from 'react-router-dom'
import { useRide } from '../../state/RideStore'
import { passenger, type AuthMode } from '../../state/membership'
import { validEmail, validPhone, type Ride } from '../../domain'

const titles = {
  signin: 'Welcome back.',
  create: 'Join Highline.',
  recover: 'Forgot password?',
  reset: 'Set a new password.',
}
const labels = {
  signin: 'Sign in',
  create: 'Create account',
  recover: 'Get recovery code',
  reset: 'Reset and sign in',
}

export function Access({
  initial = 'signin',
  dismiss,
}: {
  initial?: AuthMode
  dismiss?: () => void
}) {
  const { authenticate, enter, sampleAccount, recoveryCode, step, quoteDraft } = useRide()
  const [mode, change] = useState(initial)
  const [email, typeEmail] = useState('')
  const [code, setCode] = useState('')
  const [error, report] = useState('')
  const [visible, reveal] = useState(false)
  const [pending, wait] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const create = mode === 'create',
    login = mode === 'signin',
    reset = mode === 'reset'
  const Heading = dismiss ? 'h2' : 'h1'
  function switchTo(next: AuthMode) {
    change(next)
    report('')
    reveal(false)
    requestAnimationFrame(() => heading.current?.focus({ preventScroll: true }))
  }
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (pending) return
    const form = e.currentTarget
    const data = new FormData(form)
    const value = (k: string) => String(data.get(k) ?? '')
    const id = email.trim().toLowerCase()
    const name = value('name').trim(),
      phone = value('phone').trim()
    if (!validEmail(id)) return report('Enter a valid email address.')
    if (create && name.length < 2) return report('Enter your full name.')
    if (create && phone && !validPhone(phone))
      return report('Enter a phone number with 7–15 digits.')
    if (reset && value('code') !== code) return report('Enter the six digits shown above.')
    wait(true)
    report('')
    try {
      if (mode === 'recover') {
        setCode(recoveryCode(id))
        switchTo('reset')
        return
      }
      const account = await authenticate(mode, id, value('password'), name, phone)
      if (form.isConnected) enter(account)
    } catch (e) {
      report(e instanceof Error ? e.message : 'Please try again.')
    } finally {
      wait(false)
    }
  }
  const guest = quoteDraft
  return (
    <div className="accessForm">
      <div className="eyebrow">My Highline</div>
      <Heading tabIndex={-1} ref={heading} id="accessTitle">
        {titles[mode]}
      </Heading>
      {login || create ? (
        <div className="accountSwitch">
          {(['signin', 'create'] as const).map((t) => (
            <button
              key={t}
              type="button"
              disabled={pending}
              aria-pressed={t === mode}
              onClick={() => switchTo(t)}
            >
              {labels[t]}
            </button>
          ))}
        </div>
      ) : (
        <p>
          {reset
            ? 'Enter this one-time code and choose a new temporary password.'
            : 'Enter the email you used in this tab. Your recovery code will appear here.'}
        </p>
      )}
      <form key={mode} onSubmit={submit} autoComplete="off">
        {create && (
          <label>
            Full name
            <input name="name" maxLength={120} required />
          </label>
        )}
        {!reset ? (
          <label>
            Email
            <input
              name="email"
              type="email"
              value={email}
              onChange={(e) => typeEmail(e.target.value)}
              maxLength={120}
              required
            />
          </label>
        ) : (
          <>
            <div className="recoveryCode" role="status">
              Recovery code <strong>{code}</strong>
            </div>
            <label>
              Enter code
              <input
                name="code"
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                required
              />
            </label>
          </>
        )}
        {create && (
          <label>
            Phone (optional)
            <input type="tel" name="phone" maxLength={30} />
          </label>
        )}
        {mode !== 'recover' && (
          <>
            <label>
              {reset ? 'New password' : 'Password'}
              <span className="secretField">
                <input
                  aria-label={reset ? 'New password' : 'Password'}
                  type={visible ? 'text' : 'password'}
                  required
                  name="password"
                  autoComplete={login ? 'current-password' : 'new-password'}
                  minLength={login ? 1 : 8}
                  maxLength={128}
                  placeholder={login ? '' : 'At least 8 characters'}
                />
                <button
                  type="button"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  onClick={() => reveal(!visible)}
                >
                  {visible ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </span>
            </label>
            {login && (
              <button
                className="accountText forgotLink"
                type="button"
                disabled={pending}
                onClick={() => switchTo('recover')}
              >
                Forgot password?
              </button>
            )}
          </>
        )}
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
        <button className="btn dark" disabled={pending}>
          {pending ? 'Please wait…' : labels[mode]} <ArrowRight />
        </button>
      </form>
      <div className="accessLinks">
        {login ? (
          <button className="accountText" disabled={pending} onClick={() => enter(sampleAccount())}>
            Use sample account
          </button>
        ) : (
          !create && (
            <button className="accountText" disabled={pending} onClick={() => switchTo('signin')}>
              Back to sign in
            </button>
          )
        )}
        {dismiss ? (
          <button className="accountText" onClick={dismiss}>
            Continue as guest
          </button>
        ) : (
          <Link
            className="accountText"
            to={
              guest
                ? guest.multi
                  ? '/quote/multi-city'
                  : '/quote'
                : step > 0
                  ? '/reservation'
                  : '/#ride'
            }
            state={{ resumeQuote: !!guest }}
          >
            Continue as guest
          </Link>
        )}
      </div>
      <small>Account details stay in this tab until refresh. Use a temporary password.</small>
    </div>
  )
}

export function AccessDialog() {
  const { access, openAccess } = useRide()
  const ref = useRef<HTMLDialogElement>(null)
  const { pathname } = useLocation()
  useEffect(() => {
    if (!access) return
    const dialog = ref.current!
    dialog.showModal()
    return () => dialog.close()
  }, [access])
  useEffect(() => {
    openAccess(null)
  }, [pathname, openAccess])
  if (!access) return null
  const dismiss = () => openAccess(null)
  return (
    <dialog
      className="accessDialog accountLayout panel"
      aria-labelledby="accessTitle"
      ref={ref}
      onCancel={dismiss}
      onClick={(e) => {
        if (e.target === ref.current) dismiss()
      }}
    >
      <div>
        <button type="button" className="closeAccess" onClick={dismiss} aria-label="Close sign in">
          <X size={20} />
        </button>
        <Access initial={access} dismiss={dismiss} />
      </div>
    </dialog>
  )
}

export function AccountPrompt({
  r,
  change,
  contact = false,
}: {
  r: Ride
  change?: (patch: Partial<Ride>) => void
  contact?: boolean
}) {
  const { profile, openAccess, busy } = useRide()
  if (profile) {
    const details = passenger(profile)
    const different =
      contact &&
      (r.email !== details.email ||
        r.name !== details.name ||
        (!!details.phone && r.phone !== details.phone))
    return (
      <div className="accountPrompt">
        <UserRound size={17} />
        <span>
          Signed in as <b>{profile.name}</b>
        </span>
        {different && change && (
          <button
            type="button"
            className="accountText"
            onClick={() => change({ ...details, phone: details.phone || r.phone })}
          >
            Use my details
          </button>
        )}
      </div>
    )
  }
  return (
    <div className="accountPrompt">
      <UserRound size={17} />
      <span>Booking as a guest</span>
      <button
        disabled={busy}
        type="button"
        className="accountText"
        onClick={() => openAccess('signin')}
      >
        Sign in
      </button>
    </div>
  )
}
