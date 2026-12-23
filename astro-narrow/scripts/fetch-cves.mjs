// Saves the newest critical CVEs to dist/cves.json
import { writeFile, rename } from 'node:fs/promises';

const API = 'https://services.nvd.nist.gov/rest/json/cves/2.0';
const now = new Date();
const start = new Date(now - 72 * 3600e3);
const found = [];

// NVD's severity filter misses vendor-only scores, so filter here
for (let index = 0, total = 1; index < total; index += 2000) {
  if (index) await new Promise((r) => setTimeout(r, 7000)); // rate limit
  const url = `${API}?pubStartDate=${start.toISOString()}&pubEndDate=${now.toISOString()}&resultsPerPage=2000&startIndex=${index}&noRejected`;
  const res = await fetch(url, { signal: AbortSignal.timeout(90_000) });
  if (!res.ok) throw new Error(`NVD returned ${res.status}`);
  const data = await res.json();
  total = data.totalResults;

  for (const { cve } of data.vulnerabilities) {
    const m = cve.metrics ?? {};
    const scores = [...(m.cvssMetricV40 ?? []), ...(m.cvssMetricV31 ?? []), ...(m.cvssMetricV30 ?? [])];
    const best = scores.find((s) => s.type === 'Primary') ?? scores.sort((a, b) => b.cvssData.baseScore - a.cvssData.baseScore)[0];
    if (!best || best.cvssData.baseScore < 9) continue;
    const text = cve.descriptions.find((d) => d.lang === 'en')?.value ?? '';
    found.push({ id: cve.id, score: best.cvssData.baseScore, published: cve.published, text: text.slice(0, 400) });
  }
}

found.sort((a, b) => b.published.localeCompare(a.published));
await writeFile('dist/cves.tmp', JSON.stringify({ updated: now.toISOString(), items: found.slice(0, 100) }));
await rename('dist/cves.tmp', 'dist/cves.json');
console.log(`saved ${Math.min(found.length, 100)} of ${found.length} critical CVEs`);
