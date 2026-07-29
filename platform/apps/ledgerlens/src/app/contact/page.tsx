export default function ContactPage() {
  return (
    <div className="min-h-screen bg-background text-on-background p-8">
      <div className="max-w-2xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">
          Contact Us
        </h1>
        
        <div className="bg-surface-container border border-outline-variant rounded-xl p-8">
          <p className="text-lg text-on-surface-variant mb-8">
            Have questions about LedgerLens? We&apos;re here to help.
          </p>
          
          <div className="space-y-8">
            <div>
              <h3 className="text-xl font-bold text-primary mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined">support</span>
                Support
              </h3>
              <p className="text-on-surface-variant">
                For technical support or questions about your account, 
                please log in and visit the Settings page. Our support 
                team monitors all inquiries and typically responds within 
                24 hours.
              </p>
            </div>
            
            <div>
              <h3 className="text-xl font-bold text-primary mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined">dashboard</span>
                Platform
              </h3>
              <p className="text-on-surface-variant">
                LedgerLens is part of the Osaka Oaks Platform ecosystem, 
                which includes multiple applications for veterans and 
                families. Your account works across all platform apps.
              </p>
            </div>
            
            <div>
              <h3 className="text-xl font-bold text-primary mb-3 flex items-center gap-2">
                <span className="material-symbols-outlined">security</span>
                Security & Privacy
              </h3>
              <p className="text-on-surface-variant">
                We take security seriously. All data is encrypted, and we 
                use enterprise-grade authentication with Okta. Your financial 
                data is protected with Row-Level Security and never shared 
                with third parties.
              </p>
            </div>
            
            <div className="mt-8 pt-8 border-t border-outline-variant">
              <h3 className="text-xl font-bold text-primary mb-4">
                Quick Links
              </h3>
              <div className="grid grid-cols-2 gap-4">
                <a
                  href="/login"
                  className="flex items-center gap-2 text-secondary hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined">login</span>
                  Sign In
                </a>
                <a
                  href="/features"
                  className="flex items-center gap-2 text-secondary hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined">star</span>
                  Features
                </a>
                <a
                  href="/about"
                  className="flex items-center gap-2 text-secondary hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined">info</span>
                  About
                </a>
                <a
                  href="/workspace"
                  className="flex items-center gap-2 text-secondary hover:text-primary transition-colors"
                >
                  <span className="material-symbols-outlined">dashboard</span>
                  Dashboard
                </a>
              </div>
            </div>
            
            <div className="mt-8 pt-8 border-t border-outline-variant text-center">
              <a
                href="/login"
                className="inline-block bg-primary text-on-primary px-8 py-3 rounded-lg font-bold hover:bg-primary-container transition-colors"
              >
                Get Started with LedgerLens
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
