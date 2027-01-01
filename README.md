<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/hero-light.svg" />
  <img alt="Md Muhibul Islam Abir — Full-Stack Developer" src="./assets/hero-dark.svg" width="100%" />
</picture>

<p align="center">
  <a href="mailto:muhibulislamabir@gmail.com">
    <img src="https://img.shields.io/badge/Email-muhibulislamabir%40gmail.com-161B22?style=flat-square&logo=gmail&logoColor=white" alt="Email" />
  </a>
  <a href="https://github.com/MI-muhibul">
    <img src="https://img.shields.io/badge/GitHub-@MI--muhibul-161B22?style=flat-square&logo=github&logoColor=white" alt="GitHub" />
  </a>
</p>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/terminal-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/terminal-light.svg" />
  <img alt="Interactive Terminal Intro" src="./assets/terminal-dark.svg" width="100%" />
</picture>

### Selected Work

<p align="center">
  <a href="https://pixelmart-client-umber.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/card-pixelmart-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/card-pixelmart-light.svg" />
      <img alt="PixelMart" src="./assets/card-pixelmart-dark.svg" width="49%" />
    </picture>
  </a>
  &nbsp;
  <a href="https://rental-client-kohl.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/card-heavyrent-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/card-heavyrent-light.svg" />
      <img alt="HEAVYRENT" src="./assets/card-heavyrent-dark.svg" width="49%" />
    </picture>
  </a>
</p>

<p align="center">
  <a href="https://equityflow-web.onrender.com">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/card-equityflow-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/card-equityflow-light.svg" />
      <img alt="EquityFlow" src="./assets/card-equityflow-dark.svg" width="49%" />
    </picture>
  </a>
  &nbsp;
  <a href="https://assignment8-flax.vercel.app">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="./assets/card-goodneighbors-dark.svg" />
      <source media="(prefers-color-scheme: light)" srcset="./assets/card-goodneighbors-light.svg" />
      <img alt="Good Neighbors" src="./assets/card-goodneighbors-dark.svg" width="49%" />
    </picture>
  </a>
</p>

<p align="center">
  <sub>
    <strong>Repos:</strong>
    PixelMart (<a href="https://github.com/MI-muhibul/pixelmart-client">Client</a> · <a href="https://github.com/MI-muhibul/pixelmart-server">Server</a>) ·
    HEAVYRENT (<a href="https://github.com/MI-muhibul/Rental_Client">Client</a> · <a href="https://github.com/MI-muhibul/Rental_Server">Server</a>) ·
    <a href="https://github.com/MI-muhibul/EquityFlow">EquityFlow</a> ·
    Good Neighbors (<a href="https://github.com/MI-muhibul/Assignment8">Client</a> · <a href="https://github.com/MI-muhibul/Assignment8-server">Server</a>) ·
    <a href="https://github.com/MI-muhibul/FileSharingSystem">FileSharingSystem</a>
  </sub>
</p>

---

### Milestones & Achievements

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/achievements-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/achievements-light.svg" />
  <img alt="Milestones and Achievements" src="./assets/achievements-dark.svg" width="100%" />
</picture>

---

### Live Telemetry

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/MI-muhibul/MI-muhibul/output/metrics-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/MI-muhibul/MI-muhibul/output/metrics-light.svg" />
  <img alt="Live GitHub Telemetry & Language DNA" src="https://raw.githubusercontent.com/MI-muhibul/MI-muhibul/output/metrics-dark.svg" width="100%" />
</picture>

---

### Stack & Tooling

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./assets/stack-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="./assets/stack-light.svg" />
  <img alt="Technical Stack Bento" src="./assets/stack-dark.svg" width="100%" />
</picture>

---

### Contribution Activity

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="https://raw.githubusercontent.com/MI-muhibul/MI-muhibul/output/github-contribution-grid-snake-dark.svg?v=4" />
  <source media="(prefers-color-scheme: light)" srcset="https://raw.githubusercontent.com/MI-muhibul/MI-muhibul/output/github-contribution-grid-snake.svg?v=4" />
  <img alt="GitHub Contribution Snake" src="https://raw.githubusercontent.com/MI-muhibul/MI-muhibul/output/github-contribution-grid-snake-dark.svg?v=4" width="100%" />
</picture>

<details>
  <summary><strong>Under the Hood — Architecture &amp; Profile Automation</strong></summary>
  <br />
  <ul>
    <li><strong>Self-Updating Profile Pipeline:</strong> Every graphic on this profile is custom-built. A daily GitHub Actions workflow runs zero-dependency Node 20 scripts (<code>scripts/generate-metrics.mjs</code> &amp; <code>scripts/generate-snake.mjs</code>) against the GitHub REST &amp; GraphQL APIs to render live repo telemetry and a custom growing wall-crash contribution snake onto the <code>output</code> branch.</li>
    <li><strong>Split-Service Full-Stack Apps:</strong> Projects like <strong>PixelMart</strong> and <strong>HEAVYRENT</strong> separate a Next.js App Router + TypeScript client on Vercel from a typed Express + MongoDB REST API service.</li>
    <li><strong>Auth &amp; Billing Workflows:</strong> Production flows built with <strong>Better Auth</strong>, stateless <strong>JWT / JOSE</strong> verification, <strong>Stripe</strong> payment intents/webhooks, and <strong>Recharts</strong> analytics.</li>
    <li><strong>Zero-JS Offline Engineering:</strong> <strong>EquityFlow</strong> delivers a bilingual (English / বাংলা) Khata ledger in pure PHP, MySQL, HTML/CSS, and Docker — engineered to run reliably with zero client-side JavaScript.</li>
  </ul>
</details>

---

<p align="center">
  <sub>Open to full-stack engineering roles &amp; collaborations — <a href="mailto:muhibulislamabir@gmail.com">muhibulislamabir@gmail.com</a></sub>
</p>
