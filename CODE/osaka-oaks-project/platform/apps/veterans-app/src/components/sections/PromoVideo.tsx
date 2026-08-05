import { motion } from 'framer-motion'
import { Card } from '@/components/ui/card'
import { PromoFilmEmbed } from '@/components/video/PromoFilmEmbed'

export function PromoVideo() {
  return (
    <section className="py-24 bg-gradient-to-br from-osaka-navy to-osaka-navy/90">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5 }}
          className="text-center mb-12"
        >
          <div className="inline-block mb-4">
            <span className="text-xs font-bold tracking-widest text-osaka-gold uppercase">
              ◆ Featured Video
            </span>
          </div>
          <h2 className="text-3xl sm:text-4xl font-black text-white mb-6">
            Osaka Oaks:
            <br />
            <span className="text-osaka-gold">Mission-Grade Excellence</span>
          </h2>
          <p className="text-lg text-osaka-light-blue/80 max-w-2xl mx-auto">
            Watch our company overview showcasing our capabilities, credentials, and commitment
            to serving government and enterprise clients.
          </p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="max-w-5xl mx-auto"
        >
          <Card className="overflow-hidden">
            <PromoFilmEmbed title="Osaka Oaks Company Overview" />
            <div className="p-4 bg-white">
              <h3 className="text-lg font-bold text-osaka-navy mb-2">Osaka Oaks Company Overview</h3>
              <p className="text-gray-600 text-sm">
                Learn about our veteran-led team, security clearances, bilingual capabilities, and how we
                deliver mission-grade solutions for federal and enterprise clients.
              </p>
            </div>
          </Card>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, delay: 0.4 }}
          className="mt-12 grid grid-cols-1 md:grid-cols-3 gap-6 max-w-5xl mx-auto"
        >
          <div className="text-center p-6 rounded-lg bg-white/5 border border-osaka-gold/20">
            <div className="text-2xl font-black text-osaka-gold mb-2">SDVOSB</div>
            <div className="text-sm text-osaka-light-blue/80">
              Service-Disabled Veteran-Owned Small Business
            </div>
          </div>
          <div className="text-center p-6 rounded-lg bg-white/5 border border-osaka-gold/20">
            <div className="text-2xl font-black text-osaka-gold mb-2">Cleared</div>
            <div className="text-sm text-osaka-light-blue/80">
              Active Security Clearance for Federal Work
            </div>
          </div>
          <div className="text-center p-6 rounded-lg bg-white/5 border border-osaka-gold/20">
            <div className="text-2xl font-black text-osaka-gold mb-2">Bilingual</div>
            <div className="text-sm text-osaka-light-blue/80">
              English / Japanese Cross-Border Expertise
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  )
}
