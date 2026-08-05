import { Shield, CheckCircle2, FileCheck, Award, Globe } from 'lucide-react'
import { motion } from 'framer-motion'

export function CredentialsBar() {
  const credentials = [
    {
      icon: Shield,
      label: 'Marine Corps Veteran',
      color: 'text-osaka-gold',
    },
    {
      icon: CheckCircle2,
      label: 'Security Cleared',
      color: 'text-green-400',
    },
    {
      icon: FileCheck,
      label: 'SAM.gov Registered',
      color: 'text-osaka-gold',
    },
    {
      icon: Award,
      label: 'SDVOSB Certified',
      color: 'text-osaka-gold',
    },
    {
      icon: Globe,
      label: 'Bilingual JP / EN',
      color: 'text-osaka-gold',
    },
  ]

  return (
    <section className="bg-white border-y border-osaka-navy/10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex flex-wrap justify-center items-center gap-6 md:gap-12">
          {credentials.map((credential, index) => (
            <motion.div
              key={credential.label}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: index * 0.1 }}
              className="flex items-center space-x-2 group cursor-default"
            >
              <div className="p-2 rounded-lg bg-osaka-navy/5 group-hover:bg-osaka-navy/10 transition-colors">
                <credential.icon className={`h-5 w-5 ${credential.color}`} />
              </div>
              <span className="text-sm font-medium text-osaka-navy group-hover:text-osaka-gold transition-colors">
                {credential.label}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}
