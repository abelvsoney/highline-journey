import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import {
  useMembership,
  repeatRide,
  withPreferences,
  type Profile,
  type Journey,
} from './membership'
import { useLocation, useNavigate } from 'react-router-dom'
import {
  blank,
  cars,
  chosen,
  modeFields,
  services,
  demoReference,
  type QuoteOffer,
  type Ride,
  type Car,
} from '../domain'

function useDraft() {
  const { pathname, search, hash, key } = useLocation()
  const navigate = useNavigate()
  const applied = useRef('')
  const pending = useRef('')
  function syncSelection(next: Ride) {
    if (!['/fleet', '/reservation'].includes(pathname)) return
    const params = new URLSearchParams(search)
    if (next.car) params.set('car', next.car)
    else params.delete('car')
    if (next.service) params.set('service', next.service)
    else params.delete('service')
    const query = params.size ? '?' + params.toString() : ''
    if (query === search) return
    pending.current = pathname + query
    navigate({ pathname, search: query, hash }, { replace: true, state: { selection: true } })
  }
  // Replacing the draft with an edited ride also invalidates any accepted price.
  const [draft, set] = useState<Ride | QuoteOffer>(() => blank())
  const quote = 'price' in draft ? draft : undefined
  const r = 'price' in draft ? draft.ride : draft
  function acceptQuote(offer: QuoteOffer) {
    if (busy) return
    saveQuoteDraft(null)
    if (offer !== quote || step === 6) identify(demoReference())
    previewCar(offer.car.id)
    set(offer)
    fail(false)
    go(5)
    navigate('/reservation')
  }
  const membership = useMembership()
  const { profile } = membership
  const [quoteDraft, saveQuoteDraft] = useState<{
    ride: Ride
    multi: boolean
    stage: 'form' | 'review' | QuoteOffer
  } | null>(null)
  function startRide(next: Ride, route: string) {
    if (busy) return
    set(next)
    go(0)
    fail(false)
    identify('')
    previewCar(chosen(next)?.id ?? 'sedan')
    saveQuoteDraft(null)
    navigate(route)
  }
  function rebook({ r, quote }: Journey) {
    startRide(repeatRide(r), quote ? (quote.multi ? '/quote/multi-city' : '/quote') : '/#ride')
  }
  function signOut(remove = false) {
    membership.signOut(remove)
    set(blank())
    saveQuoteDraft(null)
    go(0)
    fail(false)
    identify('')
    previewCar('sedan')
  }
  function enter(account: Parameters<typeof membership.save>[0]) {
    membership.save(account)
    if (quote || step > 3 || pathname.startsWith('/quote')) return
    const next = withPreferences(r, account.profile)
    if (step > 0) {
      next.from = r.from
      next.to = r.to
      next.car = r.car
    }
    set(next)
    if (chosen(next)) previewCar(chosen(next)!.id)
  }
  function updateProfile(next: Profile) {
    membership.updateProfile(next)
    if (!profile || quote || step >= 4) return
    // Replace old defaults only. Preserve a route or passenger entered by hand.
    const passengerMatches =
      r.name === profile.name && r.email === profile.email && r.phone === profile.phone
    const revised = { ...r, ...(passengerMatches && { name: next.name, phone: next.phone }) }
    if (step === 0) {
      if (r.from === profile.home && r.to === profile.destination) {
        revised.from = next.home
        revised.to = next.destination
      }
      if (r.car === profile.car) {
        revised.car = next.car
        if (!chosen(revised)) revised.car = ''
        previewCar(chosen(revised)?.id ?? 'sedan')
      }
    }
    set(revised)
  }
  function plan(patch: Partial<Ride>) {
    if (busy) return
    const current = step === 6 ? blank() : r
    const next = { ...current, ...patch }
    const vehicle = cars.find((c) => c.id === next.car)
    if (vehicle) previewCar(vehicle.id)
    if (!chosen(next)) next.car = ''
    set(next)
    go(0)
    fail(false)
    if (step === 6) identify('')
    navigate('/#ride')
  }
  const [step, go] = useState(0)
  const lastConfirmed = useRef('')
  const [reference, identify] = useState('')
  const [busy, wait] = useState(false)
  const [failed, fail] = useState(false)
  const [preview, previewCar] = useState<Car['id']>('sedan')
  const selected = quote?.car ?? chosen(r)
  const car = selected ?? cars.find((c) => c.id === preview)!
  // Only explicit public route parameters can preselect a service or class.
  useLayoutEffect(() => {
    if (applied.current === key) return
    applied.current = key
    if (!pathname.startsWith('/quote') && pathname !== '/account') saveQuoteDraft(null)
    if (pending.current === pathname + search) {
      pending.current = ''
      return
    }
    if (!['/', '/fleet', '/reservation'].includes(pathname)) return
    const params = new URLSearchParams(search)
    const service = services.find((s) => s.id === params.get('service'))
    const requested = cars.find((c) => c.id === params.get('car'))
    if (!service && !requested) return
    const id = requested?.id ?? service!.car
    previewCar(id)
    go(0)
    fail(false)
    set((old) => {
      const current = step === 6 ? blank() : 'price' in old ? old.ride : old
      const next: Ride = { ...current, car: id }
      if (service && service.id !== current.service) {
        const preset = blank(service)
        Object.assign(next, modeFields(service.mode), {
          from: preset.from,
          to: preset.to,
          service: service.id,
        })
      }
      if (!chosen(next)) next.car = ''
      return next
    })
    if (step === 6) identify('')
    // Changing fields or editing a step must never reapply the URL defaults.
  }, [pathname, search, step, key])
  function selectCar(id: Car['id']) {
    if (busy) return
    previewCar(id)
    const next: Ride = { ...(step === 6 ? blank() : r), car: id }
    if (!chosen(next)) next.car = ''
    if (step === 6 || quote) {
      identify('')
      go(0)
    } else if (step >= 4) go(next.car ? 4 : 1)
    set(next)
    syncSelection(next)
    fail(false)
  }
  function editBags() {
    if (busy || step === 6) return
    if (quote) {
      set(r)
      identify('')
    }
    go(0)
    fail(false)
    navigate('/#bags')
  }
  return {
    r,
    set,
    syncSelection,
    quote,
    acceptQuote,
    step,
    go,
    car,
    selectCar,
    previewCar,
    lastConfirmed,
    reference,
    identify,
    busy,
    wait,
    failed,
    fail,
    editBags,
    plan,
    ...membership,
    enter,
    updateProfile,
    signOut,
    quoteDraft,
    saveQuoteDraft,
    rebook,
    startRide,
    freshRide: () => (profile ? withPreferences(blank(), profile) : blank()),
  }
}
const Draft = createContext<ReturnType<typeof useDraft> | null>(null)
export function RideProvider({ children }: { children: ReactNode }) {
  return <Draft.Provider value={useDraft()}>{children}</Draft.Provider>
}
export function useRide() {
  const value = useContext(Draft)
  if (!value) throw Error('Missing ride provider')
  return value
}
