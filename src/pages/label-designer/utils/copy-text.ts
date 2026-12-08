/** Works on http:// LAN where navigator.clipboard is often blocked (secure context only). */
export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fallback below */
  }

  try {
    const el = document.createElement('textarea');
    el.value = text;
    el.setAttribute('readonly', '');
    el.style.position = 'fixed';
    el.style.left = '-9999px';
    document.body.appendChild(el);
    el.focus();
    el.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(el);
    return ok;
  } catch {
    return false;
  }
};

export const selectEditableField = (el: HTMLTextAreaElement | HTMLInputElement | null): void => {
  if (!el) return;
  el.focus();
  el.select();
  if (typeof el.setSelectionRange === 'function') {
    el.setSelectionRange(0, el.value.length);
  }
};
