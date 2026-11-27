import { useEffect, useRef, useState } from 'react'
import { site } from '../config/site.ts'
import { whatsappUrl } from '../lib/inquiry.ts'
import { WhatsAppIcon } from './icons.tsx'

export default function FloatingWhatsApp() {
  const link = useRef<HTMLAnchorElement>(null)
  /** True while the button would sit on top of the form's Back / Next / Send buttons. */
  const [inTheWay, setInTheWay] = useState(false)

  useEffect(() => {
    const check = () => {
      const own = link.current?.getBoundingClientRect()
      if (!own) return
      const covered = [...document.querySelectorAll('[data-form-actions] > a, [data-form-actions] > button')].some((el) => {
        const r = el.getBoundingClientRect()
        return r.left < own.right && r.right > own.left && r.top < own.bottom && r.bottom > own.top
      })
      setInTheWay(covered)
    }
    // Check on scroll and resize, and when the form changes height (for example, a new step).
    const sizes = new ResizeObserver(check)
    sizes.observe(document.body)
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    check()
    return () => {
      sizes.disconnect()
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [])

  return (
    <a
      ref={link}
      href={whatsappUrl(site.floatingWhatsApp.message)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={site.floatingWhatsApp.label}
      className={`fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 grid size-14 place-items-center rounded-full border border-black bg-gold text-black shadow-lg shadow-black/40 transition-[opacity,visibility,scale] hover:scale-105 ${
        inTheWay ? 'invisible opacity-0' : ''
      }`}
    >
      <WhatsAppIcon className="size-7" />
    </a>
  )
}
