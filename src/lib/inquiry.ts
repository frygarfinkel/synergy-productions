// Inquiry form rules and the WhatsApp message. No React here, so it can be tested directly.
import { equipmentCategories, serviceOptions, site } from '../config/site.ts'

export interface Draft {
  services: string[]
  equipment: string[]
  /** True when "Equipment Rental" was selected by a rental card, not by the visitor in the form. */
  rentalFromCard: boolean
  eventType: string
  /** YYYY-MM-DD, as the date picker gives it. */
  date: string
  dateUnknown: boolean
  location: string
  guests: string
  name: string
  notes: string
}

export const emptyDraft: Draft = {
  services: [],
  equipment: [],
  rentalFromCard: false,
  eventType: '',
  date: '',
  dateUnknown: false,
  location: '',
  guests: '',
  name: '',
  notes: '',
}

export const RENTAL = 'rental'
export const NOT_SURE = 'not-sure'
export const STEP_COUNT = 4
export const REVIEW_STEP = STEP_COUNT

const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id]

export function toggleService(d: Draft, id: string): Draft {
  let services = toggle(d.services, id)
  if (services.includes(id)) {
    services = id === NOT_SURE ? [NOT_SURE] : services.filter((s) => s !== NOT_SURE)
  }
  return { ...d, services, rentalFromCard: id === RENTAL ? false : d.rentalFromCard }
}

export function toggleEquipment(d: Draft, id: string): Draft {
  return { ...d, equipment: toggle(d.equipment, id), rentalFromCard: false }
}

export function isEquipmentAdded(d: Draft, id: string): boolean {
  return d.services.includes(RENTAL) && d.equipment.includes(id)
}

/** The "Add to inquiry" toggle on a rental card. */
export function toggleEquipmentCard(d: Draft, id: string): Draft {
  if (isEquipmentAdded(d, id)) {
    const equipment = d.equipment.filter((x) => x !== id)
    const dropRental = equipment.length === 0 && d.rentalFromCard
    return {
      ...d,
      equipment,
      services: dropRental ? d.services.filter((s) => s !== RENTAL) : d.services,
      rentalFromCard: dropRental ? false : d.rentalFromCard,
    }
  }
  if (!d.services.includes(RENTAL)) {
    return {
      ...d,
      services: [...d.services.filter((s) => s !== NOT_SURE), RENTAL],
      equipment: [id],
      rentalFromCard: true,
    }
  }
  return { ...d, equipment: [...d.equipment, id] }
}

export type Errors = Partial<Record<'services' | 'eventType' | 'date' | 'location' | 'guests' | 'name', string>>

/** Today as YYYY-MM-DD in the visitor's own time zone. */
export function todayISO(now = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}

export function validateStep(d: Draft, step: number, today = todayISO()): Errors {
  const errors: Errors = {}
  const text = site.inquiry.errors
  if (step === 0 && d.services.length === 0) errors.services = text.services
  if (step === 1) {
    if (!d.eventType) errors.eventType = text.eventType
    if (!d.dateUnknown) {
      if (!d.date) errors.date = text.dateMissing
      else if (d.date < today) errors.date = text.datePast
    }
  }
  if (step === 2) {
    if (!d.location.trim()) errors.location = text.location
    if (!d.guests) errors.guests = text.guests
  }
  if (step === 3 && !d.name.trim()) errors.name = text.name
  return errors
}

/** The first step with a missing answer, or the review screen if all are complete. */
export function firstIncompleteStep(d: Draft, today = todayISO()): number {
  for (let step = 0; step < STEP_COUNT; step++) {
    if (Object.keys(validateStep(d, step, today)).length > 0) return step
  }
  return REVIEW_STEP
}

export function formatDate(iso: string): string {
  const [y, m, day] = iso.split('-').map(Number)
  if (!y || !m || !day) return iso
  return new Date(y, m - 1, day).toLocaleDateString('en-US', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  })
}

/** Labels for the selected ids, in the order the choices are listed. */
const labels = (options: { id: string; label: string }[], ids: string[]) =>
  options.filter((o) => ids.includes(o.id)).map((o) => o.label).join(', ')

const oneLine = (s: string) => s.replace(/\s+/g, ' ').trim()

export function summary(d: Draft) {
  return {
    name: oneLine(d.name),
    services: labels(serviceOptions, d.services),
    equipment: d.services.includes(RENTAL) ? labels(equipmentCategories, d.equipment) : '',
    eventType: d.eventType,
    date: d.dateUnknown ? site.inquiry.fields.dateUnknown : formatDate(d.date),
    location: oneLine(d.location),
    guests: d.guests,
    notes: d.notes.trim(),
  }
}

export function buildMessage(d: Draft): string {
  const s = summary(d)
  const event = d.dateUnknown ? `${s.eventType} (date not set yet)` : `${s.eventType} on ${s.date}`
  return [
    site.inquiry.messageHeading,
    `Name: ${s.name}`,
    `Interested in: ${s.services}`,
    s.equipment && `Equipment: ${s.equipment}`,
    `Event: ${event}`,
    `Location: ${s.location}`,
    `Guests: ${s.guests}`,
    `Notes: ${s.notes || 'None'}`,
  ]
    .filter(Boolean)
    .join('\n')
}

export function whatsappUrl(text: string, number = site.whatsappNumber): string {
  return `https://wa.me/${number.replace(/\D/g, '')}?text=${encodeURIComponent(text)}`
}
