import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { RideProvider } from './state/RideStore'
import './styles/base.css'
import App from './App'
import './media/booking.css'
import './media/welcome.css'
import './styles/travel.css'
import './styles/night.css'

// Browser tabs follow the system colour scheme independently of the page theme.
const tabTheme = matchMedia('(prefers-color-scheme: dark)')
const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]')
function updateIcon() {
  if (icon) icon.href = import.meta.env.BASE_URL + (tabTheme.matches ? 'favicon-dark.png' : 'favicon.png')
}
updateIcon()
tabTheme.addEventListener('change', updateIcon)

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
