export const TUNE_FORM_NAME = 'request-a-tune';
export const TUNE_FIELDS = ['form-name', 'bot-field', 'subject', 'service', 'name', 'email', 'phone', 'contact-preference', 'location', 'year', 'make', 'model', 'engine', 'fuel', 'ecu', 'goals', 'induction', 'transmission', 'modifications', 'current-issues', 'timeframe', 'source',
  'ecu-type',
  'injectors',
  'injector-details',
  'engine-build',
  'compression',
  'engine-internals',
  'power-estimate',
  'power-basis',
  'turbo-oem',
  'turbo-model',
  'supercharger-type',
  'supercharger-oem',
  'supercharger-model',
  'nitrous',
  'nitrous-details',
  'fuel-system',
  'pressure-type',
  'pressure-psi',
  'plug-number',
  'plug-gap',
  'gap-unit',
  'engine-healthy',
  'leak-free',
  'fresh-plugs',
  'boost-leak-free',
  'oe-sensors',
  'pressure-verified',
  'remote-dyno',
];

// A successful HTTP response confirms form acceptance, not email delivery.
export async function submitTuneRequest(formData, request = fetch) {
  const body = new URLSearchParams();
  for (const key of TUNE_FIELDS) body.set(key, String(formData.get(key) ?? ''));
  body.set('form-name', TUNE_FORM_NAME);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);
  try {
    const response = await request('/__forms.html', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
      signal: controller.signal,
    });
    if (!response.ok) throw new Error(`Form submission failed (${response.status})`);
  } finally {
    clearTimeout(timeout);
  }
}
