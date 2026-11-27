import Reveal from './Reveal.tsx'

interface Props {
  id: string
  eyebrow: string
  title: string
  intro?: string
}

export default function SectionHeading({ id, eyebrow, title, intro }: Props) {
  return (
    <Reveal className="mx-auto max-w-2xl text-center">
      <p className="eyebrow">{eyebrow}</p>
      <h2 id={id} className="mt-4 text-3xl font-semibold leading-tight text-balance sm:text-4xl">{title}</h2>
      <div className="mx-auto mt-6 h-px w-16 bg-gold" aria-hidden="true" />
      {intro && <p className="mt-6 font-light leading-relaxed opacity-80">{intro}</p>}
    </Reveal>
  )
}
