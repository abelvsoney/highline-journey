import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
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
    if (offer !== quote || step === 6) identify(demoReference())
    previewCar(offer.car.id)
    set(offer)
    fail(false)
    go(5)
    navigate('/reservation')
  }
  const [profile, setProfile] = useState<{ name: string; car: string; home: string } | null>(null)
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
    profile,
    setProfile,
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
