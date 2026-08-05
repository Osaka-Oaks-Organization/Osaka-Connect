import { Hero } from '@/components/sections/Hero'
import { CredentialsBar } from '@/components/sections/CredentialsBar'
import { MissionServices } from '@/components/sections/MissionServices'
import { PromoVideo } from '@/components/sections/PromoVideo'
import { Leadership } from '@/components/sections/Leadership'
import { ServicesSection } from '@/components/sections/ServicesSection'
import { VideoShowcase } from '@/components/sections/VideoShowcase'
import { CapabilitiesStatement } from '@/components/sections/CapabilitiesStatement'
import { JapaneseServices } from '@/components/sections/JapaneseServices'
import { CapabilityFilm } from '@/components/sections/CapabilityFilm'
import { SimpleByDesign } from '@/components/sections/SimpleByDesign'
import { motion } from 'framer-motion'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard,
  FileText,
  Award,
  History,
  User,
  Activity,
} from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ColoredHashtag } from '@/components/routing/ColoredHashtag'
import { systemLinks } from '@/lib/systemLinks'

export function HomePage() {
  const features = [
    {
      icon: LayoutDashboard,
      title: 'Dashboard',
      description: 'Status at a glance — claims, confirmation, and next steps.',
      href: systemLinks.dashboard,
      linkLabel: 'Open dashboard →',
      tag: 'dashboard',
      protected: true,
    },
    {
      icon: FileText,
      title: 'Benefits claims',
      description: 'Track open and closed claims from VA sandbox and Lighthouse.',
      href: systemLinks.claims,
      linkLabel: 'Open benefits claims →',
      tag: 'claims',
      protected: true,
    },
    {
      icon: Award,
      title: 'Benefits overview',
      description: 'Letters, deposits, and benefit categories you can open.',
      href: systemLinks.benefits,
      linkLabel: 'Open benefits overview →',
      tag: 'benefits',
      protected: false,
    },
    {
      icon: History,
      title: 'Service history',
      description: 'Eligibility and service periods when assurance is high enough.',
      href: systemLinks.serviceHistory,
      linkLabel: 'Open service history →',
      tag: 'service-history',
      protected: true,
    },
    {
      icon: User,
      title: 'Profile',
      description: 'Shared attributes from the platform Profile Service.',
      href: systemLinks.profile,
      linkLabel: 'Open profile →',
      tag: 'profile',
      protected: true,
    },
    {
      icon: Activity,
      title: 'System smoke',
      description: 'Health check for Profile Service and database wiring.',
      href: systemLinks.smoke,
      linkLabel: 'Open system smoke →',
      tag: 'smoke',
      protected: false,
    },
  ]

  return (
    <div className="min-h-screen">
      <div id="home" tabIndex={-1}>
        <Hero />
      </div>

      <CredentialsBar />

      <div id="about" tabIndex={-1}>
        <PromoVideo />
      </div>

      <div id="services" tabIndex={-1}>
        <MissionServices />
      </div>

      <section id="portal" tabIndex={-1} className="py-24 bg-[#f7f4ef]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mb-10"
          >
            <p className="text-xs font-bold tracking-[0.2em] text-osaka-gold uppercase mb-3">
              VETERANSCONNECT
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-osaka-navy mb-2">
              What you can do in the portal.
            </h2>
            <p className="text-lg text-gray-600 mb-5">
              Everything is one to three clicks from home.
            </p>
            <div className="flex flex-wrap gap-2">
              <ColoredHashtag label="dashboard" to={systemLinks.dashboard} tone="portal" />
              <ColoredHashtag label="claims" to={systemLinks.claims} tone="portal" />
              <ColoredHashtag label="benefits" to={systemLinks.benefits} tone="portal" />
              <ColoredHashtag label="service-history" to={systemLinks.serviceHistory} tone="portal" />
              <ColoredHashtag label="profile" to={systemLinks.profile} tone="portal" />
              <ColoredHashtag label="smoke" to={systemLinks.smoke} tone="portal" />
            </div>
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.45, delay: index * 0.06 }}
              >
                <Card className="h-full border border-gray-200 hover:border-osaka-gold/50 hover:shadow-lg transition">
                  <CardHeader>
                    <div className="w-10 h-10 rounded-md bg-osaka-gold/15 text-osaka-gold flex items-center justify-center mb-3">
                      <feature.icon className="h-5 w-5" />
                    </div>
                    <CardTitle className="text-osaka-navy text-lg">{feature.title}</CardTitle>
                    <CardDescription className="text-gray-600">
                      {feature.description}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="flex items-center justify-between gap-3">
                    <Link
                      to={feature.href}
                      className="text-sm font-semibold text-osaka-gold hover:underline"
                    >
                      {feature.linkLabel}
                    </Link>
                    <ColoredHashtag label={feature.tag} to={feature.href} tone="portal" />
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <CapabilityFilm />

      <div id="insights" tabIndex={-1}>
        <VideoShowcase />
      </div>

      <div id="leadership" tabIndex={-1}>
        <Leadership />
      </div>

      <JapaneseServices />

      <div id="industries" tabIndex={-1}>
        <ServicesSection />
      </div>

      <div id="capabilities" tabIndex={-1}>
        <CapabilitiesStatement />
      </div>

      <SimpleByDesign />
    </div>
  )
}
