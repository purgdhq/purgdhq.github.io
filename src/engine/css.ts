export const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

/** A length from the style sheet in pixels. The property has to be registered with `@property`. */
export const cssLength = (element: Element, property: `--${string}`) =>
  parseFloat(getComputedStyle(element).getPropertyValue(property));
