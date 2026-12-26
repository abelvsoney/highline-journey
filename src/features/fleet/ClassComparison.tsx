import { ArrowUpRight, Clock3, Luggage, Route, Signpost, UsersRound } from 'lucide-react'
import { Link } from 'react-router-dom'
import { cars, fits, usd, type Car } from '../../domain'
import { useRide } from '../../state/RideStore'
import { base, fleetURL } from '../../media/assets'
import './comparison.css'

const rows = [
  { key: 'people', label: 'Passengers', Icon: UsersRound },
  { key: 'bags', label: 'Bags', Icon: Luggage },
  { key: 'base', label: 'Transfer from', Icon: Route },
  { key: 'mile', label: 'Extra mile', Icon: Signpost },
  { key: 'hour', label: 'Per hour', Icon: Clock3 },
] as const

function value(car: Car, key: (typeof rows)[number]['key']) {
  if (key === 'people' || key === 'bags') return car[key]
  const fare = usd(car[key])
  return key === 'mile' ? fare : fare.replace(/\.00$/, '')
}

function revealComparison(box: HTMLDetailsElement) {
  const panel = box.querySelector<HTMLElement>('.comparisonPanel')
  const summary = box.querySelector('summary')
  if (!box.open || !panel || !summary) return
  const top = box.getBoundingClientRect().top
  const margin = parseFloat(getComputedStyle(box).scrollMarginTop)
  if (top >= margin && top + summary.offsetHeight + panel.scrollHeight <= innerHeight - 12) return

  // Near the footer, the expanding panel creates the room needed to scroll.
  // Leave the viewport alone if the rider has already started scrolling.
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  const deadline = performance.now() + 650
  const align = () => {
    if (!box.open || !box.isConnected || Math.abs(box.getBoundingClientRect().top - top) > 2) return
    const available = document.documentElement.scrollHeight - innerHeight - scrollY
    if (
      !reduced &&
      available < top - margin &&
      panel.clientHeight < panel.scrollHeight &&
      performance.now() < deadline
    ) {
      requestAnimationFrame(align)
      return
    }
    box.scrollIntoView({ block: 'start', behavior: reduced ? 'instant' : 'smooth' })
  }
  requestAnimationFrame(align)
}

export default function ClassComparison({ reserve }: { reserve: (id: Car['id']) => string }) {
  const { r, step, busy } = useRide()
  const included = 'Each transfer includes 15 miles per leg.'
  return (
    <details className="classComparison" onToggle={(event) => revealComparison(event.currentTarget)}>
      <summary>
        <span>Compare all classes</span>
        <svg
          className="comparisonLines"
          viewBox="0 0 520 100"
          preserveAspectRatio="none"
          fill="none"
          aria-hidden="true"
        >
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              d={`M-5 ${102 + i * 5} C110 ${24 + i * 6} 145 ${34 + i * 6} 222 ${56 + i * 3} S380 ${111 - i * 8} 527 ${-62 + i * 6}`}
              pathLength="1"
            />
          ))}
        </svg>
        <i aria-hidden="true" />
      </summary>
      <div className="comparisonPanel">
        <table>
          <caption className="sr">Passenger and luggage capacity and sample fares in USD</caption>
          <thead>
            <tr>
              <td>
                <span>{included}</span>
              </td>
              {cars.map((c) => (
                <th scope="col" key={c.id}>
                  <div className="comparisonPhoto">
                    <img src={fleetURL(base, c.id)} width="640" height="360" loading="lazy" alt="" />
                  </div>
                  <span>{c.name}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map(({ key, label, Icon }) => (
              <tr key={key} className={key === 'base' ? 'transferRate' : undefined}>
                <th scope="row">
                  <span>
                    <Icon size={18} aria-hidden="true" />
                    {label}
                  </span>
                </th>
                {cars.map((c) => (
                  <td key={c.id}>{value(c, key)}</td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">
                <span className="sr">Select for your ride</span>
              </th>
              {cars.map((c) => (
                <td key={c.id}>
                  {step !== 6 && !fits(r, c) ? (
                    <span className="noRoom">Over capacity</span>
                  ) : busy ? null : (
                    <Link to={reserve(c.id)} aria-label={'Select ' + c.name + ' from comparison'}>
                      Select <ArrowUpRight aria-hidden="true" size={16} />
                    </Link>
                  )}
                </td>
              ))}
            </tr>
          </tfoot>
        </table>
        <p>
          <span>{included} </span>Sample fares in USD. Vehicle details may vary.
        </p>
      </div>
    </details>
  )
}
