import { useEffect, useRef, useState } from 'react'
import { Menu, X } from 'lucide-react'
import { site } from '../config/site.ts'
import Wordmark from './Wordmark.tsx'

export default function Nav() {
  const [open, setOpen] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  const { links, cta } = site.nav
  const close = () => setOpen(false)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      menuButton.current?.focus()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="fixed inset-x-0 top-0 z-40 border-b border-gold/30 bg-black/95">
      <div className="shell flex h-[4.5rem] items-center justify-between gap-4">
        <a href="#top" onClick={close} className="py-2">
          <Wordmark small className="text-[1.05rem]" />
        </a>

        <nav aria-label="Main" className="hidden items-center gap-7 lg:flex">
          {links.map((link) => (
            <a key={link.href} href={link.href} className="py-2 text-[0.72rem] font-medium uppercase tracking-[0.2em] transition-colors hover:text-gold">
              {link.label}
            </a>
          ))}
          <a href="#inquiry" className="btn btn-gold !min-h-11 !px-5">{cta}</a>
        </nav>

        <button
          ref={menuButton}
          type="button"
          className="grid size-11 place-items-center lg:hidden"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
        </button>
      </div>

      <nav id="mobile-menu" aria-label="Mobile" hidden={!open} className="border-t border-white/10 bg-black lg:hidden">
        <ul className="shell py-3">
          {links.map((link) => (
            <li key={link.href}>
              <a href={link.href} onClick={close} className="block py-3.5 text-sm uppercase tracking-[0.2em] hover:text-gold">
                {link.label}
              </a>
            </li>
          ))}
          <li className="py-2">
            <a href="#inquiry" onClick={close} className="btn btn-gold w-full">{cta}</a>
          </li>
        </ul>
      </nav>
    </header>
  )
}
