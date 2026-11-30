import React from 'react';
import { canPromptInstall, isIOS, isStandalone, promptInstall, subscribeInstall, wasInstalled } from '../lib/install';

// Shown on tichi.<domain>/?install=1, which is where the "install" button on the home page sends people.
// Read the flag once at load: Splash navigates away (and drops the query) after a couple of seconds.
const WANTS_INSTALL =
  typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('install') === '1';

const InstallSheet: React.FC = () => {
  const [open, setOpen] = React.useState(WANTS_INSTALL && !isStandalone());
  const [, force] = React.useReducer((n: number) => n + 1, 0);
  React.useEffect(() => subscribeInstall(force), []);

  if (!open) return null;

  const done = wasInstalled();
  const ready = canPromptInstall();
  const ios = isIOS();

  return (
    <div dir="rtl" className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/40 p-4"
      onClick={() => setOpen(false)}>
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 text-center shadow-xl" onClick={(e) => e.stopPropagation()}>
        <img src={`${import.meta.env.BASE_URL}pwa-192x192.png`} alt="" className="mx-auto mb-3 h-24 w-24 rounded-3xl" />
        <h2 className="mb-2 text-2xl font-extrabold text-violet-700">نصب تیچی</h2>

        {done ? (
          <p className="mb-5 text-gray-600">تیچی نصب شد! حالا از صفحه اصلی گوشی یا کامپیوتر بازش کن. 🎉</p>
        ) : ios ? (
          <ol className="mb-5 space-y-2 text-right text-gray-700">
            <li>۱. پایین صفحه، دکمه اشتراک‌گذاری <span aria-hidden="true">⬆️</span> رو بزن.</li>
            <li>۲. گزینه «Add to Home Screen» رو انتخاب کن.</li>
            <li>۳. «Add» رو بزن. آیکون تیچی روی صفحه گوشی میاد.</li>
          </ol>
        ) : ready ? (
          <p className="mb-5 text-gray-600">تیچی رو روی دستگاهت نصب کن تا مثل یه برنامه، جدا از مرورگر باز بشه.</p>
        ) : (
          <p className="mb-5 text-gray-600">
            چند لحظه صبر کن… اگه دکمه نصب نیومد، از منوی مرورگر (سه‌نقطه) گزینه «نصب برنامه» یا «افزودن به صفحه اصلی» رو بزن.
          </p>
        )}

        {!done && !ios && ready && (
          <button type="button" onClick={() => { promptInstall(); }}
            className="mb-3 w-full rounded-2xl bg-violet-600 py-3 text-lg font-bold text-white shadow-[0_4px_0_#5b21b6] active:translate-y-1 active:shadow-none">
            نصب کن
          </button>
        )}
        <button type="button" onClick={() => setOpen(false)} className="w-full rounded-2xl bg-gray-100 py-3 font-bold text-gray-600">
          {done ? 'باشه' : 'بعداً'}
        </button>
      </div>
    </div>
  );
};

export default InstallSheet;
