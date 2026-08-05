import { motion } from 'framer-motion'
import { FileDown, MapPin } from 'lucide-react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'

export function CapabilitiesStatement() {
  const companyInfo = [
    { label: 'UEI', value: 'MUGPMK51DFB4' },
    { label: 'CAGE CODE', value: '11WZ2' },
  ]

  const status = [
    { label: 'SAM.GOV STATUS', value: 'Active — Expires Apr 2, 2027' },
    { label: 'STATE OF INCORPORATION', value: 'Texas, United States' },
  ]

  const address = {
    label: 'PHYSICAL ADDRESS',
    value: '6212 Belgrave Dr, Austin, Texas 78747',
  }

  const coreCompetencies = [
    'Cybersecurity Consulting',
    'IT System Administration',
    'Business English Training',
    'NIST / CMMC Compliance',
    'Federal Grant Writing',
    'U.S.–Japan Cross-Border Advisory',
  ]

  const differentiators = [
    'SDVOSB · Marine Corps Veteran-Owned',
    'Bilingual English / Japanese',
    'Active Security Clearance',
    '15+ years defense & cyber',
  ]

  return (
    <section className="py-24 bg-osaka-navy">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-4">
            Government-contract ready,
            <br />
            <span className="text-osaka-gold">on one page.</span>
          </h2>
          <Button
            size="lg"
            className="bg-osaka-gold text-osaka-navy hover:bg-osaka-gold/90 mt-6"
          >
            <FileDown className="mr-2 h-5 w-5" />
            Download PDF
          </Button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
        >
          <Card className="bg-white border-4 border-osaka-gold">
            <CardHeader className="border-b-2 border-osaka-navy/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="h-12 w-12 rounded-lg bg-osaka-navy border-2 border-osaka-gold flex items-center justify-center">
                    <span className="text-xl font-black text-osaka-gold">OO</span>
                  </div>
                  <div>
                    <CardTitle className="text-2xl font-black text-osaka-navy">
                      OSAKA OAKS LLC
                    </CardTitle>
                    <div className="text-sm text-gray-600">CAPABILITIES STATEMENT</div>
                  </div>
                </div>
                <div className="text-right text-xs">
                  <div className="font-bold text-osaka-gold">SERVICE-DISABLED VETERAN-OWNED (SDVOSB)</div>
                  <div className="text-osaka-navy">SAM.gov Active · UEI MUGPMK51DFB4</div>
                </div>
              </div>
            </CardHeader>

            <CardContent className="p-8">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                {/* Left Column */}
                <div className="space-y-6">
                  {/* Company Info */}
                  <div>
                    <h3 className="text-xs font-bold tracking-widest text-osaka-gold uppercase mb-3">
                      Company
                    </h3>
                    <div className="text-lg font-bold text-osaka-navy mb-4">Osaka Oaks LLC</div>
                    <div className="space-y-2 text-sm">
                      {companyInfo.map((item) => (
                        <div key={item.label} className="grid grid-cols-2">
                          <span className="text-gray-600 uppercase text-xs font-semibold">{item.label}</span>
                          <span className="font-mono font-bold text-osaka-navy">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Status */}
                  <div>
                    <h3 className="text-xs font-bold tracking-widest text-osaka-gold uppercase mb-3">
                      SAM.GOV Status
                    </h3>
                    <div className="space-y-2 text-sm">
                      {status.map((item) => (
                        <div key={item.label}>
                          <span className="text-gray-600 uppercase text-xs font-semibold block mb-1">
                            {item.label}
                          </span>
                          <span className="text-osaka-navy">{item.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Address */}
                  <div>
                    <h3 className="text-xs font-bold tracking-widest text-osaka-gold uppercase mb-3">
                      {address.label}
                    </h3>
                    <div className="flex items-start space-x-2">
                      <MapPin className="h-4 w-4 text-osaka-gold mt-0.5" />
                      <span className="text-sm text-osaka-navy">{address.value}</span>
                    </div>
                  </div>

                  {/* NAICS Codes */}
                  <div>
                    <h3 className="text-xs font-bold tracking-widest text-osaka-gold uppercase mb-3">
                      NAICS Codes
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {['541512', '541519', '541611', '541690', '561621'].map((code) => (
                        <span
                          key={code}
                          className="px-3 py-1 bg-osaka-navy text-osaka-light-blue font-mono text-xs rounded border border-osaka-gold/30"
                        >
                          {code}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  {/* Core Competencies */}
                  <div>
                    <h3 className="text-xs font-bold tracking-widest text-osaka-gold uppercase mb-3">
                      Core Competencies
                    </h3>
                    <ul className="space-y-2">
                      {coreCompetencies.map((competency) => (
                        <li key={competency} className="flex items-start text-sm">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-osaka-gold mt-2 mr-3 flex-shrink-0" />
                          <span className="text-osaka-navy">{competency}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Differentiators */}
                  <div>
                    <h3 className="text-xs font-bold tracking-widest text-osaka-gold uppercase mb-3">
                      Differentiators
                    </h3>
                    <ul className="space-y-2">
                      {differentiators.map((diff) => (
                        <li key={diff} className="flex items-start text-sm">
                          <span className="inline-block w-1.5 h-1.5 rounded-full bg-green-500 mt-2 mr-3 flex-shrink-0" />
                          <span className="text-osaka-navy">{diff}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  {/* Past Performance */}
                  <div>
                    <h3 className="text-xs font-bold tracking-widest text-osaka-gold uppercase mb-3">
                      Past Performance
                    </h3>
                    <div className="text-sm text-gray-600 italic">Available upon request</div>
                  </div>

                  {/* Point of Contact */}
                  <div>
                    <h3 className="text-xs font-bold tracking-widest text-osaka-gold uppercase mb-3">
                      Point of Contact
                    </h3>
                    <div className="text-sm space-y-1">
                      <div className="font-bold text-osaka-navy">Jarrel Spiller, CEO</div>
                      <div className="text-gray-600">jarrel.spiller@osakaoaks.org</div>
                      <div className="text-gray-600">(832) 847-5186</div>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  )
}
