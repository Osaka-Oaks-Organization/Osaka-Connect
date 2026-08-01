export default function FeaturesPage() {
  const features = [
    {
      title: 'Track & Forecast',
      description: 'Record income, expenses, and debt. Project 30–90 day cash position from recent averages.',
      icon: '📊',
    },
    {
      title: 'PDF Services',
      description: 'Adobe OCR + Extract pipeline: upload statements, parse text, aggregate dollar amounts into your ledger.',
      icon: '📄',
    },
    {
      title: 'Budget Studio',
      description: 'Weekly, monthly, quarterly, and yearly views with debt-to-income and category breakdowns.',
      icon: '💰',
    },
    {
      title: 'Math Lab',
      description: 'Drop OCR numbers into tables, reclassify flows, and recalculate totals without leaving the app.',
      icon: '🧮',
    },
    {
      title: 'Activity Trail',
      description: 'Every upload, add, and delete is logged so you can audit what changed and when.',
      icon: '📋',
    },
    {
      title: 'Identity-Ready',
      description: 'Hooks into Profile Service for secure authentication with Okta. Multi-app single sign-on ready.',
      icon: '🔐',
    },
    {
      title: 'Real-Time Sync',
      description: 'Your data syncs across all devices in real-time. Access your ledger from anywhere.',
      icon: '🔄',
    },
    {
      title: 'Data Export',
      description: 'Export your data as CSV or PDF for taxes, reporting, or backup purposes.',
      icon: '📤',
    },
    {
      title: 'Multi-Currency',
      description: 'Track transactions in multiple currencies with automatic conversion rates.',
      icon: '💱',
    },
  ];

  return (
    <div className="min-h-screen bg-background text-on-background p-8">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-4xl font-bold text-primary mb-4">
          Features
        </h1>
        <p className="text-xl text-on-surface-variant mb-12">
          Everything you need for financial clarity
        </p>
        
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="bg-surface-container border border-outline-variant rounded-xl p-6 hover:border-primary transition-colors"
            >
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-bold text-primary mb-3">
                {feature.title}
              </h3>
              <p className="text-on-surface-variant">
                {feature.description}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <h2 className="text-3xl font-bold text-primary mb-4">
            Ready to get started?
          </h2>
          <p className="text-xl text-on-surface-variant mb-8">
            Join LedgerLens today and take control of your finances
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <a
              href="/login"
              className="bg-primary text-on-primary px-8 py-3 rounded-lg font-bold hover:bg-primary-container transition-colors"
            >
              Sign In
            </a>
            <a
              href="/about"
              className="bg-surface-container border border-outline-variant text-primary px-8 py-3 rounded-lg font-bold hover:border-primary transition-colors"
            >
              Learn More
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
