import { useState } from 'react'

interface ExecutivePortraitProps {
  className?: string
}

const PORTRAIT_CANDIDATES = [
  '/assets/images/leadership/jarrel-spiller-ceo.webp',
  '/assets/images/leadership/jarrel-spiller-ceo.jpg',
]

export function ExecutivePortrait({ className = '' }: ExecutivePortraitProps) {
  const [srcIndex, setSrcIndex] = useState(0)
  const src = PORTRAIT_CANDIDATES[srcIndex]

  if (!src) {
    return (
      <div className={`relative overflow-hidden bg-osaka-navy ${className}`}>
        <div
          className="flex h-full w-full items-center justify-center bg-gradient-to-br from-osaka-navy to-[#17345a]"
          role="img"
          aria-label="Jarrel Spiller portrait placeholder"
        >
          <div className="flex h-32 w-32 items-center justify-center rounded-full border-4 border-osaka-gold text-5xl font-black text-osaka-gold">
            JS
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className={`relative overflow-hidden bg-osaka-navy ${className}`}>
      <img
        src={src}
        alt="Jarrel Spiller, founder, CEO and Chief Technical Officer of Osaka Oaks LLC"
        className="h-full w-full object-cover object-center"
        onError={() => setSrcIndex((i) => i + 1)}
      />
    </div>
  )
}
