function el(tag: string, className: string, text = '') {
  const node = document.createElement(tag);
  node.className = className;
  node.textContent = text; // textContent: CVE text is untrusted
  return node;
}

export async function loadCves() {
  const box = document.querySelector<HTMLElement>('[data-cves]');
  if (!box) return;
  const status = document.querySelector('[data-cves-status]');
  try {
    const base = import.meta.env.BASE_URL.replace(/\/?$/, '/');
    const res = await fetch(`${base}cves.json`, { cache: 'no-store' });
    if (!res.ok) throw new Error();
    const { updated, items } = await res.json();
    const rows = items.slice(0, Number(box.dataset.cves)).map((c: any) => {
      const row = el('div', 'border-l-2 border-[var(--color-important)] pl-2 space-y-1');
      const head = el('div', 'flex items-center justify-between gap-2');
      const link = el('a', 'text-[var(--color-primary)] font-bold hover:underline', c.id) as HTMLAnchorElement;
      link.href = `https://nvd.nist.gov/vuln/detail/${encodeURIComponent(c.id)}`;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      head.append(link, el('span', 'bg-[var(--color-caution)] text-white px-1.5 rounded font-bold', `CRIT ${c.score.toFixed(1)}`));
      row.append(head, el('p', 'line-clamp-2 break-words', c.text));
      return row;
    });
    box.replaceChildren(...(rows.length ? rows : [el('p', '', 'No critical CVEs in the last 72 hours.')]));
    if (status) status.textContent = `Updated ${new Date(updated).toLocaleString('en-GB')}`;
  } catch {
    box.replaceChildren(el('p', '', 'CVE feed is unavailable right now.'));
  }
}
