import { MapPin, Mail, Phone, Globe, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Footer() {
  return (
    <footer className="bg-osaka-navy border-t border-osaka-gold/20">
      {/* Main Footer Content */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Company Info */}
          <div>
            <div className="flex items-center space-x-3 mb-4">
              <div className="h-10 w-10 rounded-lg bg-osaka-gold/10 border-2 border-osaka-gold flex items-center justify-center">
                <span className="text-xl font-black text-osaka-gold">OO</span>
              </div>
              <div>
                <div className="text-osaka-light-blue font-bold text-lg tracking-wider">
                  OSAKA OAKS LLC
                </div>
              </div>
            </div>
            <div className="space-y-2 text-osaka-light-blue/70 text-sm">
              <div className="flex items-center space-x-2">
                <Shield className="h-4 w-4 text-osaka-gold" />
                <span className="font-semibold text-osaka-gold">SDVOSB</span>
              </div>
              <p className="text-xs">
                Service-Disabled Veteran-Owned Small Business
              </p>
            </div>
          </div>

          {/* SAM.gov Registration */}
          <div>
            <h4 className="text-osaka-light-blue font-semibold mb-4 text-sm uppercase tracking-wider">
              Federal Registration
            </h4>
            <div className="space-y-2 text-osaka-light-blue/70 text-sm">
              <div>
                <span className="text-osaka-light-blue/50 text-xs">UEI:</span>
                <div className="font-mono text-osaka-gold">MUGPMK51DFB4</div>
              </div>
              <div>
                <span className="text-osaka-light-blue/50 text-xs">CAGE Code:</span>
                <div className="font-mono text-osaka-gold">11WZ2</div>
              </div>
              <div>
                <span className="text-osaka-light-blue/50 text-xs">Expires:</span>
                <div>Apr 2, 2027</div>
              </div>
              <div>
                <span className="text-osaka-light-blue/50 text-xs">Status:</span>
                <div className="inline-flex items-center space-x-1">
                  <span className="inline-block w-2 h-2 rounded-full bg-green-500"></span>
                  <span className="text-green-400">Active Registration</span>
                </div>
              </div>
            </div>
          </div>

          {/* Contact Information */}
          <div>
            <h4 className="text-osaka-light-blue font-semibold mb-4 text-sm uppercase tracking-wider">
              Contact
            </h4>
            <div className="space-y-3 text-osaka-light-blue/70 text-sm">
              <div className="flex items-start space-x-2">
                <MapPin className="h-4 w-4 text-osaka-gold mt-0.5 flex-shrink-0" />
                <div>
                  <div className="text-xs text-osaka-light-blue/50">Mailing Address</div>
                  <div>700 Crescent View Drive</div>
                  <div>Georgetown, TX 78628</div>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Phone className="h-4 w-4 text-osaka-gold" />
                <a href="tel:832-847-5186" className="hover:text-osaka-gold transition-colors">
                  (832) 847-5186
                </a>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="h-4 w-4 text-osaka-gold" />
                <a href="mailto:melvin.j.spiller@gmail.com" className="hover:text-osaka-gold transition-colors">
                  melvin.j.spiller@gmail.com
                </a>
              </div>
              <div className="flex items-center space-x-2">
                <Globe className="h-4 w-4 text-osaka-gold" />
                <a href="https://osakaoaks.org" target="_blank" rel="noopener noreferrer" className="hover:text-osaka-gold transition-colors">
                  osakaoaks.org
                </a>
              </div>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="text-osaka-light-blue font-semibold mb-4 text-sm uppercase tracking-wider">
              Quick Links
            </h4>
            <div className="space-y-2">
              <Link to="/dashboard" className="block text-osaka-light-blue/70 hover:text-osaka-gold text-sm transition-colors">
                Dashboard
              </Link>
              <Link to="/claims" className="block text-osaka-light-blue/70 hover:text-osaka-gold text-sm transition-colors">
                View Claims
              </Link>
              <Link to="/benefits" className="block text-osaka-light-blue/70 hover:text-osaka-gold text-sm transition-colors">
                Benefits Overview
              </Link>
              <Link to="/service-history" className="block text-osaka-light-blue/70 hover:text-osaka-gold text-sm transition-colors">
                Service History
              </Link>
              <Link to="/profile" className="block text-osaka-light-blue/70 hover:text-osaka-gold text-sm transition-colors">
                Profile
              </Link>
              <Link to="/smoke" className="block text-osaka-light-blue/70 hover:text-osaka-gold text-sm transition-colors">
                System Health
              </Link>
            </div>
          </div>
        </div>

        {/* Additional Info */}
        <div className="mt-8 pt-8 border-t border-osaka-gold/20">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-osaka-light-blue/50">
            <div>
              <span className="font-semibold text-osaka-light-blue">Entity Start:</span> July 2, 2024
            </div>
            <div>
              <span className="font-semibold text-osaka-light-blue">Congressional District:</span> Texas 35
            </div>
            <div>
              <span className="font-semibold text-osaka-light-blue">Entity Type:</span> Limited Liability Company
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Bar */}
      <div className="bg-osaka-navy/95 border-t border-osaka-gold/20 py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center space-y-4 md:space-y-0">
            <div className="text-center md:text-left text-osaka-light-blue/70 text-sm">
              <p>&copy; 2024-2027 Osaka Oaks LLC. All rights reserved.</p>
              <p className="text-xs mt-1">
                Verified through Login.gov / ID.me and VA Lighthouse API
              </p>
            </div>
            <div className="flex items-center space-x-4 text-xs text-osaka-light-blue/50">
              <Link to="/privacy" className="hover:text-osaka-gold transition-colors">Privacy Policy</Link>
              <span>•</span>
              <Link to="/terms" className="hover:text-osaka-gold transition-colors">Terms of Service</Link>
              <span>•</span>
              <a href="https://sam.gov/entity/MUGPMK51DFB4" target="_blank" rel="noopener noreferrer" className="hover:text-osaka-gold transition-colors">
                SAM.gov Record
              </a>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
