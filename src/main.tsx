import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { RideProvider } from './state/RideStore'
import './styles/base.css'
import App from './App'
import './media/booking.css'
import './media/welcome.css'
import './styles/travel.css'
import './styles/night.css'

// GitHub Pages serves direct visits from a route's index.html.
const { pathname, search, hash } = window.location
if (pathname !== import.meta.env.BASE_URL && pathname.endsWith('/')) {
  history.replaceState(history.state, '', pathname.slice(0, -1) + search + hash)
}

createRoot(document.getElementById('root')!).render(
  <BrowserRouter basename={import.meta.env.BASE_URL}>
    <RideProvider>
      <App />
    </RideProvider>
  </BrowserRouter>,
)
