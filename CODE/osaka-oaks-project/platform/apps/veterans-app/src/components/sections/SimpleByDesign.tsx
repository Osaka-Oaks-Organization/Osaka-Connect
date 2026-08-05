import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { systemLinks } from '@/lib/systemLinks'

const steps = [
  {
    n: '01',
    title: 'Sign in securely',
    body: 'Use Okta with modern PKCE authentication.',
  },
  {
    n: '02',
    title: 'Complete your profile',
    body: 'Your record is securely stored in Neon Postgres.',
  },
  {
    n: '03',
    title: 'Take the next step',
    body: 'Open key resources directly from your dashboard.',
  },
]

export function SimpleByDesign() {
  return (
    <>
      <section id="simple-by-design" tabIndex={-1} className="py-24 bg-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="text-xs font-bold tracking-[0.2em] text-osaka-gold uppercase mb-3">
              SIMPLE BY DESIGN
            </p>
            <h2 className="text-3xl sm:text-4xl font-black text-osaka-navy mb-4">
              Secure access. Straightforward action.
            </h2>
            <p className="text-lg text-gray-600">
              Sign in once, see what matters, and move quickly.
            </p>
          </motion.div>

          <div className="space-y-0 divide-y divide-gray-200">
            {steps.map((step, index) => (
              <motion.div
                key={step.n}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.08 }}
                className="flex gap-5 py-6"
              >
                <span className="text-osaka-gold font-black text-lg w-10 shrink-0">
                  {step.n}
                </span>
                <div>
                  <h3 className="font-bold text-osaka-navy mb-1">{step.title}</h3>
                  <p className="text-gray-600 text-sm">{step.body}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section id="contact" tabIndex={-1} className="pb-24 bg-[#f7f4ef]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl bg-osaka-navy px-8 py-10 sm:px-12 sm:py-12 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-8"
          >
            <div>
              <p className="text-xs font-bold tracking-[0.2em] text-osaka-gold uppercase mb-3">
                READY WHEN YOU ARE
              </p>
              <h2 className="text-3xl font-black text-white mb-3">
                Your service continues to matter.
              </h2>
              <p className="text-osaka-light-blue/80 max-w-xl">
                Start with a secure workspace built to respect your time and your story.
              </p>
            </div>
            <Link
              to={systemLinks.login}
              className="inline-flex items-center justify-center rounded-lg bg-osaka-gold px-7 py-3 font-semibold text-osaka-navy hover:bg-osaka-gold/90 transition"
            >
              Sign in to VeteransConnect →
            </Link>
          </motion.div>
        </div>
      </section>
    </>
  )
}
