import type { Portfolio, PortfolioExperience, PortfolioProject } from "@/services/portfolio";

/** Renders a portfolio as a self-contained static HTML string for ZIP export. */
export function renderPortfolioHTML(p: Portfolio): string {
  const projects = (Array.isArray(p.projects) ? p.projects : []) as unknown as PortfolioProject[];
  const experience = (Array.isArray(p.experience) ? p.experience : []) as unknown as PortfolioExperience[];
  const esc = (s: string) =>
    s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${esc(p.full_name)} — Portfolio</title>
<meta name="description" content="${esc(p.headline ?? "")}" />
<style>
:root{--bg:#0a0a14;--panel:#121224;--border:#23233f;--text:#f3f3f7;--muted:#9094a8;--primary:#7c5cff;--accent:#22d3ee}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(1200px 800px at 70% -10%,rgba(124,92,255,.18),transparent 50%),radial-gradient(900px 700px at -10% 90%,rgba(34,211,238,.12),transparent 60%),var(--bg);color:var(--text);font-family:ui-sans-serif,-apple-system,Segoe UI,Roboto,sans-serif;line-height:1.6}
.wrap{max-width:920px;margin:0 auto;padding:64px 24px}
header{display:flex;flex-direction:column;gap:12px;margin-bottom:48px}
.eyebrow{display:inline-flex;align-items:center;gap:8px;border:1px solid var(--border);background:rgba(255,255,255,.03);border-radius:999px;padding:8px 16px;font-size:11px;letter-spacing:.22em;text-transform:uppercase;color:var(--primary);width:fit-content}
h1{font-size:clamp(2.2rem,5vw,3.5rem);margin:0;font-weight:700;letter-spacing:-.02em;background:linear-gradient(135deg,#fff,#a8a3c8);-webkit-background-clip:text;background-clip:text;color:transparent}
.headline{font-size:1.15rem;color:var(--muted);margin:0}
.meta{display:flex;flex-wrap:wrap;gap:14px;color:var(--muted);font-size:.9rem;margin-top:8px}
section{margin-bottom:48px}
h2{font-size:.78rem;letter-spacing:.22em;text-transform:uppercase;color:var(--primary);margin:0 0 16px}
.about{font-size:1.05rem;color:#dadde8}
.skills{display:flex;flex-wrap:wrap;gap:8px}
.skill{border:1px solid var(--border);background:rgba(255,255,255,.04);border-radius:999px;padding:8px 14px;font-size:.85rem}
.card{background:rgba(255,255,255,.03);border:1px solid var(--border);border-radius:20px;padding:24px;margin-bottom:14px;transition:transform .2s,border-color .2s}
.card:hover{transform:translateY(-2px);border-color:rgba(124,92,255,.5)}
.card h3{margin:0 0 4px;font-size:1.15rem}
.card .role{color:var(--muted);font-size:.9rem;margin:0 0 12px}
.card p{margin:0 0 10px;color:#cdd0db}
.tech{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.tech span{font-size:.72rem;color:var(--accent);border:1px solid rgba(34,211,238,.3);background:rgba(34,211,238,.08);border-radius:999px;padding:3px 10px}
.card a{color:var(--accent);text-decoration:none;font-size:.85rem}
ul{margin:8px 0 0;padding-left:18px}
ul li{color:#cdd0db;margin-bottom:4px}
footer{margin-top:64px;padding-top:24px;border-top:1px solid var(--border);color:var(--muted);font-size:.82rem;text-align:center}
footer a{color:var(--primary);text-decoration:none}
</style>
</head>
<body>
<div class="wrap">
  <header>
    <span class="eyebrow">Portfolio</span>
    <h1>${esc(p.full_name)}</h1>
    ${p.headline ? `<p class="headline">${esc(p.headline)}</p>` : ""}
    <div class="meta">
      ${p.location ? `<span>📍 ${esc(p.location)}</span>` : ""}
      ${p.email ? `<a style="color:inherit;text-decoration:none" href="mailto:${esc(p.email)}">✉️ ${esc(p.email)}</a>` : ""}
    </div>
  </header>

  ${p.about ? `<section><h2>About</h2><p class="about">${esc(p.about)}</p></section>` : ""}

  ${p.skills?.length ? `<section><h2>Skills</h2><div class="skills">${p.skills.map((s) => `<span class="skill">${esc(s)}</span>`).join("")}</div></section>` : ""}

  ${projects.length ? `<section><h2>Projects</h2>${projects.map((pr) => `
    <article class="card">
      <h3>${esc(pr.name)}</h3>
      <p>${esc(pr.description)}</p>
      ${pr.tech?.length ? `<div class="tech">${pr.tech.map((t) => `<span>${esc(t)}</span>`).join("")}</div>` : ""}
      ${pr.link ? `<p style="margin-top:10px"><a href="${esc(pr.link)}" target="_blank" rel="noreferrer">Visit →</a></p>` : ""}
    </article>`).join("")}</section>` : ""}

  ${experience.length ? `<section><h2>Experience</h2>${experience.map((ex) => `
    <article class="card">
      <h3>${esc(ex.role)}</h3>
      <p class="role">${esc(ex.company)} · ${esc(ex.period)}</p>
      ${ex.highlights?.length ? `<ul>${ex.highlights.map((h) => `<li>${esc(h)}</li>`).join("")}</ul>` : ""}
    </article>`).join("")}</section>` : ""}

  <footer>Built with HireMind · <a href="https://offer-ready-me.lovable.app">Create yours</a></footer>
</div>
</body>
</html>`;
}
