// Code is part of the sanitized archive HTML. Keep examples as plain preformatted text.
export function bindCodeCopy(root: HTMLElement) {
  const resets = new Map<HTMLButtonElement, number>();
  let disposed = false;

  const copy = async (event: MouseEvent) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest<HTMLButtonElement>(
      'button[data-copy-code]',
    );
    const code = button?.closest('.reading-code')?.querySelector('pre');
    if (!button || !code?.textContent) return;
    window.clearTimeout(resets.get(button));
    try {
      // Legacy syntax highlighting can use <br> rather than a newline.
      await navigator.clipboard.writeText(
        code.querySelector('br') ? code.innerText : code.textContent,
      );
      if (disposed) return;
      button.textContent = '已复制';
    } catch {
      if (disposed) return;
      // Browsers can disallow writes in non-secure contexts. Let people copy manually.
      const selection = window.getSelection();
      if (selection) {
        const range = document.createRange();
        range.selectNodeContents(code);
        selection.removeAllRanges();
        selection.addRange(range);
      }
      button.textContent = selection ? '已选中，请手动复制' : '请手动复制';
    }
    resets.set(
      button,
      window.setTimeout(() => {
        button.textContent = '复制代码';
        resets.delete(button);
      }, 2400),
    );
  };
  root.addEventListener('click', copy);
  return () => {
    disposed = true;
    root.removeEventListener('click', copy);
    for (const timer of resets.values()) window.clearTimeout(timer);
  };
}
