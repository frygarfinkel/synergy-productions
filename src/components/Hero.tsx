import { site } from '../config/site.ts'
import Wordmark from './Wordmark.tsx'
import Tagline from './Tagline.tsx'
import Equalizer from './Equalizer.tsx'

export default function Hero() {
  const { accent, primaryCta, secondaryCta } = site.hero
  return (
    <section id="top" className="flex min-h-svh flex-col items-center justify-center bg-black px-5 pt-24 pb-24 text-center">
      <div className="rise">
        <h1><Wordmark className="text-[clamp(1.9rem,10.4vw,6rem)]" /></h1>
        <p className="mt-8 font-serif text-lg italic text-white/85 sm:text-xl">{accent}</p>
        <Tagline className="mx-auto mt-5 max-w-3xl text-sm text-white/80 sm:text-base" />
      </div>
      <div className="mt-10 w-full">
        <Equalizer />
      </div>
      <div className="mt-10 flex w-full max-w-xs flex-col gap-3 sm:max-w-none sm:flex-row sm:justify-center">
        <a href="#inquiry" className="btn btn-gold">{primaryCta}</a>
        <a href="#services" className="btn btn-outline">{secondaryCta}</a>
      </div>
    </section>
  )
}
