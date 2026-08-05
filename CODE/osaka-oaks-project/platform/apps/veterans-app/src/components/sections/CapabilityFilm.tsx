import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ColoredHashtag } from '@/components/routing/ColoredHashtag'
import { PromoFilmEmbed } from '@/components/video/PromoFilmEmbed'
import { systemLinks } from '@/lib/systemLinks'

export function CapabilityFilm() {
  return (
    <section id="capability-film" tabIndex={-1} className="py-24 bg-osaka-navy">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6 mb-10">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="text-xs font-bold tracking-[0.2em] text-osaka-gold uppercase mb-3">
              OSAKA OAKS CAPABILITY FILM
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-white mb-3">
              Veteran-led. Security-focused. Globally connected.
            </h2>
            <p className="text-osaka-light-blue/80 max-w-2xl">
              Watch the presentation covering cybersecurity, business English, regional
              empowerment, and federal credentials.
            </p>
          </motion.div>
          <Link
            to={systemLinks.capabilities}
            className="inline-flex items-center justify-center rounded-lg border border-osaka-gold px-5 py-2.5 text-sm font-semibold text-osaka-gold hover:bg-osaka-gold/10 transition"
          >
            Download 15-slide deck
          </Link>
        </div>

        <div className="mb-6 flex flex-wrap gap-2">
          <ColoredHashtag label="cybersecurity" to={systemLinks.cyber} tone="cyber" />
          <ColoredHashtag label="business-english" to={systemLinks.japanese} tone="global" />
          <ColoredHashtag label="regional-empowerment" to={systemLinks.industries} tone="consulting" />
          <ColoredHashtag label="federal-credentials" to={systemLinks.compliance} tone="compliance" />
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative overflow-hidden rounded-2xl border border-osaka-gold/30"
        >
          <div className="absolute left-4 top-4 z-10 rounded-full bg-osaka-gold/90 px-3 py-1 text-[10px] font-bold tracking-widest text-osaka-navy uppercase">
            Interactive capability video
          </div>
          <PromoFilmEmbed title="Osaka Oaks capability film" className="rounded-2xl" />
        </motion.div>
      </div>
    </section>
  )
}
