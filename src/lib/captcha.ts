type Widget = {
  render: (
    node: HTMLElement,
    options: {
      sitekey: string;
      action: string;
      appearance: 'interaction-only';
      theme: 'dark';
      retry: 'never';
      callback: (value: string) => void;
      'error-callback': () => void;
      'expired-callback': () => void;
      'timeout-callback': () => void;
      'before-interactive-callback': () => void;
    },
  ) => string;
  remove: (id: string) => void;
  ready: (fn: () => void) => void;
};
declare global {
  interface Window {
    turnstile?: Widget;
    runeTurnstileLoaded?: () => void;
  }
}

let loading: Promise<Widget> | undefined;
const failure = () => new Error('The security check could not finish. Please try again.');
function loadWidget() {
  if (loading) return loading;
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!loading) {
    loading = new Promise<Widget>((resolve, reject) => {
      const script = document.createElement('script');
      const fail = () => {
        clearTimeout(timer);
        script.remove();
        delete window.runeTurnstileLoaded;
        reject(failure());
      };
      const timer = setTimeout(fail, 12000);
      script.src =
        'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=runeTurnstileLoaded';
      script.async = true;
      script.referrerPolicy = 'no-referrer';
      script.onerror = fail;
      window.runeTurnstileLoaded = () => {
        const widget = window.turnstile;
        if (!widget) return fail();
        clearTimeout(timer);
        delete window.runeTurnstileLoaded;
        resolve(widget);
      };
      document.head.append(script);
    }).catch((error: unknown) => {
      loading = undefined;
      throw error;
    });
  }
  return loading;
}

export async function captchaHeaders(path: string, background = false) {
  const localDev =
    process.env.NODE_ENV === 'development' &&
    ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
  const sitekey =
    process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ||
    (localDev ? '1x00000000000000000000AA' : undefined);
  if (!sitekey) throw new Error('Security verification is unavailable. Please try again later.');
  const widget = await loadWidget();
  const panel = document.createElement('section');
  panel.className = 'captcha-panel';
  panel.setAttribute('aria-label', 'Submission security check');
  const box = document.createElement('div');
  const cancel = document.createElement('button');
  cancel.type = 'button';
  cancel.textContent = 'Cancel verification';
  cancel.hidden = true;
  panel.append(box, cancel);
  (document.querySelector('dialog[open]') ?? document.body).append(panel);
  let id: string | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const token = await new Promise<string>((resolve, reject) => {
      const fail = () => reject(failure());
      cancel.onclick = fail;
      timer = setTimeout(fail, 90000);
      id = widget.render(box, {
        sitekey,
        action: path.replaceAll('/', '_'),
        appearance: 'interaction-only',
        theme: 'dark',
        retry: 'never',
        callback: resolve,
        'error-callback': fail,
        'expired-callback': fail,
        'timeout-callback': fail,
        'before-interactive-callback': () => {
          if (background) {
            fail();
            return;
          }
          panel.classList.add('captcha-interactive');
          cancel.hidden = false;
        },
      });
    });
    return { 'x-captcha-token': token };
  } finally {
    clearTimeout(timer);
    if (id !== undefined) widget.remove(id);
    panel.remove();
  }
}
