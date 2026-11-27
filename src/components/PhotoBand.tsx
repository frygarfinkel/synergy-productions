import { images, site } from '../config/site.ts'
import Photo from './Photo.tsx'
import Reveal from './Reveal.tsx'

export default function PhotoBand() {
  return (
    <div className="relative isolate flex min-h-[22rem] items-center justify-center border-y border-gold/40 bg-black sm:min-h-[28rem]">
      <Photo image={images.orchestra} ratio={0.6} className="absolute inset-0 -z-20 size-full" />
      <div className="absolute inset-0 -z-10 bg-black/65" aria-hidden="true" />
      <Reveal className="shell py-16 text-center">
        <p className="mx-auto max-w-2xl font-serif text-2xl italic leading-snug text-balance sm:text-4xl">{site.band.quote}</p>
      </Reveal>
    </div>
  )
}
