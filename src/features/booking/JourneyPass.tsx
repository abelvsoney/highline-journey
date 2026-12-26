import type { Journey } from '../../state/membership'
import { chosen } from '../../domain'
import type { Ref } from 'react'
import { Link } from 'react-router-dom'
import {
  CalendarDays,
  CarFront,
  Check,
  CircleDot,
  House,
  Luggage,
  Mail,
  MapPin,
  Phone,
  Printer,
  RotateCcw,
  Undo2,
  UserRound,
  UsersRound,
} from 'lucide-react'
import { roundTrip, luggageDetails, quantity, services, type Ride } from '../../domain'
import { useRide } from '../../state/RideStore'
import { scheduleLabel } from './ScheduleField'
import { Receipt, RouteArt } from './Summary'
import { base, fleetURL } from '../../media/assets'
import { firstName } from '../../media/welcome.mjs'
import './journeyPass.css'

function PassRoute({ r, via }: { r: Ride; via?: string }) {
  return (
    <div className="passRoute">
      <ol>
        <li>
          <CircleDot aria-hidden="true" />
          <span className="passLabel">Pickup</span>
          <strong>{r.from}</strong>
          <span className="passTime">
            <CalendarDays size={16} aria-hidden="true" />
            {scheduleLabel(r.date, r.time)}
          </span>
          {r.flight && <span>Flight {r.flight}</span>}
          {r.ship && <span>Ship {r.ship}</span>}
        </li>
        {via && (
          <li>
            <CircleDot aria-hidden="true" />
            <span className="passLabel">Via</span>
            <span>{via}</span>
          </li>
        )}
        <li>
          <MapPin aria-hidden="true" />
          <span className="passLabel">Drop-off</span>
          <strong>{r.to || 'As directed'}</strong>
          {r.mode === 'Hourly' && <span>{quantity(r.hours, 'hour')} of service</span>}
        </li>
        {roundTrip(r) && (
          <li>
            <Undo2 aria-hidden="true" />
            <span className="passLabel">Return pickup</span>
            <strong>{r.to}</strong>
            <span className="passTime">
              <CalendarDays size={16} aria-hidden="true" />
              {scheduleLabel(r.backDate, r.backTime)}
            </span>
            <span>Returning to {r.from}</span>
          </li>
        )}
      </ol>
      <RouteArt r={r} step={6} inset />
    </div>
  )
}

type Props = {
  saved?: Journey
  titleRef: Ref<HTMLHeadingElement>
  embedded: boolean
  reset: () => void
}

export default function JourneyPass({ titleRef, embedded, reset, saved }: Props) {
  const current = useRide()
  const { r, reference, quote } = saved ?? current
  const car = quote?.car ?? chosen(r) ?? current.car
  const Heading = embedded ? 'h2' : 'h1'
  const name = firstName(r.name)
  const service = services.find((s) => s.id === r.service)
  return (
    <section className="pass shell hl-pass">
      <div className="row passHero">
        <div className="passHeading">
          <div className="passBrand">
            <img src={import.meta.env.BASE_URL + 'emblem.png'} alt="Highline" />
            <span>
              {quote?.multi ? 'Multi-city' : r.mode}
              {r.withReturn ? ' · Round trip' : ''}
              {service && ' · ' + service.name}
            </span>
          </div>
          <Heading ref={titleRef} tabIndex={-1}>
            Journey <em>pass.</em>
          </Heading>
          <div className="passReference">
            Reference <b>{reference}</b>
          </div>
        </div>
        <img
          className="passVehicle"
          src={base + '/drive/' + car.id + '-front.webp'}
          alt={quote?.vehicleLabel ?? car.name}
          onError={(e) => {
            const img = e.currentTarget
            if (!img.src.endsWith(fleetURL(base, car.id))) img.src = fleetURL(base, car.id)
          }}
        />
      </div>
      <div className="success" role="status">
        <Check aria-hidden="true" size={18} />
        <p>
          <strong>
            Welcome aboard
            {name && (
              <>
                , <bdi>{name}</bdi>
              </>
            )}
            .
          </strong>{' '}
          Your journey pass is ready to print.
        </p>
      </div>
      <div className="passBody">
        <div className="passTrip">
          <h3>Itinerary</h3>
          <PassRoute r={r} via={quote?.via} />
          <div className="passCar">
            <strong>
              <CarFront aria-hidden="true" />
              {quote?.vehicleLabel ?? car.name}
            </strong>
            <span>
              <UsersRound aria-hidden="true" />
              {quantity(r.people, 'passenger')}
            </span>
            <span>
              <Luggage aria-hidden="true" />
              {quantity(r.bags, 'bag')}
            </span>
          </div>
        </div>
        <div className="passFare">
          <div className="row">
            <h3>Fare breakdown</h3>
            <span className="passLabel">USD</span>
          </div>
          <Receipt r={r} quote={quote} />
        </div>
      </div>
      <div className="passContact">
        <span>
          <UserRound aria-hidden="true" />
          <strong>{r.name}</strong>
        </span>
        <span>
          <Mail aria-hidden="true" />
          {r.email}
        </span>
        <span>
          <Phone aria-hidden="true" />
          {r.phone}
        </span>
        {luggageDetails(r) && (
          <p>
            <strong>Luggage</strong> {luggageDetails(r)}
          </p>
        )}
        {!quote && r.stopNames.some((v) => v.trim()) && (
          <p className="passStops">
            {r.stopNames.map(
              (v, i) =>
                v.trim() && (
                  <span key={i}>
                    <strong>Stop {i + 1}</strong> {v}
                  </span>
                ),
            )}
          </p>
        )}
        {r.notes && (
          <p>
            <strong>Notes</strong> {r.notes}
          </p>
        )}
      </div>
      <div className="actions">
        <button onClick={() => window.print()} className="btn dark">
          <Printer aria-hidden="true" />
          Print pass
        </button>
        <button onClick={reset} className="btn">
          <RotateCcw aria-hidden="true" />
          {saved ? 'Book again' : 'Start over'}
        </button>
        <Link
          to={current.profile ? '/account' : '/'}
          className="btn"
          onClick={saved ? () => window.scrollTo(0, 0) : undefined}
        >
          <House aria-hidden="true" />
          {current.profile ? 'My Highline' : 'Home'}
        </Link>
      </div>
    </section>
  )
}
