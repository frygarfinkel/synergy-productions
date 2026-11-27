/**
 * ALL editable content lives in this file: the WhatsApp number, text and photos.
 * Change it here, save, and rebuild. No component files need to change.
 */

export const site = {
  name: 'Synergy Productions',

  /** Your live address, e.g. 'https://www.example.com'. Used for link previews. */
  url: '',

  /** Digits only, with country code. Every WhatsApp link and form uses this. */
  whatsappNumber: '17735512807',
  /** The same number as visitors see it. */
  whatsappDisplay: '+1 (773) 551-2807',

  seo: {
    title: 'Synergy Productions | Music, Orchestra, Sound, Lighting & DJ',
    description:
      'Live music, orchestra, sound and lighting, DJ, full A/V production and equipment rental for weddings, simchas and events. Send an inquiry on WhatsApp in about a minute.',
    ogImageAlt: 'Synergy Productions wordmark in white and gold on black',
  },

  tagline: ['Music', 'Orchestra', 'Sound & Lighting', 'DJ & Equipment Rental'],

  nav: {
    links: [
      { href: '#services', label: 'Services' },
      { href: '#rentals', label: 'Rentals' },
      { href: '#how', label: 'How It Works' },
      { href: '#events', label: 'Events' },
      { href: '#work', label: 'Past Work' },
    ],
    cta: 'Inquire',
  },

  hero: {
    accent: 'For weddings, simchas and every celebration',
    primaryCta: 'Start an Inquiry',
    secondaryCta: 'Our Services',
  },

  services: {
    eyebrow: 'What we do',
    title: 'Everything your event should sound and look like',
    items: [
      { icon: 'mic', title: 'Live Music', text: 'Singers and musicians who read the room, from the first dance to the last.' },
      { icon: 'music', title: 'Orchestra', text: 'A full, rich ensemble for the chuppah, the dancing and every moment between.' },
      { icon: 'sliders', title: 'Sound & Lighting', text: 'Clear sound and warm, polished lighting, set up to suit your venue.' },
      { icon: 'disc', title: 'DJ', text: 'The right song at the right time, with a smooth flow all night.' },
      { icon: 'monitor', title: 'A/V Production', text: 'Screens, projection, audio and lighting planned and run as one production.' },
      { icon: 'package', title: 'Equipment Rental', text: 'Sound and audio equipment, lighting and staging for your own event.' },
    ],
  },

  band: {
    quote: 'Every simcha deserves to sound its best.',
  },

  rentals: {
    eyebrow: 'Equipment rental',
    title: 'Rent the gear you need',
    intro: 'Add what you are interested in and it will be pre-selected in your inquiry. Not sure what you need? Just ask.',
    addLabel: 'Add to inquiry',
    addedLabel: 'Added',
    continueLabel: 'Continue to inquiry',
    countLabel: 'added',
  },

  how: {
    eyebrow: 'How it works',
    title: 'Simple from the start',
    steps: [
      { title: 'Tell us what you need', text: 'Answer a few quick questions. It takes about a minute.' },
      { title: 'We reach out', text: 'We follow up with you personally to talk through the details.' },
      { title: 'We handle the rest', text: 'You enjoy your event while we take care of the production.' },
    ],
  },

  events: {
    eyebrow: 'Events we cover',
    title: 'From the chuppah to the main stage',
    items: [
      { icon: 'heart', label: 'Weddings' },
      { icon: 'star', label: 'Bar & Bat Mitzvahs' },
      { icon: 'party', label: 'Simchas' },
      { icon: 'mic', label: 'Concerts' },
      { icon: 'building', label: 'Corporate Events' },
      { icon: 'users', label: 'Community Events' },
      { icon: 'trophy', label: 'Sports Events' },
    ],
  },

  weddings: {
    eyebrow: 'Weddings',
    title: 'Our weddings at Ateres Ayala',
    intro: 'Music and band work for weddings at Ateres Ayala, a kosher wedding venue in Skokie.',
    credit: 'Venue photos from Ateres Ayala',
    creditUrl: 'https://ateresayala.org/gallery/',
    photos: [
      { src: '/photos/hall-ballroom.jpg', small: '/photos/hall-ballroom-640.jpg', alt: 'Ateres Ayala ballroom with round tables, white drapes and ring chandeliers' },
      { src: '/photos/hall-stage.jpg', small: '/photos/hall-stage-640.jpg', alt: 'Stage at Ateres Ayala with white seating in front of tall white drapes' },
      { src: '/photos/hall-candlelight.jpg', small: '/photos/hall-candlelight-640.jpg', alt: 'Long table with white flowers and black taper candles in warm light' },
      { src: '/photos/hall-long-tables.jpg', small: '/photos/hall-long-tables-640.jpg', alt: 'Long banquet tables set across the Ateres Ayala ballroom' },
      { src: '/photos/hall-table-setting.jpg', small: '/photos/hall-table-setting-640.jpg', alt: 'Round table set with white flowers and a tall candelabra' },
      { src: '/photos/hall-head-table.jpg', small: '/photos/hall-head-table-640.jpg', alt: 'Long black-clothed table lined with white flowers and candles' },
    ],
  },

  pastWork: {
    eyebrow: 'Past work',
    title: 'Moments we have been part of',
    feature: {
      number: '1,800+',
      caption: 'people at a sold-out concert we produced',
      detail: 'Featuring Benny Friedman, Mordy Shapiro and Aryeh Kunstler.',
    },
    items: [
      { title: 'Hachnasas Sefer Torah', text: 'Performing alongside Benny Friedman.' },
      { title: 'Weddings', text: 'Celebrations including weddings with Yosef Gestetner, Yitz Henkin and Shloime Daskal.' },
      { title: 'Guest singers', text: 'One memorable pre-Elul week with Aryeh Kunstler, Shloime Daskal, Yitz Henkin, Eli Marcus and Shmueli Ungar.' },
    ],
    artistsLabel: 'Artists we have worked with',
    artists: [
      'Benny Friedman',
      'Baruch Levine',
      'Beri Weber',
      'Mordy Shapiro',
      'Shmueli Ungar',
      'Eli Marcus',
      'Aryeh Kunstler',
      'Eitan Katz',
      'Levy Falkowitz',
      'Moshe Tischler',
      'Shloime Daskal',
      'Yitz Henkin',
      'Yosef Gestetner',
    ],
  },

  inquiry: {
    eyebrow: 'Inquiry',
    title: 'Tell us about your event',
    intro: 'Just the basics, about a minute. We will follow up personally.',
    messageHeading: 'New Inquiry – Synergy Productions',
    sendLabel: 'Send on WhatsApp',
    sentTitle: 'Almost done!',
    sentText:
      'WhatsApp should now be open with your message filled in. Press send there, and we will follow up with you personally.',
    stepTitles: [
      'What are you interested in?',
      'Tell us about the event',
      'Where, and how many guests?',
      'Who should we contact?',
      'Review your inquiry',
    ],
    step: 'Step',
    of: 'of',
    lastStep: 'Last step',
    review: 'Review',
    next: 'Next',
    back: 'Back',
    edit: 'Edit',
    optional: '(optional)',
    fields: {
      services: 'Choose all that apply',
      equipment: 'Which equipment? (optional)',
      eventType: 'Event type',
      date: 'Event date',
      dateUnknown: 'Date not set yet',
      location: 'City or venue',
      guests: 'Guest count',
      name: 'Your name',
      notes: 'Short note',
    },
    reviewLabels: {
      services: 'Interested in',
      equipment: 'Equipment',
      eventType: 'Event',
      date: 'Date',
      location: 'Location',
      guests: 'Guests',
      name: 'Name',
      notes: 'Notes',
    },
    errors: {
      services: 'Please choose at least one option.',
      eventType: 'Please choose an event type.',
      dateMissing: 'Please pick a date, or check "Date not set yet".',
      datePast: 'That date has passed. Please pick a future date.',
      location: 'Please enter the city or venue.',
      guests: 'Please choose a guest count.',
      name: 'Please enter your name.',
    },
    thankYou: 'Thank you',
    openAgain: 'Open WhatsApp again',
    copyMessage: 'Copy my message',
    copied: 'Copied',
    didNotOpen: 'Didn’t open? Our WhatsApp number is',
    editAnswers: 'Edit my answers',
    startOver: 'Start a new inquiry',
  },

  floatingWhatsApp: {
    label: 'Chat with us on WhatsApp',
    message: "Hi Synergy Productions! I'd like to ask about your services.",
  },

  footer: {
    thanks: 'Thank you for choosing Synergy Productions — Mazal Tov!',
    contactLabel: 'WhatsApp',
    rights: 'All rights reserved.',
  },
}

/** Choices shown in the inquiry form. `id` is internal; `label` is shown and sent. */
export const serviceOptions = [
  { id: 'live-music', label: 'Live Music' },
  { id: 'orchestra', label: 'Orchestra' },
  { id: 'sound-lighting', label: 'Sound & Lighting' },
  { id: 'dj', label: 'DJ' },
  { id: 'av', label: 'A/V Production' },
  { id: 'rental', label: 'Equipment Rental' }, // keep this id: it shows the equipment choices
  { id: 'not-sure', label: 'Not sure yet' }, // keep this id: it clears the other choices
]

export const equipmentCategories = [
  { id: 'speakers', label: 'Speakers & PA', icon: 'speaker', text: 'Speakers and PA systems for speeches, music and dancing.' },
  { id: 'mixers', label: 'Mixers', icon: 'sliders', text: 'Audio mixers to balance microphones, instruments and playback.' },
  { id: 'microphones', label: 'Microphones', icon: 'mic', text: 'Microphones for singers, speakers and instruments.' },
  { id: 'lighting', label: 'Lighting', icon: 'light', text: 'Lighting to set the mood on the dance floor and stage.' },
  { id: 'screens', label: 'Projectors & Screens', icon: 'projector', text: 'Projectors and screens for slideshows, video and live feeds.' },
  { id: 'staging', label: 'Staging & Cables', icon: 'cable', text: 'Staging, cables and the pieces that tie a setup together.' },
]

export const eventTypes = [
  'Wedding',
  'Bar Mitzvah',
  'Bat Mitzvah',
  'Simcha',
  'Concert',
  'Corporate',
  'Community',
  'Sports',
  'Other',
]

export const guestRanges = ['Under 100', '100–250', '250–500', '500+']

/**
 * Section photos. `hall` is an Ateres Ayala photo; the rest are placeholders
 * from Unsplash. To use your own, put the file in the `public` folder and set src
 * to '/your-photo.jpg' (and remove `small`). Update `alt` to describe it.
 */
export const images = {
  orchestra: {
    src: 'https://images.unsplash.com/photo-1465847899084-d164df4dedc6',
    alt: 'Violinists playing together in an orchestra',
  },
  mixingDesk: {
    src: 'https://images.unsplash.com/photo-1598488035139-bdbb2231ce04',
    alt: 'Audio mixing desk and sound equipment in warm light',
  },
  hall: { src: '/photos/hall-chandeliers.jpg', small: '/photos/hall-chandeliers-640.jpg', alt: 'Wedding table at Ateres Ayala under ring chandeliers' },
  stage: {
    src: 'https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3',
    alt: 'Concert stage glowing with golden light above a crowd',
  },
}
