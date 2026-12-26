import { useRef, useState, useLayoutEffect } from 'react'
import { ArrowLeft, ArrowUpRight, ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useRide } from '../../state/RideStore'
import { base, media, frameURL, views, cabinURL, type View } from '../../media/assets'
import { type Car, count, quantity } from '../../domain'
import FleetDrive from './FleetDrive'
import { Shot } from '../../media/Shot'
import { Extras } from '../../media/Extras'
import { stepInside, type Playback } from '../../media/welcome.mjs'
import './fleetGallery.css'

const descriptions = {
  comfort: 'Warm lighting surrounds the rear seats.',
  privacy: 'A raised window shade screens the cabin.',
  amenities: 'The center console keeps drinks within reach.',
  leather: 'Diamond stitching on the rear seats.',
}

function Cabin({ close }: { close: () => void }) {
  const { r, car, editBags, busy, step } = useRide()
  const [view, setView] = useState<View>()
  const exit = useRef<HTMLButtonElement>(null)
  useLayoutEffect(() => {
    exit.current?.focus({ preventScroll: true })
    const gallery = exit.current?.closest('.fleetGallery')
    const tabs = gallery?.closest('.fleet')?.querySelector('.tabs')
    if (gallery && tabs) {
      const head = document.querySelector('header')?.offsetHeight || 0
      const room = window.innerHeight - head
      const target =
        gallery.getBoundingClientRect().bottom - tabs.getBoundingClientRect().top < room - 16
          ? tabs
          : gallery
      target.scrollIntoView({ block: 'start', behavior: 'instant' })
    }
  }, [])
  const sedan = car.id === 'sedan'
  const luggage = view === 'luggage'
  const options: readonly View[] = sedan ? views : ['luggage']
  const bagCount = count(r.bags, 0, 10) ? Number(r.bags) : 0
  const room = quantity(String(car.bags), 'bag')
  const text = luggage
    ? bagCount > car.bags
      ? 'Room for ' + room + '. You requested ' + quantity(r.bags, 'bag') + '.'
      : bagCount
        ? bagCount + ' of ' + room + ' packed.'
        : 'Room for ' + room + '.'
    : view
      ? descriptions[view]
      : 'Rear seating in the ' + car.name + '.'
  return (
    <div
      className="fleetCabin"
      onKeyDown={(e) => {
        if (e.key === 'Escape') close()
      }}
    >
      <div className="carPhoto">
        {luggage ? (
          <Extras
            cabin
            car={car}
            r={{ ...r, bags: String(Math.min(car.bags, bagCount)) }}
            focus="luggage"
          />
        ) : (
          <Shot
            src={
              view
                ? cabinURL(base, view)
                : sedan
                  ? frameURL(base, 120)
                  : media + '/' + car.id + '-cabin.webp'
            }
            alt={text}
          />
        )}
        <button ref={exit} type="button" className="galleryAction" onClick={close}>
          <ArrowLeft size={16} /> Back outside
        </button>
      </div>
      <div className="cabinOptions" role="group" aria-label="Cabin details">
        <button type="button" aria-pressed={!view} onClick={() => setView(undefined)}>
          Cabin
        </button>
        {options.map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={key === view}
            onClick={() => setView(view === key ? undefined : key)}
          >
            {key[0].toUpperCase() + key.slice(1)}
          </button>
        ))}
      </div>
      <p aria-live="polite">
        {text}{' '}
        {luggage && !busy && step < 6 && (
          <button className="minor" type="button" onClick={editBags}>
            Edit bags <ArrowRight size={14} />
          </button>
        )}
      </p>
    </div>
  )
}

export default function FleetGallery() {
  const { car } = useRide()
  const navigate = useNavigate()
  const [tour, setTour] = useState<Car>()
  const enter = useRef<HTMLButtonElement>(null)
  const visit = useRef<Playback | null>(null)
  const inside = tour === car
  useLayoutEffect(() => {
    return () => visit.current?.destroy()
  }, [car.id])
  useLayoutEffect(() => {
    if (!inside && tour) setTour(undefined)
  }, [inside, tour])
  function open() {
    visit.current = stepInside(car.id, {
      base: media,
      onHome: () => navigate('/'),
      onFinish: () => setTour(car),
    })
  }
  function close() {
    setTour(undefined)
    requestAnimationFrame(() => enter.current?.focus({ preventScroll: true }))
  }
  return (
    <div className="fleetGallery">
      {inside ? (
        <Cabin close={close} />
      ) : (
        <div className="carPhoto">
          <FleetDrive car={car} previous={tour} />
          <button type="button" className="galleryAction stepInside" ref={enter} onClick={open}>
            Explore the cabin <ArrowUpRight size={16} />
          </button>
        </div>
      )}
    </div>
  )
}
