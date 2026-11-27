import { site } from '../config/site.ts'
import Reveal from './Reveal.tsx'
import SectionHeading from './SectionHeading.tsx'

export default function HowItWorks() {
  const { eyebrow, title, steps } = site.how
  return (
    <section id="how" aria-labelledby="how-title" className="bg-black py-20 sm:py-28">
      <div className="shell">
        <SectionHeading id="how-title" eyebrow={eyebrow} title={title} />
        <ol className="mt-14 grid gap-10 md:grid-cols-3">
          {steps.map((step, i) => (
            <li key={step.title}>
              <Reveal delay={i * 0.12} className="border-t border-gold/60 pt-6 text-center md:text-left">
                <p className="font-serif text-3xl italic text-gold" aria-hidden="true">{i + 1}</p>
                <h3 className="mt-3 text-lg font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm font-light leading-relaxed text-white/75">{step.text}</p>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}
