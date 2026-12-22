/**
 * Calls `show` each time an element comes into view, from above or below, and `hide` once it is fully out of view again.
 * `edge` keeps `show` waiting until the element is that far inside the screen, so the start isn't missed.
 */
export function onReveal(element: Element, show: () => void, hide: () => void, edge = "-10%") {
  let waiting = true;
  const leave = () => {
    // Something this screen size doesn't display at all has nothing to get ready for.
    if (element.getClientRects().length) hide();
  };
  const gone = new IntersectionObserver((entries) => {
    if (entries.at(-1)?.isIntersecting) return;
    waiting = true;
    leave();
  });
  const seen = new IntersectionObserver(
    (entries) => {
      if (!waiting) return;
      if (!entries.at(-1)?.isIntersecting) return leave();
      waiting = false;
      show();
    },
    { rootMargin: `${edge} 0px` },
  );
  gone.observe(element);
  seen.observe(element);
  return () => {
    gone.disconnect();
    seen.disconnect();
  };
}
