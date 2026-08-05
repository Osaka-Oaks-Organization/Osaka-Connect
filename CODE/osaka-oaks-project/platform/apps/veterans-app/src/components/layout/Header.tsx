import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Menu, X, ChevronDown, User, LogOut } from 'lucide-react'
import { useOktaAuth } from '@okta/okta-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

export function Header() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const { oktaAuth, authState } = useOktaAuth()
  const location = useLocation()

  const handleLogout = async () => {
    await oktaAuth.signOut()
  }

  const navigation: Array<{ name: string; href: string; hash?: boolean }> = [
    { name: 'Home', href: '/home' },
    { name: 'About', href: '/home#about', hash: true },
    { name: 'Services', href: '/home#services', hash: true },
    { name: 'Capabilities', href: '/home#capabilities', hash: true },
    { name: 'Industries', href: '/home#industries', hash: true },
    { name: 'Insights', href: '/home#insights', hash: true },
    { name: 'Contact', href: '/home#contact', hash: true },
    { name: 'Veterans portal', href: '/home#portal', hash: true },
  ]

  const isActive = (href: string) => {
    const [pathname, hash = ''] = href.split('#')
    return location.pathname === pathname && location.hash === (hash ? `#${hash}` : '')
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-osaka-navy/95 backdrop-blur-sm border-b border-osaka-gold/20">
      <nav className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/home" className="flex items-center space-x-3">
              <div className="h-10 w-10 rounded-lg bg-osaka-gold/10 border-2 border-osaka-gold flex items-center justify-center">
                <span className="text-xl font-black text-osaka-gold">OO</span>
              </div>
              <div className="hidden sm:block">
                <div className="text-osaka-light-blue font-bold text-lg tracking-wider">
                  OSAKA OAKS
                </div>
                <div className="text-osaka-gold text-xs tracking-widest">
                  SDVOSB FEDERAL CONTRACTOR
                </div>
              </div>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden md:flex md:items-center md:space-x-6">
            {navigation.map((item) => {
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  aria-current={isActive(item.href) ? 'location' : undefined}
                  className={`site-nav-link ${item.hash ? 'hash-link' : ''} ${isActive(item.href) ? 'active' : ''}`}
                >
                  {item.name}
                </Link>
              )
            })}

            {/* User Menu */}
            {authState?.isAuthenticated ? (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="text-osaka-light-blue hover:text-osaka-gold">
                    <User className="h-4 w-4 mr-2" />
                    Account
                    <ChevronDown className="h-4 w-4 ml-2" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56">
                  <DropdownMenuLabel>My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem asChild>
                    <Link to="/profile">Profile</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/dashboard">Dashboard</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem asChild>
                    <Link to="/settings">Settings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout}>
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign Out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <Link to="/login">
                <Button className="bg-osaka-gold text-osaka-navy hover:bg-osaka-gold/90">
                  Sign In
                </Button>
              </Link>
            )}
          </div>

          {/* Mobile menu button */}
          <div className="flex md:hidden">
            <button
              type="button"
              className="text-osaka-light-blue hover:text-osaka-gold"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              <span className="sr-only">Open main menu</span>
              {mobileMenuOpen ? (
                <X className="h-6 w-6" aria-hidden="true" />
              ) : (
                <Menu className="h-6 w-6" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden animate-slide-in-top">
          <div className="space-y-1 px-4 pb-3 pt-2 bg-osaka-navy border-t border-osaka-gold/20">
            {navigation.map((item) => {
              return (
                <Link
                  key={item.name}
                  to={item.href}
                  aria-current={isActive(item.href) ? 'location' : undefined}
                  className={`mobile-nav-link ${item.hash ? 'hash-link' : ''} ${isActive(item.href) ? 'active' : ''}`}
                  onClick={() => setMobileMenuOpen(false)}
                >
                  {item.name}
                </Link>
              )
            })}
            {authState?.isAuthenticated ? (
              <>
                <Link
                  to="/profile"
                  className="block rounded-md px-3 py-2 text-base font-medium text-osaka-light-blue hover:bg-osaka-gold/10 hover:text-osaka-gold"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Profile
                </Link>
                <Link
                  to="/dashboard"
                  className="block rounded-md px-3 py-2 text-base font-medium text-osaka-light-blue hover:bg-osaka-gold/10 hover:text-osaka-gold"
                  onClick={() => setMobileMenuOpen(false)}
                >
                  Dashboard
                </Link>
                <button
                  onClick={() => {
                    handleLogout()
                    setMobileMenuOpen(false)
                  }}
                  className="w-full text-left block rounded-md px-3 py-2 text-base font-medium text-osaka-light-blue hover:bg-osaka-gold/10 hover:text-osaka-gold"
                >
                  Sign Out
                </button>
              </>
            ) : (
              <Link
                to="/login"
                className="block rounded-md px-3 py-2 text-base font-medium bg-osaka-gold text-osaka-navy text-center"
                onClick={() => setMobileMenuOpen(false)}
              >
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  )
}
