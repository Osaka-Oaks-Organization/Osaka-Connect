interface PromoFilmEmbedProps {
  title?: string
  className?: string
}

/** Interactive Osaka Oaks promo (Design Canvas / Stage scenes) served from /promo. */
export function PromoFilmEmbed({
  title = 'Osaka Oaks Company Overview',
  className = '',
}: PromoFilmEmbedProps) {
  return (
    <div className={`relative aspect-video overflow-hidden bg-[#060f1f] ${className}`}>
      <iframe
        src="/promo/index.html"
        title={title}
        className="absolute inset-0 h-full w-full border-0"
        allow="autoplay; fullscreen"
        allowFullScreen
        loading="lazy"
      />
    </div>
  )
}
