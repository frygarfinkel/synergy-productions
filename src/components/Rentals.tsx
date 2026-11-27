import { ArrowRight, Check, Plus } from 'lucide-react'
import { equipmentCategories, images, site } from '../config/site.ts'
import { isEquipmentAdded, toggleEquipmentCard } from '../lib/inquiry.ts'
import { useInquiry } from '../state/InquiryContext.tsx'
import { Icon } from './icons.tsx'
import Photo from './Photo.tsx'
import Reveal from './Reveal.tsx'
import SectionHeading from './SectionHeading.tsx'

export default function Rentals() {
  const [draft, setDraft] = useInquiry()
  const { eyebrow, title, intro, addLabel, addedLabel, continueLabel, countLabel } = site.rentals
  const count = equipmentCategories.filter((c) => isEquipmentAdded(draft, c.id)).length

  return (
    <section id="rentals" aria-labelledby="rentals-title" className="on-light bg-paper py-20 sm:py-28">
      <div className="shell">
        <SectionHeading id="rentals-title" eyebrow={eyebrow} title={title} intro={intro} />
        <Reveal className="mt-12">
          <Photo image={images.mixingDesk} ratio={0.42} sizes="(min-width: 72rem) 70rem, 100vw" className="aspect-[16/9] w-full sm:aspect-[12/5]" />
        </Reveal>
        <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {equipmentCategories.map((category) => {
            const added = isEquipmentAdded(draft, category.id)
            return (
              <li key={category.id}>
                <article className={`flex h-full flex-col border bg-white p-6 transition-colors ${added ? 'border-gold-deep' : 'border-black/10'}`}>
                  <span className="text-gold-deep"><Icon name={category.icon} /></span>
                  <h3 className="mt-4 text-lg font-semibold">{category.label}</h3>
                  <p className="mt-2 mb-5 text-sm leading-relaxed text-black/70">{category.text}</p>
                  <button
                    type="button"
                    aria-pressed={added}
                    onClick={() => setDraft((d) => toggleEquipmentCard(d, category.id))}
                    className={`btn mt-auto w-full ${added ? 'btn-dark' : 'btn-outline'}`}
                  >
                    {added ? <Check className="size-4 text-gold" aria-hidden="true" /> : <Plus className="size-4" aria-hidden="true" />}
                    {added ? addedLabel : addLabel}
                    <span className="sr-only">: {category.label}</span>
                  </button>
                </article>
              </li>
            )
          })}
        </ul>
        <div className="mt-8 flex min-h-[3.25rem] justify-center" aria-live="polite">
          {count > 0 && (
            <a href="#inquiry" className="btn btn-gold">
              {continueLabel} ({count} {countLabel})
              <ArrowRight className="size-4" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>
    </section>
  )
}
