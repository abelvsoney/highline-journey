import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { RideProvider } from './state/RideStore'
import './styles/base.css'
import App from './App'
import './media/booking.css'
import './media/welcome.css'
import './styles/travel.css'
import './styles/night.css'

createRoot(document.getElementById('root')!).render(
  <BrowserRouter>
    <RideProvider>
      <App />
    </RideProvider>
  </BrowserRouter>,
)
