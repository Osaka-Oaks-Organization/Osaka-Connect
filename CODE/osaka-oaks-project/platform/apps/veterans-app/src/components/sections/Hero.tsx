import { motion } from 'framer-motion'
import { ArrowRight, Shield, Award, Users } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'

export function Hero() {
  return (
    <section className="relative min-h-screen flex items-center justify-center bg-gradient-to-br from-osaka-navy via-osaka-navy to-[#133158] overflow-hidden">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-osaka-gold/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-osaka-gold/5 rounded-full blur-3xl animate-pulse delay-1000" />
      </div>

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-32">
        <div className="text-center">
          {/* Badge */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-flex items-center rounded-full border border-osaka-gold/30 bg-osaka-gold/10 px-6 py-2 mb-8"
          >
            <Shield className="h-4 w-4 text-osaka-gold mr-2" />
            <span className="text-sm font-medium text-osaka-gold">
              Service-Disabled Veteran-Owned Small Business
            </span>
          </motion.div>

          {/* Main Heading */}
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-black tracking-tight text-osaka-gold mb-6 leading-tight"
          >
            Veteran-Led.
            <br />
            <span className="text-osaka-light-blue">Security-Cleared.</span>
            <br />
            <span className="text-osaka-light-blue">Globally Connected.</span>
          </motion.h1>

          {/* Subtitle */}
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="mx-auto max-w-2xl text-lg sm:text-xl text-osaka-light-blue/80 mb-4"
          >
            Cybersecurity, defense consulting, and U.S.–Japan cross-border advisory for
            government and enterprise.
          </motion.p>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="mx-auto max-w-2xl text-base text-osaka-light-blue/60 mb-12 italic"
          >
            官公庁・企業向けのサイバーセキュリティ、防衛コンサルティング、日米クロスボーダー支援。
          </motion.p>

          {/* CTA Buttons */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.3 }}
            className="flex flex-col sm:flex-row gap-4 justify-center items-center"
          >
            <Link to="/login">
              <Button
                size="lg"
                className="bg-osaka-gold text-osaka-navy hover:bg-osaka-gold/90 text-lg px-8 py-6"
              >
                Request a Consultation
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/benefits">
              <Button
                size="lg"
                variant="outline"
                className="border-osaka-gold text-osaka-light-blue hover:bg-osaka-gold/10 text-lg px-8 py-6"
              >
                View Capabilities
              </Button>
            </Link>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.4 }}
            className="mt-20 grid grid-cols-1 gap-8 sm:grid-cols-3 max-w-4xl mx-auto"
          >
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <Award className="h-8 w-8 text-osaka-gold" />
              </div>
              <div className="text-3xl font-bold text-osaka-light-blue">10K+</div>
              <div className="text-osaka-light-blue/70">Veterans Served</div>
            </div>
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <Users className="h-8 w-8 text-osaka-gold" />
              </div>
              <div className="text-3xl font-bold text-osaka-light-blue">$50M+</div>
              <div className="text-osaka-light-blue/70">Benefits Secured</div>
            </div>
            <div className="text-center">
              <div className="flex justify-center mb-3">
                <Shield className="h-8 w-8 text-osaka-gold" />
              </div>
              <div className="text-3xl font-bold text-osaka-light-blue">98%</div>
              <div className="text-osaka-light-blue/70">Success Rate</div>
            </div>
          </motion.div>
        </div>
      </div>

      {/* Scroll indicator */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.5, delay: 0.5 }}
        className="absolute bottom-8 left-1/2 transform -translate-x-1/2"
      >
        <div className="flex flex-col items-center">
          <span className="text-osaka-light-blue/50 text-sm mb-2">Scroll to explore</span>
          <div className="w-6 h-10 border-2 border-osaka-gold/30 rounded-full flex justify-center p-1">
            <motion.div
              animate={{ y: [0, 12, 0] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              className="w-1.5 h-1.5 bg-osaka-gold rounded-full"
            />
          </div>
        </div>
      </motion.div>
    </section>
  )
}
