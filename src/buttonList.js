const shown = new WeakMap(); // container -> the items it holds now

// Fills a container with one button per item and marks the active ones. The buttons are only rebuilt
// when the items change, so picking one keeps keyboard focus and unrelated settings cost nothing
export function renderButtons(container, items, make, isActive) {
  const old = shown.get(container);
  if (!old || old.length !== items.length || items.some((item, i) => item !== old[i])) {
    container.replaceChildren(...items.map(make));
    shown.set(container, [...items]);
  }
  items.forEach((item, i) => container.children[i].classList.toggle('active', !!isActive(item)));
}
