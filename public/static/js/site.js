/* OneBuildSolution — content and forms, backed by Supabase.
 *
 * Every page ships with pre-rendered HTML so it is fast, indexable and works
 * with no database. When Supabase is configured this script swaps in the live
 * content, renders pages for records added in the CMS, and submits the
 * contact and quote forms.
 */
(function () {
  "use strict";

  var OBS = (window.OBS = window.OBS || {});
  var api = OBS.api;

  /* ------------------------------------------------------------ helpers -- */

  function esc(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function sized(url, width) {
    if (!url) return "";
    return /w=\d+/.test(url) ? url.replace(/w=\d+/, "w=" + width) : url;
  }

  function srcset(url) {
    if (!url || !/w=\d+/.test(url)) return "";
    return [480, 768, 1200, 1600]
      .map(function (w) {
        return url.replace(/w=\d+/, "w=" + w) + " " + w + "w";
      })
      .join(", ");
  }

  function formatDate(value) {
    var d = new Date(value);
    if (isNaN(d)) return value ? String(value) : "";
    return d.toLocaleDateString("en-IN", { month: "long", year: "numeric" });
  }

  function inr(value) {
    return "₹" + Number(value).toLocaleString("en-IN");
  }

  function lines(text) {
    return String(text || "")
      .split(/\r?\n/)
      .map(function (l) {
        return l.trim();
      })
      .filter(Boolean);
  }

  function gallery(project) {
    return lines(project.gallery_urls);
  }

  function cover(project) {
    return project.after_image_url || project.before_image_url || gallery(project)[0] || "";
  }

  var CATEGORY_LABEL = {
    construction: "Construction",
    "interior-design": "Interior Design",
    renovation: "Renovation",
  };

  var ARROW =
    '<svg viewBox="0 0 24 24" class="h-4 w-4 transition group-hover:translate-x-1" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function img(url, width, alt, sizes, classes, extra) {
    return (
      '<img src="' + esc(sized(url, width)) + '" srcset="' + esc(srcset(url)) + '" sizes="' + sizes +
      '" alt="' + esc(alt) + '" loading="lazy" decoding="async" class="' + classes + '"' + (extra || "") + " />"
    );
  }

  /* ------------------------------------------------------------- cards --- */

  function serviceCard(s) {
    var badge = s.icon === "oak" ? "bg-oak" : s.icon === "renovation" ? "bg-charcoal" : "bg-steel";
    return (
      '<a href="/services/' + esc(s.slug) + '" class="bracket-card group flex flex-col overflow-hidden rounded-lg border border-charcoal/8 bg-white/70 shadow-sm shadow-charcoal/5 transition-shadow duration-500 hover:shadow-xl hover:shadow-charcoal/10" data-reveal data-tilt>' +
      '<div class="relative aspect-[4/3] overflow-hidden" data-reveal-img>' +
      img(s.image_url, 800, s.name, "(max-width: 768px) 100vw, 33vw", "h-full w-full object-cover transition duration-700 ease-build group-hover:scale-[1.04]") +
      '<span class="absolute left-4 top-4 font-mono text-[0.65rem] uppercase tracking-eyebrow text-concrete ' + badge + ' px-2.5 py-1 rounded-sm">' + esc(s.name) + "</span></div>" +
      '<div class="flex flex-1 flex-col p-6"><h3 class="text-xl font-600 text-charcoal">' + esc(s.name) + "</h3>" +
      (s.tagline ? '<p class="mt-1 font-mono text-xs uppercase tracking-[0.1em] text-oak">' + esc(s.tagline) + "</p>" : "") +
      '<p class="mt-3 flex-1 text-pretty text-sm leading-relaxed text-slate">' + esc(s.description) + "</p>" +
      '<span class="mt-5 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-charcoal transition group-hover:text-oak">Explore ' + ARROW + "</span></div></a>"
    );
  }

  function projectCard(p) {
    var meta = [p.location, p.year].filter(Boolean).map(function (v) { return "<span>" + esc(v) + "</span>"; }).join('<span aria-hidden="true">·</span>');
    return (
      '<a href="/projects/' + esc(p.slug) + '" class="bracket-card group flex flex-col overflow-hidden rounded-lg border border-concrete/10 bg-concrete/[0.04] transition duration-500" data-reveal data-tilt data-category="' + esc(p.category) + "\"" +
      " x-show=\"filter === 'all' || filter === '" + esc(p.category) + "'\">" +
      '<div class="relative aspect-[4/3] overflow-hidden" data-reveal-img>' +
      img(cover(p), 800, p.title, "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw", "h-full w-full object-cover transition duration-700 ease-build group-hover:scale-[1.05]") +
      '<div class="absolute inset-0 bg-gradient-to-t from-charcoal/70 via-transparent to-transparent"></div>' +
      '<span class="absolute left-4 top-4 rounded-sm bg-charcoal/70 px-2.5 py-1 font-mono text-[0.65rem] uppercase tracking-eyebrow text-concrete backdrop-blur">' + esc(CATEGORY_LABEL[p.category] || p.category) + "</span></div>" +
      '<div class="flex flex-1 flex-col p-6">' +
      '<div class="flex items-center gap-2 font-mono text-[0.65rem] uppercase tracking-[0.12em] text-concrete/50">' + meta + "</div>" +
      '<h3 class="mt-2 text-xl font-600 text-concrete">' + esc(p.title) + "</h3>" +
      (p.summary ? '<p class="mt-2 flex-1 text-pretty text-sm leading-relaxed text-concrete/65">' + esc(p.summary) + "</p>" : "") +
      '<span class="mt-5 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-concrete transition group-hover:text-oak">View project ' + ARROW + "</span></div></a>"
    );
  }

  function projectCtaCard() {
    return (
      '<a href="/estimate" class="group flex flex-col justify-between rounded-lg border border-oak/40 bg-oak/10 p-8 transition duration-500 hover:bg-oak/20" data-reveal>' +
      '<div class="flex h-11 w-11 items-center justify-center rounded-full border border-oak/50 text-oak"><svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14M13 6l6 6-6 6" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
      '<div class="mt-8"><h3 class="t-h3 text-concrete">Have a project in mind?</h3>' +
      '<p class="mt-3 text-sm leading-relaxed text-concrete/65">Tell us what you\'re planning — we\'ll give you an honest read on scope, budget and timeline.</p>' +
      '<span class="mt-5 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-oak">Start a project ' + ARROW + "</span></div></a>"
    );
  }

  function teamCard(m) {
    var initials = String(m.name || "").split(/\s+/).map(function (w) { return w.charAt(0); }).join("");
    var avatar = m.photo_url
      ? '<div class="mx-auto h-24 w-24 overflow-hidden rounded-full" data-reveal-img>' + img(m.photo_url, 200, m.name, "96px", "h-full w-full object-cover") + "</div>"
      : '<div class="mx-auto grid h-24 w-24 place-items-center rounded-full bg-charcoal text-2xl font-700 text-concrete">' + esc(initials) + "</div>";
    return (
      '<div class="bracket-card group overflow-hidden rounded-lg border border-charcoal/8 bg-white/70 p-8 shadow-sm shadow-charcoal/5 transition-shadow duration-500 hover:shadow-xl hover:shadow-charcoal/10" data-reveal data-tilt>' +
      avatar + '<h3 class="mt-6 text-center text-xl font-600 text-charcoal">' + esc(m.name) + "</h3>" +
      (m.role ? '<p class="mt-1 text-center font-mono text-xs uppercase tracking-[0.1em] text-oak">' + esc(m.role) + "</p>" : "") +
      (m.bio ? '<p class="mt-4 text-pretty text-center text-sm leading-relaxed text-slate">' + esc(m.bio) + "</p>" : "") +
      "</div>"
    );
  }

  function postCard(p) {
    return (
      '<a href="/blog/' + esc(p.slug) + '" class="bracket-card group flex flex-col overflow-hidden rounded-lg border border-charcoal/8 bg-white/70 shadow-sm shadow-charcoal/5 transition-shadow duration-500 hover:shadow-xl hover:shadow-charcoal/10" data-reveal data-tilt>' +
      '<div class="relative aspect-[4/3] overflow-hidden" data-reveal-img>' +
      img(p.cover_image_url, 700, p.title, "(max-width: 640px) 100vw, 33vw", "h-full w-full object-cover transition duration-700 ease-build group-hover:scale-[1.05]") + "</div>" +
      '<div class="flex flex-1 flex-col p-6"><p class="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-slate">' +
      esc(formatDate(p.published_at)) + (p.author ? " · " + esc(p.author) : "") + "</p>" +
      '<h2 class="mt-2 text-xl font-600 leading-snug text-charcoal">' + esc(p.title) + "</h2>" +
      (p.excerpt ? '<p class="mt-3 flex-1 text-pretty text-sm leading-relaxed text-slate">' + esc(p.excerpt) + "</p>" : "") +
      '<span class="mt-5 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.12em] text-charcoal transition group-hover:text-oak">Read more ' + ARROW + "</span></div></a>"
    );
  }

  function miniCard(href, item, image, label) {
    return (
      '<a href="' + href + '" class="bracket-card group overflow-hidden rounded-md border border-concrete/10" data-reveal>' +
      '<div class="relative aspect-[4/3] overflow-hidden" data-reveal-img>' +
      img(image, 700, item.title, "(max-width: 640px) 100vw, 33vw", "h-full w-full object-cover transition duration-700 ease-build group-hover:scale-[1.05]") +
      (label ? '<span class="absolute left-3 top-3 rounded-sm bg-charcoal/70 px-2 py-0.5 font-mono text-[0.6rem] uppercase tracking-eyebrow text-concrete backdrop-blur">' + esc(label) + "</span>" : "") +
      '</div><div class="p-5"><h3 class="text-lg font-600">' + esc(item.title) + "</h3>" +
      (item.summary && !label ? '<p class="mt-2 text-sm text-concrete/60">' + esc(item.summary) + "</p>" : "") +
      "</div></a>"
    );
  }

  /* ------------------------------------------------------ detail pages --- */

  function breadcrumbs(items) {
    if (!items) return "";
    return (
      '<nav aria-label="Breadcrumb" class="mb-6 font-mono text-[0.68rem] uppercase tracking-[0.14em] text-concrete/55" data-reveal><ol class="flex flex-wrap items-center gap-x-2 gap-y-1">' +
      items.map(function (c, i) {
        if (i === items.length - 1) return '<li aria-current="page" class="text-concrete/85">' + esc(c[0]) + "</li>";
        return '<li><a href="' + c[1] + '" class="transition hover:text-oak">' + esc(c[0]) + '</a></li><li aria-hidden="true">/</li>';
      }).join("") + "</ol></nav>"
    );
  }

  function pageHeader(eyebrow, heading, sub, meta, crumbs) {
    return (
      '<header class="relative overflow-hidden bg-charcoal pt-32 pb-16 text-concrete sm:pt-40 sm:pb-20">' +
      '<div class="absolute inset-0 blueprint-lines opacity-40" aria-hidden="true"></div>' +
      '<div class="absolute inset-x-0 bottom-0 h-px bg-oak/40" aria-hidden="true"></div>' +
      '<div class="container-page relative">' + breadcrumbs(crumbs) +
      (eyebrow ? '<p class="eyebrow" data-reveal>' + esc(eyebrow) + "</p>" : "") +
      '<h1 class="t-hero mt-4 max-w-5xl" data-split data-split-delay="0.05">' + esc(heading) + "</h1>" +
      (sub ? '<p class="mt-5 max-w-xl text-pretty text-lg text-concrete/70" data-reveal>' + esc(sub) + "</p>" : "") +
      (meta && meta.length
        ? '<div class="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-mono text-xs uppercase tracking-[0.12em] text-concrete/60" data-reveal>' +
          meta.map(function (m) { return "<span>" + esc(m) + "</span>"; }).join("") + "</div>"
        : "") +
      "</div></header>"
    );
  }

  function relatedSection(title, linkHref, linkLabel, cardsHtml) {
    if (!cardsHtml) return "";
    return (
      '<section class="bg-charcoal py-20 text-concrete sm:py-24"><div class="container-page">' +
      '<div class="flex items-end justify-between"><p class="eyebrow" data-reveal>' + esc(title) + "</p>" +
      (linkHref ? '<a href="' + linkHref + '" class="font-mono text-xs uppercase tracking-[0.12em] text-concrete/70 hover:text-oak" data-reveal>' + esc(linkLabel) + " →</a>" : "") +
      '</div><div class="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">' + cardsHtml + "</div></div></section>"
    );
  }

  var QUOTE_ICON =
    '<svg viewBox="0 0 24 24" class="mx-auto h-8 w-8 text-oak" fill="currentColor"><path d="M9 7H5a2 2 0 00-2 2v4a2 2 0 002 2h2v2a2 2 0 01-2 2H4v2h1a4 4 0 004-4V9a2 2 0 00-2-2h1zm10 0h-4a2 2 0 00-2 2v4a2 2 0 002 2h2v2a2 2 0 01-2 2h-1v2h1a4 4 0 004-4V9a2 2 0 00-2-2h2z"/></svg>';

  function projectPage(p, all) {
    var coverUrl = cover(p);
    var shots = gallery(p);
    var related = all
      .filter(function (o) { return o.slug !== p.slug; })
      .sort(function (a, b) { return (b.category === p.category) - (a.category === p.category); })
      .slice(0, 3);

    var html = pageHeader(CATEGORY_LABEL[p.category] || p.category, p.title, p.summary, [p.location, p.year].filter(Boolean), [["Home", "/"], ["Projects", "/#projects"], [p.title]]);
    html += '<section class="bg-concrete py-16 sm:py-20" x-data="{ lb: false, src: \'\' }"><div class="container-page">';
    if (coverUrl) {
      html +=
        '<button type="button" class="block w-full overflow-hidden rounded-lg" data-reveal-img @click="lb = true; src = \'' + esc(sized(coverUrl, 1800)) + "'\">" +
        img(coverUrl, 1600, p.title, "100vw", "aspect-[16/9] w-full cursor-zoom-in object-cover transition duration-700 ease-build hover:scale-[1.02]") + "</button>";
    }
    if (p.description) {
      html += '<div class="mx-auto mt-14 max-w-3xl" data-reveal><p class="eyebrow">The project</p><p class="mt-4 text-pretty text-xl leading-relaxed text-charcoal/85">' + esc(p.description) + "</p></div>";
    }
    if (p.before_image_url && p.after_image_url) {
      html +=
        '<div class="mt-16" data-reveal><p class="eyebrow text-center">Before &amp; after</p><p class="mt-2 text-center text-sm text-slate">Drag the handle to reveal the transformation.</p>' +
        '<div class="compare mx-auto mt-6 aspect-[16/10] w-full max-w-4xl rounded-lg shadow-lg shadow-charcoal/10" x-data="{ pos: 50 }" :style="\'--pos:\' + pos">' +
        '<img src="' + esc(sized(p.before_image_url, 1400)) + '" alt="' + esc(p.title) + ' — before" loading="lazy" decoding="async" />' +
        '<div class="compare-after"><img src="' + esc(sized(p.after_image_url, 1400)) + '" alt="' + esc(p.title) + ' — after" loading="lazy" decoding="async" /></div>' +
        '<span class="compare-tag left-3 bg-charcoal/80">Before</span><span class="compare-tag right-3" style="background:#A8703F">After</span>' +
        '<div class="compare-line"></div><div class="compare-handle"><svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 7l-4 5 4 5M15 7l4 5-4 5" stroke-linecap="round" stroke-linejoin="round"/></svg></div>' +
        '<input type="range" min="0" max="100" value="50" step="0.5" class="compare-range" x-model="pos" @input="pos = $event.target.value" aria-label="Reveal before or after image" /></div></div>';
    }
    if (shots.length) {
      html += '<div class="mt-16" data-reveal><p class="eyebrow">Gallery</p><div class="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">';
      shots.forEach(function (src, i) {
        html +=
          '<button type="button" class="group overflow-hidden rounded-md" data-reveal-img @click="lb = true; src = \'' + esc(sized(src, 1800)) + "'\">" +
          img(src, 800, p.title + " — image " + (i + 1), "(max-width: 640px) 100vw, 33vw", "aspect-[4/3] w-full cursor-zoom-in object-cover transition duration-700 ease-build group-hover:scale-[1.05]") + "</button>";
      });
      html += "</div></div>";
    }
    if (p.testimonial) {
      html +=
        '<figure class="mx-auto mt-20 max-w-3xl text-center" data-reveal>' + QUOTE_ICON +
        '<blockquote class="mt-5 text-pretty text-2xl font-500 leading-snug text-charcoal">“' + esc(p.testimonial) + "”</blockquote>" +
        (p.testimonial_author ? '<figcaption class="mt-4 font-mono text-xs uppercase tracking-[0.14em] text-slate">— ' + esc(p.testimonial_author) + "</figcaption>" : "") + "</figure>";
    }
    html +=
      '</div><div x-show="lb" x-cloak x-transition:enter="transition ease-out duration-200" x-transition:enter-start="opacity-0" x-transition:enter-end="opacity-100" x-transition:leave="transition ease-in duration-150" x-transition:leave-start="opacity-100" x-transition:leave-end="opacity-0" @click="lb = false" @keydown.escape.window="lb = false" class="fixed inset-0 z-[70] grid place-items-center bg-charcoal/92 p-4 sm:p-8" role="dialog" aria-modal="true" aria-label="Image viewer">' +
      '<img :src="src" class="lightbox-img rounded" alt="Enlarged project image" />' +
      '<button type="button" @click.stop="lb = false" class="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-concrete/10 text-concrete transition hover:bg-concrete/20" aria-label="Close image viewer"><svg viewBox="0 0 24 24" class="h-6 w-6" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 6l12 12M18 6L6 18" stroke-linecap="round"/></svg></button></div></section>';
    html += relatedSection("More projects", "/#projects", "All work", related.map(function (r) {
      return miniCard("/projects/" + esc(r.slug), r, cover(r), CATEGORY_LABEL[r.category]);
    }).join(""));
    return {
      html: html,
      title: p.title,
      description: p.summary || String(p.description || "").slice(0, 150),
    };
  }

  function servicePage(s, projects) {
    var caps = lines(s.capabilities);
    var related = projects.filter(function (p) { return p.category === s.slug; }).slice(0, 3);
    var image = s.detail_image_url || s.image_url;

    var html = pageHeader("Service", s.name, s.tagline, null, [["Home", "/"], ["Services", "/#services"], [s.name]]);
    html += '<section class="bg-concrete py-20 sm:py-28"><div class="container-page grid items-start gap-14 lg:grid-cols-2"><div>';
    if (s.intro) html += '<p class="text-pretty text-xl leading-relaxed text-charcoal/85" data-reveal>' + esc(s.intro) + "</p>";
    html += '<p class="mt-6 text-pretty leading-relaxed text-slate" data-reveal>' + esc(s.description) + "</p>";
    if (caps.length) {
      html += '<h2 class="mt-12 eyebrow" data-reveal>What\'s included</h2><ul class="mt-5 space-y-3" data-reveal>';
      caps.forEach(function (c) {
        html +=
          '<li class="flex items-start gap-3"><span class="mt-1 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-oak/15 text-oak"><svg viewBox="0 0 24 24" class="h-3.5 w-3.5" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="text-charcoal/85">' + esc(c) + "</span></li>";
      });
      html += "</ul>";
    }
    if (s.outcome) {
      html += '<div class="mt-10 border-l-2 border-oak bg-white/50 px-6 py-5" data-reveal><p class="font-mono text-[0.7rem] uppercase tracking-[0.14em] text-slate">The outcome</p><p class="mt-2 text-lg font-500 text-charcoal">' + esc(s.outcome) + "</p></div>";
    }
    html += '<a href="/estimate/' + esc(s.slug) + '" class="btn-primary mt-10" data-reveal>Get a quote for ' + esc(String(s.name).toLowerCase()) + "</a></div>";
    html +=
      '<div class="lg:sticky lg:top-28" data-reveal><div class="bracket-card overflow-hidden rounded-md" data-reveal-img>' +
      img(image, 1000, s.name, "(max-width: 1024px) 100vw, 45vw", "aspect-[4/5] w-full object-cover") + "</div></div></div></section>";
    html += relatedSection("Recent " + String(s.name).toLowerCase() + " work", "", "", related.map(function (p) {
      return miniCard("/projects/" + esc(p.slug), p, cover(p), "");
    }).join(""));
    return { html: html, title: s.name, description: String(s.description || "").slice(0, 150) };
  }

  function postPage(p, all) {
    var related = all.filter(function (o) { return o.slug !== p.slug; }).slice(0, 3);
    var meta = [p.author, formatDate(p.published_at)].filter(Boolean);
    var html = pageHeader("Journal", p.title, p.excerpt, meta, [["Home", "/"], ["Journal", "/blog"], [p.title]]);
    html += '<section class="bg-concrete py-16 sm:py-20"><div class="container-page">';
    if (p.cover_image_url) {
      html += '<div class="overflow-hidden rounded-lg" data-reveal-img>' + img(p.cover_image_url, 1600, p.title, "100vw", "aspect-[16/9] w-full object-cover") + "</div>";
    }
    html += '<div class="mx-auto mt-14 max-w-2xl" data-reveal>';
    String(p.body || "").split(/\n{2,}/).forEach(function (para) {
      if (para.trim()) html += '<p class="mt-5 text-pretty text-lg leading-relaxed text-charcoal/85 first:mt-0">' + esc(para.trim()) + "</p>";
    });
    html += "</div></div></section>";
    html += relatedSection("More from the journal", "/blog", "All posts", related.map(function (r) {
      return miniCard("/blog/" + esc(r.slug), r, r.cover_image_url, "");
    }).join(""));
    return { html: html, title: p.title, description: p.excerpt || String(p.body || "").slice(0, 150) };
  }

  function notFoundPage(kind, backHref) {
    return {
      html:
        pageHeader("Not found", "We couldn't find that " + kind + ".", "It may have been moved or removed.") +
        '<section class="bg-concrete py-20"><div class="container-page"><a href="' + backHref + '" class="btn-primary">Go back</a></div></section>',
      title: "Not found",
      description: "",
      noindex: true,
    };
  }

  /* ---------------------------------------------------------- hydration -- */

  var ORDER = "select=*&order=order.asc,id.asc";

  var SOURCES = {
    services: { table: "services", query: ORDER, card: serviceCard },
    projects: { table: "projects", query: ORDER, card: projectCard },
    team: { table: "team_members", query: ORDER, card: teamCard },
    posts: { table: "posts", query: "select=*&is_published=eq.true&order=published_at.desc", card: postCard },
  };

  function refresh(scope, instant) {
    if (OBS.refresh) OBS.refresh(scope, instant);
  }

  async function hydrateLists() {
    var targets = document.querySelectorAll("[data-bind]");
    await Promise.all(
      Array.prototype.map.call(targets, async function (el) {
        var source = SOURCES[el.getAttribute("data-bind")];
        if (!source) return;
        var rows;
        try {
          rows = await api.select(source.table, source.query);
        } catch (e) {
          return;
        }
        if (!rows || !rows.length) return;
        var limit = parseInt(el.getAttribute("data-limit"), 10);
        if (limit) rows = rows.slice(0, limit);
        var alreadyShown = !!el.querySelector(".in");
        var html = rows.map(source.card).join("");
        if (source === SOURCES.projects) html += projectCtaCard();
        el.innerHTML = html;
        refresh(el, alreadyShown);
        if (source === SOURCES.projects) document.dispatchEvent(new CustomEvent("obs:projects-rendered"));
      })
    );
  }

  function setMeta(page) {
    document.title = page.title + " | OneBuildSolution";
    var meta = document.querySelector('meta[name="description"]');
    if (meta && page.description) meta.setAttribute("content", page.description);
    var robots = document.querySelector('meta[name="robots"]');
    if (page.noindex) {
      if (!robots) {
        robots = document.createElement("meta");
        robots.setAttribute("name", "robots");
        document.head.appendChild(robots);
      }
      robots.setAttribute("content", "noindex");
    } else if (robots) {
      robots.remove();
    }
    var canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", "https://onebuildsolution.in" + location.pathname);
    var og = document.querySelector('meta[property="og:title"]');
    if (og) og.setAttribute("content", document.title);
  }

  async function hydrateDetail(main) {
    var kind = main.getAttribute("data-detail");
    var slug = main.getAttribute("data-slug") || decodeURIComponent(location.pathname.split("/").filter(Boolean).pop() || "");
    var prerendered = !!main.getAttribute("data-slug");
    var page;
    try {
      var rowFor = function (table, extra) {
        return api.select(table, "select=*&slug=eq." + encodeURIComponent(slug) + (extra || ""));
      };
      if (kind === "project") {
        var rows = await rowFor("projects");
        if (rows && rows.length) page = projectPage(rows[0], await api.select("projects", ORDER));
      } else if (kind === "service") {
        var found = await rowFor("services");
        if (found && found.length) page = servicePage(found[0], await api.select("projects", ORDER));
      } else if (kind === "post") {
        var posts = await rowFor("posts", "&is_published=eq.true");
        if (posts && posts.length) page = postPage(posts[0], await api.select("posts", SOURCES.posts.query));
      }
    } catch (e) {
      if (prerendered) return;
    }
    if (!page) {
      if (prerendered) return;
      page = notFoundPage(kind, kind === "post" ? "/blog" : "/");
    }
    var cta = main.lastElementChild;
    main.innerHTML = page.html;
    if (cta && cta.tagName === "SECTION") main.appendChild(cta);
    // Pre-built pages keep their hand-written search titles and descriptions;
    // only pages created in the CMS get an automatically built one.
    if (!prerendered) setMeta(page);
    refresh(main, prerendered);
  }

  /* -------------------------------------------------------------- forms -- */

  var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

  function setError(form, field, message) {
    var input = form.querySelector('[name="' + field + '"]');
    var err = form.querySelector('[data-error-for="' + field + '"]');
    if (input) {
      input.classList.toggle("has-error", !!message);
      if (message) input.setAttribute("aria-invalid", "true");
      else input.removeAttribute("aria-invalid");
    }
    if (err) {
      err.textContent = message || "";
      err.hidden = !message;
    }
  }

  function validateContactFields(form, data, withType) {
    var ok = true;
    function check(field, bad, message) {
      setError(form, field, bad ? message : "");
      if (bad) ok = false;
    }
    var phone = data.phone;
    check("name", !data.name, "Please tell us your name.");
    check("email", !EMAIL_RE.test(data.email), data.email ? "That email address doesn't look right." : "An email address is required.");
    check("phone", (phone.match(/\d/g) || []).length < 7, phone ? "That phone number doesn't look right." : "A phone number is required.");
    if (withType) {
      check("project_type", !data.project_type, "Please choose a project type.");
      check("message", data.message.length < 10, "Tell us a little more (at least 10 characters).");
    }
    return ok;
  }

  function formData(form) {
    var d = new FormData(form);
    function v(name) {
      return String(d.get(name) || "").trim();
    }
    return {
      name: v("name"),
      email: v("email"),
      phone: v("phone"),
      project_type: v("project_type"),
      message: v("message"),
      timeline: v("timeline"),
      size: v("size"),
      pkg: v("package"),
      scope: d.getAll("scope").map(String),
      website: v("website"),
    };
  }

  function contactDetails() {
    var tel = document.querySelector('footer a[href^="tel:"]');
    return { phone: tel ? tel.textContent.trim() : "", href: tel ? tel.getAttribute("href") : "" };
  }

  function successCard(innerHtml) {
    return (
      '<div class="flex flex-col items-center justify-center rounded-lg border border-oak/30 bg-white/70 px-8 py-14 text-center" data-contact-success tabindex="-1">' +
      '<span class="grid h-16 w-16 place-items-center rounded-full bg-oak/10 text-oak"><svg viewBox="0 0 24 24" class="h-8 w-8" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 13l4 4L19 7" stroke-linecap="round" stroke-linejoin="round"/></svg></span>' +
      innerHtml + "</div>"
    );
  }

  function showSuccess(container, html) {
    container.innerHTML = successCard(html);
    var card = container.querySelector("[data-contact-success]");
    if (card) card.focus({ preventScroll: true });
    if (window.__lenis) window.__lenis.scrollTo(container, { offset: -100 });
    else container.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  function firstName(name) {
    return esc(name.split(/\s+/)[0]);
  }

  async function submit(form, send, onSuccess, fallbackField) {
    var btn = form.querySelector("[data-submit-btn]");
    var label = form.querySelector("[data-submit-label]");
    var original = label ? label.textContent : "";
    if (btn) btn.disabled = true;
    if (label) label.textContent = "Sending…";
    try {
      if (!api.enabled()) throw new Error("not-configured");
      await send();
      if (OBS.track) OBS.track("generate_lead", { form: form.hasAttribute("data-estimate-form") ? "quote" : "contact" });
      onSuccess();
    } catch (e) {
      if (btn) btn.disabled = false;
      if (label) label.textContent = original;
      var contact = contactDetails();
      var message =
        e.message === "not-configured"
          ? "This form isn't connected yet. Please call us" + (contact.phone ? " on " + contact.phone : "") + "."
          : "Something went wrong sending your request. Please try again or call us" + (contact.phone ? " on " + contact.phone : "") + ".";
      setError(form, fallbackField, message);
      var target = form.querySelector('[data-error-for="' + fallbackField + '"]');
      if (target) target.hidden = false;
    }
  }

  function initContactForm() {
    var form = document.querySelector("[data-contact-form]");
    if (!form) return;

    form.addEventListener("input", function (e) {
      var name = e.target.getAttribute && e.target.getAttribute("name");
      if (name) setError(form, name, "");
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = formData(form);
      if (!validateContactFields(form, data, true)) {
        var bad = form.querySelector(".has-error");
        if (bad) bad.focus();
        return;
      }
      var wrapper = document.getElementById("contact-form-wrapper") || form.parentNode;
      var thanks = function () {
        var contact = contactDetails();
        showSuccess(
          wrapper,
          '<h3 class="mt-6 text-2xl font-600 text-charcoal">Thanks, ' + firstName(data.name) + " — we'll be in touch.</h3>" +
            '<p class="mt-3 max-w-md text-pretty text-slate">Your enquiry has landed with our team. Expect a reply within one business day.' +
            (contact.phone ? ' If it\'s urgent, call us at <a href="' + esc(contact.href) + '" class="text-oak underline-offset-2 hover:underline">' + esc(contact.phone) + "</a>." : "") + "</p>"
        );
      };
      if (data.website) return thanks();
      submit(
        form,
        function () {
          return api.insert("contact_submissions", {
            name: data.name,
            email: data.email,
            phone: data.phone,
            project_type: data.project_type,
            message: data.message,
          });
        },
        thanks,
        "message"
      );
    });
  }

  /* ----------------------------------------------------------- estimator -- */

  var SIZES = {
    construction: { "under-1500": "Under 1,500 sq ft", "1500-2500": "1,500–2,500 sq ft", "2500-4000": "2,500–4,000 sq ft", "4000-plus": "4,000+ sq ft" },
    "interior-design": { studio: "Studio / 1 room", "1-bed": "1 bedroom home", "2-bed": "2 bedroom home", "3-bed": "3 bedroom home", "4-bed-plus": "4+ bedroom home" },
    renovation: { "single-room": "Single room", "multi-room": "Multiple rooms", "whole-home": "Whole home", "exterior-addition": "Exterior / addition" },
  };

  var SCOPES = {
    construction: { foundation: "Foundation & structure", "structure-roof": "RCC structure & roofing", mep: "Electrical & plumbing rough-in", envelope: "Exterior walls & windows", turnkey: "Full turnkey finish" },
    "interior-design": { living: "Living room", kitchen: "Kitchen", "primary-bed": "Primary bedroom", "other-beds": "Additional bedrooms", bath: "Bathroom(s)", dining: "Dining area" },
    renovation: { demo: "Demolition", structural: "Structural changes", kitchen: "Kitchen", bath: "Bathroom(s)", flooring: "Flooring", systems: "Systems upgrade (electrical / plumbing)" },
  };

  var BASE_RANGES = {
    construction: { "under-1500": [1800000, 2400000], "1500-2500": [3000000, 4400000], "2500-4000": [5200000, 7150000], "4000-plus": [8500000, 12000000] },
    "interior-design": { studio: [80000, 150000], "1-bed": [400000, 700000], "2-bed": [700000, 1200000], "3-bed": [1100000, 1800000], "4-bed-plus": [1600000, 2800000] },
    renovation: { "single-room": [150000, 350000], "multi-room": [400000, 800000], "whole-home": [900000, 1800000], "exterior-addition": [1000000, 2200000] },
  };

  var SCOPE_INCREMENT = { construction: 300000, "interior-design": 40000, renovation: 80000 };
  var PACKAGES = { essential: ["Essential", 1.0], premium: ["Premium", 1.3], luxury: ["Luxury", 1.75] };
  var TIMELINES = { asap: "As soon as possible", "1-3-months": "1–3 months", "3-6-months": "3–6 months", exploring: "Just exploring" };

  function computeEstimate(category, size, scope, pkg) {
    var base = BASE_RANGES[category][size];
    var add = SCOPE_INCREMENT[category] * scope.length;
    var mult = PACKAGES[pkg][1];
    var step = category === "construction" ? 50000 : 10000;
    function round(n) {
      return Math.round(n / step) * step;
    }
    return [round((base[0] + add) * mult), round((base[1] + add) * mult)];
  }

  OBS.estimator = {
    SIZES: SIZES,
    PACKAGES: PACKAGES,
    BASE_RANGES: BASE_RANGES,
    SCOPE_INCREMENT: SCOPE_INCREMENT,
    computeEstimate: computeEstimate,
    inr: inr,
  };

  function initEstimateForm() {
    var form = document.querySelector("[data-estimate-form]");
    if (!form) return;
    var category = form.getAttribute("data-category");

    // Arriving from the home-page calculator: pre-select its size and finish.
    var params = new URLSearchParams(location.search);
    var presetSize = params.get("size");
    var presetPkg = params.get("package");
    var sizeOk = presetSize && SIZES[category][presetSize];
    var pkgOk = presetPkg && PACKAGES[presetPkg];
    if (sizeOk || pkgOk) {
      setTimeout(function () {
        function check(name, value) {
          var el = form.querySelector('input[name="' + name + '"][value="' + value + '"]');
          if (!el) return;
          el.checked = true;
          el.dispatchEvent(new Event("change", { bubbles: true }));
        }
        if (sizeOk) check("size", presetSize);
        if (pkgOk) check("package", presetPkg);
        try {
          var data = sizeOk && window.Alpine ? window.Alpine.$data(form.closest("section")) : null;
          if (data && data.step === 1) data.step = 2;
        } catch (e) {}
      }, 350);
    }

    form.addEventListener("input", function (e) {
      var name = e.target.getAttribute && e.target.getAttribute("name");
      if (name) setError(form, name, "");
    });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = formData(form);
      if (!validateContactFields(form, data, false)) {
        var bad = form.querySelector(".has-error");
        if (bad) bad.focus();
        return;
      }
      var scope = data.scope.filter(function (v) { return SCOPES[category][v]; });
      if (!SIZES[category][data.size] || !scope.length || !PACKAGES[data.pkg]) return;

      var range = computeEstimate(category, data.size, scope, data.pkg);
      var card = form.parentNode;
      var thanks = function () {
        showSuccess(
          card,
          '<p class="mt-6 font-mono text-xs uppercase tracking-[0.14em] text-slate">Your ballpark estimate</p>' +
            '<p class="mt-2 text-4xl font-700 text-charcoal sm:text-5xl">' + inr(range[0]) + " – " + inr(range[1]) + "</p>" +
            '<p class="mt-4 max-w-md text-pretty text-slate">Thanks, ' + firstName(data.name) + " — that's a planning-stage range based on what you told us. We'll follow up within one business day with a firmer number once we understand the site.</p>" +
            '<div class="mt-8 flex flex-wrap justify-center gap-3"><a href="/#projects" class="btn-primary">See our work</a><a href="/" class="btn-outline">Back to home</a></div>'
        );
      };
      if (data.website) return thanks();
      submit(
        form,
        function () {
          return api.insert("quote_requests", {
            category: category,
            size_label: SIZES[category][data.size],
            scope_labels: scope.map(function (v) { return SCOPES[category][v]; }).join(", "),
            package_label: PACKAGES[data.pkg][0],
            timeline_label: TIMELINES[data.timeline] || null,
            estimate_low: range[0],
            estimate_high: range[1],
            name: data.name,
            email: data.email,
            phone: data.phone,
          });
        },
        thanks,
        "phone"
      );
    });
  }

  /* ---------------------------------------------------------- nav state -- */

  function initNavState() {
    var path = location.pathname;
    var key = null;
    if (/^\/services(\/|$)/.test(path)) key = "services";
    else if (/^\/projects(\/|$)/.test(path)) key = "projects";
    else if (/^\/(about|team)(\/|$)/.test(path)) key = "about";
    else if (/^\/blog(\/|$)/.test(path)) key = "journal";
    else if (/^\/contact(\/|$)/.test(path)) key = "contact";
    if (!key) return;
    var link = document.querySelector('[data-nav-key="' + key + '"]');
    if (link) {
      link.classList.add("is-active");
      link.setAttribute("aria-current", "page");
    }
  }

  /* --------------------------------------------------------------- boot -- */

  function boot() {
    initNavState();
    initContactForm();
    initEstimateForm();
    if (!api || !api.enabled()) return;
    var main = document.querySelector("main[data-detail]");
    if (main) hydrateDetail(main);
    else hydrateLists();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot);
  else boot();
})();
