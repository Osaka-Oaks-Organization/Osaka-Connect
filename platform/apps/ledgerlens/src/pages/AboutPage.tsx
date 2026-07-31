export default function AboutPage() {
  return (
    <div className="max-w-3xl mx-auto space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-4xl md:text-5xl font-bold">About LedgerLens</h1>
        <p className="text-xl text-muted-foreground">
          Empowering financial clarity through innovative technology
        </p>
      </div>

      <div className="prose dark:prose-invert max-w-none space-y-6">
        <section className="p-8 border rounded-xl bg-card">
          <h2 className="text-2xl font-bold mb-4">Our Mission</h2>
          <p className="text-muted-foreground leading-relaxed">
            At LedgerLens, we believe that everyone deserves clear insights into their financial health.
            Our mission is to make financial management accessible, intuitive, and powerful for individuals
            and businesses alike.
          </p>
        </section>

        <section className="p-8 border rounded-xl bg-card">
          <h2 className="text-2xl font-bold mb-4">What We Do</h2>
          <p className="text-muted-foreground leading-relaxed mb-4">
            LedgerLens provides a comprehensive financial management platform that combines:
          </p>
          <ul className="space-y-2 text-muted-foreground">
            <li className="flex items-start">
              <span className="mr-2">•</span>
              <span>Intelligent expense tracking and categorization</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2">•</span>
              <span>Advanced analytics and forecasting tools</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2">•</span>
              <span>Automated document processing and data extraction</span>
            </li>
            <li className="flex items-start">
              <span className="mr-2">•</span>
              <span>Secure, privacy-first architecture</span>
            </li>
          </ul>
        </section>

        <section className="p-8 border rounded-xl bg-card">
          <h2 className="text-2xl font-bold mb-4">Our Technology</h2>
          <p className="text-muted-foreground leading-relaxed">
            Built with modern technologies including React, TypeScript, and cutting-edge AI,
            LedgerLens delivers a fast, reliable, and secure experience. We use industry-standard
            encryption and follow best practices to ensure your financial data remains private and protected.
          </p>
        </section>
      </div>
    </div>
  )
}
