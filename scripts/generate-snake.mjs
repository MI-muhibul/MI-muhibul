import fs from 'node:fs';
import path from 'node:path';

const owner = process.env.GITHUB_REPOSITORY_OWNER || 'MI-muhibul';
const token = process.env.GITHUB_TOKEN || '';

const PALETTES = {
  dark: {
    outerBg: '#0D1117',
    cardBg: '#161B22',
    arenaBg: '#0D1117',
    border: '#30363D',
    titleCol: '#F0F6FC',
    mutedCol: '#8B949E',
    headCol: '#D2A8FF',
    bodyCols: ['#9E70F3', '#8957E5'],
    crashCol: '#F85149',
    amberCol: '#D29922',
    overlayBg: 'rgba(13, 17, 23, 0.90)',
    levels: {
      NONE: '#161B22',
      FIRST_QUARTILE: '#0E4429',
      SECOND_QUARTILE: '#006D32',
      THIRD_QUARTILE: '#26A641',
      FOURTH_QUARTILE: '#39D353',
    },
    emptyCell: '#161B22',
  },
  light: {
    outerBg: '#FFFFFF',
    cardBg: '#F6F8FA',
    arenaBg: '#FFFFFF',
    border: '#D0D7DE',
    titleCol: '#1F2328',
    mutedCol: '#57606A',
    headCol: '#6639BA',
    bodyCols: ['#8250DF', '#9A6CF0'],
    crashCol: '#CF222E',
    amberCol: '#9A6700',
    overlayBg: 'rgba(255, 255, 255, 0.92)',
    levels: {
      NONE: '#EBEDF0',
      FIRST_QUARTILE: '#9BE9A8',
      SECOND_QUARTILE: '#40C463',
      THIRD_QUARTILE: '#30A14E',
      FOURTH_QUARTILE: '#216E39',
    },
    emptyCell: '#EBEDF0',
  },
};

function esc(str) {
  return String(str ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

async function fetchCalendar() {
  if (!token) {
    throw new Error('GITHUB_TOKEN is required to query contributionCalendar via GraphQL');
  }
  const query = `
    query($login: String!) {
      user(login: $login) {
        contributionsCollection {
          contributionCalendar {
            weeks {
              contributionDays {
                contributionCount
                contributionLevel
                date
              }
            }
          }
        }
      }
    }
  `;
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
      'User-Agent': `${owner}-custom-snake`,
    },
    body: JSON.stringify({ query, variables: { login: owner } }),
  });
  if (!res.ok) {
    throw new Error(`GraphQL HTTP ${res.status}: ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors?.length) {
    throw new Error(`GraphQL error: ${JSON.stringify(json.errors)}`);
  }
  const weeks = json.data?.user?.contributionsCollection?.contributionCalendar?.weeks;
  if (!weeks?.length) {
    throw new Error('No contributionCalendar weeks returned');
  }
  return weeks;
}

const DIRS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function getOccupied(path, len) {
  const occ = new Set();
  const start = Math.max(0, path.length - len);
  for (let i = start; i < path.length; i++) {
    occ.add(`${path[i].c},${path[i].r}`);
  }
  return occ;
}

function floodCount(startC, startR, blockedSet, cols, rows) {
  const visited = new Set([`${startC},${startR}`]);
  const queue = [{ c: startC, r: startR }];
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const [dc, dr] of DIRS) {
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const key = `${nc},${nr}`;
      if (blockedSet.has(key) || visited.has(key)) continue;
      visited.add(key);
      queue.push({ c: nc, r: nr });
    }
  }
  return visited.size;
}

function bfsNextStep(fromC, fromR, targetPredicate, blockedSet, cols, rows) {
  const visited = new Set([`${fromC},${fromR}`]);
  const queue = [];
  for (const [dc, dr] of DIRS) {
    const nc = fromC + dc;
    const nr = fromR + dr;
    if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
    const key = `${nc},${nr}`;
    if (blockedSet.has(key) || visited.has(key)) continue;
    const first = { c: nc, r: nr };
    if (targetPredicate(nc, nr)) return first;
    visited.add(key);
    queue.push({ c: nc, r: nr, first });
  }
  let head = 0;
  while (head < queue.length) {
    const cur = queue[head++];
    for (const [dc, dr] of DIRS) {
      const nc = cur.c + dc;
      const nr = cur.r + dr;
      if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
      const key = `${nc},${nr}`;
      if (blockedSet.has(key) || visited.has(key)) continue;
      if (targetPredicate(nc, nr)) return cur.first;
      visited.add(key);
      queue.push({ c: nc, r: nr, first: cur.first });
    }
  }
  return null;
}

function buildSnakePlan(weeks) {
  const cols = weeks.length;
  const rows = 7;
  const grid = Array.from({ length: cols }, (_, c) =>
    Array.from({ length: rows }, (__, r) => {
      const day = weeks[c]?.contributionDays?.[r];
      return {
        c,
        r,
        count: day?.contributionCount || 0,
        level: day?.contributionLevel || 'NONE',
        eatStep: null,
      };
    })
  );

  const active = [];
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      if (grid[c][r].count > 0) active.push(grid[c][r]);
    }
  }
  if (active.length === 0) {
    for (const [c, r] of [[4, 2], [16, 4], [30, 1], [44, 5]]) {
      if (grid[c]?.[r]) {
        grid[c][r].count = 1;
        grid[c][r].level = 'SECOND_QUARTILE';
        active.push(grid[c][r]);
      }
    }
  }

  const remaining = new Set(active.map((d) => `${d.c},${d.r}`));
  const minCol = Math.min(...active.map((d) => d.c));
  const firstInMin = active.find((d) => d.c === minCol) || active[0];
  let curC = Math.max(0, minCol - 5);
  let curR = firstInMin.r;
  const path = [{ c: curC, r: curR }];
  const birthSteps = [];

  const checkEat = (c, r, stepIdx) => {
    const key = `${c},${r}`;
    if (remaining.has(key)) {
      remaining.delete(key);
      grid[c][r].eatStep = stepIdx;
      birthSteps.push(stepIdx);
    }
  };
  checkEat(curC, curR, 0);

  while (remaining.size > 0 && path.length < 450) {
    const curLen = Math.min(36, 3 + birthSteps.length);
    const blocked = getOccupied(path, curLen);
    let chosen = bfsNextStep(
      curC,
      curR,
      (c, r) => remaining.has(`${c},${r}`),
      blocked,
      cols,
      rows
    );

    if (chosen) {
      const willEat = remaining.has(`${chosen.c},${chosen.r}`);
      if (!(remaining.size === 1 && willEat)) {
        const nextLen = Math.min(36, 3 + birthSteps.length + (willEat ? 1 : 0));
        const nextBlocked = getOccupied([...path, chosen], nextLen);
        const space = floodCount(chosen.c, chosen.r, nextBlocked, cols, rows);
        if (space < Math.min(nextLen, 18)) {
          chosen = null;
        }
      }
    }

    if (!chosen) {
      let bestNeighbor = null;
      let bestSpace = -1;
      for (const [dc, dr] of DIRS) {
        const nc = curC + dc;
        const nr = curR + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const key = `${nc},${nr}`;
        if (blocked.has(key)) continue;
        const nextBlocked = getOccupied([...path, { c: nc, r: nr }], curLen);
        const space = floodCount(nc, nr, nextBlocked, cols, rows);
        if (space > bestSpace) {
          bestSpace = space;
          bestNeighbor = { c: nc, r: nr };
        }
      }
      chosen = bestNeighbor;
    }

    if (!chosen) break;
    curC = chosen.c;
    curR = chosen.r;
    path.push({ c: curC, r: curR });
    checkEat(curC, curR, path.length - 1);
  }

  // After eating all contributions, navigate to the nearest arena boundary without self-collision
  const curLenFinal = Math.min(36, 3 + birthSteps.length);
  const isBoundary = (c, r) => c === 0 || c === cols - 1 || r === 0 || r === rows - 1;
  let wallSteps = 0;
  while (!isBoundary(curC, curR) && wallSteps < 60) {
    const blocked = getOccupied(path, curLenFinal);
    let next = bfsNextStep(curC, curR, isBoundary, blocked, cols, rows);
    if (!next) {
      let bestSpace = -1;
      for (const [dc, dr] of DIRS) {
        const nc = curC + dc;
        const nr = curR + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        if (blocked.has(`${nc},${nr}`)) continue;
        const space = floodCount(nc, nr, getOccupied([...path, { c: nc, r: nr }], curLenFinal), cols, rows);
        if (space > bestSpace) {
          bestSpace = space;
          next = { c: nc, r: nr };
        }
      }
    }
    if (!next) break;
    curC = next.c;
    curR = next.r;
    path.push({ c: curC, r: curR });
    wallSteps++;
  }

  let endC = curC;
  let endR = curR;
  if (curR === 0) endR = -0.38;
  else if (curR === rows - 1) endR = rows - 0.62;
  else if (curC === 0) endC = -0.38;
  else endC = cols - 0.62;
  path.push({ c: endC, r: endR });

  // Verify zero self-collisions across all grid steps
  const birthSet = new Set(birthSteps);
  let simLen = 3;
  let collisions = 0;
  for (let s = 1; s < path.length - 1; s++) {
    const head = path[s];
    const start = Math.max(0, s - (simLen - 1));
    for (let b = start; b < s; b++) {
      if (path[b].c === head.c && path[b].r === head.r) {
        collisions++;
      }
    }
    if (birthSet.has(s) && simLen < 36) simLen++;
  }
  console.log(`Self-collisions: ${collisions}`);
  if (collisions > 0) {
    throw new Error(`Detected ${collisions} self-collisions in snake path!`);
  }

  return {
    cols,
    rows,
    grid,
    path,
    birthSteps,
    totalEaten: active.length - remaining.size,
    crashPoint: { c: endC, r: endR },
  };
}

function buildCornerKeyframes(points, totalSteps, crashPct, gridX, gridY, step) {
  const toPct = (s) => +((s / totalSteps) * crashPct).toFixed(3);
  const raw = [];
  for (let s = 0; s <= totalSteps; s++) {
    const p = points(s);
    if (raw.length >= 2) {
      const a = raw[raw.length - 2];
      const b = raw[raw.length - 1];
      const dc1 = b.c - a.c, dr1 = b.r - a.r, ds1 = b.s - a.s;
      const dc2 = p.c - b.c, dr2 = p.r - b.r, ds2 = p.s - b.s;
      const stationary = dc1 === 0 && dr1 === 0 && dc2 === 0 && dr2 === 0;
      const moving = (dc1 !== 0 || dr1 !== 0) && (dc2 !== 0 || dr2 !== 0);
      const sameVel = moving && dc1 * ds2 === dc2 * ds1 && dr1 * ds2 === dr2 * ds1;
      if ((stationary || sameVel) && s !== totalSteps) {
        raw[raw.length - 1] = { s, c: p.c, r: p.r };
        continue;
      }
    }
    raw.push({ s, c: p.c, r: p.r });
  }

  const dedup = new Map();
  for (const k of raw) {
    const pct = toPct(k.s);
    dedup.set(pct, k);
  }

  const lines = [];
  for (const [pct, k] of dedup.entries()) {
    const x = +(gridX + k.c * step).toFixed(1);
    const y = +(gridY + k.r * step).toFixed(1);
    lines.push(`${pct}% { transform: translate(${x}px, ${y}px); }`);
  }
  const last = raw[raw.length - 1];
  const lx = +(gridX + last.c * step).toFixed(1);
  const ly = +(gridY + last.r * step).toFixed(1);
  const first = raw[0];
  const fx = +(gridX + first.c * step).toFixed(1);
  const fy = +(gridY + first.r * step).toFixed(1);
  lines.push(`98.5% { transform: translate(${lx}px, ${ly}px); }`);
  lines.push(`100% { transform: translate(${fx}px, ${fy}px); }`);
  return lines.join(' ');
}

function renderSnakeSvg(theme, plan) {
  const pal = PALETTES[theme];
  const { cols, rows, grid, path, birthSteps, totalEaten, crashPoint } = plan;
  const cell = 14;
  const step = 18;
  const gridW = (cols - 1) * step + cell;
  const gridH = (rows - 1) * step + cell;
  const width = 1040;
  const height = 210;
  const gridX = Math.round((width - gridW) / 2);
  const gridY = 52;

  const totalSteps = Math.max(1, path.length - 1);
  const duration = Math.min(22, Math.max(18, Math.round(totalSteps * 0.14) + 5));
  const crashPct = 76;
  const initialLen = 3;
  const maxRenderSegments = 36;
  const renderCount = Math.min(maxRenderSegments, initialLen + birthSteps.length);
  const finalLength = initialLen + totalEaten;

  const cssRules = [];

  // Contribution cell eat animations
  const cellRects = [];
  let eatIdx = 0;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      const d = grid[c][r];
      const x = gridX + c * step;
      const y = gridY + r * step;
      const baseFill = pal.levels[d.level] || pal.emptyCell;
      if (d.eatStep !== null) {
        const cls = `e${eatIdx++}`;
        const pct = +((d.eatStep / totalSteps) * crashPct).toFixed(3);
        const pre = Math.max(0.001, +(pct - 0.02).toFixed(3));
        cssRules.push(
          `@keyframes ${cls} { 0%, ${pre}% { fill: ${baseFill}; } ${pct}%, 96% { fill: ${pal.emptyCell}; } 100% { fill: ${baseFill}; } } .${cls} { animation: ${cls} ${duration}s linear infinite; }`
        );
        cellRects.push(`<rect class="${cls}" x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${baseFill}"/>`);
      } else {
        cellRects.push(`<rect x="${x}" y="${y}" width="${cell}" height="${cell}" rx="3" fill="${baseFill}"/>`);
      }
    }
  }

  // Snake segment animations
  const snakeRects = [];
  for (let k = renderCount - 1; k >= 0; k--) {
    const posAt = (s) => path[Math.max(0, s - k)];
    const kf = buildCornerKeyframes(posAt, totalSteps, crashPct, gridX, gridY, step);
    const moveName = `m${k}`;
    cssRules.push(`@keyframes ${moveName} { ${kf} }`);

    const isHead = k === 0;
    const isTailEnd = k >= Math.floor(renderCount * 0.75);
    const fill = isHead ? pal.headCol : isTailEnd ? pal.bodyCols[1] : pal.bodyCols[0];
    const rx = isHead ? 6 : 5;

    let animProp = `${moveName} ${duration}s linear infinite`;

    if (isHead) {
      cssRules.push(
        `@keyframes headCrash { 0%, 75.8% { fill: ${pal.headCol}; } 76%, 96% { fill: ${pal.crashCol}; } 100% { fill: ${pal.headCol}; } }`
      );
      animProp += `, headCrash ${duration}s linear infinite`;
    } else if (k >= initialLen) {
      const bStep = birthSteps[k - initialLen] ?? 0;
      const bPct = +((bStep / totalSteps) * crashPct).toFixed(3);
      const visName = `v${k}`;
      if (bPct <= 0.05) {
        cssRules.push(
          `@keyframes ${visName} { 0%, 95.5% { opacity: 1; } 98%, 100% { opacity: 0; } }`
        );
      } else {
        const bPre = +(bPct - 0.05).toFixed(3);
        cssRules.push(
          `@keyframes ${visName} { 0%, ${bPre}% { opacity: 0; } ${bPct}%, 95.5% { opacity: 1; } 98%, 100% { opacity: 0; } }`
        );
      }
      animProp += `, ${visName} ${duration}s linear infinite`;
    }

    cssRules.push(`.s${k} { animation: ${animProp}; }`);
    snakeRects.push(`<rect class="s${k}" x="-1" y="-1" width="16" height="16" rx="${rx}" fill="${fill}"/>`);
  }

  cssRules.push(`
    @keyframes snakeGroupVis {
      0% { opacity: 0; }
      1.5%, 94.5% { opacity: 1; }
      97.5%, 100% { opacity: 0; }
    }
    .snake-group { animation: snakeGroupVis ${duration}s linear infinite; }
  `);

  // Wall crash coordinates
  const crashX = +(gridX + crashPoint.c * step + cell / 2).toFixed(1);
  const crashY = +(gridY + crashPoint.r * step + cell / 2).toFixed(1);

  // Arena shake + wall border flash + shockwave + sparks + GAME OVER modal
  cssRules.push(`
    @keyframes arenaShake {
      0%, 75.8% { transform: translate(0px, 0px); }
      76.4% { transform: translate(-6px, 3px); }
      77.0% { transform: translate(6px, -3px); }
      77.6% { transform: translate(-4px, -2px); }
      78.2% { transform: translate(4px, 2px); }
      78.8% { transform: translate(-2px, 1px); }
      79.5%, 100% { transform: translate(0px, 0px); }
    }
    .arena { animation: arenaShake ${duration}s linear infinite; }

    @keyframes wallFlash {
      0%, 75.8% { stroke: ${pal.border}; stroke-width: 1.2; }
      76%, 81% { stroke: ${pal.crashCol}; stroke-width: 2.5; }
      83%, 95% { stroke: ${pal.crashCol}; stroke-width: 1.5; }
      98%, 100% { stroke: ${pal.border}; stroke-width: 1.2; }
    }
    .arena-wall { animation: wallFlash ${duration}s linear infinite; }

    @keyframes shockwave {
      0%, 75.8% { r: 3; opacity: 0; stroke-width: 3; }
      76% { r: 4; opacity: 0.95; stroke-width: 3; }
      81% { r: 46; opacity: 0; stroke-width: 0.5; }
      100% { r: 46; opacity: 0; }
    }
    .shock { animation: shockwave ${duration}s ease-out infinite; }

    @keyframes sparkBurst {
      0%, 75.8% { opacity: 0; transform: scale(0.2); }
      76.5% { opacity: 1; transform: scale(1); }
      80.5% { opacity: 0; transform: scale(1.6); }
      100% { opacity: 0; }
    }
    .sparks { transform-origin: ${crashX}px ${crashY}px; animation: sparkBurst ${duration}s ease-out infinite; }

    @keyframes gameOver {
      0%, 78.5% { opacity: 0; transform: scale(0.94); }
      80.5%, 95% { opacity: 1; transform: scale(1); }
      97.5%, 100% { opacity: 0; transform: scale(0.96); }
    }
    .gameover { transform-origin: 520px 115px; animation: gameOver ${duration}s ease-out infinite; }

    @keyframes replayBlink {
      0%, 49% { opacity: 1; }
      50%, 100% { opacity: 0.25; }
    }
    .replay { animation: replayBlink 1s step-end infinite; }

    @keyframes hudCrash {
      0%, 75.8% { opacity: 1; }
      76%, 96% { opacity: 0.35; }
      100% { opacity: 1; }
    }
    .hud-live { animation: hudCrash ${duration}s linear infinite; }
  `);

  const arenaX = gridX - 10;
  const arenaY = gridY - 10;
  const arenaW = gridW + 20;
  const arenaH = gridH + 20;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" role="img" aria-label="Growing GitHub Contribution Snake with Wall Crash Game Over">
  <defs>
    <style>${cssRules.join('\n')}</style>
    <clipPath id="arena-clip-${theme}">
      <rect x="${arenaX}" y="${arenaY}" width="${arenaW}" height="${arenaH}" rx="8"/>
    </clipPath>
  </defs>

  <rect width="${width}" height="${height}" fill="${pal.outerBg}"/>
  <rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="14" fill="${pal.cardBg}" stroke="${pal.border}" stroke-width="1.2"/>

  <!-- Top HUD -->
  <circle class="hud-live" cx="30" cy="24" r="4" fill="${pal.bodyCols[0]}"/>
  <text x="43" y="28" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" font-weight="700" letter-spacing="1.2" fill="${pal.titleCol}">CONTRIBUTION SNAKE</text>
  <text x="${width - 28}" y="28" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="${pal.mutedCol}">EATEN: <tspan fill="${pal.titleCol}" font-weight="700">${totalEaten}</tspan> · FINAL LENGTH: <tspan fill="${pal.headCol}" font-weight="700">${finalLength}</tspan></text>

  <!-- Shaking Arena -->
  <g class="arena">
    <g clip-path="url(#arena-clip-${theme})">
      <rect x="${arenaX}" y="${arenaY}" width="${arenaW}" height="${arenaH}" fill="${pal.arenaBg}"/>
      ${cellRects.join('\n      ')}
      <g class="snake-group">
        ${snakeRects.join('\n        ')}
      </g>

      <!-- Crash shockwave & sparks -->
      <circle class="shock" cx="${crashX}" cy="${crashY}" r="4" fill="none" stroke="${pal.crashCol}"/>
      <g class="sparks" stroke="${pal.amberCol}" stroke-width="2" stroke-linecap="round">
        <line x1="${crashX - 16}" y1="${crashY - 12}" x2="${crashX - 6}" y2="${crashY - 4}"/>
        <line x1="${crashX + 16}" y1="${crashY - 12}" x2="${crashX + 6}" y2="${crashY - 4}"/>
        <line x1="${crashX - 18}" y1="${crashY + 10}" x2="${crashX - 7}" y2="${crashY + 3}"/>
        <line x1="${crashX + 18}" y1="${crashY + 10}" x2="${crashX + 7}" y2="${crashY + 3}"/>
        <line x1="${crashX}" y1="${crashY - 20}" x2="${crashX}" y2="${crashY - 8}"/>
        <line x1="${crashX}" y1="${crashY + 20}" x2="${crashX}" y2="${crashY + 8}"/>
      </g>
    </g>
    <rect class="arena-wall" x="${arenaX}" y="${arenaY}" width="${arenaW}" height="${arenaH}" rx="8" fill="none" stroke="${pal.border}" stroke-width="1.2"/>
  </g>

  <!-- GAME OVER Modal -->
  <g class="gameover">
    <rect x="300" y="64" width="440" height="102" rx="12" fill="${pal.overlayBg}" stroke="${pal.crashCol}" stroke-width="1.5"/>
    <text x="520" y="98" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="24" font-weight="800" letter-spacing="3" fill="${pal.crashCol}">GAME OVER</text>
    <text x="520" y="122" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11.5" fill="${pal.titleCol}">WALL COLLISION · ${totalEaten} CONTRIBUTIONS EATEN · LEN ${finalLength}</text>
    <text class="replay" x="520" y="146" text-anchor="middle" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700" letter-spacing="1.2" fill="${pal.headCol}">↻ REPLAYING...</text>
  </g>
</svg>`;
}

async function main() {
  const weeks = await fetchCalendar();
  const plan = buildSnakePlan(weeks);
  fs.mkdirSync('dist', { recursive: true });
  for (const theme of ['dark', 'light']) {
    const svg = renderSnakeSvg(theme, plan);
    const file = theme === 'dark' ? 'github-contribution-grid-snake-dark.svg' : 'github-contribution-grid-snake.svg';
    fs.writeFileSync(path.join('dist', file), svg, 'utf8');
  }
  console.log(`Generated custom snake SVGs: ${plan.totalEaten} contributions eaten, ${plan.path.length} steps, wall crash at (${plan.crashPoint.c}, ${plan.crashPoint.r}).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
