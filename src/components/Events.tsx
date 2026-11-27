import { images, site } from '../config/site.ts'
import { Icon } from './icons.tsx'
import Photo from './Photo.tsx'
import Reveal from './Reveal.tsx'
import SectionHeading from './SectionHeading.tsx'

export default function Events() {
  const { eyebrow, title, items } = site.events
  const photoClass = 'aspect-[8/5] w-full lg:aspect-auto lg:h-full'
  const sizes = '(min-width: 64rem) 35rem, 100vw'
  return (
    <section id="events" aria-labelledby="events-title" className="border-t border-gold/25 bg-black py-20 sm:py-28">
      <div className="shell">
        <SectionHeading id="events-title" eyebrow={eyebrow} title={title} />
        <div className="mt-14 grid items-stretch gap-4 lg:grid-cols-2">
          <Reveal className="grid gap-4 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-2">
            <Photo image={images.hall} ratio={0.62} sizes={sizes} className={photoClass} />
            <Photo image={images.stage} ratio={0.62} sizes={sizes} className={photoClass} />
          </Reveal>
          <ul className="flex flex-col justify-center border border-white/15 px-6 py-4 sm:px-10">
            {items.map((item) => (
              <li key={item.label} className="flex items-center gap-5 border-b border-gold/30 py-5 last:border-b-0">
                <span className="text-gold"><Icon name={item.icon} className="size-6" /></span>
                <span className="text-base tracking-wide sm:text-lg">{item.label}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
