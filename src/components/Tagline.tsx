import { Fragment } from 'react'
import { site } from '../config/site.ts'

/** On phones the line breaks after the second item, so no bullet is left dangling. */
const PHONE_BREAK = 1

export default function Tagline({ className = '' }: { className?: string }) {
  return (
    <ul className={`flex flex-wrap items-center justify-center gap-y-1 font-light ${className}`}>
      {site.tagline.map((item, i) => (
        <Fragment key={item}>
          <li className="flex items-center whitespace-nowrap">
            {item}
            {i < site.tagline.length - 1 && (
              <span className={`px-2.5 text-gold sm:px-3 ${i === PHONE_BREAK ? 'max-sm:hidden' : ''}`} aria-hidden="true">•</span>
            )}
          </li>
          {i === PHONE_BREAK && <li className="basis-full sm:hidden" role="presentation" aria-hidden="true" />}
        </Fragment>
      ))}
    </ul>
  )
}
