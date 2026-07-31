import { Link } from 'react-router-dom'
import { ArrowRight, TrendingUp, PieChart, FileText, Shield } from 'lucide-react'

export default function HomePage() {
  const features = [
    {
      icon: <TrendingUp className="h-8 w-8 text-primary" />,
      title: 'Financial Tracking',
      description: 'Track income, expenses, and cash flow in real-time'
    },
    {
      icon: <PieChart className="h-8 w-8 text-primary" />,
      title: 'Smart Analytics',
      description: 'Visualize your financial data with advanced analytics'
    },
    {
      icon: <FileText className="h-8 w-8 text-primary" />,
      title: 'Document Processing',
      description: 'Upload and extract data from financial documents'
    },
    {
      icon: <Shield className="h-8 w-8 text-primary" />,
      title: 'Secure & Private',
      description: 'Bank-level security for your financial data'
    }
  ]

  return (
    <div className="space-y-20">
      {/* Hero Section */}
      <section className="text-center space-y-8 py-12">
        <h1 className="text-5xl md:text-6xl font-bold tracking-tight">
          Financial Clarity,
          <span className="text-primary"> Simplified</span>
        </h1>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Track your finances, analyze trends, and make informed decisions with LedgerLens
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
          <Link
            to="/dashboard"
            className="inline-flex items-center px-6 py-3 text-lg font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90 transition-colors"
          >
            Get Started
            <ArrowRight className="ml-2 h-5 w-5" />
          </Link>
          <Link
            to="/features"
            className="inline-flex items-center px-6 py-3 text-lg font-medium border border-border rounded-lg hover:bg-accent transition-colors"
          >
            Learn More
          </Link>
        </div>
      </section>

      {/* Features Section */}
      <section className="space-y-12">
        <h2 className="text-3xl font-bold text-center">Powerful Features</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {features.map((feature, index) => (
            <div
              key={index}
              className="p-6 border rounded-lg hover:shadow-lg transition-shadow bg-card"
            >
              <div className="mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold mb-2">{feature.title}</h3>
              <p className="text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA Section */}
      <section className="bg-primary/5 rounded-2xl p-12 text-center space-y-6">
        <h2 className="text-3xl font-bold">Ready to take control?</h2>
        <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
          Join thousands of users managing their finances with confidence
        </p>
        <Link
          to="/dashboard"
          className="inline-flex items-center px-8 py-4 text-lg font-medium text-primary-foreground bg-primary rounded-lg hover:bg-primary/90 transition-colors"
        >
          Start Your Journey
          <ArrowRight className="ml-2 h-5 w-5" />
        </Link>
      </section>
    </div>
  )
}
