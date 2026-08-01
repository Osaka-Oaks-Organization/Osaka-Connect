export default function AboutPage() {
  return (
    <div className="min-h-screen bg-background text-on-background p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-6">
          About LedgerLens
        </h1>
        
        <div className="space-y-6 text-lg text-on-surface-variant">
          <p>
            LedgerLens is a financial clarity tool designed for veterans and 
            households who need trustworthy ledger management without the 
            complexity of traditional spreadsheets.
          </p>
          
          <h2 className="text-2xl font-bold text-primary mt-8 mb-4">
            Key Features
          </h2>
          
          <ul className="space-y-3 list-disc list-inside">
            <li>Track income, expenses, and debt in one place</li>
            <li>Forecast 30-90 day cash position</li>
            <li>PDF OCR with Adobe Services integration</li>
            <li>Weekly to yearly budget views</li>
            <li>Complete activity audit trail</li>
            <li>Secure authentication with Okta</li>
            <li>Row-Level Security for data isolation</li>
            <li>Multi-device synchronization</li>
          </ul>
          
          <h2 className="text-2xl font-bold text-primary mt-8 mb-4">
            Part of Osaka Oaks Platform
          </h2>
          
          <p>
            LedgerLens is part of the multi-app Osaka Oaks Platform, which 
            includes VeteransConnect and Nihongo learning apps. All apps share 
            a unified identity system via Profile Service, allowing you to sign 
            in once and access all your tools.
          </p>
          
          <h2 className="text-2xl font-bold text-primary mt-8 mb-4">
            Built for Privacy & Security
          </h2>
          
          <p>
            Your financial data is protected with enterprise-grade security:
          </p>
          
          <ul className="space-y-3 list-disc list-inside mt-4">
            <li>PostgreSQL with Row-Level Security (RLS)</li>
            <li>OAuth 2.0 authentication via Okta</li>
            <li>Encrypted data at rest and in transit</li>
            <li>Role-based access control (RBAC)</li>
            <li>Complete audit logging</li>
          </ul>
          
          <div className="mt-12 pt-8 border-t border-outline-variant">
            <a
              href="/workspace"
              className="inline-block bg-primary text-on-primary px-6 py-3 rounded-lg font-bold hover:bg-primary-container transition-colors"
            >
              Get Started
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
