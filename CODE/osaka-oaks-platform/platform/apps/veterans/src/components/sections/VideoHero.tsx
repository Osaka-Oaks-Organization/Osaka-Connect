import { motion } from 'framer-motion'
import { ArrowRight, Shield } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { VideoBackground } from '@/components/video/VideoBackground'

export function VideoHero() {
  return (
    <VideoBackground
      videoUrl="/videos/osaka-oaks-promo.mp4"
      posterUrl="/images/hero-poster.jpg"
      overlayOpacity={0.6}
      autoPlay={true}
      loop={true}
      muted={true}
    >
      <div className="flex min-h-screen items-center justify-center px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-4xl text-center">
          {/* SDVOSB Badge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5 }}
            className="mb-8 inline-flex items-center rounded-full border-2 border-osaka-gold bg-osaka-navy/50 backdrop-blur-sm px-6 py-3"
          >
            <Shield className="mr-2 h-5 w-5 text-osaka-gold" />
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
            className="mx-auto max-w-2xl text-lg sm:text-xl text-osaka-light-blue/90 mb-4"
          >
            Cybersecurity, defense consulting, and U.S.–Japan cross-border advisory for
            government and enterprise.
          </motion.p>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.25 }}
            className="mx-auto max-w-2xl text-base text-osaka-light-blue/70 mb-12 italic"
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
                className="bg-osaka-gold text-osaka-navy hover:bg-osaka-gold/90 text-lg px-8 py-6 shadow-2xl"
              >
                Request a Consultation
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link to="/about">
              <Button
                size="lg"
                variant="outline"
                className="border-2 border-osaka-gold text-osaka-light-blue hover:bg-osaka-gold/10 text-lg px-8 py-6 shadow-2xl backdrop-blur-sm"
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
            <div className="rounded-lg border-2 border-osaka-gold/30 bg-osaka-navy/50 backdrop-blur-sm p-6">
              <div className="text-4xl font-black text-osaka-gold mb-2">15+</div>
              <div className="text-sm text-osaka-light-blue/80">
                Years Defense & Cyber Experience
              </div>
            </div>
            <div className="rounded-lg border-2 border-osaka-gold/30 bg-osaka-navy/50 backdrop-blur-sm p-6">
              <div className="text-4xl font-black text-osaka-gold mb-2">Active</div>
              <div className="text-sm text-osaka-light-blue/80">
                Security Clearance
              </div>
            </div>
            <div className="rounded-lg border-2 border-osaka-gold/30 bg-osaka-navy/50 backdrop-blur-sm p-6">
              <div className="text-4xl font-black text-osaka-gold mb-2">2027</div>
              <div className="text-sm text-osaka-light-blue/80">
                SAM.gov Active Through
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </VideoBackground>
  )
}
