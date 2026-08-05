import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'

interface SplashScreenProps {
  onComplete: () => void
}

export function SplashScreen({ onComplete }: SplashScreenProps) {
  const [isVisible, setIsVisible] = useState(true)

  useEffect(() => {
    const timer = setTimeout(() => {
      setIsVisible(false)
      setTimeout(onComplete, 500)
    }, 2500)

    return () => clearTimeout(timer)
  }, [onComplete])

  return (
    <AnimatePresence>
      {isVisible && (
        <motion.div
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.5 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-osaka-navy"
        >
          <div className="text-center">
            {/* Logo Animation */}
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ duration: 0.5 }}
              className="mb-8"
            >
              <div className="relative">
                <motion.div
                  animate={{
                    boxShadow: [
                      '0 0 20px rgba(200, 164, 77, 0.3)',
                      '0 0 40px rgba(200, 164, 77, 0.5)',
                      '0 0 20px rgba(200, 164, 77, 0.3)',
                    ],
                  }}
                  transition={{ duration: 2, repeat: Infinity }}
                  className="w-32 h-32 mx-auto rounded-3xl bg-osaka-navy border-4 border-osaka-gold flex items-center justify-center"
                >
                  <span className="text-6xl font-black text-osaka-gold">OO</span>
                </motion.div>
              </div>
            </motion.div>

            {/* Text Animation */}
            <motion.div
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ duration: 0.5, delay: 0.3 }}
            >
              <h1 className="text-4xl font-black text-osaka-light-blue tracking-wider mb-2">
                OSAKA OAKS
              </h1>
              <p className="text-osaka-gold text-sm tracking-widest font-semibold">
                SDVOSB FEDERAL CONTRACTOR
              </p>
            </motion.div>

            {/* Loading Bar */}
            <motion.div
              initial={{ width: 0 }}
              animate={{ width: '100%' }}
              transition={{ duration: 2, ease: 'easeInOut' }}
              className="mt-12 h-1 bg-osaka-gold mx-auto max-w-xs rounded-full"
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
