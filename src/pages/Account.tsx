import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Check, UserRound, ArrowRight } from 'lucide-react'
import { cars, places, modeFields } from '../domain'
import { useRide } from '../state/RideStore'

export function Account() {
  const { profile, setProfile, plan, busy } = useRide()
  const [editing, edit] = useState(!profile)
  const [name, setName] = useState(profile?.name || '')
  const [car, choose] = useState(profile?.car || cars[0].id)
  const [home, pickup] = useState(profile?.home || places[0])
  return (
    <section className="section shell split accountLayout">
      <div>
        <div className="eyebrow">My Highline · Demo account</div>
        <h1>{profile ? 'Welcome, ' + profile.name + '.' : 'Your travel preferences.'}</h1>
        <p className="lead">Start your next ride with a favorite pickup and vehicle.</p>
        <p>
          Use a sample name. This profile lives in this tab until you refresh or delete it. No password
          or sign-in is required.
        </p>
        <Link to="/#ride" className="textLink">
          Continue as a guest <ArrowRight />
        </Link>
      </div>
      {editing || !profile ? (
        <form
          className="panel"
          autoComplete="off"
          onSubmit={(e) => {
            e.preventDefault()
            if (!name.trim()) return
            setProfile({ name: name.trim(), car, home })
            edit(false)
          }}
        >
          <h2>{profile ? 'Edit preferences' : 'Create demo account'}</h2>
          <label>
            Display name
            <input
              required
              maxLength={32}
              pattern=".*\S.*"
              placeholder="Alex Morgan"
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Favorite pickup
            <select value={home} onChange={(e) => pickup(e.target.value)}>
              {places.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          </label>
          <label>
            Preferred vehicle
            <select value={car} onChange={(e) => choose(e.target.value)}>
              {cars.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <button className="btn dark">
            <Check /> {profile ? 'Save changes' : 'Create demo account'}
          </button>
        </form>
      ) : (
        <div className="panel profilePreview">
          <UserRound />
          <h2>{profile.name}</h2>
          <p>
            {profile.home} · {cars.find((c) => c.id === profile.car)?.name}
          </p>
          <button
            disabled={busy}
            className="btn dark"
            onClick={() =>
              plan({
                ...modeFields('One-way'),
                service: '',
                from: profile.home,
                to: '',
                car: profile.car,
              })
            }
          >
            Use my preferences <ArrowRight />
          </button>
          <div className="actions">
            <button className="minor" onClick={() => edit(true)}>
              Edit preferences
            </button>
            <button
              className="minor"
              onClick={() => {
                setProfile(null)
                setName('')
                choose(cars[0].id)
                pickup(places[0])
                edit(true)
              }}
            >
              Delete account
            </button>
          </div>
        </div>
      )}
    </section>
  )
}
