import type { CSSProperties } from 'react'

const COUNT = 45

// Fixed numbers (not random) so the pre-built page and the browser match.
const bars = Array.from({ length: COUNT }, (_, i) => {
  const envelope = Math.sin((Math.PI * (i + 1)) / (COUNT + 1))
  const ripple = 0.55 + 0.45 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.45))
  return {
    '--level': Math.max(0.08, envelope * ripple).toFixed(3),
    '--speed': `${(0.9 + ((i * 7) % 11) / 10).toFixed(2)}s`,
    '--delay': `-${(((i * 5) % 13) / 8).toFixed(2)}s`,
  } as CSSProperties
})

export default function Equalizer() {
  return (
    <div className="equalizer" aria-hidden="true">
      {bars.map((style, i) => <span key={i} style={style} />)}
    </div>
  )
}
