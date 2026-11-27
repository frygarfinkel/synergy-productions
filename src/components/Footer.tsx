import { site } from '../config/site.ts'
import { whatsappUrl } from '../lib/inquiry.ts'
import Wordmark from './Wordmark.tsx'
import Tagline from './Tagline.tsx'
import { WhatsAppIcon } from './icons.tsx'

export default function Footer() {
  const { thanks, contactLabel, rights } = site.footer
  return (
    <footer className="border-t-2 border-gold bg-black px-5 pt-16 pb-28 text-center">
      <Wordmark className="text-[clamp(1.5rem,7vw,2.4rem)]" />
      <Tagline className="mx-auto mt-7 max-w-2xl text-xs text-white/70" />
      <p className="mt-8">
        <a
          href={whatsappUrl(site.floatingWhatsApp.message)}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center gap-2.5 text-sm transition-colors hover:text-gold"
        >
          <WhatsAppIcon className="size-5 text-gold" />
          {contactLabel}: {site.whatsappDisplay}
        </a>
      </p>
      <p className="mx-auto mt-6 max-w-md font-serif text-lg italic text-white/90">{thanks}</p>
      <p className="mt-8 text-xs text-white/60" suppressHydrationWarning>
        © {new Date().getFullYear()} {site.name}. {rights}
      </p>
    </footer>
  )
}
