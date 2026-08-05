import { motion } from 'framer-motion'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ColoredHashtag } from '@/components/routing/ColoredHashtag'
import { systemLinks } from '@/lib/systemLinks'
import type { HashtagTone } from '@/components/routing/ColoredHashtag'

export function MissionServices() {
  const services: Array<{
    number: string
    id: string
    title: string
    description: string
    tag: string
    tone: HashtagTone
    to: string
  }> = [
    {
      number: '01',
      id: 'cyber',
      title: 'Cybersecurity & Risk Management',
      description:
        'Threat assessment, zero-trust architecture, and continuous monitoring built to federal security baselines.',
      tag: 'CYBER',
      tone: 'cyber',
      to: systemLinks.cyber,
    },
    {
      number: '02',
      id: 'consulting',
      title: 'Defense & Government Consulting',
      description:
        'Federal acquisition support, mission readiness, and program advisory for agencies and primes.',
      tag: 'CONSULTING',
      tone: 'consulting',
      to: systemLinks.consulting,
    },
    {
      number: '03',
      id: 'global',
      title: 'U.S.–Japan Cross-Border Advisory',
      description:
        'Bilingual market entry, partnership brokering, and regulatory navigation between the U.S. and Japan.',
      tag: 'GLOBAL',
      tone: 'global',
      to: systemLinks.global,
    },
    {
      number: '04',
      id: 'compliance',
      title: 'Security Clearance & Compliance',
      description:
        'NIST 800-171 and CMMC readiness, audit preparation, and cleared-personnel program support.',
      tag: 'COMPLIANCE',
      tone: 'compliance',
      to: systemLinks.compliance,
    },
  ]

  return (
    <section className="py-24 bg-osaka-navy">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <p className="text-xs font-bold tracking-[0.2em] text-osaka-gold uppercase mb-3">
            WHAT WE DO
          </p>
          <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
            <h2 className="text-3xl sm:text-4xl font-black text-white max-w-xl">
              Mission-grade services, built for the contract.
            </h2>
            <p className="text-osaka-light-blue/80 max-w-md">
              Disciplined delivery from a cleared, bilingual team — calibrated to federal
              standards and global engagement.
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {services.map((service) => (
              <ColoredHashtag
                key={service.tag}
                label={service.tag}
                to={service.to}
                tone={service.tone}
              />
            ))}
          </div>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6">
          {services.map((service, index) => (
            <motion.div
              key={service.number}
              id={service.id}
              tabIndex={-1}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card className="h-full bg-osaka-navy/50 border border-osaka-gold/20 border-t-2 border-t-osaka-gold hover:border-osaka-gold/40 transition-all duration-300 backdrop-blur-sm">
                <CardHeader>
                  <div className="text-4xl font-black text-osaka-gold mb-4">{service.number}</div>
                  <CardTitle className="text-xl text-white mb-2">{service.title}</CardTitle>
                  <CardDescription className="text-osaka-light-blue/70 text-sm">
                    {service.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <ColoredHashtag label={service.tag} to={service.to} tone={service.tone} />
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
