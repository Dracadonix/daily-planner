// Share text the way the device prefers: the share sheet on phones, otherwise copy.
// Nothing is ever sent by the app itself; the person chooses where it goes.

export async function shareText(text, title = '') {
  if (navigator.share) {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (e) {
      if (e?.name === 'AbortError') return 'cancelled';
    }
  }
  return (await copyText(text)) ? 'copied' : 'failed';
}

export async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers: select a hidden textarea and copy.
    const ta = Object.assign(document.createElement('textarea'), { value: text });
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.append(ta);
    ta.select();
    const ok = document.execCommand?.('copy') ?? false;
    ta.remove();
    return ok;
  }
}

/** A mailto: link. The mail app opens with the text; you press send, not us. */
export const mailtoLink = (subject, body) =>
  `mailto:?subject=${encodeURIComponent(subject ?? '')}&body=${encodeURIComponent(body ?? '')}`;

export const SHARE_MESSAGES = {
  shared: 'Shared.',
  copied: 'Copied. Paste it wherever you like.',
  cancelled: '',
  failed: "Couldn't copy automatically. Select the text and copy it by hand.",
};
