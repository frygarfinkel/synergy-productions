import { site } from '../config/site.ts'
import { Icon } from './icons.tsx'
import Reveal from './Reveal.tsx'
import SectionHeading from './SectionHeading.tsx'

export default function Services() {
  const { eyebrow, title, items } = site.services
  return (
    <section id="services" aria-labelledby="services-title" className="border-t border-gold/25 bg-black py-20 sm:py-28">
      <div className="shell">
        <SectionHeading id="services-title" eyebrow={eyebrow} title={title} />
        <ul className="mt-14 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((item, i) => (
            <li key={item.title}>
              <Reveal delay={(i % 3) * 0.08} className="h-full">
                <article className="h-full border border-white/15 p-7 transition-colors hover:border-gold">
                  <span className="text-gold"><Icon name={item.icon} /></span>
                  <h3 className="mt-5 text-lg font-semibold tracking-wide">{item.title}</h3>
                  <p className="mt-2 text-sm font-light leading-relaxed text-white/75">{item.text}</p>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
