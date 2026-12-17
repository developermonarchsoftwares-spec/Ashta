/**
 * Site-wide settings. Anything marked PENDING must be supplied/approved by ASHTA
 * before launch. Empty values are handled gracefully in the UI.
 */
export const site = {
  name: 'Ashta',
  nameTamil: 'அஷ்டா',
  tagline: 'Designed & stitched with love',
  strap: 'Homegrown. Sustainable. Custom-made.',
  origin: 'Coimbatore, Tamil Nadu',
  instagram: 'https://www.instagram.com/thisisashta/',
  instagramHandle: '@thisisashta',
  /** Current live store; "Order" buttons deep-link here during the transition. */
  currentStore: 'https://www.thisisashta.in',
  /** PENDING: digits only with country code, e.g. 919XXXXXXXXX. Empty = WhatsApp button falls back to copy-message. */
  whatsapp: '',
  /** PENDING: official email address. */
  email: '',
  /** PENDING: phone number shown on the contact page. */
  phone: '',
  /** PENDING: Google Maps link (studio is by appointment only, so confirm whether to show it). */
  mapsUrl: '',
  /** PENDING: optional form endpoint (e.g. Formspree). Used in addition to WhatsApp. */
  formEndpoint: '',
  /** PENDING: Google Analytics measurement ID, only after client approval. */
  analyticsId: '',
};

export const tamilNames: Record<string, string> = {
  aazhi: 'ஆழி',
  thingal: 'திங்கள்',
  valli: 'வள்ளி',
  rasathi: 'ராசாத்தி',
  kannamma: 'கண்ணம்மா',
};
