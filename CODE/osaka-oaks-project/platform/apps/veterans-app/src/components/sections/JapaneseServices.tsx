import { motion } from 'framer-motion'
import { ColoredHashtag } from '@/components/routing/ColoredHashtag'
import { systemLinks } from '@/lib/systemLinks'

const cards = [
  {
    mark: '壱',
    id: 'jp-cyber',
    title: 'サイバーセキュリティ',
    description:
      'ゼロトラスト設計と継続的なシステム監視で、組織の情報資産を保護します。',
    tag: 'CYBER',
    to: systemLinks.cyber,
    tone: 'cyber' as const,
  },
  {
    mark: '弐',
    id: 'jp-grants',
    title: '補助金申請支援',
    description:
      '各種補助金・助成金の申請手続きを、書類作成から提出まで一貫して支援します。',
    tag: 'CONSULTING',
    to: systemLinks.consulting,
    tone: 'consulting' as const,
  },
  {
    mark: '参',
    id: 'jp-english',
    title: 'ビジネス英語研修',
    description:
      '実務に即した日英ビジネス英語研修で、国際的なコミュニケーション力を養成します。',
    tag: 'GLOBAL',
    to: systemLinks.global,
    tone: 'global' as const,
  },
]

export function JapaneseServices() {
  return (
    <section id="japanese-services" tabIndex={-1} className="py-24 bg-osaka-navy">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-12"
        >
          <p className="text-xs font-bold tracking-[0.2em] text-osaka-gold uppercase mb-3">
            ◆ 日本語でのサービス / SERVICES IN JAPANESE
          </p>
          <h2 className="text-3xl sm:text-4xl font-black text-osaka-gold mb-4">
            大阪オークス合同会社へようこそ
          </h2>
          <p className="max-w-3xl text-osaka-light-blue/85 leading-relaxed">
            私たちは大阪オークス合同会社です。米国海兵隊退役軍人が率いるサイバーセキュリティ・コンサルティング企業として、
            地方自治体、学校法人、および中小企業のデジタルセキュリティ強化と日米間のビジネス支援を専門としております。
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {cards.map((card, index) => (
            <motion.article
              key={card.id}
              id={card.id}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: index * 0.08 }}
              className="rounded-xl border border-osaka-gold/25 border-t-2 border-t-osaka-gold bg-osaka-navy/60 p-6"
            >
              <div className="text-4xl font-black text-osaka-gold mb-4">{card.mark}</div>
              <h3 className="text-xl font-bold text-white mb-3">{card.title}</h3>
              <p className="text-sm text-osaka-light-blue/75 mb-5 leading-relaxed">
                {card.description}
              </p>
              <ColoredHashtag label={card.tag} to={card.to} tone={card.tone} />
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
