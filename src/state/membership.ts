import { useState } from 'react'
import {
  blank,
  cars,
  chosen,
  localDate,
  places,
  sample,
  samplePassenger,
  type QuoteOffer,
  type Ride,
} from '../domain'

export type Journey = { reference: string; r: Ride; quote?: QuoteOffer }
export type Profile = {
  name: string
  email: string
  phone: string
  home: string
  destination: string
  car: string
  journeys: Journey[]
}
type Credentials = { salt: Uint8Array<ArrayBuffer>; check: string }
type Account = { profile: Profile; credentials?: Credentials }
export type AuthMode = 'signin' | 'create' | 'recover' | 'reset'
export const passenger = ({ name, email, phone }: Profile) => ({ name, email, phone })
export function withPreferences(r: Ride, p: Profile) {
  const car = r.car || (chosen({ ...r, car: p.car }) ? p.car : '')
  const from = r.from || (r.to === p.home ? '' : p.home)
  const to = r.to || (from === p.destination ? '' : p.destination)
  const hasPassenger = !!(r.name || r.email || r.phone)
  return { ...r, from, to, car, ...(!hasPassenger && passenger(p)) }
}
export function repeatRide(r: Ride) {
  return {
    ...r,
    date: '',
    time: '',
    backDate: '',
    backTime: '',
    flight: '',
    ship: '',
    notes: '',
    stopNames: [...r.stopNames],
  }
}
function sampleAccount(): Account {
  const r = {
    ...sample(blank()),
    from: places[1],
    to: places[0],
    date: localDate(-14),
    car: cars[0].id,
  }
  return {
    profile: {
      ...samplePassenger,
      home: places[0],
      destination: places[1],
      car: cars[1].id,
      journeys: [{ reference: 'HL-18B7AA20', r }],
    },
  }
}
// A tab-only interaction model. Verification codes appear in the same UI. No network or browser storage.
async function derive(
  password: string,
  salt = crypto.getRandomValues(new Uint8Array(16)),
): Promise<Credentials> {
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', iterations: 600000, salt },
    key,
    256,
  )
  return { salt, check: Array.from(new Uint8Array(bits)).join('.') }
}
export function useMembership() {
  const [accounts, setAccounts] = useState<Map<string, Account>>(() => new Map())
  const [active, select] = useState('')
  const profile = accounts.get(active)?.profile
  const [access, openAccess] = useState<AuthMode | null>(null)
  function save(account: Account) {
    const id = account.profile.email
    setAccounts((all) => new Map(all).set(id, account))
    select(id)
    openAccess(null)
  }
  function updateProfile(p: Profile) {
    if (profile) save({ ...accounts.get(active), profile: p })
  }
  function remember(journey: Journey) {
    if (profile && !profile.journeys.some((j) => j.reference === journey.reference))
      updateProfile({ ...profile, journeys: [journey, ...profile.journeys] })
  }
  function signOut(remove = false) {
    if (remove)
      setAccounts((all) => {
        const next = new Map(all)
        next.delete(active)
        return next
      })
    select('')
  }
  const missing = 'No matching account in this tab. Create an account to get started.'
  function recoveryCode(email: string) {
    if (!accounts.get(email)?.credentials) throw Error(missing)
    return String(100000 + (crypto.getRandomValues(new Uint32Array(1))[0] % 900000))
  }
  async function authenticate(
    mode: AuthMode,
    email: string,
    password: string,
    name: string,
    phone: string,
  ) {
    const existing = accounts.get(email)
    if (!crypto.subtle) throw Error('Open Highline over HTTPS to use a temporary password.')
    if (mode === 'create') {
      if (email === samplePassenger.email)
        throw Error('Choose Use sample account for this email, or enter a different address.')
      if (existing) throw Error('This email is already in use. Sign in or choose another email.')
      return {
        profile: { email, name, phone, home: '', destination: '', car: '', journeys: [] },
        credentials: await derive(password),
      }
    }
    if (!existing?.credentials) throw Error(missing)
    if (mode === 'reset') return { ...existing, credentials: await derive(password) }
    const { salt, check } = existing.credentials
    if ((await derive(password, salt)).check !== check)
      throw Error('That password didn’t match. Try again or reset it.')
    return existing
  }
  return {
    profile,
    access,
    openAccess,
    updateProfile,
    remember,
    signOut,
    authenticate,
    recoveryCode,
    save,
    sampleAccount: () => accounts.get(samplePassenger.email) ?? sampleAccount(),
  }
}
