/* Portfolio Admin Console (strictly CSP-safe, DOM-safe, memory-only Firebase session) */
(function () {
  'use strict';

  var ADMIN_EMAILS = ['mujtaba170@gmail.com', 'aazimamin870@gmail.com'];
  var MAX_JSON_BYTES = 1024 * 1024;
  var ICON_OPTIONS = [
    { value: 'heart-pulse', label: 'Heart / Biomedical' },
    { value: 'scan', label: 'Clinical Scan / Frame' },
    { value: 'brain', label: 'AI / Brain Network' },
    { value: 'network', label: 'Architecture / Pipeline' },
    { value: 'shield', label: 'Systems / Sustainable AI' },
    { value: 'calculator', label: 'Computing / Kernel Methods' },
    { value: 'database', label: 'Data / Warehouses' },
    { value: 'cpu', label: 'Hardware / Scheduling' },
    { value: 'book', label: 'Textbooks / Pedagogy' }
  ];

  // TODO(security): Static hosting has no server-side BFF to issue HttpOnly session cookies.
  // Keep Firebase Auth ID/refresh tokens strictly in volatile JS closure memory only
  // (never browser storage) and clear + reload on sign out.
  var state = {
    idToken: '',
    refreshToken: '',
    tokenExpiresAt: 0,
    userEmail: '',
    emailVerified: false,
    data: null,
    initialSnapshot: '',
    activeTab: 'hero',
    pubFilter: '',
    dirty: false,
    busy: false
  };

  var dom = {
    authView: document.getElementById('auth-view'),
    dashboardView: document.getElementById('dashboard-view'),
    loginForm: document.getElementById('login-form'),
    loginEmail: document.getElementById('login-email'),
    loginPassword: document.getElementById('login-password'),
    authError: document.getElementById('auth-error'),
    authInfo: document.getElementById('auth-info'),
    loginSubmit: document.getElementById('login-submit'),
    resetPwdBtn: document.getElementById('reset-pwd-btn'),
    connBadge: document.getElementById('conn-badge'),
    dirtyBadge: document.getElementById('dirty-badge'),
    publishBtn: document.getElementById('publish-btn'),
    publishBtnLabel: document.getElementById('publish-btn-label'),
    discardBtn: document.getElementById('discard-btn'),
    logoutBtn: document.getElementById('logout-btn'),
    verifyBanner: document.getElementById('verify-banner'),
    sendVerifyBtn: document.getElementById('send-verify-btn'),
    refreshVerifyBtn: document.getElementById('refresh-verify-btn'),
    statusBanner: document.getElementById('status-banner'),
    adminNav: document.getElementById('admin-nav'),
    editorPanel: document.getElementById('editor-panel'),
    modal: document.getElementById('confirm-modal'),
    modalTitle: document.getElementById('modal-title'),
    modalBody: document.getElementById('modal-body'),
    modalCancel: document.getElementById('modal-cancel'),
    modalConfirm: document.getElementById('modal-confirm')
  };

  /* ---------- Safe DOM, SVG & Session Utilities ---------- */
  var SVG_NS = 'http://www.w3.org/2000/svg';
  var NAV_ICONS = {
    hero: [
      { attrs: { d: 'm3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z' } },
      { tag: 'polyline', attrs: { points: '9 22 9 12 15 12 15 22' } }
    ],
    about: [
      { attrs: { d: 'M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2' } },
      { tag: 'circle', attrs: { cx: '12', cy: '7', r: '4' } }
    ],
    publications: [
      { attrs: { d: 'M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z' } },
      { attrs: { d: 'M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z' } }
    ],
    research: [
      { tag: 'circle', attrs: { cx: '12', cy: '12', r: '10' } },
      { tag: 'polygon', attrs: { points: '16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76' } }
    ],
    projects: [
      { tag: 'rect', attrs: { width: '20', height: '14', x: '2', y: '7', rx: '2', ry: '2' } },
      { attrs: { d: 'M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16' } }
    ],
    supervision: [
      { tag: 'circle', attrs: { cx: '12', cy: '8', r: '6' } },
      { attrs: { d: 'M15.477 12.89 17 22l-5-3-5 3 1.523-9.11' } }
    ],
    custom: [
      { tag: 'rect', attrs: { width: '18', height: '18', x: '3', y: '3', rx: '2' } },
      { attrs: { d: 'M8 12h8' } },
      { attrs: { d: 'M12 8v8' } }
    ],
    contact: [
      { tag: 'rect', attrs: { width: '20', height: '16', x: '2', y: '4', rx: '2' } },
      { attrs: { d: 'm22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7' } }
    ],
    backup: [
      { attrs: { d: 'M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4' } },
      { tag: 'polyline', attrs: { points: '7 10 12 15 17 10' } },
      { tag: 'line', attrs: { x1: '12', x2: '12', y1: '15', y2: '3' } }
    ]
  };
  var UI_ICONS = {
    up: [{ tag: 'polyline', attrs: { points: '18 15 12 9 6 15' } }],
    down: [{ tag: 'polyline', attrs: { points: '6 9 12 15 18 9' } }],
    trash: [
      { attrs: { d: 'M3 6h18' } },
      { attrs: { d: 'M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6' } },
      { attrs: { d: 'M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2' } }
    ],
    chevron: [{ tag: 'polyline', attrs: { points: '6 9 12 15 18 9' } }]
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function createSvg(size, specs, extraClass) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('xmlns', SVG_NS);
    svg.setAttribute('width', String(size));
    svg.setAttribute('height', String(size));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (extraClass) svg.setAttribute('class', extraClass);
    (specs || []).forEach(function (spec) {
      var child = document.createElementNS(SVG_NS, spec.tag || 'path');
      Object.keys(spec.attrs).forEach(function (k) {
        child.setAttribute(k, spec.attrs[k]);
      });
      svg.appendChild(child);
    });
    return svg;
  }

  function isAuthorizedAdminEmail(email) {
    return typeof email === 'string' && ADMIN_EMAILS.indexOf(email.trim().toLowerCase()) !== -1;
  }

  function isSafeHttpUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    try {
      var parsed = new URL(rawUrl.trim());
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_err) {
      return false;
    }
  }

  function serializeData(data) {
    return JSON.stringify(data, null, 2) + '\n';
  }

  function setAuthError(msg) {
    if (!msg) {
      dom.authError.textContent = '';
      dom.authError.hidden = true;
      return;
    }
    dom.authInfo.textContent = '';
    dom.authInfo.hidden = true;
    dom.authError.textContent = msg;
    dom.authError.hidden = false;
  }

  function setAuthInfo(msg) {
    if (!msg) {
      dom.authInfo.textContent = '';
      dom.authInfo.hidden = true;
      return;
    }
    dom.authError.textContent = '';
    dom.authError.hidden = true;
    dom.authInfo.textContent = msg;
    dom.authInfo.hidden = false;
  }

  function setStatus(kind, message, actionNode) {
    if (!message) {
      dom.statusBanner.replaceChildren();
      dom.statusBanner.hidden = true;
      return;
    }
    dom.statusBanner.className = 'banner dash-banner banner--' + (kind || 'info');
    var msgSpan = el('span', '', message);
    if (actionNode) {
      dom.statusBanner.replaceChildren(msgSpan, actionNode);
    } else {
      dom.statusBanner.replaceChildren(msgSpan);
    }
    dom.statusBanner.hidden = false;
  }

  /* ---------- Accessible In-Page Modal ---------- */
  var modalAction = null;

  function closeModal() {
    modalAction = null;
    dom.modal.hidden = true;
  }

  function showConfirmModal(title, body, confirmLabel, onConfirm) {
    dom.modalTitle.textContent = title || 'Confirm Action';
    dom.modalBody.textContent = body || '';
    dom.modalConfirm.textContent = confirmLabel || 'Confirm';
    modalAction = typeof onConfirm === 'function' ? onConfirm : null;
    dom.modal.hidden = false;
    dom.modalCancel.focus();
  }

  dom.modalCancel.addEventListener('click', closeModal);
  dom.modalConfirm.addEventListener('click', function () {
    var fn = modalAction;
    closeModal();
    if (fn) fn();
  });
  dom.modal.addEventListener('click', function (e) {
    if (e.target === dom.modal) closeModal();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !dom.modal.hidden) {
      closeModal();
    }
  });

  /* ---------- Schema Normalization & Validation ---------- */
  function asStr(v, fallback) {
    return typeof v === 'string' ? v : (fallback || '');
  }

  function asArr(v) {
    return Array.isArray(v) ? v : [];
  }

  function normalizePortfolioData(raw) {
    var src = raw && typeof raw === 'object' ? raw : {};
    var meta = src.meta && typeof src.meta === 'object' ? src.meta : {};
    var hero = src.hero && typeof src.hero === 'object' ? src.hero : {};
    var dossier = hero.dossier && typeof hero.dossier === 'object' ? hero.dossier : {};
    var about = src.about && typeof src.about === 'object' ? src.about : {};
    var pubSec = src.publicationsSection && typeof src.publicationsSection === 'object' ? src.publicationsSection : {};
    var resSec = src.researchSection && typeof src.researchSection === 'object' ? src.researchSection : {};
    var projSec = src.projectsSection && typeof src.projectsSection === 'object' ? src.projectsSection : {};
    var supSec = src.supervisionSection && typeof src.supervisionSection === 'object' ? src.supervisionSection : {};
    var contact = src.contact && typeof src.contact === 'object' ? src.contact : {};

    return {
      meta: {
        pageTitle: asStr(meta.pageTitle, 'Academic Portfolio'),
        brandName: asStr(meta.brandName),
        brandSub: asStr(meta.brandSub),
        footerCopy: asStr(meta.footerCopy),
        footerInstitution: asStr(meta.footerInstitution)
      },
      hero: {
        badge: asStr(hero.badge),
        titleLine1: asStr(hero.titleLine1),
        titleHighlight: asStr(hero.titleHighlight),
        subtitle: asStr(hero.subtitle),
        stats: asArr(hero.stats).map(function (s) {
          return { value: asStr(s && s.value), label: asStr(s && s.label) };
        }),
        extraLinks: asArr(hero.extraLinks).map(function (l) {
          return { label: asStr(l && l.label), url: asStr(l && l.url) };
        }),
        dossier: {
          crest: asStr(dossier.crest),
          rolePill: asStr(dossier.rolePill),
          name: asStr(dossier.name),
          affiliation: asStr(dossier.affiliation),
          facts: asArr(dossier.facts).map(function (f) {
            return { key: asStr(f && f.key), value: asStr(f && f.value) };
          }),
          thesisLabel: asStr(dossier.thesisLabel),
          thesisTitle: asStr(dossier.thesisTitle),
          floatingTitle: asStr(dossier.floatingTitle),
          floatingSub: asStr(dossier.floatingSub)
        }
      },
      about: {
        kicker: asStr(about.kicker, 'About'),
        heading: asStr(about.heading, 'Academic Profile'),
        paragraphs: asArr(about.paragraphs).map(function (p) { return asStr(p); }),
        location: asStr(about.location),
        languagesSummary: asStr(about.languagesSummary),
        education: asArr(about.education).map(function (e) {
          return { title: asStr(e && e.title), meta: asStr(e && e.meta), note: asStr(e && e.note) };
        }),
        career: asArr(about.career).map(function (c) {
          return { title: asStr(c && c.title), meta: asStr(c && c.meta), note: asStr(c && c.note) };
        }),
        administration: asArr(about.administration).map(function (a) {
          return { title: asStr(a && a.title), desc: asStr(a && a.desc) };
        }),
        skills: asArr(about.skills).map(function (s) { return asStr(s); })
      },
      publicationsSection: {
        kicker: asStr(pubSec.kicker, 'Scholarly work'),
        heading: asStr(pubSec.heading, 'Publications & Books'),
        lead: asStr(pubSec.lead)
      },
      publications: asArr(src.publications).map(function (p, idx) {
        var yr = p && typeof p.year === 'number' && Number.isFinite(p.year) ? p.year : null;
        var rank = p && typeof p.authorRank === 'number' && Number.isFinite(p.authorRank) ? p.authorRank : 1;
        var allowedType = p && (p.type === 'Journal' || p.type === 'Conference' || p.type === 'Book') ? p.type : 'Journal';
        return {
          id: asStr(p && p.id, 'pub-' + (idx + 1)),
          title: asStr(p && p.title),
          role: asStr(p && p.role),
          authorRank: rank,
          venue: asStr(p && p.venue),
          year: yr,
          yearLabel: asStr(p && p.yearLabel),
          statusBadge: asStr(p && p.statusBadge),
          type: allowedType,
          summary: asStr(p && p.summary),
          tags: asArr(p && p.tags).map(function (t) { return asStr(t); }).filter(Boolean),
          link: asStr(p && p.link)
        };
      }),
      researchSection: {
        kicker: asStr(resSec.kicker, 'Expertise'),
        heading: asStr(resSec.heading, 'Research Focus'),
        lead: asStr(resSec.lead),
        items: asArr(resSec.items).map(function (r) {
          return {
            icon: asStr(r && r.icon, 'heart-pulse'),
            title: asStr(r && r.title),
            desc: asStr(r && r.desc),
            keywords: asStr(r && r.keywords)
          };
        })
      },
      projectsSection: {
        kicker: asStr(projSec.kicker, 'Funding & grants'),
        heading: asStr(projSec.heading, 'Funded Projects'),
        totalNum: asStr(projSec.totalNum),
        totalSub: asStr(projSec.totalSub),
        footnote: asStr(projSec.footnote),
        items: asArr(projSec.items).map(function (pr) {
          var pct = pr && typeof pr.barPercent === 'number' && Number.isFinite(pr.barPercent) ? pr.barPercent : 50;
          return {
            title: asStr(pr && pr.title),
            desc: asStr(pr && pr.desc),
            agency: asStr(pr && pr.agency),
            role: asStr(pr && pr.role),
            amount: asStr(pr && pr.amount),
            unit: asStr(pr && pr.unit),
            variant: pr && pr.variant === 'secondary' ? 'secondary' : 'primary',
            barPercent: Math.max(5, Math.min(100, pct))
          };
        })
      },
      supervisionSection: {
        guidedHeading: asStr(supSec.guidedHeading, 'Student Projects Guided'),
        guidedLead: asStr(supSec.guidedLead),
        guided: asArr(supSec.guided).map(function (g) {
          return {
            title: asStr(g && g.title),
            pill: asStr(g && g.pill),
            pillVariant: g && g.pillVariant === 'blue' ? 'blue' : 'default',
            desc: asStr(g && g.desc)
          };
        }),
        milestonesHeading: asStr(supSec.milestonesHeading, 'Academic Milestones'),
        milestonesLead: asStr(supSec.milestonesLead),
        milestones: asArr(supSec.milestones).map(function (m) {
          return { year: asStr(m && m.year), title: asStr(m && m.title), desc: asStr(m && m.desc) };
        }),
        conferencesHeading: asStr(supSec.conferencesHeading, 'Conference Presentations'),
        conferences: asArr(supSec.conferences).map(function (c) { return asStr(c); }),
        certificationsHeading: asStr(supSec.certificationsHeading, 'Certifications & Professional Development'),
        certifications: asArr(supSec.certifications).map(function (c) { return asStr(c); })
      },
      contact: {
        name: asStr(contact.name),
        role: asStr(contact.role),
        summary: asStr(contact.summary),
        addressLines: asArr(contact.addressLines).map(function (l) { return asStr(l); }),
        email: asStr(contact.email),
        phone: asStr(contact.phone),
        languages: asArr(contact.languages).map(function (l) { return asStr(l); }),
        links: asArr(contact.links).map(function (l) {
          return { label: asStr(l && l.label), url: asStr(l && l.url) };
        })
      },
      customSections: asArr(src.customSections).map(function (cs, idx) {
        return {
          id: asStr(cs && cs.id, 'custom-' + (idx + 1)),
          kicker: asStr(cs && cs.kicker),
          heading: asStr(cs && cs.heading),
          lead: asStr(cs && cs.lead),
          layout: cs && cs.layout === 'list' ? 'list' : 'cards',
          items: asArr(cs && cs.items).map(function (it) {
            return {
              title: asStr(it && it.title),
              badge: asStr(it && it.badge),
              meta: asStr(it && it.meta),
              desc: asStr(it && it.desc),
              link: asStr(it && it.link)
            };
          })
        };
      })
    };
  }

  function validatePortfolioData(data) {
    if (!data.meta.pageTitle.trim()) return 'Page Title cannot be empty.';
    if (!data.hero.dossier.name.trim()) return 'Dossier Name cannot be empty.';

    for (var i = 0; i < data.publications.length; i++) {
      var pub = data.publications[i];
      if (!pub.title.trim()) {
        return 'Publication #' + (i + 1) + ' is missing a title.';
      }
      if (pub.link && pub.link.trim() && !isSafeHttpUrl(pub.link)) {
        return 'Publication "' + pub.title.trim() + '" has an invalid link URL (must start with https:// or http://).';
      }
    }

    for (var j = 0; j < data.researchSection.items.length; j++) {
      if (!data.researchSection.items[j].title.trim()) {
        return 'Research Focus item #' + (j + 1) + ' is missing a title.';
      }
    }

    for (var k = 0; k < data.projectsSection.items.length; k++) {
      if (!data.projectsSection.items[k].title.trim()) {
        return 'Funded Project #' + (k + 1) + ' is missing a title.';
      }
    }

    for (var h = 0; h < data.hero.extraLinks.length; h++) {
      var hLink = data.hero.extraLinks[h];
      if (!hLink.label.trim() || !isSafeHttpUrl(hLink.url)) {
        return 'Hero link #' + (h + 1) + ' requires a label and valid https:// or http:// URL.';
      }
    }

    for (var c = 0; c < data.contact.links.length; c++) {
      var cLink = data.contact.links[c];
      if (!cLink.label.trim() || !isSafeHttpUrl(cLink.url)) {
        return 'Academic Profile link #' + (c + 1) + ' requires a label and valid https:// or http:// URL.';
      }
    }

    for (var s = 0; s < data.customSections.length; s++) {
      var cs = data.customSections[s];
      if (!cs.heading.trim()) {
        return 'Custom Section #' + (s + 1) + ' requires a heading.';
      }
      for (var t = 0; t < cs.items.length; t++) {
        var it = cs.items[t];
        if (!it.title.trim()) {
          return 'Item #' + (t + 1) + ' in "' + cs.heading.trim() + '" requires a title.';
        }
        if (it.link && it.link.trim() && !isSafeHttpUrl(it.link)) {
          return 'Item "' + it.title.trim() + '" in "' + cs.heading.trim() + '" has an invalid URL (must start with https:// or http://).';
        }
      }
    }

    if (data.contact.email && data.contact.email.trim()) {
      if (!/^[^\s@<>]{1,100}@[^\s@<>]{1,120}\.[^\s@<>]{2,40}$/.test(data.contact.email.trim())) {
        return 'Contact email format appears invalid.';
      }
    }
    if (data.contact.phone && data.contact.phone.trim()) {
      if (!/^\+?[0-9\s\-().]{5,25}$/.test(data.contact.phone.trim())) {
        return 'Contact phone format appears invalid (use digits, +, spaces, or hyphens).';
      }
    }
    return '';
  }

  /* ---------- Firebase Auth & Firestore Helpers ---------- */
  function fb() {
    if (!window.PORTFOLIO_FIREBASE) {
      throw new Error('Firebase client module failed to load.');
    }
    return window.PORTFOLIO_FIREBASE;
  }

  function ensureFreshIdToken() {
    if (!state.idToken) {
      return Promise.reject(new Error('Not signed in.'));
    }
    if (Date.now() < state.tokenExpiresAt - 120000) {
      return Promise.resolve(state.idToken);
    }
    if (!state.refreshToken) {
      return Promise.reject(new Error('Session expired. Please sign in again.'));
    }
    return fb().refreshIdToken(state.refreshToken).then(function (refreshed) {
      state.idToken = refreshed.idToken;
      state.refreshToken = refreshed.refreshToken;
      state.tokenExpiresAt = Date.now() + refreshed.expiresIn * 1000;
      return state.idToken;
    });
  }

  function fetchSeedPortfolioJson() {
    return window.fetch('assets/portfolio-data.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('Could not load local portfolio-data.json fallback.');
        return res.json();
      })
      .then(normalizePortfolioData);
  }

  function loadInitialFirebasePortfolio() {
    return fb().loadPortfolio().then(function (result) {
      if (result && result.exists && result.data) {
        return { data: normalizePortfolioData(result.data), fromSeed: false };
      }
      return fetchSeedPortfolioJson().then(function (seed) {
        return { data: seed, fromSeed: true };
      });
    });
  }

  function syncVerifyBanner() {
    dom.verifyBanner.hidden = state.emailVerified;
  }

  /* ---------- Dirty State & UI Sync ---------- */
  function updateDirtyState() {
    if (!state.data) return;
    var current = serializeData(state.data);
    state.dirty = current !== state.initialSnapshot;
    dom.dirtyBadge.hidden = !state.dirty;
    dom.discardBtn.disabled = !state.dirty || state.busy;
  }

  function markDirty() {
    updateDirtyState();
    renderNav();
  }

  function downloadJsonFile() {
    if (!state.data) return;
    var err = validatePortfolioData(state.data);
    if (err) {
      setStatus('error', err);
      return;
    }
    var blob = new Blob([serializeData(state.data)], { type: 'application/json;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'portfolio-data.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    setStatus('success', 'Downloaded portfolio-data.json. Replace assets/portfolio-data.json if editing offline.');
  }

  function enterDashboard(loadedData) {
    state.data = loadedData;
    state.initialSnapshot = serializeData(loadedData);
    state.dirty = false;

    dom.authView.hidden = true;
    dom.dashboardView.hidden = false;

    dom.connBadge.textContent = state.userEmail;
    if (dom.publishBtnLabel) dom.publishBtnLabel.textContent = 'Save & Publish Live';

    syncVerifyBanner();
    updateDirtyState();
    renderNav();
    renderEditor();
  }

  /* ---------- Reusable Field & List Builder Helpers ---------- */
  var fieldCounter = 0;

  function createField(opts) {
    var wrap = el('div', 'field-group' + (opts.full ? ' form-grid--full' : ''));
    fieldCounter += 1;
    var id = 'fld-' + fieldCounter;
    var label = el('label', 'field-label', opts.label);
    label.setAttribute('for', id);
    wrap.appendChild(label);

    var input;
    if (opts.type === 'textarea') {
      input = el('textarea', 'field-textarea');
      input.value = opts.value || '';
      if (opts.rows) input.rows = opts.rows;
    } else if (opts.type === 'select') {
      input = el('select', 'field-select');
      (opts.options || []).forEach(function (opt) {
        var o = document.createElement('option');
        o.value = opt.value;
        o.textContent = opt.label;
        if (opt.value === opts.value) o.selected = true;
        input.appendChild(o);
      });
    } else {
      input = el('input', 'field-input');
      input.type = opts.type || 'text';
      input.value = opts.value !== undefined && opts.value !== null ? String(opts.value) : '';
      if (opts.min !== undefined) input.min = String(opts.min);
      if (opts.max !== undefined) input.max = String(opts.max);
    }

    input.id = id;
    if (opts.placeholder) input.placeholder = opts.placeholder;
    if (opts.maxLength) input.maxLength = opts.maxLength;

    var evtName = opts.type === 'select' ? 'change' : 'input';
    input.addEventListener(evtName, function () {
      opts.onChange(input.value);
      markDirty();
    });

    wrap.appendChild(input);
    if (opts.hint) {
      wrap.appendChild(el('p', 'field-hint', opts.hint));
    }
    return wrap;
  }

  function createPanel(title, subtitle, headerRightNode) {
    var card = el('section', 'panel-card');
    var head = el('div', 'panel-header');
    var left = el('div');
    left.appendChild(el('h2', 'panel-title', title));
    if (subtitle) left.appendChild(el('p', 'panel-subtitle', subtitle));
    head.appendChild(left);
    if (headerRightNode) head.appendChild(headerRightNode);
    card.appendChild(head);
    return card;
  }

  function moveArrayItem(arr, fromIdx, delta) {
    var toIdx = fromIdx + delta;
    if (toIdx < 0 || toIdx >= arr.length) return;
    var item = arr.splice(fromIdx, 1)[0];
    arr.splice(toIdx, 0, item);
  }

  var expandedItems = new WeakSet();
  var initializedLists = new WeakSet();

  function createActionButtons(index, total, onMove, onDelete, extraBtn) {
    var actions = el('div', 'item-card-actions');
    var upBtn = el('button', 'btn btn--outline btn--icon');
    upBtn.type = 'button';
    upBtn.title = 'Move up';
    upBtn.setAttribute('aria-label', 'Move item up');
    upBtn.disabled = index === 0;
    upBtn.appendChild(createSvg(15, UI_ICONS.up));
    upBtn.addEventListener('click', function () { onMove(-1); });

    var downBtn = el('button', 'btn btn--outline btn--icon');
    downBtn.type = 'button';
    downBtn.title = 'Move down';
    downBtn.setAttribute('aria-label', 'Move item down');
    downBtn.disabled = index === total - 1;
    downBtn.appendChild(createSvg(15, UI_ICONS.down));
    downBtn.addEventListener('click', function () { onMove(1); });

    var delBtn = el('button', 'btn btn--danger-ghost btn--icon');
    delBtn.type = 'button';
    delBtn.title = 'Remove';
    delBtn.setAttribute('aria-label', 'Remove item');
    delBtn.appendChild(createSvg(15, UI_ICONS.trash));
    delBtn.addEventListener('click', onDelete);

    actions.appendChild(upBtn);
    actions.appendChild(downBtn);
    actions.appendChild(delBtn);
    if (extraBtn) actions.appendChild(extraBtn);
    return actions;
  }

  function createObjectArraySection(cfg) {
    if (!initializedLists.has(cfg.items)) {
      initializedLists.add(cfg.items);
      if (cfg.items.length <= 2) {
        cfg.items.forEach(function (it) {
          if (it && typeof it === 'object') expandedItems.add(it);
        });
      }
    }

    var addBtn = el('button', 'btn btn--primary btn--sm', '+ ' + cfg.addLabel);
    addBtn.type = 'button';
    addBtn.addEventListener('click', function () {
      var created = cfg.createDefault();
      if (created && typeof created === 'object') expandedItems.add(created);
      cfg.items.unshift(created);
      markDirty();
      renderEditor();
    });

    var panel = createPanel(cfg.title, cfg.subtitle, addBtn);
    var stack = el('div', 'item-stack');

    if (!cfg.items.length) {
      stack.appendChild(el('p', 'panel-subtitle', 'No items yet.'));
    }

    cfg.items.forEach(function (item, idx) {
      if (cfg.filterFn && !cfg.filterFn(item)) return;
      var isOpen = expandedItems.has(item);
      var itemCard = el('div', 'item-card' + (isOpen ? ' is-open' : ''));
      var head = el('div', 'item-card-head');

      var titleBtn = el('button', 'item-card-toggle');
      titleBtn.type = 'button';
      titleBtn.setAttribute('aria-expanded', String(isOpen));
      var titleEl = el('span', 'item-card-title', cfg.getTitle(item, idx));
      titleBtn.appendChild(titleEl);
      head.appendChild(titleBtn);

      var chevronBtn = el('button', 'btn btn--outline btn--icon item-chevron-btn');
      chevronBtn.type = 'button';
      chevronBtn.title = isOpen ? 'Collapse' : 'Expand';
      chevronBtn.setAttribute('aria-label', isOpen ? 'Collapse item' : 'Expand item');
      chevronBtn.setAttribute('aria-expanded', String(isOpen));
      chevronBtn.appendChild(createSvg(15, UI_ICONS.chevron, 'chevron-icon'));

      var body = el('div', 'item-card-body');
      body.hidden = !isOpen;

      function toggleOpen() {
        var nowOpen = !expandedItems.has(item);
        if (nowOpen) expandedItems.add(item);
        else expandedItems.delete(item);
        itemCard.classList.toggle('is-open', nowOpen);
        body.hidden = !nowOpen;
        titleBtn.setAttribute('aria-expanded', String(nowOpen));
        chevronBtn.setAttribute('aria-expanded', String(nowOpen));
        chevronBtn.title = nowOpen ? 'Collapse' : 'Expand';
      }

      titleBtn.addEventListener('click', toggleOpen);
      chevronBtn.addEventListener('click', toggleOpen);

      head.appendChild(
        createActionButtons(
          idx,
          cfg.items.length,
          function (delta) {
            moveArrayItem(cfg.items, idx, delta);
            markDirty();
            renderEditor();
          },
          function () {
            showConfirmModal(
              'Remove Item',
              'Remove "' + cfg.getTitle(item, idx) + '"? You can still Discard before publishing.',
              'Remove',
              function () {
                cfg.items.splice(idx, 1);
                markDirty();
                renderEditor();
              }
            );
          },
          chevronBtn
        )
      );

      var grid = el('div', 'form-grid');
      cfg.renderFields(grid, item, function (nextTitle) {
        titleEl.textContent = nextTitle;
      }, idx);
      body.appendChild(grid);
      itemCard.appendChild(head);
      itemCard.appendChild(body);
      stack.appendChild(itemCard);
    });

    panel.appendChild(stack);
    return panel;
  }

  function createStringListSection(cfg) {
    var addBtn = el('button', 'btn btn--primary btn--sm', '+ ' + cfg.addLabel);
    addBtn.type = 'button';
    addBtn.addEventListener('click', function () {
      cfg.items.push('');
      markDirty();
      renderEditor();
    });

    var panel = createPanel(cfg.title, cfg.subtitle, addBtn);
    var stack = el('div', 'item-stack');

    if (!cfg.items.length) {
      stack.appendChild(el('p', 'panel-subtitle', 'No entries yet.'));
    }

    cfg.items.forEach(function (val, idx) {
      var row = el('div', 'string-row');
      var ctrl = cfg.multiline ? el('textarea', 'field-textarea') : el('input', 'field-input');
      if (!cfg.multiline) ctrl.type = 'text';
      ctrl.value = val;
      ctrl.placeholder = cfg.placeholder || '';
      ctrl.addEventListener('input', function () {
        cfg.items[idx] = ctrl.value;
        markDirty();
      });

      row.appendChild(ctrl);
      row.appendChild(
        createActionButtons(
          idx,
          cfg.items.length,
          function (delta) {
            moveArrayItem(cfg.items, idx, delta);
            markDirty();
            renderEditor();
          },
          function () {
            cfg.items.splice(idx, 1);
            markDirty();
            renderEditor();
          }
        )
      );
      stack.appendChild(row);
    });

    panel.appendChild(stack);
    return panel;
  }

  /* ---------- Navigation & Tab Renderers ---------- */
  function getTabs() {
    var d = state.data;
    return [
      { id: 'hero', label: 'Hero & Dossier', shortLabel: 'Hero', icon: 'hero', count: d.hero.stats.length },
      { id: 'about', label: 'About & CV', shortLabel: 'About & CV', icon: 'about', count: d.about.education.length + d.about.career.length },
      { id: 'publications', label: 'Publications & Books', shortLabel: 'Publications', icon: 'publications', count: d.publications.length },
      { id: 'research', label: 'Research Focus', shortLabel: 'Research', icon: 'research', count: d.researchSection.items.length },
      { id: 'projects', label: 'Funded Projects', shortLabel: 'Projects', icon: 'projects', count: d.projectsSection.items.length },
      { id: 'supervision', label: 'Supervision & Milestones', shortLabel: 'Supervision', icon: 'supervision', count: d.supervisionSection.guided.length + d.supervisionSection.milestones.length },
      { id: 'custom', label: 'Custom Sections', shortLabel: 'Custom', icon: 'custom', count: d.customSections.length },
      { id: 'contact', label: 'Contact & Footer', shortLabel: 'Contact', icon: 'contact', count: d.contact.links.length },
      { id: 'backup', label: 'Backup & Import', shortLabel: 'Backup', icon: 'backup', count: null }
    ];
  }

  function renderNav() {
    if (!state.data) return;
    var nodes = getTabs().map(function (tab) {
      var btn = el('button', 'nav-tab' + (state.activeTab === tab.id ? ' is-active' : ''));
      btn.type = 'button';

      var main = el('span', 'nav-tab-main');
      main.appendChild(createSvg(18, NAV_ICONS[tab.icon], 'nav-icon'));
      main.appendChild(el('span', 'nav-label nav-label--full', tab.label));
      main.appendChild(el('span', 'nav-label nav-label--short', tab.shortLabel));
      btn.appendChild(main);

      if (tab.count !== null) {
        btn.appendChild(el('span', 'nav-count', String(tab.count)));
      }
      btn.addEventListener('click', function () {
        state.activeTab = tab.id;
        renderNav();
        renderEditor();
      });
      return btn;
    });
    dom.adminNav.replaceChildren.apply(dom.adminNav, nodes);
  }

  function renderHeroTab(root) {
    var d = state.data;
    var sitePanel = createPanel('Site & Hero', '');
    var siteGrid = el('div', 'form-grid');
    siteGrid.appendChild(createField({
      label: 'Browser Page Title',
      value: d.meta.pageTitle,
      onChange: function (v) { d.meta.pageTitle = v; }
    }));
    siteGrid.appendChild(createField({
      label: 'Header Brand Name',
      value: d.meta.brandName,
      onChange: function (v) { d.meta.brandName = v; }
    }));
    siteGrid.appendChild(createField({
      label: 'Header Sub-label',
      value: d.meta.brandSub,
      onChange: function (v) { d.meta.brandSub = v; }
    }));
    siteGrid.appendChild(createField({
      label: 'Hero Badge',
      value: d.hero.badge,
      onChange: function (v) { d.hero.badge = v; }
    }));
    siteGrid.appendChild(createField({
      label: 'Hero Headline (Line 1)',
      value: d.hero.titleLine1,
      onChange: function (v) { d.hero.titleLine1 = v; }
    }));
    siteGrid.appendChild(createField({
      label: 'Hero Headline (Highlighted Line 2)',
      value: d.hero.titleHighlight,
      onChange: function (v) { d.hero.titleHighlight = v; }
    }));
    siteGrid.appendChild(createField({
      label: 'Hero Subtitle',
      type: 'textarea',
      full: true,
      value: d.hero.subtitle,
      onChange: function (v) { d.hero.subtitle = v; }
    }));
    sitePanel.appendChild(siteGrid);
    root.appendChild(sitePanel);

    root.appendChild(createObjectArraySection({
      title: 'Hero Links',
      addLabel: 'Add Link',
      items: d.hero.extraLinks,
      createDefault: function () { return { label: 'Google Scholar', url: 'https://' }; },
      getTitle: function (l) { return l.label || 'Hero Link'; },
      renderFields: function (grid, l, updateTitle) {
        grid.appendChild(createField({
          label: 'Button Label',
          value: l.label,
          onChange: function (v) { l.label = v; updateTitle(v || 'Hero Link'); }
        }));
        grid.appendChild(createField({
          label: 'Destination URL',
          type: 'url',
          placeholder: 'https://...',
          value: l.url,
          onChange: function (v) { l.url = v.trim(); }
        }));
      }
    }));

    root.appendChild(createObjectArraySection({
      title: 'Hero Metrics',
      addLabel: 'Add Metric',
      items: d.hero.stats,
      createDefault: function () { return { value: '0', label: 'New Metric' }; },
      getTitle: function (s) { return (s.value || 'Metric') + ' — ' + (s.label || 'Untitled'); },
      renderFields: function (grid, s, updateTitle) {
        grid.appendChild(createField({
          label: 'Value',
          value: s.value,
          onChange: function (v) { s.value = v; updateTitle((v || 'Metric') + ' — ' + (s.label || 'Untitled')); }
        }));
        grid.appendChild(createField({
          label: 'Label',
          value: s.label,
          onChange: function (v) { s.label = v; updateTitle((s.value || 'Metric') + ' — ' + (v || 'Untitled')); }
        }));
      }
    }));

    var dos = d.hero.dossier;
    var dosPanel = createPanel('Dossier Card', '');
    var dosGrid = el('div', 'form-grid');
    dosGrid.appendChild(createField({ label: 'Monogram / Crest', value: dos.crest, maxLength: 6, onChange: function (v) { dos.crest = v; } }));
    dosGrid.appendChild(createField({ label: 'Role Pill', value: dos.rolePill, onChange: function (v) { dos.rolePill = v; } }));
    dosGrid.appendChild(createField({ label: 'Full Name', value: dos.name, onChange: function (v) { dos.name = v; } }));
    dosGrid.appendChild(createField({ label: 'Affiliation', value: dos.affiliation, onChange: function (v) { dos.affiliation = v; } }));
    dosGrid.appendChild(createField({ label: 'Thesis Label', value: dos.thesisLabel, onChange: function (v) { dos.thesisLabel = v; } }));
    dosGrid.appendChild(createField({ label: 'Floating Badge Title', value: dos.floatingTitle, onChange: function (v) { dos.floatingTitle = v; } }));
    dosGrid.appendChild(createField({ label: 'Floating Badge Subtitle', value: dos.floatingSub, full: true, onChange: function (v) { dos.floatingSub = v; } }));
    dosGrid.appendChild(createField({ label: 'Thesis Title', type: 'textarea', full: true, value: dos.thesisTitle, onChange: function (v) { dos.thesisTitle = v; } }));
    dosPanel.appendChild(dosGrid);
    root.appendChild(dosPanel);

    root.appendChild(createObjectArraySection({
      title: 'Dossier Rows',
      addLabel: 'Add Row',
      items: dos.facts,
      createDefault: function () { return { key: 'Credential', value: 'Details' }; },
      getTitle: function (f) { return (f.key || 'Row') + ': ' + (f.value || ''); },
      renderFields: function (grid, f, updateTitle) {
        grid.appendChild(createField({
          label: 'Label (Key)',
          value: f.key,
          onChange: function (v) { f.key = v; updateTitle((v || 'Row') + ': ' + (f.value || '')); }
        }));
        grid.appendChild(createField({
          label: 'Value',
          value: f.value,
          onChange: function (v) { f.value = v; updateTitle((f.key || 'Row') + ': ' + (v || '')); }
        }));
      }
    }));
  }

  function renderAboutTab(root) {
    var ab = state.data.about;
    var bioPanel = createPanel('About Details', '');
    var bioGrid = el('div', 'form-grid');
    bioGrid.appendChild(createField({ label: 'Kicker', value: ab.kicker, onChange: function (v) { ab.kicker = v; } }));
    bioGrid.appendChild(createField({ label: 'Heading', value: ab.heading, onChange: function (v) { ab.heading = v; } }));
    bioGrid.appendChild(createField({ label: 'Location Line', value: ab.location, onChange: function (v) { ab.location = v; } }));
    bioGrid.appendChild(createField({ label: 'Languages Summary Line', value: ab.languagesSummary, onChange: function (v) { ab.languagesSummary = v; } }));
    bioPanel.appendChild(bioGrid);
    root.appendChild(bioPanel);

    root.appendChild(createStringListSection({
      title: 'Biography Paragraphs',
      addLabel: 'Add Paragraph',
      placeholder: 'Write biography paragraph...',
      items: ab.paragraphs,
      multiline: true
    }));

    function makeCvEditor(title, subtitle, addLabel, list) {
      return createObjectArraySection({
        title: title,
        subtitle: subtitle,
        addLabel: addLabel,
        items: list,
        createDefault: function () { return { title: 'New Entry', meta: '', note: '' }; },
        getTitle: function (item) { return item.title || 'Untitled Entry'; },
        renderFields: function (grid, item, updateTitle) {
          grid.appendChild(createField({
            label: 'Title / Degree / Position',
            full: true,
            value: item.title,
            onChange: function (v) { item.title = v; updateTitle(v || 'Untitled Entry'); }
          }));
          grid.appendChild(createField({
            label: 'Institution & Dates',
            full: true,
            value: item.meta,
            onChange: function (v) { item.meta = v; }
          }));
          grid.appendChild(createField({
            label: 'Optional Note / Details',
            type: 'textarea',
            full: true,
            value: item.note,
            onChange: function (v) { item.note = v; }
          }));
        }
      });
    }

    root.appendChild(makeCvEditor('Education', '', 'Add Education', ab.education));
    root.appendChild(makeCvEditor('Career & Appointments', '', 'Add Appointment', ab.career));

    root.appendChild(createObjectArraySection({
      title: 'Academic Administration',
      addLabel: 'Add Role',
      items: ab.administration,
      createDefault: function () { return { title: 'New Service Role', desc: '' }; },
      getTitle: function (s) { return s.title || 'Service Role'; },
      renderFields: function (grid, s, updateTitle) {
        grid.appendChild(createField({
          label: 'Role Title',
          value: s.title,
          onChange: function (v) { s.title = v; updateTitle(v || 'Service Role'); }
        }));
        grid.appendChild(createField({
          label: 'Description',
          value: s.desc,
          onChange: function (v) { s.desc = v; }
        }));
      }
    }));

    root.appendChild(createStringListSection({
      title: 'Teaching & Technical Skills',
      addLabel: 'Add Skill',
      placeholder: 'e.g., Explainable AI',
      items: ab.skills,
      multiline: false
    }));
  }

  function renderPublicationsTab(root) {
    var sec = state.data.publicationsSection;
    var headPanel = createPanel('Section Header', '');
    var headGrid = el('div', 'form-grid');
    headGrid.appendChild(createField({ label: 'Kicker', value: sec.kicker, onChange: function (v) { sec.kicker = v; } }));
    headGrid.appendChild(createField({ label: 'Heading', value: sec.heading, onChange: function (v) { sec.heading = v; } }));
    headGrid.appendChild(createField({ label: 'Lead Description', type: 'textarea', full: true, value: sec.lead, onChange: function (v) { sec.lead = v; } }));
    headPanel.appendChild(headGrid);
    root.appendChild(headPanel);

    var filterBar = el('div', 'panel-card');
    var barRow = el('div', 'toolbar-inline');
    var searchBox = el('input', 'field-input');
    searchBox.type = 'search';
    searchBox.placeholder = 'Filter publications by title, venue, or type...';
    searchBox.value = state.pubFilter;
    searchBox.setAttribute('aria-label', 'Filter publications in admin');
    searchBox.addEventListener('input', function () {
      var selStart = searchBox.selectionStart || 0;
      var selEnd = searchBox.selectionEnd || 0;
      state.pubFilter = searchBox.value;
      renderEditor();
      var nextInput = dom.editorPanel.querySelector('input[type="search"]');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(selStart, selEnd);
      }
    });
    barRow.appendChild(searchBox);
    filterBar.appendChild(barRow);
    root.appendChild(filterBar);

    var q = state.pubFilter.trim().toLowerCase();
    root.appendChild(createObjectArraySection({
      title: 'Publications & Books (' + state.data.publications.length + ')',
      addLabel: 'Add Publication / Book',
      items: state.data.publications,
      filterFn: q ? function (p) {
        return (
          (p.title || '').toLowerCase().indexOf(q) !== -1 ||
          (p.venue || '').toLowerCase().indexOf(q) !== -1 ||
          (p.type || '').toLowerCase().indexOf(q) !== -1
        );
      } : null,
      createDefault: function () {
        return {
          id: 'pub-' + Date.now(),
          title: 'New Publication Title',
          role: 'Author position: 1 (First Author)',
          authorRank: 1,
          venue: '',
          year: new Date().getFullYear(),
          yearLabel: String(new Date().getFullYear()),
          statusBadge: 'Published',
          type: 'Journal',
          summary: '',
          tags: [],
          link: ''
        };
      },
      getTitle: function (p) {
        return '[' + (p.type || 'Journal') + '] ' + (p.title || 'Untitled');
      },
      renderFields: function (grid, p, updateTitle) {
        grid.appendChild(createField({
          label: 'Title',
          full: true,
          value: p.title,
          onChange: function (v) { p.title = v; updateTitle('[' + (p.type || 'Journal') + '] ' + (v || 'Untitled')); }
        }));
        grid.appendChild(createField({
          label: 'Type',
          type: 'select',
          value: p.type,
          options: [
            { value: 'Journal', label: 'Journal' },
            { value: 'Conference', label: 'Conference' },
            { value: 'Book', label: 'Book' }
          ],
          onChange: function (v) { p.type = v; updateTitle('[' + v + '] ' + (p.title || 'Untitled')); }
        }));
        grid.appendChild(createField({
          label: 'Author Role',
          value: p.role,
          placeholder: 'e.g., Author position: 1 (First Author)',
          onChange: function (v) { p.role = v; }
        }));
        grid.appendChild(createField({
          label: 'Venue / Publisher / ISBN',
          full: true,
          value: p.venue,
          onChange: function (v) { p.venue = v; }
        }));
        grid.appendChild(createField({
          label: 'Numeric Year (for sorting, optional)',
          type: 'number',
          min: 1980,
          max: 2100,
          value: p.year !== null ? p.year : '',
          onChange: function (v) {
            var n = parseInt(v, 10);
            p.year = Number.isFinite(n) ? n : null;
          }
        }));
        grid.appendChild(createField({
          label: 'Left Column Badge Label',
          value: p.yearLabel,
          placeholder: 'e.g., 2025, Scopus, Book, Review',
          onChange: function (v) { p.yearLabel = v; }
        }));
        grid.appendChild(createField({
          label: 'Status / Index Badge',
          value: p.statusBadge,
          placeholder: 'e.g., Published, Scopus Indexed, Accepted (2025)',
          onChange: function (v) { p.statusBadge = v; }
        }));
        grid.appendChild(createField({
          label: 'Author Rank (for Lead-Author sort)',
          type: 'number',
          min: 1,
          max: 50,
          value: p.authorRank,
          onChange: function (v) {
            var n = parseInt(v, 10);
            p.authorRank = Number.isFinite(n) && n > 0 ? n : 1;
          }
        }));
        grid.appendChild(createField({
          label: 'Tags (comma-separated)',
          full: true,
          value: (p.tags || []).join(', '),
          placeholder: 'e.g., Explainable AI, Deep Learning, Scopus',
          onChange: function (v) {
            p.tags = v.split(',').map(function (s) { return s.trim(); }).filter(Boolean);
          }
        }));
        grid.appendChild(createField({
          label: 'External Paper URL (optional)',
          type: 'url',
          full: true,
          value: p.link,
          placeholder: 'https://...',
          onChange: function (v) { p.link = v.trim(); }
        }));
        grid.appendChild(createField({
          label: 'Summary / Abstract',
          type: 'textarea',
          full: true,
          value: p.summary,
          onChange: function (v) { p.summary = v; }
        }));
      }
    }));
  }

  function renderResearchTab(root) {
    var sec = state.data.researchSection;
    var headPanel = createPanel('Section Header', '');
    var headGrid = el('div', 'form-grid');
    headGrid.appendChild(createField({ label: 'Kicker', value: sec.kicker, onChange: function (v) { sec.kicker = v; } }));
    headGrid.appendChild(createField({ label: 'Heading', value: sec.heading, onChange: function (v) { sec.heading = v; } }));
    headGrid.appendChild(createField({ label: 'Lead Description', type: 'textarea', full: true, value: sec.lead, onChange: function (v) { sec.lead = v; } }));
    headPanel.appendChild(headGrid);
    root.appendChild(headPanel);

    root.appendChild(createObjectArraySection({
      title: 'Research Areas',
      addLabel: 'Add Area',
      items: sec.items,
      createDefault: function () {
        return { icon: 'brain', title: 'New Research Area', desc: '', keywords: '' };
      },
      getTitle: function (r, idx) {
        var prefix = idx < 9 ? '0' + (idx + 1) : String(idx + 1);
        return prefix + ' — ' + (r.title || 'Untitled');
      },
      renderFields: function (grid, r, updateTitle, idx) {
        var prefix = idx < 9 ? '0' + (idx + 1) : String(idx + 1);
        grid.appendChild(createField({
          label: 'Area Title',
          value: r.title,
          onChange: function (v) { r.title = v; updateTitle(prefix + ' — ' + (v || 'Untitled')); }
        }));
        grid.appendChild(createField({
          label: 'Card Icon',
          type: 'select',
          value: r.icon,
          options: ICON_OPTIONS,
          onChange: function (v) { r.icon = v; }
        }));
        grid.appendChild(createField({
          label: 'Description',
          type: 'textarea',
          full: true,
          value: r.desc,
          onChange: function (v) { r.desc = v; }
        }));
        grid.appendChild(createField({
          label: 'Keywords Line',
          full: true,
          value: r.keywords,
          placeholder: 'e.g., Explainable AI · Clinical Decision Support',
          onChange: function (v) { r.keywords = v; }
        }));
      }
    }));
  }

  function renderProjectsTab(root) {
    var sec = state.data.projectsSection;
    var headPanel = createPanel('Section Header & Summary', '');
    var headGrid = el('div', 'form-grid');
    headGrid.appendChild(createField({ label: 'Kicker', value: sec.kicker, onChange: function (v) { sec.kicker = v; } }));
    headGrid.appendChild(createField({ label: 'Heading', value: sec.heading, onChange: function (v) { sec.heading = v; } }));
    headGrid.appendChild(createField({ label: 'Total Grant Figure', value: sec.totalNum, placeholder: 'e.g., ₹14.80 L', onChange: function (v) { sec.totalNum = v; } }));
    headGrid.appendChild(createField({ label: 'Table Footnote', value: sec.footnote, onChange: function (v) { sec.footnote = v; } }));
    headGrid.appendChild(createField({ label: 'Total Grant Summary', type: 'textarea', full: true, value: sec.totalSub, onChange: function (v) { sec.totalSub = v; } }));
    headPanel.appendChild(headGrid);
    root.appendChild(headPanel);

    root.appendChild(createObjectArraySection({
      title: 'Funded Projects',
      addLabel: 'Add Project',
      items: sec.items,
      createDefault: function () {
        return { title: 'New Funded Project', desc: '', agency: '', role: 'PI · Ongoing', amount: '₹0.00', unit: 'Lacs', variant: 'primary', barPercent: 50 };
      },
      getTitle: function (pr) { return (pr.title || 'Untitled Project') + (pr.amount ? ' (' + pr.amount + ' ' + (pr.unit || '') + ')' : ''); },
      renderFields: function (grid, pr, updateTitle) {
        grid.appendChild(createField({
          label: 'Project Title',
          full: true,
          value: pr.title,
          onChange: function (v) { pr.title = v; updateTitle(v || 'Untitled Project'); }
        }));
        grid.appendChild(createField({
          label: 'Partner / Funding Agency',
          value: pr.agency,
          onChange: function (v) { pr.agency = v; }
        }));
        grid.appendChild(createField({
          label: 'Role & Status',
          value: pr.role,
          placeholder: 'e.g., Co-PI · Consultancy · Completed',
          onChange: function (v) { pr.role = v; }
        }));
        grid.appendChild(createField({
          label: 'Grant Amount',
          value: pr.amount,
          placeholder: 'e.g., ₹7.40',
          onChange: function (v) { pr.amount = v; }
        }));
        grid.appendChild(createField({
          label: 'Unit Label',
          value: pr.unit,
          placeholder: 'e.g., Lacs',
          onChange: function (v) { pr.unit = v; }
        }));
        grid.appendChild(createField({
          label: 'Progress Bar Color',
          type: 'select',
          value: pr.variant,
          options: [
            { value: 'primary', label: 'Teal (Primary)' },
            { value: 'secondary', label: 'Slate (Secondary)' }
          ],
          onChange: function (v) { pr.variant = v; }
        }));
        grid.appendChild(createField({
          label: 'Progress Bar Width (%)',
          type: 'number',
          min: 5,
          max: 100,
          value: pr.barPercent,
          onChange: function (v) {
            var n = parseInt(v, 10);
            pr.barPercent = Number.isFinite(n) ? Math.max(5, Math.min(100, n)) : 50;
          }
        }));
        grid.appendChild(createField({
          label: 'Description',
          type: 'textarea',
          full: true,
          value: pr.desc,
          onChange: function (v) { pr.desc = v; }
        }));
      }
    }));
  }

  function renderSupervisionTab(root) {
    var sup = state.data.supervisionSection;
    var headPanel = createPanel('Section Headings', '');
    var headGrid = el('div', 'form-grid');
    headGrid.appendChild(createField({ label: 'Guided Projects Heading', value: sup.guidedHeading, onChange: function (v) { sup.guidedHeading = v; } }));
    headGrid.appendChild(createField({ label: 'Milestones Heading', value: sup.milestonesHeading, onChange: function (v) { sup.milestonesHeading = v; } }));
    headGrid.appendChild(createField({ label: 'Guided Projects Sub-lead', value: sup.guidedLead, onChange: function (v) { sup.guidedLead = v; } }));
    headGrid.appendChild(createField({ label: 'Milestones Sub-lead', value: sup.milestonesLead, onChange: function (v) { sup.milestonesLead = v; } }));
    headGrid.appendChild(createField({ label: 'Conferences Sub-heading', value: sup.conferencesHeading, onChange: function (v) { sup.conferencesHeading = v; } }));
    headGrid.appendChild(createField({ label: 'Certifications Sub-heading', value: sup.certificationsHeading, onChange: function (v) { sup.certificationsHeading = v; } }));
    headPanel.appendChild(headGrid);
    root.appendChild(headPanel);

    root.appendChild(createObjectArraySection({
      title: 'Student Projects Guided',
      addLabel: 'Add Project',
      items: sup.guided,
      createDefault: function () { return { title: 'New Student Project Area', pill: 'AI / ML', pillVariant: 'default', desc: '' }; },
      getTitle: function (g) { return g.title || 'Untitled'; },
      renderFields: function (grid, g, updateTitle) {
        grid.appendChild(createField({
          label: 'Title',
          value: g.title,
          onChange: function (v) { g.title = v; updateTitle(v || 'Untitled'); }
        }));
        grid.appendChild(createField({
          label: 'Badge Pill Text',
          value: g.pill,
          onChange: function (v) { g.pill = v; }
        }));
        grid.appendChild(createField({
          label: 'Badge Color Style',
          type: 'select',
          value: g.pillVariant,
          options: [
            { value: 'default', label: 'Teal Accent' },
            { value: 'blue', label: 'Navy / Blue Accent' }
          ],
          onChange: function (v) { g.pillVariant = v; }
        }));
        grid.appendChild(createField({
          label: 'Description',
          type: 'textarea',
          full: true,
          value: g.desc,
          onChange: function (v) { g.desc = v; }
        }));
      }
    }));

    root.appendChild(createObjectArraySection({
      title: 'Academic Milestones',
      addLabel: 'Add Milestone',
      items: sup.milestones,
      createDefault: function () { return { year: String(new Date().getFullYear()), title: 'New Milestone', desc: '' }; },
      getTitle: function (m) { return (m.year ? m.year + ' — ' : '') + (m.title || 'Untitled'); },
      renderFields: function (grid, m, updateTitle) {
        grid.appendChild(createField({
          label: 'Year',
          value: m.year,
          onChange: function (v) { m.year = v; updateTitle((v ? v + ' — ' : '') + (m.title || 'Untitled')); }
        }));
        grid.appendChild(createField({
          label: 'Milestone Title',
          value: m.title,
          onChange: function (v) { m.title = v; updateTitle((m.year ? m.year + ' — ' : '') + (v || 'Untitled')); }
        }));
        grid.appendChild(createField({
          label: 'Description',
          type: 'textarea',
          full: true,
          value: m.desc,
          onChange: function (v) { m.desc = v; }
        }));
      }
    }));

    root.appendChild(createStringListSection({
      title: 'Conference Presentations',
      addLabel: 'Add Presentation',
      placeholder: 'Paper Title — Venue, Year',
      items: sup.conferences,
      multiline: true
    }));

    root.appendChild(createStringListSection({
      title: 'Certifications',
      addLabel: 'Add Certification',
      placeholder: 'e.g., Deep Learning Specialization – Coursera',
      items: sup.certifications,
      multiline: false
    }));
  }

  function renderContactTab(root) {
    var ct = state.data.contact;
    var meta = state.data.meta;
    var panel = createPanel('Contact & Footer', '');
    var grid = el('div', 'form-grid');
    grid.appendChild(createField({ label: 'Name', value: ct.name, onChange: function (v) { ct.name = v; } }));
    grid.appendChild(createField({ label: 'Role / Designation', value: ct.role, onChange: function (v) { ct.role = v; } }));
    grid.appendChild(createField({ label: 'Email Address', type: 'email', value: ct.email, onChange: function (v) { ct.email = v; } }));
    grid.appendChild(createField({ label: 'Phone Number', type: 'tel', value: ct.phone, onChange: function (v) { ct.phone = v; } }));
    grid.appendChild(createField({ label: 'Footer Summary', type: 'textarea', full: true, value: ct.summary, onChange: function (v) { ct.summary = v; } }));
    grid.appendChild(createField({ label: 'Copyright Line', value: meta.footerCopy, onChange: function (v) { meta.footerCopy = v; } }));
    grid.appendChild(createField({ label: 'Footer Institution Line', value: meta.footerInstitution, onChange: function (v) { meta.footerInstitution = v; } }));
    panel.appendChild(grid);
    root.appendChild(panel);

    root.appendChild(createStringListSection({
      title: 'Address Lines',
      addLabel: 'Add Line',
      placeholder: 'Department / University / City',
      items: ct.addressLines,
      multiline: false
    }));

    root.appendChild(createStringListSection({
      title: 'Languages',
      addLabel: 'Add Language',
      placeholder: 'e.g., Arabic',
      items: ct.languages,
      multiline: false
    }));

    root.appendChild(createObjectArraySection({
      title: 'Academic Profiles',
      addLabel: 'Add Profile',
      items: ct.links,
      createDefault: function () { return { label: 'Google Scholar', url: 'https://' }; },
      getTitle: function (l) { return l.label || 'Profile Link'; },
      renderFields: function (grid, l, updateTitle) {
        grid.appendChild(createField({
          label: 'Platform / Link Label',
          value: l.label,
          onChange: function (v) { l.label = v; updateTitle(v || 'Profile Link'); }
        }));
        grid.appendChild(createField({
          label: 'Profile URL',
          type: 'url',
          placeholder: 'https://...',
          value: l.url,
          onChange: function (v) { l.url = v.trim(); }
        }));
      }
    }));
  }

  function renderCustomSectionsTab(root) {
    var sections = state.data.customSections;
    root.appendChild(createObjectArraySection({
      title: 'Custom Sections (' + sections.length + ')',
      addLabel: 'Add Section',
      items: sections,
      createDefault: function () {
        return {
          id: 'custom-' + Date.now(),
          kicker: 'Highlights',
          heading: 'Awards & Honors',
          lead: '',
          layout: 'cards',
          items: [{ title: 'New Highlight Item', badge: '2026', meta: '', desc: '', link: '' }]
        };
      },
      getTitle: function (sec) {
        return (sec.heading || 'Untitled Section') + ' (' + (sec.items ? sec.items.length : 0) + ' items)';
      },
      renderFields: function (grid, sec, updateTitle) {
        grid.appendChild(createField({
          label: 'Section Heading',
          value: sec.heading,
          onChange: function (v) {
            sec.heading = v;
            updateTitle((v || 'Untitled Section') + ' (' + (sec.items ? sec.items.length : 0) + ' items)');
          }
        }));
        grid.appendChild(createField({
          label: 'Kicker (Eyebrow)',
          value: sec.kicker,
          placeholder: 'e.g., Recognition',
          onChange: function (v) { sec.kicker = v; }
        }));
        grid.appendChild(createField({
          label: 'Layout Style',
          type: 'select',
          value: sec.layout,
          options: [
            { value: 'cards', label: 'Cards Grid (3-column cards)' },
            { value: 'list', label: 'Compact List (horizontal cards)' }
          ],
          onChange: function (v) { sec.layout = v; }
        }));
        grid.appendChild(createField({
          label: 'Section Anchor ID (optional)',
          value: sec.id,
          placeholder: 'e.g., awards',
          onChange: function (v) { sec.id = v.replace(/[^A-Za-z0-9_-]/g, ''); }
        }));
        grid.appendChild(createField({
          label: 'Lead Description (optional)',
          type: 'textarea',
          full: true,
          value: sec.lead,
          onChange: function (v) { sec.lead = v; }
        }));

        var nestedWrap = el('div', 'form-grid--full nested-section-wrap');
        nestedWrap.appendChild(createObjectArraySection({
          title: 'Items (' + (sec.items ? sec.items.length : 0) + ')',
          addLabel: 'Add Item',
          items: sec.items,
          createDefault: function () {
            return { title: 'New Item', badge: '', meta: '', desc: '', link: '' };
          },
          getTitle: function (it) {
            return (it.badge ? '[' + it.badge + '] ' : '') + (it.title || 'Untitled Item');
          },
          renderFields: function (subGrid, it, updateItemTitle) {
            subGrid.appendChild(createField({
              label: 'Item Title',
              value: it.title,
              onChange: function (v) {
                it.title = v;
                updateItemTitle((it.badge ? '[' + it.badge + '] ' : '') + (v || 'Untitled Item'));
              }
            }));
            subGrid.appendChild(createField({
              label: 'Badge / Year (optional)',
              value: it.badge,
              placeholder: 'e.g., 2026 or National',
              onChange: function (v) {
                it.badge = v;
                updateItemTitle((v ? '[' + v + '] ' : '') + (it.title || 'Untitled Item'));
              }
            }));
            subGrid.appendChild(createField({
              label: 'Subtitle / Organization / Date (optional)',
              full: true,
              value: it.meta,
              onChange: function (v) { it.meta = v; }
            }));
            subGrid.appendChild(createField({
              label: 'Description (optional)',
              type: 'textarea',
              full: true,
              value: it.desc,
              onChange: function (v) { it.desc = v; }
            }));
            subGrid.appendChild(createField({
              label: 'External Link URL (optional)',
              type: 'url',
              full: true,
              placeholder: 'https://...',
              value: it.link,
              onChange: function (v) { it.link = v.trim(); }
            }));
          }
        }));
        grid.appendChild(nestedWrap);
      }
    }));
  }

  function renderBackupTab(root) {
    var expPanel = createPanel('Export Backup', '');
    var dlBtn = el('button', 'btn btn--primary', 'Download JSON');
    dlBtn.type = 'button';
    dlBtn.addEventListener('click', downloadJsonFile);
    expPanel.appendChild(dlBtn);
    root.appendChild(expPanel);

    var impPanel = createPanel('Import Backup', '');
    var fileGroup = el('div', 'field-group');
    var fileInput = el('input', 'field-input');
    fileInput.type = 'file';
    fileInput.accept = '.json,application/json';
    fileInput.setAttribute('aria-label', 'Choose JSON backup file');
    fileInput.addEventListener('change', function () {
      var file = fileInput.files && fileInput.files[0];
      if (!file) return;
      if (file.size > MAX_JSON_BYTES) {
        setStatus('error', 'Import rejected: JSON file exceeds 1 MB limit.');
        fileInput.value = '';
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result || ''));
          var normalized = normalizePortfolioData(parsed);
          var validationErr = validatePortfolioData(normalized);
          if (validationErr) {
            setStatus('error', 'Invalid backup JSON: ' + validationErr);
            fileInput.value = '';
            return;
          }
          showConfirmModal(
            'Replace Current Draft?',
            'Importing "' + file.name + '" will replace your current in-editor draft. Click Save & Publish Live to save it to Firebase.',
            'Import Data',
            function () {
              state.data = normalized;
              markDirty();
              renderEditor();
              setStatus('info', 'Imported data from "' + file.name + '". Review changes and click Save & Publish Live.');
            }
          );
        } catch (_e) {
          setStatus('error', 'Could not parse JSON file. Please verify the file is valid JSON.');
        } finally {
          fileInput.value = '';
        }
      };
      reader.readAsText(file);
    });
    fileGroup.appendChild(fileInput);
    impPanel.appendChild(fileGroup);
    root.appendChild(impPanel);
  }

  function renderEditor() {
    if (!state.data) return;
    var frag = document.createDocumentFragment();
    if (state.activeTab === 'hero') renderHeroTab(frag);
    else if (state.activeTab === 'about') renderAboutTab(frag);
    else if (state.activeTab === 'publications') renderPublicationsTab(frag);
    else if (state.activeTab === 'research') renderResearchTab(frag);
    else if (state.activeTab === 'projects') renderProjectsTab(frag);
    else if (state.activeTab === 'supervision') renderSupervisionTab(frag);
    else if (state.activeTab === 'custom') renderCustomSectionsTab(frag);
    else if (state.activeTab === 'contact') renderContactTab(frag);
    else if (state.activeTab === 'backup') renderBackupTab(frag);
    dom.editorPanel.replaceChildren(frag);
  }

  /* ---------- Auth & Top-Bar Event Handlers ---------- */
  dom.loginForm.addEventListener('submit', function (e) {
    e.preventDefault();
    if (state.busy) return;
    setAuthError('');

    var email = dom.loginEmail.value.trim();
    var password = dom.loginPassword.value;
    if (!email || !password) {
      setAuthError('Please enter both your email and password.');
      return;
    }

    state.busy = true;
    dom.loginSubmit.disabled = true;
    dom.loginSubmit.textContent = 'Signing in...';

    fb().signIn(email, password)
      .then(function (authRes) {
        var signedEmail = String(authRes.email || email).trim().toLowerCase();
        if (!isAuthorizedAdminEmail(signedEmail)) {
          throw new Error('Access denied: this email is not authorized for portfolio admin access.');
        }
        state.idToken = authRes.idToken || '';
        state.refreshToken = authRes.refreshToken || '';
        state.tokenExpiresAt = Date.now() + (Number(authRes.expiresIn) || 3600) * 1000;
        state.userEmail = signedEmail;
        return fb().lookupUser(state.idToken);
      })
      .then(function (user) {
        state.emailVerified = Boolean(user.emailVerified);
        return loadInitialFirebasePortfolio();
      })
      .then(function (loaded) {
        dom.loginPassword.value = '';
        enterDashboard(loaded.data);
        if (loaded.fromSeed) {
          setStatus('info', 'Loaded initial data. Click Save & Publish Live to save.');
        } else {
          setStatus('info', 'Loaded live portfolio.');
        }
      })
      .catch(function (err) {
        state.idToken = '';
        state.refreshToken = '';
        state.tokenExpiresAt = 0;
        state.userEmail = '';
        state.emailVerified = false;
        setAuthError(err && err.message ? err.message : 'Unable to sign in with Firebase.');
      })
      .finally(function () {
        state.busy = false;
        dom.loginSubmit.disabled = false;
        dom.loginSubmit.textContent = 'Sign In';
      });
  });

  dom.resetPwdBtn.addEventListener('click', function () {
    if (state.busy) return;
    var email = dom.loginEmail.value.trim();
    if (!email) {
      setAuthError('Enter your admin email address first, then click Forgot Password.');
      return;
    }
    state.busy = true;
    dom.resetPwdBtn.disabled = true;
    fb().sendPasswordReset(email)
      .then(function () {
        setAuthInfo('If an account exists for ' + email + ', a password reset email has been sent.');
      })
      .catch(function (err) {
        setAuthError(err && err.message ? err.message : 'Could not send password reset email.');
      })
      .finally(function () {
        state.busy = false;
        dom.resetPwdBtn.disabled = false;
      });
  });

  dom.sendVerifyBtn.addEventListener('click', function () {
    if (state.busy) return;
    state.busy = true;
    dom.sendVerifyBtn.disabled = true;
    ensureFreshIdToken()
      .then(function (token) {
        return fb().sendVerificationEmail(token);
      })
      .then(function () {
        setStatus('info', 'Verification email sent to ' + state.userEmail + '. Click the link in your inbox, then click "I\'ve Verified — Refresh".');
      })
      .catch(function (err) {
        setStatus('error', err && err.message ? err.message : 'Could not send verification email.');
      })
      .finally(function () {
        state.busy = false;
        dom.sendVerifyBtn.disabled = false;
      });
  });

  dom.refreshVerifyBtn.addEventListener('click', function () {
    if (state.busy) return;
    state.busy = true;
    dom.refreshVerifyBtn.disabled = true;
    ensureFreshIdToken()
      .then(function () {
        if (!state.refreshToken) throw new Error('Please sign out and sign back in.');
        return fb().refreshIdToken(state.refreshToken);
      })
      .then(function (refreshed) {
        state.idToken = refreshed.idToken;
        state.refreshToken = refreshed.refreshToken;
        state.tokenExpiresAt = Date.now() + refreshed.expiresIn * 1000;
        return fb().lookupUser(state.idToken);
      })
      .then(function (user) {
        state.emailVerified = Boolean(user.emailVerified);
        syncVerifyBanner();
        if (state.emailVerified) {
          setStatus('success', 'Email verified! You can now Save & Publish Live to Cloud Firestore.');
        } else {
          setStatus('error', 'Email is still marked unverified. Please click the verification link in your inbox and try again.');
        }
      })
      .catch(function (err) {
        setStatus('error', err && err.message ? err.message : 'Could not refresh verification status.');
      })
      .finally(function () {
        state.busy = false;
        dom.refreshVerifyBtn.disabled = false;
      });
  });

  dom.publishBtn.addEventListener('click', function () {
    if (state.busy || !state.data) return;
    var validationErr = validatePortfolioData(state.data);
    if (validationErr) {
      setStatus('error', validationErr);
      return;
    }

    state.busy = true;
    dom.publishBtn.disabled = true;
    dom.discardBtn.disabled = true;
    if (dom.publishBtnLabel) dom.publishBtnLabel.textContent = 'Publishing...';

    ensureFreshIdToken()
      .then(function (token) {
        return fb().savePortfolio(token, state.data);
      })
      .then(function () {
        state.initialSnapshot = serializeData(state.data);
        updateDirtyState();
        setStatus('success', 'Published live.');
      })
      .catch(function (err) {
        setStatus('error', err && err.message ? err.message : 'Failed to publish updates to Firestore.');
      })
      .finally(function () {
        state.busy = false;
        dom.publishBtn.disabled = false;
        if (dom.publishBtnLabel) dom.publishBtnLabel.textContent = 'Save & Publish Live';
        updateDirtyState();
      });
  });

  dom.discardBtn.addEventListener('click', function () {
    if (!state.dirty || state.busy) return;
    showConfirmModal(
      'Discard Unsaved Changes?',
      'All edits made since your last load or publish will be reverted.',
      'Discard Changes',
      function () {
        state.data = normalizePortfolioData(JSON.parse(state.initialSnapshot));
        updateDirtyState();
        renderNav();
        renderEditor();
        setStatus('info', 'Reverted unsaved changes.');
      }
    );
  });

  dom.logoutBtn.addEventListener('click', function () {
    function performSignOut() {
      state.idToken = '';
      state.refreshToken = '';
      state.tokenExpiresAt = 0;
      state.userEmail = '';
      state.emailVerified = false;
      state.data = null;
      state.initialSnapshot = '';
      state.dirty = false;
      dom.loginPassword.value = '';
      window.location.replace('admin.html');
    }
    if (state.dirty) {
      showConfirmModal(
        'Sign Out with Unsaved Changes?',
        'You have unpublished changes. Signing out will clear them and reload the page.',
        'Sign Out',
        performSignOut
      );
    } else {
      performSignOut();
    }
  });

  window.addEventListener('beforeunload', function (e) {
    if (state.dirty) {
      e.preventDefault();
      e.returnValue = '';
    }
  });
})();
