import { useOktaAuth } from '@okta/okta-react'
import { Navigate } from 'react-router-dom'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Shield, Lock, CheckCircle } from 'lucide-react'

export function LoginPage() {
  const { oktaAuth, authState } = useOktaAuth()

  const handleLogin = async () => {
    await oktaAuth.signInWithRedirect()
  }

  if (authState?.isAuthenticated) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-osaka-navy via-osaka-navy to-[#133158] px-4">
      <div className="w-full max-w-md">
        <Link
          to="/home"
          className="mb-6 inline-flex text-sm font-semibold text-osaka-light-blue/80 hover:text-osaka-gold"
        >
          ← Back home
        </Link>
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-osaka-gold/10 border-2 border-osaka-gold mb-4">
            <span className="text-2xl font-black text-osaka-gold">OO</span>
          </div>
          <h1 className="text-3xl font-black text-osaka-light-blue mb-2">
            Welcome Back
          </h1>
          <p className="text-osaka-light-blue/70">
            Sign in to access your veteran benefits dashboard
          </p>
        </div>

        <Card className="border-2 border-osaka-gold/20">
          <CardHeader>
            <CardTitle className="text-osaka-navy">Secure Login</CardTitle>
            <CardDescription>
              Your information is protected with enterprise-grade security
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-3">
              <div className="flex items-start space-x-3 text-sm">
                <CheckCircle className="h-5 w-5 text-osaka-gold flex-shrink-0 mt-0.5" />
                <span className="text-gray-600">
                  Access your benefits claims and status
                </span>
              </div>
              <div className="flex items-start space-x-3 text-sm">
                <CheckCircle className="h-5 w-5 text-osaka-gold flex-shrink-0 mt-0.5" />
                <span className="text-gray-600">
                  Connect with veteran resources and support
                </span>
              </div>
              <div className="flex items-start space-x-3 text-sm">
                <CheckCircle className="h-5 w-5 text-osaka-gold flex-shrink-0 mt-0.5" />
                <span className="text-gray-600">
                  Track your documents and appointments
                </span>
              </div>
            </div>

            <Button
              onClick={handleLogin}
              className="w-full bg-osaka-gold text-osaka-navy hover:bg-osaka-gold/90 py-6"
              size="lg"
            >
              <Lock className="mr-2 h-5 w-5" />
              Sign In with Okta
            </Button>

            <div className="flex items-center justify-center space-x-2 text-sm text-gray-500">
              <Shield className="h-4 w-4" />
              <span>Protected by Okta Identity Cloud</span>
            </div>
          </CardContent>
        </Card>

        <p className="mt-6 text-center text-sm text-osaka-light-blue/70">
          New user?{' '}
          <button
            onClick={handleLogin}
            className="text-osaka-gold hover:text-osaka-gold/80 font-semibold"
          >
            Create an account
          </button>
        </p>
      </div>
    </div>
  )
}
