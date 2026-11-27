import { site } from '../config/site.ts'
import Photo from './Photo.tsx'
import Reveal from './Reveal.tsx'
import SectionHeading from './SectionHeading.tsx'

export default function Weddings() {
  const { eyebrow, title, intro, photos, credit, creditUrl } = site.weddings
  return (
    <section id="weddings" aria-labelledby="weddings-title" className="on-light bg-paper py-20 sm:py-28">
      <div className="shell">
        <SectionHeading id="weddings-title" eyebrow={eyebrow} title={title} intro={intro} />
        <ul className="mt-14 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {photos.map((photo, i) => (
            <li key={photo.src}>
              <Reveal delay={(i % 3) * 0.08}>
                <Photo
                  image={photo}
                  ratio={0.667}
                  sizes="(min-width: 64rem) 23rem, (min-width: 40rem) 50vw, 100vw"
                  className="aspect-[3/2] w-full"
                />
              </Reveal>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-center text-sm text-black/70">
          <a href={creditUrl} target="_blank" rel="noopener noreferrer" className="inline-block py-2 underline underline-offset-4">
            {credit}
          </a>
        </p>
      </div>
    </section>
  )
}
