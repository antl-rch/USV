// Exécuté dans la page par Playwright, après chargement des données.
export function mobileLayoutIssues(): string[] {
  const issues = new Set<string>();
  const root = document.documentElement;
  if (root.scrollWidth > root.clientWidth + 1) issues.add('page +' + (root.scrollWidth - root.clientWidth));
  for (const element of document.querySelectorAll<HTMLElement>('body *')) {
    if (!element.clientWidth || element instanceof SVGElement) continue;
    const style = getComputedStyle(element);
    if (style.visibility !== 'visible') continue;
    const name = element.id || element.className || element.tagName;
    if (element.matches('input:not([type=checkbox],[type=radio],[type=range],[type=color]),select,textarea,[contenteditable=true]') &&
        parseFloat(style.fontSize) < 16) issues.add('police ' + name);
    if (['auto', 'scroll'].includes(style.overflowX) && element.scrollWidth > element.clientWidth + 1 &&
        !element.querySelector('table')) issues.add('défilement ' + name);
    if (!element.matches('button, [role=button], a[href], summary')) continue;
    const rect = element.getBoundingClientRect();
    if (!element.closest('table') && (rect.left < -1 || rect.right > root.clientWidth + 1)) {
      issues.add('action hors écran ' + name);
    }
    if (!element.textContent?.trim()) continue;
    const label = name + ' ' + element.textContent.trim().slice(0, 25);
    if (element.scrollWidth > element.clientWidth + 1 || element.scrollHeight > element.clientHeight + 2) {
      issues.add('contenu coupé ' + label);
    }
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
    const range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.parentElement?.getClientRects().length || node.parentElement.closest('svg, [aria-hidden=true]')) continue;
      for (const word of (node.textContent ?? '').matchAll(/[\p{L}\p{N}]{3,}/gu)) {
        range.setStart(node, word.index);
        range.setEnd(node, word.index + word[0].length);
        const lines = [...range.getClientRects()].filter(rect => rect.width > 0);
        if (lines.length > 1 && lines.at(-1)!.top > lines[0].top + 2) issues.add('mot coupé ' + label);
      }
    }
  }
  return [...issues];
}
