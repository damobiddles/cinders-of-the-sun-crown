export const SITE_CONFIG = {
  siteName: 'Cinders of the Sun-Crown',
  creatorName: 'Dungeon Jukebox',
  kofiUrl: 'https://ko-fi.com/dungeonjukebox',
  siteUrl: 'https://cindersofthesuncrown.netlify.app',
  companyName: 'Cinders Studio Ltd',
  companyNumber: '00000000',
  jurisdiction: 'Registered in England & Wales',
  registeredOffice: '123 Dawnwatch Way, London, EC1A 1BB, United Kingdom',
  contactEmail: 'privacy@cindersofthesuncrown.example',
} as const;

export type CookieConsentValue = 'accepted' | 'rejected' | null;

const CONSENT_STORAGE_KEY = 'csc_cookie_consent_v1';

export function getCookieConsent(): CookieConsentValue {
  try {
    const raw = localStorage.getItem(CONSENT_STORAGE_KEY);
    if (raw === 'accepted' || raw === 'rejected') return raw;
    return null;
  } catch {
    return null;
  }
}

export function setCookieConsent(value: 'accepted' | 'rejected'): void {
  try {
    localStorage.setItem(CONSENT_STORAGE_KEY, value);
    window.dispatchEvent(new CustomEvent('csc:consent-change', { detail: value }));
  } catch {
    // storage unavailable
  }
}

/**
 * UK PECR / GDPR Guard: Non-essential analytics or tracking scripts MUST pass through
 * this helper so nothing loads or executes until explicit opt-in consent is given.
 */
export function runIfAnalyticsConsented(initTrackingFn: () => void): void {
  if (getCookieConsent() === 'accepted') {
    initTrackingFn();
    return;
  }
  const onConsent = (ev: Event) => {
    const detail = (ev as CustomEvent<CookieConsentValue>).detail;
    if (detail === 'accepted') {
      window.removeEventListener('csc:consent-change', onConsent);
      initTrackingFn();
    }
  };
  window.addEventListener('csc:consent-change', onConsent);
}
