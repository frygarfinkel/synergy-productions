import {
  Building2, Cable, Disc3, Heart, Lightbulb, MicVocal, MonitorPlay, Music, Package,
  PartyPopper, Projector, SlidersVertical, Speaker, Star, Trophy, Users, type LucideIcon,
} from 'lucide-react'

/** Icon names that can be used in the config file. */
const icons: Record<string, LucideIcon> = {
  building: Building2, cable: Cable, disc: Disc3, heart: Heart, light: Lightbulb, mic: MicVocal,
  monitor: MonitorPlay, music: Music, package: Package, party: PartyPopper, projector: Projector,
  sliders: SlidersVertical, speaker: Speaker, star: Star, trophy: Trophy, users: Users,
}

export function Icon({ name, className = 'size-7' }: { name: string; className?: string }) {
  const Component = icons[name] ?? Music
  return <Component className={className} strokeWidth={1.25} aria-hidden="true" />
}

export function WhatsAppIcon({ className = 'size-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15.02L2 22l5.1-1.5A9.96 9.96 0 1 0 12.04 2Zm0 18.13c-1.5 0-2.97-.4-4.25-1.17l-.3-.18-3.03.89.9-2.95-.2-.31a8.2 8.2 0 1 1 6.88 3.72Zm4.5-6.14c-.25-.12-1.46-.72-1.69-.8-.22-.09-.39-.13-.55.12-.17.25-.64.8-.78.96-.14.17-.29.19-.54.07-.25-.13-1.04-.39-1.99-1.23a7.4 7.4 0 0 1-1.37-1.71c-.14-.25-.02-.38.11-.5.11-.11.25-.29.37-.43.12-.15.16-.25.25-.42.08-.16.04-.31-.02-.43-.07-.13-.56-1.35-.77-1.84-.2-.49-.4-.42-.55-.43h-.47c-.17 0-.43.06-.66.31-.22.25-.86.84-.86 2.06s.88 2.39 1 2.55c.13.17 1.74 2.65 4.2 3.72.59.25 1.05.4 1.4.52.59.18 1.13.16 1.55.1.47-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.26Z" />
    </svg>
  )
}
