import { motion } from 'framer-motion'
import { Shield, FileText, Globe, Scale } from 'lucide-react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

export function MissionServices() {
  const services = [
    {
      number: '01',
      icon: Shield,
      title: 'Cybersecurity & Risk Management',
      description: 'Threat assessment, zero-trust architecture, and continuous monitoring built to federal security baselines.',
      tag: 'CYBER',
      tagColor: 'text-blue-600',
    },
    {
      number: '02',
      icon: FileText,
      title: 'Defense & Government Consulting',
      description: 'Federal acquisition support, mission readiness, and program advisory for agencies and primes.',
      tag: 'CONSULTING',
      tagColor: 'text-purple-600',
    },
    {
      number: '03',
      icon: Globe,
      title: 'U.S.–Japan Cross-Border Advisory',
      description: 'Bilingual market entry, partnership brokering, and regulatory navigation between the U.S. and Japan.',
      tag: 'GLOBAL',
      tagColor: 'text-green-600',
    },
    {
      number: '04',
      icon: Scale,
      title: 'Security Clearance & Compliance',
      description: 'NIST 800-171 and CMMC readiness, audit preparation, and cleared-personnel program support.',
      tag: 'COMPLIANCE',
      tagColor: 'text-orange-600',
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
          className="text-center mb-4"
        >
          <div className="inline-block mb-4">
            <span className="text-xs font-bold tracking-widest text-osaka-gold uppercase">
              ◆ Service-Disabled Veteran-Owned (SDVOSB) · SAM.gov Active
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-6">
            Mission-grade services,
            <br />
            built for the contract.
          </h2>
          <p className="text-lg text-osaka-light-blue/80 max-w-2xl mx-auto mb-16">
            Disciplined delivery from a cleared, bilingual team — calibrated to federal standards and global engagement.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {services.map((service, index) => (
            <motion.div
              key={service.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
            >
              <Card className="h-full bg-osaka-navy/50 border-2 border-osaka-gold/20 hover:border-osaka-gold/40 transition-all duration-300 backdrop-blur-sm">
                <CardHeader>
                  <div className="flex items-start justify-between mb-4">
                    <div className="text-6xl font-black text-osaka-gold/20">
                      {service.number}
                    </div>
                    <div className="p-3 rounded-lg bg-osaka-gold/10 border border-osaka-gold/20">
                      <service.icon className="h-6 w-6 text-osaka-gold" />
                    </div>
                  </div>
                  <CardTitle className="text-2xl text-white mb-2">
                    {service.title}
                  </CardTitle>
                  <CardDescription className="text-osaka-light-blue/70 text-base">
                    {service.description}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="inline-block">
                    <span className={`text-xs font-bold tracking-widest ${service.tagColor} uppercase`}>
                      {service.tag}
                    </span>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
