import fs from 'node:fs';
import path from 'node:path';

const owner = process.env.GITHUB_REPOSITORY_OWNER || 'MI-muhibul';
const token = process.env.GITHUB_TOKEN || '';

const LANG_COLORS = {
  TypeScript: '#3178C6',
  JavaScript: '#F1E05A',
  Python: '#3572A5',
  PHP: '#4F5D95',
  Dart: '#00B4AB',
  'C++': '#F34B7D',
  HTML: '#E34C26',
  CSS: '#563D7C',
  Shell: '#89E051',
  Dockerfile: '#384D54',
};

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function ghFetch(url) {
  const headers = {
    Accept: 'application/vnd.github+json',
    'User-Agent': `${owner}-profile-metrics`,
  };
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(url, { headers });
  if (!res.ok) {
    throw new Error(`GitHub API ${res.status} for ${url}: ${await res.text()}`);
  }
  return res.json();
}

function formatDate(iso) {
  const d = new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' });
}

function renderSvg({ theme, publicRepos, liveDeploys, topLangs, recentRepos, updatedDate }) {
  const isDark = theme === 'dark';
  const outerBg = isDark ? '#0D1117' : '#FFFFFF';
  const cardBg = isDark ? '#161B22' : '#F6F8FA';
  const innerBg = isDark ? '#0D1117' : '#FFFFFF';
  const border = isDark ? '#30363D' : '#D0D7DE';
  const titleCol = isDark ? '#F0F6FC' : '#1F2328';
  const mutedCol = isDark ? '#8B949E' : '#57606A';
  const textCol = isDark ? '#C9D1D9' : '#1F2328';
  const accent = isDark ? '#58A6FF' : '#0969DA';
  const green = isDark ? '#3FB950' : '#1A7F37';

  const primaryStack = topLangs[0]?.name || 'TypeScript';

  // Build segmented Language DNA bar (width 540px)
  const barWidth = 540;
  let barX = 0;
  const barSegments = topLangs
    .map((l, i) => {
      const w = i === topLangs.length - 1 ? Math.max(2, barWidth - barX) : Math.max(4, Math.round((l.pct / 100) * barWidth));
      const rect = `<rect x="${barX}" y="0" width="${w}" height="10" fill="${l.color}"/>`;
      barX += w;
      return rect;
    })
    .join('');

  // Build Language DNA legend
  let legX = 0;
  const legendItems = topLangs
    .slice(0, 4)
    .map((l) => {
      const item = `
        <circle cx="${legX + 4}" cy="5" r="4" fill="${l.color}"/>
        <text x="${legX + 13}" y="9" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="${textCol}">${esc(l.name)} <tspan fill="${mutedCol}">${l.pct.toFixed(0)}%</tspan></text>`;
      legX += Math.max(105, l.name.length * 7.5 + 48);
      return item;
    })
    .join('');

  // Build Recently Shipped rows (4 rows)
  const recentRows = recentRepos
    .map((r, idx) => {
      const y = 52 + idx * 38;
      const lang = r.language || 'Code';
      const dotCol = LANG_COLORS[lang] || '#8B949E';
      const repoName = r.name.length > 24 ? `${r.name.slice(0, 23)}…` : r.name;
      return `
      <rect x="24" y="${y}" width="540" height="31" rx="7" fill="${innerBg}" stroke="${border}" stroke-width="1"/>
      <circle cx="40" cy="${y + 15.5}" r="4" fill="${dotCol}"/>
      <text x="53" y="${y + 19.5}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="12" font-weight="600" fill="${titleCol}">${esc(repoName)}</text>
      <text x="360" y="${y + 19.5}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="${mutedCol}">${esc(lang)}</text>
      <text x="550" y="${y + 19.5}" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="${mutedCol}">${esc(r.pushed)}</text>`;
    })
    .join('');

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 220" width="1200" height="220" role="img" aria-label="Live GitHub Telemetry">
  <defs>
    <style>
      @keyframes pulse {
        0%, 100% { r: 3.5; opacity: 0.75; }
        50% { r: 7; opacity: 0; }
      }
      .live-dot { animation: pulse 2.4s ease-out infinite; }
    </style>
    <clipPath id="dna-bar-${theme}">
      <rect x="0" y="0" width="${barWidth}" height="10" rx="5"/>
    </clipPath>
  </defs>

  <rect width="1200" height="220" fill="${outerBg}"/>

  <!-- Left Bento: Live Telemetry & Language DNA -->
  <g transform="translate(0, 0)">
    <rect x="1" y="1" width="588" height="218" rx="14" fill="${cardBg}" stroke="${border}" stroke-width="1.2"/>
    <circle class="live-dot" cx="28" cy="28" r="3.5" fill="${accent}"/>
    <circle cx="28" cy="28" r="3.5" fill="${accent}"/>
    <text x="42" y="32" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${titleCol}">LIVE TELEMETRY &amp; LANGUAGE DNA</text>
    <text x="564" y="32" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" fill="${mutedCol}">UPDATED ${esc(updatedDate)}</text>

    <!-- 3 Metric Boxes -->
    <g transform="translate(24, 50)">
      <rect x="0" y="0" width="172" height="66" rx="10" fill="${innerBg}" stroke="${border}" stroke-width="1"/>
      <text x="16" y="24" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" fill="${mutedCol}">PUBLIC REPOS</text>
      <text x="16" y="52" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="24" font-weight="700" fill="${titleCol}">${publicRepos}</text>

      <rect x="184" y="0" width="172" height="66" rx="10" fill="${innerBg}" stroke="${border}" stroke-width="1"/>
      <text x="200" y="24" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" fill="${mutedCol}">LIVE DEPLOYS</text>
      <text x="200" y="52" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="24" font-weight="700" fill="${green}">${liveDeploys}</text>

      <rect x="368" y="0" width="172" height="66" rx="10" fill="${innerBg}" stroke="${border}" stroke-width="1"/>
      <text x="384" y="24" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" fill="${mutedCol}">PRIMARY STACK</text>
      <text x="384" y="52" font-family="-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif" font-size="20" font-weight="700" fill="${accent}">${esc(primaryStack)}</text>
    </g>

    <!-- Language DNA Bar -->
    <g transform="translate(24, 142)" clip-path="url(#dna-bar-${theme})">
      <rect x="0" y="0" width="${barWidth}" height="10" fill="${innerBg}"/>
      ${barSegments}
    </g>

    <!-- Language DNA Legend -->
    <g transform="translate(24, 174)">
      ${legendItems}
    </g>
  </g>

  <!-- Right Bento: Recently Shipped -->
  <g transform="translate(610, 0)">
    <rect x="1" y="1" width="588" height="218" rx="14" fill="${cardBg}" stroke="${border}" stroke-width="1.2"/>
    <circle class="live-dot" cx="28" cy="28" r="3.5" fill="${green}"/>
    <circle cx="28" cy="28" r="3.5" fill="${green}"/>
    <text x="42" y="32" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${titleCol}">RECENTLY SHIPPED</text>
    <text x="564" y="32" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="10.5" fill="${mutedCol}">AUTO-SYNCED</text>
    ${recentRows}
  </g>
</svg>`;
}

async function main() {
  const allRepos = await ghFetch(`https://api.github.com/users/${owner}/repos?per_page=100&sort=pushed&type=owner`);
  const repos = allRepos.filter((r) => !r.fork && r.name.toLowerCase() !== owner.toLowerCase());

  const publicRepos = repos.length;
  const liveDeploys = repos.filter((r) => r.homepage && r.homepage.trim().length > 0).length;

  const langTotals = {};
  const langPayloads = await Promise.all(
    repos.slice(0, 15).map((r) => ghFetch(r.languages_url).catch(() => ({})))
  );
  for (const map of langPayloads) {
    for (const [lang, bytes] of Object.entries(map)) {
      langTotals[lang] = (langTotals[lang] || 0) + bytes;
    }
  }

  const totalBytes = Object.values(langTotals).reduce((a, b) => a + b, 0) || 1;
  const topLangs = Object.entries(langTotals)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([name, bytes]) => ({
      name,
      pct: (bytes / totalBytes) * 100,
      color: LANG_COLORS[name] || '#8B949E',
    }));

  const recentRepos = repos.slice(0, 4).map((r) => ({
    name: r.name,
    language: r.language || 'Code',
    pushed: formatDate(r.pushed_at),
  }));

  const updatedDate = new Date().toISOString().slice(0, 10);
  fs.mkdirSync('dist', { recursive: true });

  for (const theme of ['dark', 'light']) {
    const svg = renderSvg({ theme, publicRepos, liveDeploys, topLangs, recentRepos, updatedDate });
    fs.writeFileSync(path.join('dist', `metrics-${theme}.svg`), svg, 'utf8');
  }
  console.log(`Generated metrics SVGs for ${owner}: ${publicRepos} repos, ${liveDeploys} live deploys.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
