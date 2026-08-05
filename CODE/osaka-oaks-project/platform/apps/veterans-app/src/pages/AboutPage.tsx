import { motion } from 'framer-motion'
import { Shield, Globe, Award, TrendingUp, MapPin, Phone, Mail, Building2 } from 'lucide-react'
import { Card, CardContent } from '@/components/ui/card'
import { ExecutivePortrait } from '@/components/leadership/ExecutivePortrait'

export function AboutPage() {
  const credentials = [
    { icon: Shield, label: 'U.S. Marine Corps Veteran', color: 'text-blue-600' },
    { icon: Award, label: 'Active Security Clearance', color: 'text-green-600' },
    { icon: Globe, label: 'Bilingual — English / Japanese', color: 'text-purple-600' },
    { icon: TrendingUp, label: '15+ years defense & cybersecurity', color: 'text-orange-600' },
  ]

  const expertise = [
    'Cybersecurity & Risk Management',
    'Defense & Government Contracting',
    'U.S.–Japan Cross-Border Advisory',
    'NIST 800-171 & CMMC Compliance',
    'IT System Architecture',
    'Federal Grant Writing',
    'Cloud Infrastructure (AWS, Azure, GCP)',
    'Business English Training',
  ]

  const milestones = [
    { year: '2008', title: 'U.S. Marine Corps Service', description: 'Served with honor and distinction' },
    { year: '2012', title: 'Technology Career Begins', description: 'Enterprise IT & cybersecurity roles' },
    { year: '2018', title: 'Security Clearance Obtained', description: 'Active clearance for federal work' },
    { year: '2020', title: 'Japanese Language Proficiency', description: 'Business fluency achieved' },
    { year: '2024', title: 'Osaka Oaks LLC Founded', description: 'SDVOSB federal contractor established' },
    { year: '2027', title: 'SAM.gov Active Registration', description: 'UEI MUGPMK51DFB4, CAGE 11WZ2' },
  ]

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Hero Section */}
      <section className="relative py-24 bg-osaka-navy overflow-hidden">
        <div className="absolute inset-0 bg-[url('/images/pattern.svg')] opacity-5" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-center"
          >
            <div className="inline-block mb-6">
              <span className="text-xs font-bold tracking-widest text-osaka-gold uppercase">
                About
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl md:text-6xl font-black text-osaka-light-blue mb-6">
              Leadership Built on
              <br />
              <span className="text-osaka-gold">Service & Excellence</span>
            </h1>
            <p className="text-xl text-osaka-light-blue/80 max-w-3xl mx-auto">
              Bringing military discipline, technical expertise, and global perspective to
              government and enterprise cybersecurity solutions.
            </p>
          </motion.div>
        </div>
      </section>

      {/* CEO Profile Section */}
      <section className="py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
            {/* Left Column - Photo */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <Card className="border-4 border-osaka-gold overflow-hidden shadow-xl">
                <CardContent className="p-8">
                  <ExecutivePortrait className="aspect-square rounded-lg mb-6 shadow-lg" />
                  <div className="text-center">
                    <h2 className="text-2xl font-black text-osaka-navy mb-2">
                      Jarrel Spiller
                    </h2>
                    <div className="text-sm font-bold tracking-widest text-osaka-gold uppercase mb-3">
                      CEO & Chief Technical Officer
                    </div>
                    <div className="text-gray-600 mb-6">
                      Founder · U.S. Marine Corps Veteran
                    </div>
                    
                    {/* Contact Info */}
                    <div className="space-y-3 text-left border-t border-gray-200 pt-6">
                      <div className="flex items-center space-x-3 text-sm">
                        <Mail className="h-4 w-4 text-osaka-gold" />
                        <span className="text-gray-700">jarrel.spiller@osakaoaks.org</span>
                      </div>
                      <div className="flex items-center space-x-3 text-sm">
                        <Phone className="h-4 w-4 text-osaka-gold" />
                        <span className="text-gray-700">(832) 847-5186</span>
                      </div>
                      <div className="flex items-center space-x-3 text-sm">
                        <MapPin className="h-4 w-4 text-osaka-gold" />
                        <span className="text-gray-700">Austin, Texas</span>
                      </div>
                      <div className="flex items-center space-x-3 text-sm">
                        <Building2 className="h-4 w-4 text-osaka-gold" />
                        <span className="text-gray-700">OSAKA OAKS LLC</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>

            {/* Right Column - Bio & Credentials */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
              className="space-y-8"
            >
              {/* Bio */}
              <div>
                <h3 className="text-2xl font-black text-osaka-navy mb-4">
                  A Marine's Discipline. A Technologist's Vision.
                </h3>
                <div className="space-y-4 text-gray-600">
                  <p>
                    Jarrel Spiller founded Osaka Oaks LLC to bridge the gap between military-grade security
                    discipline and the evolving demands of modern government and enterprise technology. As both
                    CEO and Chief Technical Officer, he brings a unique combination of leadership, hands-on
                    technical expertise, and global perspective.
                  </p>
                  <p>
                    A proud U.S. Marine Corps veteran with active security clearance, Jarrel has spent over
                    15 years in the cybersecurity and defense technology sectors. His bilingual fluency in
                    Japanese and deep understanding of cross-border business dynamics enable Osaka Oaks to
                    serve as a trusted bridge between American defense institutions and Japanese enterprise
                    partners.
                  </p>
                  <p>
                    Under his leadership, Osaka Oaks has achieved Service-Disabled Veteran-Owned Small Business
                    (SDVOSB) certification and maintains active SAM.gov registration, positioning the firm as
                    a qualified partner for federal contract opportunities. Jarrel's commitment to excellence,
                    integrity, and mission success drives every engagement.
                  </p>
                </div>
              </div>

              {/* Credentials */}
              <div>
                <h4 className="text-lg font-bold text-osaka-navy mb-4">Credentials & Expertise</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {credentials.map((credential, index) => (
                    <motion.div
                      key={credential.label}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: index * 0.1 }}
                      className="flex items-center space-x-3 p-3 bg-white border border-gray-200 rounded-lg hover:border-osaka-gold/50 transition-colors"
                    >
                      <div className={`p-2 rounded-lg bg-gray-50 ${credential.color}`}>
                        <credential.icon className="h-5 w-5" />
                      </div>
                      <span className="text-sm font-medium text-gray-700">
                        {credential.label}
                      </span>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Core Expertise */}
              <div>
                <h4 className="text-lg font-bold text-osaka-navy mb-4">Core Expertise</h4>
                <div className="grid grid-cols-2 gap-2">
                  {expertise.map((item, index) => (
                    <motion.div
                      key={item}
                      initial={{ opacity: 0, scale: 0.9 }}
                      whileInView={{ opacity: 1, scale: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.3, delay: index * 0.05 }}
                      className="flex items-start text-sm"
                    >
                      <span className="inline-block w-1.5 h-1.5 rounded-full bg-osaka-gold mt-2 mr-2 flex-shrink-0" />
                      <span className="text-gray-700">{item}</span>
                    </motion.div>
                  ))}
                </div>
              </div>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Career Timeline */}
      <section className="py-24 bg-gradient-to-br from-osaka-navy to-osaka-navy/90">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
            className="text-center mb-12"
          >
            <h2 className="text-3xl sm:text-4xl font-black text-osaka-light-blue mb-4">
              Career Milestones
            </h2>
            <p className="text-osaka-light-blue/70 max-w-2xl mx-auto">
              From military service to federal contracting — a journey of continuous growth and impact.
            </p>
          </motion.div>

          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-1/2 transform -translate-x-1/2 h-full w-1 bg-osaka-gold/30 hidden md:block" />

            <div className="space-y-12">
              {milestones.map((milestone, index) => (
                <motion.div
                  key={milestone.year}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className={`flex flex-col md:flex-row items-center gap-8 ${
                    index % 2 === 0 ? 'md:flex-row-reverse' : ''
                  }`}
                >
                  {/* Content */}
                  <div className="flex-1">
                    <Card className={`bg-white border-2 border-osaka-gold/20 ${
                      index % 2 === 0 ? 'md:text-right' : ''
                    }`}>
                      <CardContent className="p-6">
                        <div className="text-3xl font-black text-osaka-gold mb-2">
                          {milestone.year}
                        </div>
                        <h3 className="text-xl font-bold text-osaka-navy mb-2">
                          {milestone.title}
                        </h3>
                        <p className="text-gray-600">
                          {milestone.description}
                        </p>
                      </CardContent>
                    </Card>
                  </div>

                  {/* Center dot */}
                  <div className="flex-shrink-0 w-4 h-4 rounded-full bg-osaka-gold border-4 border-osaka-navy z-10" />

                  {/* Spacer */}
                  <div className="flex-1 hidden md:block" />
                </motion.div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Mission Statement */}
      <section className="py-24">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <Card className="border-4 border-osaka-gold bg-gradient-to-br from-white to-gray-50">
              <CardContent className="p-12 text-center">
                <h2 className="text-3xl font-black text-osaka-navy mb-6">
                  Mission Statement
                </h2>
                <blockquote className="text-xl text-gray-700 italic leading-relaxed">
                  "To deliver mission-grade cybersecurity and technology solutions with the discipline
                  of military service, the precision of technical excellence, and the cultural intelligence
                  that global engagement demands. We serve those who serve, and we bridge the divide
                  between nations through trust, capability, and shared commitment to security."
                </blockquote>
                <div className="mt-6">
                  <div className="text-sm font-bold text-osaka-gold">— Jarrel Spiller</div>
                  <div className="text-xs text-gray-500">CEO & Chief Technical Officer, Osaka Oaks LLC</div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-24 bg-osaka-navy">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-3xl sm:text-4xl font-black text-osaka-light-blue mb-6">
              Let's Work Together
            </h2>
            <p className="text-lg text-osaka-light-blue/80 mb-8">
              Whether you're a federal agency, prime contractor, or enterprise seeking security
              expertise, Osaka Oaks is ready to support your mission.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href="mailto:jarrel.spiller@osakaoaks.org">
                <button className="px-8 py-4 bg-osaka-gold text-osaka-navy font-bold rounded-lg hover:bg-osaka-gold/90 transition-colors">
                  Schedule a Consultation
                </button>
              </a>
              <a href="/">
                <button className="px-8 py-4 border-2 border-osaka-gold text-osaka-light-blue font-bold rounded-lg hover:bg-osaka-gold/10 transition-colors">
                  View Capabilities
                </button>
              </a>
            </div>
          </motion.div>
        </div>
      </section>
    </div>
  )
}
