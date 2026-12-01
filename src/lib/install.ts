// "Install the app" support. Browsers fire `beforeinstallprompt` once the page is installable (manifest +
// service worker); we keep that event so a button can open the install dialog later. iOS Safari never fires
// it: there the only way is Share → Add to Home Screen, so callers show instructions instead.

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

let deferred: BeforeInstallPromptEvent | null = null;
let installed = false;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault(); // keep it for our own button instead of the browser's mini-bar
    deferred = e as BeforeInstallPromptEvent;
    emit();
  });
  window.addEventListener('appinstalled', () => {
    installed = true;
    deferred = null;
    emit();
  });
}

export const subscribeInstall = (fn: () => void) => {
  listeners.add(fn);
  return () => { listeners.delete(fn); };
};

export const canPromptInstall = () => deferred !== null;
export const wasInstalled = () => installed;

export const isStandalone = () =>
  typeof window !== 'undefined' &&
  (window.matchMedia?.('(display-mode: standalone)').matches || (navigator as any).standalone === true);

export const isIOS = () =>
  typeof navigator !== 'undefined' &&
  (/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));

/** Opens the browser's install dialog. Returns true if the user accepted. */
export const promptInstall = async (): Promise<boolean> => {
  const e = deferred;
  if (!e) return false;
  deferred = null; // the event can only be used once
  emit();
  await e.prompt();
  const { outcome } = await e.userChoice;
  if (outcome === 'accepted') { installed = true; emit(); }
  return outcome === 'accepted';
};

/** The Persian app is installed from its own host (tichi.<domain>) so it becomes a separate app from the home page. */
export const persianAppInstallUrl = () => {
  const { protocol, host, hostname } = window.location;
  if (hostname.startsWith('tichi.')) return `${protocol}//${host}/?install=1`;
  return `${protocol}//tichi.${host}/?install=1`;
};

/** Root URL of another app on a sibling subdomain, e.g. sisterAppUrl('lumio') on tichikids.ir -> https://lumio.tichikids.ir/ */
export const sisterAppUrl = (sub: string) => {
  if (typeof window === 'undefined') return '/';
  const { protocol, host } = window.location;
  const root = host.replace(/^(tichi|lumio)\./, '');
  return `${protocol}//${sub}.${root}/`;
};
