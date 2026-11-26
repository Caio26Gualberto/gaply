import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'

import '@fontsource-variable/inter'
import '@fontsource/chakra-petch/500.css'
import '@fontsource/chakra-petch/600.css'
import '@fontsource/chakra-petch/700.css'
import './theme/global.css'

import { App } from './app'
import { AuthProvider } from './auth/auth-provider'
import { AppConfirmHost } from './components/app-confirm-modal'
import { Toaster } from './components/ui/sonner'
import { TooltipProvider } from './components/ui/tooltip'
import './i18n'
import { registerNotificationsFeedback } from './notifications-feedback'

registerNotificationsFeedback()

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <TooltipProvider delayDuration={200}>
      <Toaster position="top-right" richColors />
      <AppConfirmHost />
      <BrowserRouter>
        <AuthProvider>
          <App />
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </StrictMode>,
)
