import { Link, useSearchParams } from 'react-router-dom'
import { UsersRound, Luggage, ArrowRight } from 'lucide-react'
import { services, cars, usd } from '../../domain'
import { useRide } from '../../state/RideStore'
import FleetDrive from './FleetDrive'
import FleetGallery from './FleetGallery'
import ClassComparison from './ClassComparison'

export default function Fleet({ home = false }) {
  const [params] = useSearchParams(),
    s = services.find((s) => s.id === params.get('service'))
  const { car: c, selectCar, busy } = useRide()
  const reserve = (car: string) => '/reservation?car=' + car + (s ? '&service=' + s.id : '')
  const id = c.id,
    Title = home ? 'h2' : 'h1'
  return (
    <section id="fleet" className="fleet">
      <div className="section shell">
        <div className="eyebrow">{s ? s.name : 'Our fleet'}</div>
        <Title>Find your perfect ride.</Title>
        <div className="tabs">
          {cars.map((v) => (
            <button key={v.id} aria-pressed={v === c} disabled={busy} onClick={() => selectCar(v.id)}>
              {v.name}
            </button>
          ))}
        </div>
        <div className="fleetBody">
          {home ? (
            <div className="carPhoto">
              <FleetDrive car={c} />
            </div>
          ) : (
            <FleetGallery />
          )}
          <div aria-live="polite">
            <h3>{c.name}</h3>
            <p>{c.copy}</p>
            <div className="capacity">
              <UsersRound />
              {c.people} passengers <Luggage />
              {c.bags} bags
            </div>
            <p>
              From <b>{usd(c.base)}</b> · {usd(c.hour)} per hour
              <br />
              <small>
                Sample fares per vehicle. Transfers include 15 miles each way, then {usd(c.mile)} per
                extra mile.
              </small>
            </p>
            <Link className="btn dark" to={reserve(id)}>
              Select {c.name} <ArrowRight />
            </Link>
          </div>
        </div>
        <ClassComparison reserve={reserve} />
      </div>
    </section>
  )
}
