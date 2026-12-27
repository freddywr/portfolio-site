/** Copies some text, and says whether it worked. Browsers inside other phone apps can refuse the modern way, so the old one is tried next. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const field = Object.assign(document.createElement("textarea"), { value: text, readOnly: true });
    field.style.cssText = "position: fixed; top: 0; opacity: 0; font-size: 16px"; // iPhones zoom in on anything smaller
    const held = document.activeElement;
    document.body.append(field);
    field.focus({ preventScroll: true });
    field.setSelectionRange(0, text.length); // iPhones ignore select()
    const copied = document.execCommand("copy");
    field.remove();
    if (held instanceof HTMLElement) held.focus({ preventScroll: true });
    return copied;
  }
}
