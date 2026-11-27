import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { m } from 'framer-motion'
import { ArrowLeft, ArrowRight, Check } from 'lucide-react'
import { equipmentCategories, eventTypes, guestRanges, serviceOptions, site } from '../config/site.ts'
import {
  RENTAL,
  REVIEW_STEP,
  STEP_COUNT,
  buildMessage,
  emptyDraft,
  firstIncompleteStep,
  summary,
  todayISO,
  toggleEquipment,
  toggleService,
  validateStep,
  whatsappUrl,
  type Draft,
  type Errors,
} from '../lib/inquiry.ts'
import { useInquiry } from '../state/InquiryContext.tsx'
import { WhatsAppIcon } from './icons.tsx'
import SectionHeading from './SectionHeading.tsx'

const copy = site.inquiry

export default function Inquiry() {
  const [draft, setDraft] = useInquiry()
  const [requestedStep, setStep] = useState(0)
  const [errors, setErrors] = useState<Errors>({})
  /** The message that was last sent. Any later change brings the review screen back. */
  const [sentMessage, setSentMessage] = useState<string | null>(null)
  const card = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const moved = useRef(false)

  // If an earlier answer was removed (for example from a rental card), go back to it.
  const step = requestedStep === 0 ? 0 : Math.min(requestedStep, firstIncompleteStep(draft))
  const message = buildMessage(draft)
  const sent = step === REVIEW_STEP && sentMessage === message

  // After Back/Next, move focus to the new step. Never on first load.
  useEffect(() => {
    if (!moved.current) return
    heading.current?.focus({ preventScroll: true })
    if (card.current && card.current.getBoundingClientRect().top < 72) {
      card.current.scrollIntoView({ block: 'start' })
    }
  }, [step, sent])

  const goTo = (next: number) => {
    moved.current = true
    setErrors({})
    setStep(next)
  }

  /** Update one answer and clear its error message. */
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((d) => ({ ...d, [key]: value }))
    setErrors((e) => ({ ...e, [key]: undefined, ...(key === 'dateUnknown' ? { date: undefined } : {}) }))
  }

  const next = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const found = validateStep(draft, step)
    if (Object.keys(found).length === 0) return goTo(step + 1)
    setErrors(found)
    const form = e.currentTarget
    requestAnimationFrame(() => {
      form.querySelector<HTMLElement>('[aria-invalid="true"], [data-invalid="true"] input')?.focus()
    })
  }

  const restart = () => {
    setDraft(emptyDraft)
    setSentMessage(null)
    goTo(0)
  }

  const progress = Math.min(step + 1, STEP_COUNT)
  const rentalChosen = draft.services.includes(RENTAL)

  return (
    <section id="inquiry" aria-labelledby="inquiry-title" className="on-light bg-paper py-20 sm:py-28">
      <div className="shell">
        <SectionHeading id="inquiry-title" eyebrow={site.inquiry.eyebrow} title={site.inquiry.title} intro={site.inquiry.intro} />

        <div ref={card} className="mx-auto mt-12 max-w-2xl scroll-mt-4 border border-black/10 bg-white shadow-xl shadow-black/5">
          <div
            role="progressbar"
            aria-label="Inquiry progress"
            aria-valuemin={1}
            aria-valuemax={STEP_COUNT}
            aria-valuenow={progress}
            aria-valuetext={step === REVIEW_STEP ? copy.review : `${copy.step} ${progress} ${copy.of} ${STEP_COUNT}`}
            className="h-1.5 bg-black/10"
          >
            <div className="h-full bg-gold transition-[width] duration-500" style={{ width: `${(progress / STEP_COUNT) * 100}%` }} />
          </div>

          <m.div
            key={sent ? 'sent' : step}
            initial={moved.current ? { opacity: 0, x: 16 } : false}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.25 }}
            className="p-5 sm:p-9"
          >
            {sent ? (
              <div className="py-4 text-center">
                <div className="mx-auto grid size-14 place-items-center rounded-full bg-black text-gold">
                  <Check aria-hidden="true" />
                </div>
                <h3 ref={heading} tabIndex={-1} className="mt-5 text-2xl font-semibold outline-none">{copy.sentTitle}</h3>
                <p className="mx-auto mt-3 max-w-md leading-relaxed text-black/75">{copy.sentText}</p>
                <p className="mt-4 font-serif text-lg italic">{copy.thankYou}, {summary(draft).name}.</p>
                <SentActions message={message} />
                <div className="mt-6 flex justify-center gap-6 text-sm">
                  <button type="button" className="min-h-11 underline underline-offset-4" onClick={() => setSentMessage(null)}>{copy.editAnswers}</button>
                  <button type="button" className="min-h-11 underline underline-offset-4" onClick={restart}>{copy.startOver}</button>
                </div>
              </div>
            ) : (
              <form noValidate onSubmit={next}>
                <p className="eyebrow">{step === REVIEW_STEP ? copy.lastStep : `${copy.step} ${progress} ${copy.of} ${STEP_COUNT}`}</p>
                <h3 ref={heading} tabIndex={-1} className="mt-2 text-xl font-semibold outline-none sm:text-2xl">{copy.stepTitles[step]}</h3>

                {step === 0 && (
                  <>
                    <Choices legend={copy.fields.services} error={errors.services} errorId="services-error">
                      {serviceOptions.map((option) => (
                        <Chip
                          key={option.id}
                          type="checkbox"
                          name="services"
                          label={option.label}
                          checked={draft.services.includes(option.id)}
                          onChange={() => {
                            setDraft((d) => toggleService(d, option.id))
                            setErrors({})
                          }}
                        />
                      ))}
                    </Choices>
                    {rentalChosen && (
                      <Choices legend={copy.fields.equipment}>
                        {equipmentCategories.map((category) => (
                          <Chip
                            key={category.id}
                            type="checkbox"
                            name="equipment"
                            label={category.label}
                            checked={draft.equipment.includes(category.id)}
                            onChange={() => setDraft((d) => toggleEquipment(d, category.id))}
                          />
                        ))}
                      </Choices>
                    )}
                  </>
                )}

                {step === 1 && (
                  <>
                    <Choices legend={copy.fields.eventType} error={errors.eventType} errorId="event-error">
                      {eventTypes.map((type) => (
                        <Chip key={type} type="radio" name="eventType" label={type} checked={draft.eventType === type} onChange={() => set('eventType', type)} />
                      ))}
                    </Choices>
                    <div className="mt-7">
                      <label htmlFor="event-date" className="block text-sm font-medium">{copy.fields.date}</label>
                      <input
                        id="event-date"
                        type="date"
                        className="field mt-2"
                        min={todayISO()}
                        value={draft.date}
                        disabled={draft.dateUnknown}
                        required={!draft.dateUnknown}
                        aria-invalid={errors.date ? true : undefined}
                        aria-describedby={errors.date ? 'date-error' : undefined}
                        onChange={(e) => set('date', e.target.value)}
                      />
                      <ErrorText id="date-error" text={errors.date} />
                      <label className="mt-2 flex min-h-11 cursor-pointer items-center gap-3 text-sm">
                        <input type="checkbox" className="size-5 accent-black" checked={draft.dateUnknown} onChange={(e) => set('dateUnknown', e.target.checked)} />
                        {copy.fields.dateUnknown}
                      </label>
                    </div>
                  </>
                )}

                {step === 2 && (
                  <>
                    <div className="mt-6">
                      <label htmlFor="location" className="block text-sm font-medium">{copy.fields.location}</label>
                      <input
                        id="location"
                        type="text"
                        className="field mt-2"
                        maxLength={120}
                        required
                        value={draft.location}
                        aria-invalid={errors.location ? true : undefined}
                        aria-describedby={errors.location ? 'location-error' : undefined}
                        onChange={(e) => set('location', e.target.value)}
                      />
                      <ErrorText id="location-error" text={errors.location} />
                    </div>
                    <Choices legend={copy.fields.guests} error={errors.guests} errorId="guests-error">
                      {guestRanges.map((range) => (
                        <Chip key={range} type="radio" name="guests" label={range} checked={draft.guests === range} onChange={() => set('guests', range)} />
                      ))}
                    </Choices>
                  </>
                )}

                {step === 3 && (
                  <>
                    <div className="mt-6">
                      <label htmlFor="name" className="block text-sm font-medium">{copy.fields.name}</label>
                      <input
                        id="name"
                        type="text"
                        autoComplete="name"
                        className="field mt-2"
                        maxLength={80}
                        required
                        value={draft.name}
                        aria-invalid={errors.name ? true : undefined}
                        aria-describedby={errors.name ? 'name-error' : undefined}
                        onChange={(e) => set('name', e.target.value)}
                      />
                      <ErrorText id="name-error" text={errors.name} />
                    </div>
                    <div className="mt-6">
                      <label htmlFor="notes" className="block text-sm font-medium">
                        {copy.fields.notes} <span className="font-normal text-black/60">{copy.optional}</span>
                      </label>
                      <textarea id="notes" rows={3} maxLength={500} className="field mt-2" value={draft.notes} onChange={(e) => set('notes', e.target.value)} />
                    </div>
                  </>
                )}

                {step === REVIEW_STEP && <Review draft={draft} onEdit={goTo} />}

                <div data-form-actions className="mt-8 flex flex-wrap items-center justify-between gap-3">
                  {step > 0 ? (
                    <button type="button" className="btn btn-outline" onClick={() => goTo(step - 1)}>
                      <ArrowLeft className="size-4" aria-hidden="true" /> {copy.back}
                    </button>
                  ) : <span />}
                  {step < REVIEW_STEP ? (
                    <button key="next" type="submit" className="btn btn-gold min-w-36">
                      {step === STEP_COUNT - 1 ? copy.review : copy.next} <ArrowRight className="size-4" aria-hidden="true" />
                    </button>
                  ) : (
                    // A real link, so phones open the WhatsApp app and nothing gets pop-up blocked.
                    <a
                      key="send"
                      className="btn btn-gold grow sm:grow-0"
                      href={whatsappUrl(message)}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        // Wait a moment so the link opens before the screen changes.
                        window.setTimeout(() => {
                          moved.current = true
                          setSentMessage(message)
                        }, 300)
                      }}
                    >
                      <WhatsAppIcon /> {copy.sendLabel}
                    </a>
                  )}
                </div>
              </form>
            )}
          </m.div>
        </div>
      </div>
    </section>
  )
}

function Choices({ legend, error, errorId, children }: { legend: string; error?: string; errorId?: string; children: ReactNode }) {
  return (
    <fieldset className="mt-6" data-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined}>
      <legend className="text-sm font-medium">{legend}</legend>
      <div className="mt-3 flex flex-wrap gap-2.5">{children}</div>
      {errorId && <ErrorText id={errorId} text={error} />}
    </fieldset>
  )
}

interface ChipProps {
  type: 'checkbox' | 'radio'
  name: string
  label: string
  checked: boolean
  onChange: () => void
}

function Chip({ label, ...input }: ChipProps) {
  return (
    <label className="chip">
      <input {...input} />
      {input.checked && <Check className="size-4 text-gold" aria-hidden="true" />}
      {label}
    </label>
  )
}

function ErrorText({ id, text }: { id: string; text?: string }) {
  if (!text) return null
  return <p id={id} role="alert" className="mt-2 text-sm font-medium text-[#a11d1d]">{text}</p>
}

function Review({ draft, onEdit }: { draft: Draft; onEdit: (step: number) => void }) {
  const s = summary(draft)
  const names = copy.reviewLabels
  const rows: [string, string, number][] = [
    [names.services, s.services, 0],
    [names.equipment, s.equipment, 0],
    [names.eventType, s.eventType, 1],
    [names.date, s.date, 1],
    [names.location, s.location, 2],
    [names.guests, s.guests, 2],
    [names.name, s.name, 3],
    [names.notes, s.notes, 3],
  ]
  return (
    <dl className="mt-6 border-t border-gold">
      {rows.filter(([, value]) => value).map(([label, value, target]) => (
        <div key={label} className="flex items-start gap-3 border-b border-black/10 py-3">
          <div className="min-w-0 grow">
            <dt className="text-[0.68rem] font-medium uppercase tracking-[0.18em] text-gold-deep">{label}</dt>
            <dd className="mt-1 whitespace-pre-line break-words">{value}</dd>
          </div>
          <dd>
            <button type="button" className="min-h-11 px-2 text-sm underline underline-offset-4" onClick={() => onEdit(target)}>
              {copy.edit}<span className="sr-only"> {label}</span>
            </button>
          </dd>
        </div>
      ))}
    </dl>
  )
}

/** Fallbacks in case WhatsApp did not open. */
function SentActions({ message }: { message: string }) {
  const [copied, setCopied] = useState(false)
  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(message)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }
  return (
    <div className="mt-6">
      <div className="flex flex-col justify-center gap-3 sm:flex-row">
        <a className="btn btn-gold" href={whatsappUrl(message)} target="_blank" rel="noopener noreferrer">
          <WhatsAppIcon /> {copy.openAgain}
        </a>
        <button type="button" className="btn btn-outline" onClick={copyMessage}>
          <span aria-live="polite">{copied ? copy.copied : copy.copyMessage}</span>
        </button>
      </div>
      <p className="mt-4 text-sm text-black/70">{copy.didNotOpen} {site.whatsappDisplay}.</p>
    </div>
  )
}
