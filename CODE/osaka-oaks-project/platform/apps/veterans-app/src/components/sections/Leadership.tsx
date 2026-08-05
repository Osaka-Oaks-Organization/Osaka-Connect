import { motion } from 'framer-motion'
import { Shield, Globe, Award, TrendingUp } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ExecutivePortrait } from '@/components/leadership/ExecutivePortrait'

export function Leadership() {
  const credentials = [
    { icon: Shield, label: 'U.S. Marine Corps Veteran' },
    { icon: Award, label: 'Active Security Clearance' },
    { icon: Globe, label: 'Bilingual — English / Japanese' },
    { icon: TrendingUp, label: '15+ years in defense & cyber' },
  ]

  const naicsCodes = ['541512', '541519', '541611', '541690', '561621']

  return (
    <section className="py-24 bg-gradient-to-br from-gray-50 to-white">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Column - Image */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="relative">
              <div className="border-4 border-osaka-gold p-8 rounded-lg bg-white shadow-xl">
                {/* CEO Professional Photo */}
                <ExecutivePortrait className="mx-auto mb-6 h-36 w-36 rounded-full border-2 border-osaka-gold shadow-lg" />
                <div className="text-center">
                  <div className="text-lg font-black text-osaka-navy mb-1">
                    Jarrel Spiller
                  </div>
                  <div className="text-xs font-bold tracking-widest text-osaka-gold uppercase mb-2">
                    CEO & Chief Technical Officer
                  </div>
                  <div className="text-sm text-gray-600">
                    Founder · U.S. Marine Corps Veteran
                  </div>
                </div>
              </div>
              {/* Decorative element */}
              <div className="absolute -top-4 -right-4 w-24 h-24 bg-osaka-gold/10 rounded-lg -z-10" />
              <div className="absolute -bottom-4 -left-4 w-24 h-24 bg-osaka-navy/5 rounded-lg -z-10" />
            </div>
          </motion.div>

          {/* Right Column - Content */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="mb-6">
              <span className="text-xs font-bold tracking-widest text-osaka-gold uppercase">
                Leadership
              </span>
            </div>
            <h2 className="text-4xl font-black text-osaka-navy mb-6">
              A Marine's discipline.
              <br />
              <span className="text-osaka-gold">A diplomat's reach.</span>
            </h2>
            <div className="space-y-4 mb-8 text-gray-600">
              <p>
                Jarrel Spiller founded Osaka Oaks to bring military-grade security discipline to the demands
                of modern government and enterprise contracting. A U.S. Marine Corps veteran with active
                clearance and fluency in Japanese, he bridges American defense rigor with the relationships
                and cultural fluency that cross-border work requires.
              </p>
              <p>
                The result is a firm that operates with mission focus, communicates in two languages, and
                meets the documentation and compliance bar that government partners expect.
              </p>
            </div>

            {/* Credentials Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
              {credentials.map((credential, index) => (
                <motion.div
                  key={credential.label}
                  initial={{ opacity: 0, y: 10 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.3, delay: index * 0.1 }}
                  className="flex items-center space-x-3 p-3 bg-white border border-osaka-navy/10 rounded-lg"
                >
                  <div className="p-2 rounded-lg bg-osaka-gold/10">
                    <credential.icon className="h-5 w-5 text-osaka-gold" />
                  </div>
                  <span className="text-sm font-medium text-osaka-navy">
                    {credential.label}
                  </span>
                </motion.div>
              ))}
            </div>

            {/* NAICS Codes */}
            <div>
              <div className="text-xs font-bold tracking-widest text-osaka-navy uppercase mb-3">
                NAICS Codes
              </div>
              <div className="flex flex-wrap gap-2">
                {naicsCodes.map((code, index) => (
                  <motion.div
                    key={code}
                    initial={{ opacity: 0, scale: 0.8 }}
                    whileInView={{ opacity: 1, scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                    className="px-4 py-2 bg-osaka-navy text-osaka-light-blue font-mono text-sm rounded-md border border-osaka-gold/30 hover:border-osaka-gold transition-colors"
                  >
                    {code}
                  </motion.div>
                ))}
              </div>
            </div>
            <Link to="/leadership" className="mt-8 inline-flex rounded-md bg-osaka-gold px-5 py-3 font-bold text-osaka-navy hover:bg-osaka-gold/90">
              Read Jarrel's full biography
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
