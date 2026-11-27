import { site } from '../config/site.ts'
import Reveal from './Reveal.tsx'
import SectionHeading from './SectionHeading.tsx'

export default function PastWork() {
  const { eyebrow, title, feature, items, artistsLabel, artists } = site.pastWork
  return (
    <section id="work" aria-labelledby="work-title" className="border-t border-gold/25 bg-black py-20 sm:py-28">
      <div className="shell">
        <SectionHeading id="work-title" eyebrow={eyebrow} title={title} />

        <Reveal className="mt-14 border border-gold/60 px-6 py-10 text-center">
          <p className="text-5xl font-semibold tracking-wide text-gold sm:text-6xl">{feature.number}</p>
          <p className="mt-3 text-lg">{feature.caption}</p>
          <p className="mt-3 font-serif text-lg italic text-white/80">{feature.detail}</p>
        </Reveal>

        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {items.map((item, i) => (
            <li key={item.title}>
              <Reveal delay={i * 0.08} className="h-full">
                <article className="h-full border border-white/15 p-7">
                  <h3 className="text-lg font-semibold tracking-wide">{item.title}</h3>
                  <p className="mt-2 text-sm font-light leading-relaxed text-white/75">{item.text}</p>
                </article>
              </Reveal>
            </li>
          ))}
        </ul>

        <Reveal className="mt-14 text-center">
          <h3 className="eyebrow">{artistsLabel}</h3>
          <ul className="mx-auto mt-6 flex max-w-4xl flex-wrap justify-center gap-x-3 gap-y-3">
            {artists.map((artist) => (
              <li key={artist} className="border border-white/20 px-4 py-2 text-sm font-light">{artist}</li>
            ))}
          </ul>
        </Reveal>
      </div>
    </section>
  )
}
