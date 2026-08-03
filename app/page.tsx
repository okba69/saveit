"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";

type Status = "inbox" | "saved";
type Category = "AI" | "Data" | "Cloud" | "Design" | "Productivité" | "Personnel";

type LinkItem = {
  id: string;
  url: string;
  title: string;
  description: string;
  source: string;
  category: Category;
  tags: string[];
  status: Status;
  createdAt: string;
  readTime: string;
};

const STORAGE_KEY = "saveit-links-v1";

const seedLinks: LinkItem[] = [
  {
    id: "seed-1",
    url: "https://www.anthropic.com/research/building-effective-agents",
    title: "Building effective agents",
    description: "A practical guide to choosing the right agent architecture and keeping workflows reliable.",
    source: "anthropic.com",
    category: "AI",
    tags: ["agents", "architecture"],
    status: "inbox",
    createdAt: "2026-08-02T09:42:00.000Z",
    readTime: "8 min",
  },
  {
    id: "seed-2",
    url: "https://motherduck.com/blog/what-is-a-data-warehouse/",
    title: "The modern data stack, explained",
    description: "A clear map of warehouses, lakes, transformation layers and the trade-offs between them.",
    source: "motherduck.com",
    category: "Data",
    tags: ["data stack", "warehouse"],
    status: "inbox",
    createdAt: "2026-08-01T16:20:00.000Z",
    readTime: "6 min",
  },
  {
    id: "seed-3",
    url: "https://www.cloudflare.com/learning/cloud/what-is-serverless/",
    title: "What is serverless computing?",
    description: "The fundamentals of serverless architecture, when it works well and where it creates friction.",
    source: "cloudflare.com",
    category: "Cloud",
    tags: ["serverless", "architecture"],
    status: "saved",
    createdAt: "2026-07-30T11:12:00.000Z",
    readTime: "5 min",
  },
  {
    id: "seed-4",
    url: "https://lawsofux.com/",
    title: "Laws of UX",
    description: "A reference library of principles that help teams design interfaces people can understand quickly.",
    source: "lawsofux.com",
    category: "Design",
    tags: ["ux", "reference"],
    status: "saved",
    createdAt: "2026-07-28T08:05:00.000Z",
    readTime: "4 min",
  },
  {
    id: "seed-5",
    url: "https://basecamp.com/shapeup",
    title: "Shape Up by Basecamp",
    description: "A field guide for shaping work, setting appetites and protecting teams from endless backlogs.",
    source: "basecamp.com",
    category: "Productivité",
    tags: ["product", "planning"],
    status: "inbox",
    createdAt: "2026-07-27T14:31:00.000Z",
    readTime: "12 min",
  },
  {
    id: "seed-6",
    url: "https://nesslabs.com/digital-garden",
    title: "How to build a digital garden",
    description: "A gentle approach to collecting notes, ideas and references without turning your system into a chore.",
    source: "nesslabs.com",
    category: "Personnel",
    tags: ["notes", "knowledge"],
    status: "saved",
    createdAt: "2026-07-24T19:08:00.000Z",
    readTime: "7 min",
  },
];

const categories: { name: Category; tone: string; icon: string }[] = [
  { name: "AI", tone: "violet", icon: "✦" },
  { name: "Data", tone: "blue", icon: "▦" },
  { name: "Cloud", tone: "cyan", icon: "⌁" },
  { name: "Design", tone: "pink", icon: "◌" },
  { name: "Productivité", tone: "orange", icon: "↗" },
  { name: "Personnel", tone: "green", icon: "♡" },
];

const synonyms: Record<string, string[]> = {
  ai: ["ai", "ia", "artificial", "intelligence", "llm", "model", "agent", "openai", "machine"],
  data: ["data", "données", "sql", "warehouse", "analytics", "database", "base"],
  cloud: ["cloud", "serverless", "aws", "azure", "gcp", "infrastructure", "infra"],
  design: ["design", "ux", "ui", "interface", "research", "prototype"],
  productivité: ["productivité", "product", "planning", "organisation", "workflow", "notes"],
  personnel: ["perso", "personnel", "life", "habitudes", "connaissance", "knowledge"],
};

function sourceInitials(source: string) {
  return source
    .replace("www.", "")
    .split(".")[0]
    .slice(0, 2)
    .toUpperCase();
}

function scoreLink(link: LinkItem, query: string) {
  if (!query.trim()) return 0;
  const normalized = query.toLowerCase().trim();
  const terms = normalized.split(/\s+/).filter(Boolean);
  const haystack = `${link.title} ${link.description} ${link.source} ${link.category} ${link.tags.join(" ")}`.toLowerCase();
  let score = 0;

  for (const term of terms) {
    if (haystack.includes(term)) score += 6;
    for (const [concept, words] of Object.entries(synonyms)) {
      if (words.some((word) => term.includes(word) || word.includes(term))) {
        if (link.category.toLowerCase() === concept) score += 8;
        if (link.tags.some((tag) => words.some((word) => tag.toLowerCase().includes(word)))) score += 3;
      }
    }
  }

  if (link.title.toLowerCase().includes(normalized)) score += 8;
  return score;
}

function makeId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function hostFromUrl(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "nouvelle source";
  }
}

function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(value));
}

export default function Home() {
  const [links, setLinks] = useState<LinkItem[]>(seedLinks);
  const [activeView, setActiveView] = useState<"inbox" | "library">("inbox");
  const [activeCategory, setActiveCategory] = useState<Category | "Toutes">("Toutes");
  const [selectedId, setSelectedId] = useState(seedLinks[0].id);
  const [query, setQuery] = useState("");
  const [showCapture, setShowCapture] = useState(false);
  const [notice, setNotice] = useState("");
  const [capture, setCapture] = useState({ url: "", title: "" });

  useEffect(() => {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (stored) {
      try {
        queueMicrotask(() => setLinks(JSON.parse(stored)));
      } catch {
        window.localStorage.removeItem(STORAGE_KEY);
      }
    } else {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seedLinks));
    }

    const params = new URLSearchParams(window.location.search);
    const incomingUrl = params.get("capture");
    if (incomingUrl) {
      const incomingTitle = params.get("title") || incomingUrl;
      const incoming: LinkItem = {
        id: makeId(),
        url: incomingUrl,
        title: incomingTitle,
        description: "Lien capturé depuis l’extension Chrome, prêt à être revu.",
        source: hostFromUrl(incomingUrl),
        category: "Personnel",
        tags: ["à trier"],
        status: "inbox",
        createdAt: new Date().toISOString(),
        readTime: "—",
      };
      queueMicrotask(() => {
        setLinks((current) => {
          const next = [incoming, ...current];
          window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
          return next;
        });
        setSelectedId(incoming.id);
        setActiveView("inbox");
        setNotice("Lien ajouté à votre inbox");
      });
      window.history.replaceState({}, "", window.location.pathname);
    }
  }, []);

  const inboxCount = links.filter((link) => link.status === "inbox").length;
  const savedCount = links.filter((link) => link.status === "saved").length;

  const visibleLinks = useMemo(() => {
    return links
      .filter((link) => (activeView === "inbox" ? link.status === "inbox" : true))
      .filter((link) => activeCategory === "Toutes" || link.category === activeCategory)
      .map((link) => ({ link, score: scoreLink(link, query) }))
      .filter(({ score }) => !query.trim() || score > 0)
      .sort((a, b) => (query.trim() ? b.score - a.score : new Date(b.link.createdAt).getTime() - new Date(a.link.createdAt).getTime()))
      .map(({ link }) => link);
  }, [activeCategory, activeView, links, query]);

  const selected = links.find((link) => link.id === selectedId) || visibleLinks[0];

  function persist(next: LinkItem[]) {
    setLinks(next);
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  function updateLink(id: string, patch: Partial<LinkItem>) {
    persist(links.map((link) => (link.id === id ? { ...link, ...patch } : link)));
  }

  function removeLink(id: string) {
    const remaining = links.filter((link) => link.id !== id);
    persist(remaining);
    setSelectedId(remaining[0]?.id || "");
    setNotice("Lien supprimé");
  }

  function addLink(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!capture.url.trim()) return;
    const next: LinkItem = {
      id: makeId(),
      url: capture.url.trim(),
      title: capture.title.trim() || capture.url.trim(),
      description: "Lien ajouté manuellement, prêt à être enrichi.",
      source: hostFromUrl(capture.url),
      category: "Personnel",
      tags: ["à trier"],
      status: "inbox",
      createdAt: new Date().toISOString(),
      readTime: "—",
    };
    persist([next, ...links]);
    setSelectedId(next.id);
    setCapture({ url: "", title: "" });
    setShowCapture(false);
    setActiveView("inbox");
    setNotice("Lien ajouté à votre inbox");
  }

  useEffect(() => {
    if (!notice) return;
    const timer = window.setTimeout(() => setNotice(""), 2600);
    return () => window.clearTimeout(timer);
  }, [notice]);

  return (
    <main className="app-shell">
      <aside className="sidebar">
        <div className="brand-row">
          <div className="brand-mark"><span /></div>
          <span className="brand-name">saveit</span>
          <span className="local-pill">LOCAL</span>
        </div>

        <button className="capture-button" onClick={() => setShowCapture(true)}>
          <span className="plus-icon">＋</span>
          Ajouter un lien
        </button>

        <nav className="side-nav" aria-label="Navigation principale">
          <button className={`nav-item ${activeView === "inbox" && activeCategory === "Toutes" ? "active" : ""}`} onClick={() => { setActiveView("inbox"); setActiveCategory("Toutes"); }}>
            <span className="nav-icon">◒</span>
            <span>Inbox</span>
            <span className="nav-count">{inboxCount}</span>
          </button>
          <button className={`nav-item ${activeView === "library" && activeCategory === "Toutes" ? "active" : ""}`} onClick={() => { setActiveView("library"); setActiveCategory("Toutes"); }}>
            <span className="nav-icon">▤</span>
            <span>Bibliothèque</span>
            <span className="nav-count muted">{savedCount}</span>
          </button>
        </nav>

        <div className="side-section">
          <div className="side-label">Catégories <span>＋</span></div>
          <div className="category-list">
            {categories.map((category) => (
              <button key={category.name} className={`category-row ${activeCategory === category.name ? "selected" : ""}`} onClick={() => { setActiveCategory(category.name); setActiveView("library"); }}>
                <span className={`category-dot ${category.tone}`}>{category.icon}</span>
                <span>{category.name}</span>
                <span className="category-total">{links.filter((link) => link.category === category.name).length}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="sidebar-bottom">
          <div className="extension-card">
            <div className="extension-icon">⌘</div>
            <div>
              <strong>Capture instantanée</strong>
              <p>L’extension Chrome arrive dans votre dossier.</p>
            </div>
            <span className="arrow">↗</span>
          </div>
          <div className="profile-row">
            <div className="avatar">O</div>
            <div><strong>Okba</strong><span>Vault local</span></div>
            <span className="more">•••</span>
          </div>
        </div>
      </aside>

      <section className="content-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Workspace</span><span className="crumb-separator">/</span><strong>{activeView === "inbox" ? "Inbox" : activeCategory === "Toutes" ? "Bibliothèque" : activeCategory}</strong></div>
          <div className="top-actions">
            <div className="sync-status"><span className="status-dot" /> Synchronisé localement</div>
            <button className="icon-button" aria-label="Paramètres">⚙</button>
            <div className="top-avatar">O</div>
          </div>
        </header>

        <div className="page-content">
          <div className="page-heading">
            <div>
              <div className="eyebrow"><span className="eyebrow-line" /> {activeView === "inbox" ? "Votre moment de revue" : "Votre bibliothèque"}</div>
              <h1>{activeView === "inbox" ? "Rendez vos idées retrouvables." : "Tout ce qui mérite d’être gardé."}</h1>
              <p>{activeView === "inbox" ? "Un espace calme pour trier ce que vous avez capturé." : "Une mémoire personnelle, organisée par le sens plutôt que par les dossiers."}</p>
            </div>
            <div className="heading-stat"><strong>{inboxCount}</strong><span>à traiter<br />aujourd’hui</span></div>
          </div>

          <div className="insight-strip">
            <div className="insight-main"><span className="sparkle">✦</span><div><strong>Votre inbox est presque à jour</strong><p>{inboxCount === 0 ? "Tout est rangé. Profitez de votre espace." : `${inboxCount} lien${inboxCount > 1 ? "s" : ""} attend${inboxCount > 1 ? "ent" : ""} votre décision.`}</p></div></div>
            <div className="insight-meta"><span className="mini-bars"><i /><i /><i /><i /><i /></span><span>+18% de clarté cette semaine</span></div>
          </div>

          <div className="toolbar">
            <div className="search-box">
              <span className="search-icon">⌕</span>
              <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Rechercher par idée, sujet ou mot-clé…" aria-label="Rechercher dans les liens" />
              <kbd>⌘ K</kbd>
            </div>
            <div className="view-toggle"><button className="selected">▤</button><button>☷</button></div>
            <button className="filter-button">Filtrer <span>⌄</span></button>
          </div>

          <div className="content-grid">
            <div className="list-column">
              <div className="list-header"><div className="tabs"><button className={activeView === "inbox" ? "active" : ""} onClick={() => { setActiveView("inbox"); setActiveCategory("Toutes"); }}>À traiter <span>{inboxCount}</span></button><button className={activeView === "library" ? "active" : ""} onClick={() => { setActiveView("library"); setActiveCategory("Toutes"); }}>Tous les liens <span>{links.length}</span></button></div><span className="sort-label">Plus récent <span>⌄</span></span></div>
              <div className="link-list">
                {visibleLinks.length === 0 ? <div className="empty-state"><div className="empty-orb">✦</div><h3>Rien à afficher ici</h3><p>Ajoutez un lien ou modifiez votre recherche.</p><button onClick={() => setShowCapture(true)}>Ajouter un lien</button></div> : visibleLinks.map((link) => (
                  <article key={link.id} className={`link-card ${selected?.id === link.id ? "selected" : ""}`} onClick={() => setSelectedId(link.id)}>
                    <div className="source-icon">{sourceInitials(link.source)}</div>
                    <div className="link-card-body"><div className="link-card-top"><span className="source-name">{link.source}</span><span className="link-date">{formatDate(link.createdAt)}</span></div><h3>{link.title}</h3><p>{link.description}</p><div className="card-footer"><span className={`category-badge ${categories.find((item) => item.name === link.category)?.tone}`}>{link.category}</span>{link.tags.map((tag) => <span className="tag" key={tag}>#{tag}</span>)}<span className="read-time">{link.readTime}</span></div></div><button className="card-more" aria-label="Options" onClick={(event) => { event.stopPropagation(); removeLink(link.id); }}>×</button>
                  </article>
                ))}
              </div>
            </div>

            <aside className="detail-panel">
              {selected ? <>
                <div className="detail-header"><span className="detail-kicker">APERÇU DU LIEN</span><button className="detail-close">•••</button></div>
                <div className="detail-source"><div className="source-icon large">{sourceInitials(selected.source)}</div><div><strong>{selected.source}</strong><span>Ajouté le {formatDate(selected.createdAt)}</span></div></div>
                <h2>{selected.title}</h2>
                <p className="detail-description">{selected.description}</p>
                <a className="open-link" href={selected.url} target="_blank" rel="noreferrer">Ouvrir le lien <span>↗</span></a>
                <div className="detail-divider" />
                <div className="detail-field"><span>Catégorie</span><select value={selected.category} onChange={(event) => updateLink(selected.id, { category: event.target.value as Category })}>{categories.map((category) => <option key={category.name}>{category.name}</option>)}</select></div>
                <div className="detail-field"><span>Tags</span><div className="detail-tags">{selected.tags.map((tag) => <span className="tag filled" key={tag}>#{tag}</span>)}<button onClick={() => updateLink(selected.id, { tags: [...selected.tags, "à trier"] })}>＋</button></div></div>
                <div className="semantic-note"><span>✦</span><div><strong>Classement intelligent</strong><p>Le MVP propose une catégorie à partir du titre, du domaine et des tags. La version avancée pourra utiliser un modèle local.</p></div></div>
                <div className="detail-actions"><button className="keep-button" onClick={() => { updateLink(selected.id, { status: selected.status === "saved" ? "inbox" : "saved" }); setNotice(selected.status === "saved" ? "Remis dans l’inbox" : "Lien conservé"); }}>{selected.status === "saved" ? "↶ Remettre dans l’inbox" : "✓ Garder ce lien"}</button><button className="delete-button" onClick={() => removeLink(selected.id)}>Supprimer</button></div>
              </> : <div className="detail-empty">Sélectionnez un lien pour voir ses détails.</div>}
            </aside>
          </div>
        </div>
      </section>

      {showCapture && <div className="modal-backdrop" onClick={() => setShowCapture(false)}><div className="capture-modal" onClick={(event) => event.stopPropagation()}><div className="modal-heading"><div><span className="eyebrow">CAPTURE MANUELLE</span><h2>Ajouter un lien</h2></div><button onClick={() => setShowCapture(false)}>×</button></div><p>Ajoutez une URL maintenant, vous pourrez la classer pendant votre revue.</p><form onSubmit={addLink}><label>URL<input autoFocus type="url" required placeholder="https://…" value={capture.url} onChange={(event) => setCapture({ ...capture, url: event.target.value })} /></label><label>Titre <span>(facultatif)</span><input placeholder="Un nom facile à retrouver" value={capture.title} onChange={(event) => setCapture({ ...capture, title: event.target.value })} /></label><div className="modal-actions"><button type="button" onClick={() => setShowCapture(false)}>Annuler</button><button type="submit">Ajouter à l’inbox <span>↗</span></button></div></form></div></div>}
      {notice && <div className="toast"><span>✓</span>{notice}</div>}
    </main>
  );
}
