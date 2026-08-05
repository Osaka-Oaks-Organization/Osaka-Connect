import { useState } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Security, SecureRoute, LoginCallback } from '@okta/okta-react'
import { OktaAuth, toRelativeUrl } from '@okta/okta-auth-js'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { oktaConfig } from '@/config/okta.config'
import { Header } from '@/components/layout/Header'
import { Footer } from '@/components/layout/Footer'
import { SplashScreen } from '@/components/sections/SplashScreen'
import { HomePage } from '@/pages/HomePage'
import { AboutPage } from '@/pages/AboutPage'
import { LeadershipPage } from '@/pages/LeadershipPage'
import { LoginPage } from '@/pages/LoginPage'
import { DashboardPage } from '@/pages/DashboardPage'
import { HashScroll } from '@/components/routing/HashScroll'

const oktaAuth = new OktaAuth(oktaConfig)
const queryClient = new QueryClient()

function App() {
  const [showSplash, setShowSplash] = useState(true)

  const restoreOriginalUri = async (_oktaAuth: OktaAuth, originalUri: string) => {
    window.location.replace(
      toRelativeUrl(originalUri || '/home', window.location.origin)
    )
  }

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />
  }

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <HashScroll />
        <Security oktaAuth={oktaAuth} restoreOriginalUri={restoreOriginalUri}>
          <div className="min-h-screen bg-white flex flex-col">
            <Routes>
              {/* Public routes */}
              <Route path="/" element={<Navigate to="/home" replace />} />
              <Route path="/home" element={<><Header /><HomePage /><Footer /></>} />
              <Route path="/services" element={<Navigate to="/home#services" replace />} />
              <Route path="/cyber" element={<Navigate to="/home#cyber" replace />} />
              <Route path="/consulting" element={<Navigate to="/home#consulting" replace />} />
              <Route path="/global" element={<Navigate to="/home#global" replace />} />
              <Route path="/compliance" element={<Navigate to="/home#compliance" replace />} />
              <Route path="/capabilities" element={<Navigate to="/home#capabilities" replace />} />
              <Route path="/industries" element={<Navigate to="/home#industries" replace />} />
              <Route path="/insights" element={<Navigate to="/home#insights" replace />} />
              <Route path="/capability-film" element={<Navigate to="/home#capability-film" replace />} />
              <Route path="/japanese-services" element={<Navigate to="/home#japanese-services" replace />} />
              <Route path="/simple-by-design" element={<Navigate to="/home#simple-by-design" replace />} />
              <Route path="/contact" element={<Navigate to="/home#contact" replace />} />
              <Route path="/veterans-portal" element={<Navigate to="/home#portal" replace />} />
              <Route path="/portal" element={<Navigate to="/home#portal" replace />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/login/callback" element={<LoginCallback />} />
              
              {/* Protected routes */}
              <Route
                path="/dashboard"
                element={
                  <SecureRoute>
                    <Header />
                    <DashboardPage />
                    <Footer />
                  </SecureRoute>
                }
              />
              <Route
                path="/claims"
                element={
                  <SecureRoute>
                    <Header />
                    <PlaceholderPage title="Benefits Claims" subtitle="Track open and closed claims from VA sandbox / Lighthouse" />
                    <Footer />
                  </SecureRoute>
                }
              />
              <Route
                path="/service-history"
                element={
                  <SecureRoute>
                    <Header />
                    <PlaceholderPage title="Service History" subtitle="Eligibility and service periods when assurance is high enough" />
                    <Footer />
                  </SecureRoute>
                }
              />
              <Route
                path="/profile"
                element={
                  <SecureRoute>
                    <Header />
                    <PlaceholderPage title="Profile" subtitle="Shared attributes from Profile Service (person_id)" />
                    <Footer />
                  </SecureRoute>
                }
              />
              <Route
                path="/settings"
                element={
                  <SecureRoute>
                    <Header />
                    <PlaceholderPage title="Settings" subtitle="Account settings and preferences" />
                    <Footer />
                  </SecureRoute>
                }
              />
              
              {/* Public routes with Header and Footer */}
              <Route path="/about" element={<><Header /><AboutPage /><Footer /></>} />
              <Route path="/leadership" element={<><Header /><LeadershipPage /><Footer /></>} />
              <Route path="/benefits" element={<><Header /><PlaceholderPage title="Benefits Overview" subtitle="Letters, deposits, and benefit categories you can open" /><Footer /></>} />
              <Route path="/smoke" element={<><Header /><PlaceholderPage title="System Smoke Test" subtitle="Health check for Profile Service wiring" /><Footer /></>} />
              <Route path="/privacy" element={<><Header /><PlaceholderPage title="Privacy Policy" /><Footer /></>} />
              <Route path="/terms" element={<><Header /><PlaceholderPage title="Terms of Service" /><Footer /></>} />
              
              {/* Catch all */}
              <Route path="*" element={<Navigate to="/home" replace />} />
            </Routes>
          </div>
        </Security>
      </BrowserRouter>
    </QueryClientProvider>
  )
}

function PlaceholderPage({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <div className="flex-1 pt-20 px-4 bg-gray-50">
      <div className="max-w-4xl mx-auto py-12">
        <h1 className="text-4xl font-black text-osaka-navy mb-4">{title}</h1>
        {subtitle && (
          <p className="text-lg text-gray-600 mb-6">{subtitle}</p>
        )}
        <div className="bg-white rounded-lg border-2 border-osaka-gold/20 p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-osaka-gold/10 flex items-center justify-center mx-auto mb-4">
            <span className="text-3xl">🚧</span>
          </div>
          <p className="text-gray-600">This page is under construction. Check back soon!</p>
          <p className="text-sm text-gray-500 mt-2">
            Integration with VA Lighthouse API and Profile Service coming soon.
          </p>
        </div>
      </div>
    </div>
  )
}

export default App
