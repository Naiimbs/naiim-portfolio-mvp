export const siteConfig = {
  name: 'Naïm Bsili',
  title: 'Naïm Bsili — Product Designer & AI Builder',
  tagline: 'Senior UX/UI Designer · AI Product Builder',
  description:
    'Naïm Bsili — Product Designer & AI Builder. UX/UI, Product Design, AI, Low-Code and Product Operations.',
  url: import.meta.env.VITE_SITE_URL || 'https://naiimbsili.com',
  email: 'hi@naiimbsili.com',
  author: {
    name: 'Naïm Bsili',
    url: 'https://naiimbsili.com',
    role: 'Senior UX/UI Designer · AI Product Builder',
    location: 'Tunisia (Open to KSA · UAE · Europe · Remote)',
  },
  socials: {
    linkedin: 'https://tn.linkedin.com/in/bsili-naiim',
    instagram: 'https://www.instagram.com/designer.tunisien/',
    tiktok: 'https://www.tiktok.com/@bsilinaiim',
    github: 'https://github.com/naiimbsili',
  },
  // Guided "which AI agent fits you?" page with demo booking (i-vioo site, one page per language).
  // The floating button opens it. Empty = button hidden.
  demoPageBase: import.meta.env.VITE_DEMO_PAGE_BASE || 'https://ivioo.naiimbsili.com',
  // MHAF Meet video call, offered on the contact page. hostId and eventSlug come from the public
  // booking link in the Meet dashboard: https://meet.naiimbsili.com/book/<hostId>/<eventSlug>
  // (event: Réservez votre diagnostic). Empty = button hidden.
  meetBooking: {
    baseUrl: import.meta.env.VITE_MEET_BOOKING_BASE_URL || 'https://meet.naiimbsili.com',
    hostId: import.meta.env.VITE_MEET_BOOKING_HOST_ID || 'usr_1793098874504_y1m7p',
    eventSlug: import.meta.env.VITE_MEET_BOOKING_EVENT_SLUG || 'r-servez-votre-diagnostic',
  },
  supportedLanguages: [
    { code: 'en', name: 'English', dir: 'ltr', isDefault: true },
    { code: 'ar', name: 'العربية', dir: 'rtl', isDefault: false },
    { code: 'fr', name: 'Français', dir: 'ltr', isDefault: false },
  ],
};
