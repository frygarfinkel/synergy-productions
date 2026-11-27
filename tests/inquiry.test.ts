import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  REVIEW_STEP,
  buildMessage,
  emptyDraft,
  firstIncompleteStep,
  isEquipmentAdded,
  toggleEquipmentCard,
  toggleService,
  validateStep,
  whatsappUrl,
  type Draft,
} from '../src/lib/inquiry.ts'

const full: Draft = {
  ...emptyDraft,
  services: ['rental', 'dj'],
  equipment: ['lighting', 'speakers'],
  eventType: 'Wedding',
  date: '2027-06-15',
  location: 'Chicago & Skokie',
  guests: '250–500',
  name: 'Test Person',
  notes: 'Outdoor chuppah #1?',
}

test('message has every line in order', () => {
  assert.equal(
    buildMessage(full),
    [
      'New Inquiry – Synergy Productions',
      'Name: Test Person',
      'Interested in: DJ, Equipment Rental',
      'Equipment: Speakers & PA, Lighting',
      'Event: Wedding on Tuesday, June 15, 2027',
      'Location: Chicago & Skokie',
      'Guests: 250–500',
      'Notes: Outdoor chuppah #1?',
    ].join('\n'),
  )
})

test('equipment line is left out unless rental is chosen', () => {
  const msg = buildMessage({ ...full, services: ['dj'] })
  assert.ok(!msg.includes('Equipment:'))
})

test('unknown date and empty note read cleanly', () => {
  const msg = buildMessage({ ...full, date: '', dateUnknown: true, notes: '  ' })
  assert.match(msg, /^Event: Wedding \(date not set yet\)$/m)
  assert.match(msg, /^Notes: None$/m)
})

test('WhatsApp link uses the configured number and encodes the whole message', () => {
  const msg = buildMessage(full)
  const url = new URL(whatsappUrl(msg))
  assert.equal(url.origin + url.pathname, 'https://wa.me/17735512807')
  assert.equal(url.searchParams.get('text'), msg)
  assert.equal([...url.searchParams.keys()].length, 1)
})

test('"Not sure yet" and other services clear each other', () => {
  let d = toggleService(toggleService(emptyDraft, 'dj'), 'not-sure')
  assert.deepEqual(d.services, ['not-sure'])
  d = toggleService(d, 'orchestra')
  assert.deepEqual(d.services, ['orchestra'])
})

test('rental card adds and removes the rental choice it added', () => {
  const added = toggleEquipmentCard(emptyDraft, 'mixers')
  assert.deepEqual(added.services, ['rental'])
  assert.ok(isEquipmentAdded(added, 'mixers'))
  const removed = toggleEquipmentCard(added, 'mixers')
  assert.deepEqual(removed.services, [])
  assert.deepEqual(removed.equipment, [])
})

test('rental card keeps a rental choice the visitor made', () => {
  let d = toggleService(emptyDraft, 'rental')
  d = toggleEquipmentCard(toggleEquipmentCard(d, 'mixers'), 'mixers')
  assert.deepEqual(d.services, ['rental'])
})

test('required answers are enforced and past dates rejected', () => {
  assert.ok(validateStep(emptyDraft, 0).services)
  assert.deepEqual(Object.keys(validateStep(emptyDraft, 1)), ['eventType', 'date'])
  assert.deepEqual(Object.keys(validateStep(emptyDraft, 2)), ['location', 'guests'])
  assert.ok(validateStep({ ...emptyDraft, name: '   ' }, 3).name)
  assert.ok(validateStep({ ...full, date: '2020-01-01' }, 1, '2026-11-26').date)
  assert.deepEqual(validateStep({ ...full, date: '', dateUnknown: true }, 1), {})
  assert.equal(firstIncompleteStep(full, '2026-11-26'), REVIEW_STEP)
  assert.equal(firstIncompleteStep({ ...full, services: [] }, '2026-11-26'), 0)
})
