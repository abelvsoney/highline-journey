import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { services } from '../domain'
import { base, serviceURL } from '../media/assets'
import { Shot } from '../media/Shot'
import Missing from './NotFound'

export function Services({ home = false }) {
  const [active, set] = useState(0)
  const s = services[active],
    Title = home ? 'h2' : 'h1'
  return (
    <section className="section shell services" id="services">
      <div>
        <div className="eyebrow">Chauffeur services</div>
        <Title>Wherever the day takes you.</Title>
        <div className="options">
          {services.map((v, i) => (
            <button
              key={v.id}
              aria-pressed={active === i}
              onClick={() => {
                set(i)
                if (matchMedia('(max-width:680px)').matches)
                  document.querySelector('.setting')?.scrollIntoView({ block: 'nearest' })
              }}
            >
              <small>0{i + 1}</small>
              {v.name}
              <ArrowUpRight />
            </button>
          ))}
        </div>
      </div>
      <div className="setting">
        <Shot service={s.id} className="show" src={serviceURL(base, s.id)} alt={s.name} />
        <div key={s.id} aria-live="polite">
          <p>{s.copy}</p>
          <Link className="textLink" to={'/services/' + s.id}>
            Explore {s.name.toLowerCase()} <ArrowRight />
          </Link>
        </div>
      </div>
    </section>
  )
}
export function ServiceDetail() {
  const { id } = useParams(),
    s = services.find((s) => s.id === id)
  if (!s) return <Missing />
  return (
    <section className="section shell split">
      <div>
        <Link className="eyebrow" to="/services">
          All services
        </Link>
        <h1>{s.name}.</h1>
        <p className="lead">{s.copy}</p>
        <p>{s.detail}</p>
        <div className="actions buttonPair">
          <Link to={'/reservation?service=' + s.id} className="btn dark">
            Reserve a Ride <ArrowRight />
          </Link>
          <Link className="btn outline" to={'/fleet?service=' + s.id}>
            Compare vehicles <ArrowRight />
          </Link>
        </div>
      </div>
      <img src={serviceURL(base, s.id)} alt={s.name} />
    </section>
  )
}
