/** A Testing Library text matcher for text that spans child elements, such
 *  as a line whose number sits in its own span: matches the innermost element
 *  whose whole textContent matches `pattern`. */
export function byTextContent(pattern: RegExp) {
  return (_content: string, element: Element | null): boolean => {
    if (!element || !pattern.test(element.textContent ?? "")) return false;
    return !Array.from(element.children).some((child) => pattern.test(child.textContent ?? ""));
  };
}
