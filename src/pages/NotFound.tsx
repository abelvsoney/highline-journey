import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'

export default function NotFound() {
  return (
    <div className="section shell">
      <div className="eyebrow">404</div>
      <h1>Page not found.</h1>
      <Link to="/" className="btn dark">
        Return home <ArrowRight />
      </Link>
    </div>
  )
}
