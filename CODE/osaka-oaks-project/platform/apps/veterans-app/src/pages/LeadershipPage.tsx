import { motion } from 'framer-motion'
import { Award, Globe2, Mail, ShieldCheck, Target } from 'lucide-react'
import { Link } from 'react-router-dom'
import { ExecutivePortrait } from '@/components/leadership/ExecutivePortrait'

const strengths = [
  { icon: ShieldCheck, title: 'Mission-driven security', text: 'Military discipline applied to cybersecurity, compliance, and dependable delivery.' },
  { icon: Globe2, title: 'U.S.–Japan perspective', text: 'Bilingual, cross-cultural leadership connecting American and Japanese partners.' },
  { icon: Award, title: 'Federal readiness', text: 'Leadership informed by SDVOSB certification, SAM.gov registration, and government requirements.' },
  { icon: Target, title: 'Technical execution', text: 'Hands-on direction across secure architecture, cloud infrastructure, risk, and modernization.' },
]

export function LeadershipPage() {
  return (
    <main className="min-h-screen bg-white pt-16">
      <section className="bg-osaka-navy py-20 text-osaka-light-blue">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-[0.9fr_1.1fr] lg:px-8">
          <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }}>
            <ExecutivePortrait className="aspect-[4/5] rounded-xl border-4 border-osaka-gold shadow-2xl" />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <p className="mb-4 text-xs font-bold uppercase tracking-[0.28em] text-osaka-gold">Executive leadership</p>
            <h1 className="text-4xl font-black sm:text-5xl">Jarrel Spiller</h1>
            <p className="mt-3 text-xl font-semibold text-osaka-gold">Founder, CEO & Chief Technical Officer</p>
            <p className="mt-6 max-w-3xl text-lg leading-8 text-osaka-light-blue/80">
              Jarrel Spiller leads Osaka Oaks LLC at the intersection of military service, cybersecurity,
              federal contracting, and international partnership. As a U.S. Marine Corps veteran and
              technology executive, he brings mission focus and practical technical leadership to every engagement.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <a href="mailto:jarrel.spiller@osakaoaks.org" className="inline-flex items-center rounded-md bg-osaka-gold px-5 py-3 font-bold text-osaka-navy hover:bg-osaka-gold/90">
                <Mail className="mr-2 h-4 w-4" /> Contact Jarrel
              </a>
              <Link to="/about" className="rounded-md border border-osaka-gold px-5 py-3 font-bold text-osaka-light-blue hover:bg-osaka-gold/10">About Osaka Oaks</Link>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-12 lg:grid-cols-[1.1fr_0.9fr]">
            <article>
              <p className="text-xs font-bold uppercase tracking-[0.25em] text-osaka-gold">Biography</p>
              <h2 className="mt-3 text-3xl font-black text-osaka-navy">Service, technology, and global reach</h2>
              <div className="mt-6 space-y-5 text-lg leading-8 text-gray-700">
                <p>Jarrel founded Osaka Oaks to deliver secure, contract-ready technology and advisory services with the accountability expected of mission-critical organizations.</p>
                <p>His background spans defense and cybersecurity, enterprise IT, cloud infrastructure, federal compliance, and cross-border advisory. His English and Japanese capabilities support teams navigating relationships and operations between the United States and Japan.</p>
                <p>As CEO and Chief Technical Officer, Jarrel sets company strategy while remaining closely involved in solution architecture, risk management, technical quality, and client outcomes.</p>
              </div>
            </article>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1">
              {strengths.map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border border-osaka-navy/10 bg-gray-50 p-5">
                  <Icon className="h-6 w-6 text-osaka-gold" />
                  <h3 className="mt-3 font-bold text-osaka-navy">{title}</h3>
                  <p className="mt-1 text-sm leading-6 text-gray-600">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  )
}
