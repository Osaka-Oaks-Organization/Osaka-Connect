import { Check } from 'lucide-react'

export default function FeaturesPage() {
  const features = [
    {
      title: 'Real-Time Tracking',
      description: 'Monitor your income and expenses as they happen with live updates',
      items: ['Automatic categorization', 'Smart notifications', 'Multi-currency support']
    },
    {
      title: 'Advanced Analytics',
      description: 'Gain insights into your spending patterns with powerful visualizations',
      items: ['Interactive charts', 'Trend analysis', 'Custom reports', 'Budget forecasting']
    },
    {
      title: 'Document Processing',
      description: 'Extract data from receipts, invoices, and bank statements automatically',
      items: ['OCR technology', 'PDF parsing', 'Batch processing', 'Data validation']
    },
    {
      title: 'Security First',
      description: 'Your financial data is protected with industry-leading security',
      items: ['Bank-level encryption', 'Two-factor authentication', 'Privacy controls', 'Regular backups']
    }
  ]

  return (
    <div className="space-y-12">
      <div className="text-center space-y-4">
        <h1 className="text-4xl md:text-5xl font-bold">Features</h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Everything you need to manage your finances effectively
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        {features.map((feature, index) => (
          <div key={index} className="p-8 border rounded-xl bg-card hover:shadow-xl transition-shadow">
            <h2 className="text-2xl font-bold mb-3">{feature.title}</h2>
            <p className="text-muted-foreground mb-6">{feature.description}</p>
            <ul className="space-y-3">
              {feature.items.map((item, i) => (
                <li key={i} className="flex items-center space-x-3">
                  <Check className="h-5 w-5 text-primary flex-shrink-0" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  )
}
