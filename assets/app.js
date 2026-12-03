/* Dr. Mujtaba Ashraf Qureshi - Academic Portfolio Interactions (strictly CSP & DOM-safe) */
(function () {
  'use strict';

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DELAY_CLASSES = ['delay-0', 'delay-60', 'delay-120', 'delay-180', 'delay-240', 'delay-300'];

  function createEl(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function createSvg(width, height, strokeWidth, paths, extraClass) {
    var svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('xmlns', SVG_NS);
    svg.setAttribute('width', String(width));
    svg.setAttribute('height', String(height));
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', String(strokeWidth));
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('stroke-linejoin', 'round');
    svg.setAttribute('aria-hidden', 'true');
    if (extraClass) svg.setAttribute('class', extraClass);
    paths.forEach(function (spec) {
      var child = document.createElementNS(SVG_NS, spec.tag || 'path');
      Object.keys(spec.attrs).forEach(function (k) {
        child.setAttribute(k, spec.attrs[k]);
      });
      svg.appendChild(child);
    });
    return svg;
  }

  function isSafeHttpUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== 'string') return false;
    try {
      var parsed = new URL(rawUrl, window.location.href);
      return parsed.protocol === 'https:' || parsed.protocol === 'http:';
    } catch (_err) {
      return false;
    }
  }

  /* ---------- Scroll Reveal ---------- */
  var revealObserver = null;

  function revealNow(el) {
    el.classList.add('is-revealed');
  }

  function revealVisibleElements() {
    var vh = window.innerHeight || document.documentElement.clientHeight;
    Array.prototype.forEach.call(document.querySelectorAll('[data-reveal]:not(.is-revealed)'), function (el) {
      var rect = el.getBoundingClientRect();
      if (rect.top <= vh * 0.98) {
        revealNow(el);
        if (revealObserver) revealObserver.unobserve(el);
      }
    });
  }

  function initReveal(el, delayClass) {
    if (delayClass) el.classList.add(delayClass);
    if (reduced || !('IntersectionObserver' in window)) {
      revealNow(el);
      return;
    }
    var vh = window.innerHeight || document.documentElement.clientHeight;
    if (el.getBoundingClientRect().top <= vh * 0.98) {
      revealNow(el);
      return;
    }
    if (!revealObserver) {
      revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            revealNow(entry.target);
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.01, rootMargin: '0px 0px -10px 0px' });
    }
    revealObserver.observe(el);
  }

  function applyStaggerClasses(selector) {
    Array.prototype.forEach.call(document.querySelectorAll(selector), function (el, idx) {
      var hasDelay = DELAY_CLASSES.some(function (c) { return el.classList.contains(c); });
      if (!hasDelay) {
        el.classList.add(DELAY_CLASSES[idx % DELAY_CLASSES.length]);
      }
    });
  }

  applyStaggerClasses('#research .research-card[data-reveal]');
  applyStaggerClasses('#projects .project-row[data-reveal]');

  /* ---------- Sticky Header, Active Scroll-Spy & Smooth Mobile Drawer ---------- */
  var header = document.querySelector('header.site-header');
  var navLinks = Array.prototype.slice.call(header.querySelectorAll('nav[aria-label="Primary"] a'));
  var menuBtn = header.querySelector('button[aria-controls="mobile-navigation"]');
  var NAV_ITEMS = [
    ['About', '#about'],
    ['Publications', '#publications'],
    ['Research', '#research'],
    ['Projects', '#projects'],
    ['Supervision', '#supervision'],
    ['Contact', '#contact']
  ];

  var scrolled = window.scrollY > 20;
  var activeHref = '';
  var menuOpen = false;
  var mobileMenuEl = null;

  function makeMenuSvg(open) {
    return open
      ? createSvg(24, 24, 1.5, [
          { attrs: { d: 'M18 6 6 18' } },
          { attrs: { d: 'm6 6 12 12' } }
        ])
      : createSvg(24, 24, 1.5, [
          { attrs: { d: 'M4 5h16' } },
          { attrs: { d: 'M4 12h16' } },
          { attrs: { d: 'M4 19h16' } }
        ]);
  }

  function ensureMobileMenu() {
    if (mobileMenuEl) return mobileMenuEl;
    mobileMenuEl = createEl('nav', 'mobile-nav-panel');
    mobileMenuEl.id = 'mobile-navigation';
    mobileMenuEl.setAttribute('aria-label', 'Mobile');
    mobileMenuEl.setAttribute('aria-hidden', 'true');
    NAV_ITEMS.forEach(function (item) {
      var a = createEl('a', 'mobile-nav-link', item[0]);
      a.href = item[1];
      a.addEventListener('click', function () {
        setMenuOpen(false);
      });
      mobileMenuEl.appendChild(a);
    });
    header.appendChild(mobileMenuEl);
    return mobileMenuEl;
  }

  function paintHeader() {
    header.classList.toggle('is-scrolled', scrolled);
    navLinks.forEach(function (a) {
      var isOn = a.getAttribute('href') === activeHref;
      a.classList.toggle('is-active', isOn);
      if (isOn) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    if (mobileMenuEl) {
      Array.prototype.forEach.call(mobileMenuEl.querySelectorAll('a'), function (a) {
        var isOn = a.getAttribute('href') === activeHref;
        a.classList.toggle('is-active', isOn);
        if (isOn) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });
    }
  }

  function setMenuOpen(open) {
    menuOpen = open;
    var panel = ensureMobileMenu();
    menuBtn.setAttribute('aria-expanded', String(open));
    menuBtn.setAttribute('aria-label', open ? 'Close navigation menu' : 'Open navigation menu');
    menuBtn.replaceChildren(makeMenuSvg(open));
    document.body.classList.toggle('menu-open', open);
    panel.setAttribute('aria-hidden', String(!open));

    if (open) {
      paintHeader();
      if ('requestAnimationFrame' in window) {
        window.requestAnimationFrame(function () {
          panel.classList.add('is-open');
        });
      } else {
        panel.classList.add('is-open');
      }
    } else {
      panel.classList.remove('is-open');
    }
  }

  ensureMobileMenu();

  menuBtn.addEventListener('click', function () {
    setMenuOpen(!menuOpen);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && menuOpen) {
      setMenuOpen(false);
      menuBtn.focus();
    }
  });

  window.addEventListener('resize', function () {
    if (menuOpen && window.innerWidth >= 768) {
      setMenuOpen(false);
    }
  }, { passive: true });

  window.addEventListener('scroll', function () {
    var nextScrolled = window.scrollY > 20;
    if (nextScrolled !== scrolled) {
      scrolled = nextScrolled;
      paintHeader();
    }
  }, { passive: true });

  var observedSections = NAV_ITEMS.map(function (item) {
    return document.querySelector(item[1]);
  }).filter(Boolean);

  if ('IntersectionObserver' in window) {
    var navObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          activeHref = '#' + entry.target.id;
          paintHeader();
        }
      });
    }, { rootMargin: '-35% 0px -55% 0px', threshold: 0 });

    observedSections.forEach(function (sec) {
      navObserver.observe(sec);
    });
  }
  paintHeader();

  /* ---------- Publications & Books Explorer ---------- */
  var pubs = Array.isArray(window.PUBLICATIONS) ? window.PUBLICATIONS : [];
  var updatePublicationsData = function () {};
  var pubRoot = document.getElementById('publications');
  if (pubRoot) {
    var searchInput = pubRoot.querySelector('input[type="search"]');
    var typeButtons = Array.prototype.slice.call(pubRoot.querySelectorAll('button[data-filter]'));
    var sortSelect = pubRoot.querySelector('select[data-sort]');
    var countEl = pubRoot.querySelector('[data-pub-count]');
    var grid = pubRoot.querySelector('[data-pub-grid]');
    var moreWrap = pubRoot.querySelector('[data-pub-more-wrap]');
    var moreBtn = pubRoot.querySelector('[data-pub-more]');

    var activeType = 'All';
    var searchQuery = '';
    var sortBy = 'featured';
    var limit = 6;
    var expandedMap = {};
    var nodeCache = {};
    var pubDelays = ['delay-0', 'delay-60', 'delay-120', 'delay-180', 'delay-240'];

    function badgeClassFor(type) {
      if (type === 'Journal') return 'badge-type badge-journal';
      if (type === 'Book') return 'badge-type badge-book';
      return 'badge-type badge-conference';
    }

    function createEmptyState() {
      var box = createEl('div', 'pub-empty');
      var iconWrap = createEl('div', 'pub-empty-icon');
      iconWrap.appendChild(createSvg(24, 24, 1.5, [
        { attrs: { d: 'M10 20a1 1 0 0 0 .553.895l2 1A1 1 0 0 0 14 21v-7a2 2 0 0 1 .517-1.341L21.74 4.67A1 1 0 0 0 21 3H3a1 1 0 0 0-.742 1.67l7.225 7.989A2 2 0 0 1 10 14z' } }
      ]));
      var title = createEl('h3', 'pub-empty-title', 'No publications found');
      var sub = createEl('p', 'pub-empty-sub', 'Try adjusting your search or category filters.');
      box.appendChild(iconWrap);
      box.appendChild(title);
      box.appendChild(sub);
      return box;
    }

    function buildPublicationNode(p) {
      if (nodeCache[p.id]) return nodeCache[p.id];

      var wrapper = createEl('div');
      wrapper.setAttribute('data-reveal', '');

      var card = createEl('article', 'pub-card');
      var row = createEl('div', 'pub-card-row');

      var yearCol = createEl('div', 'pub-year-col');
      var yearNum = createEl('span', 'pub-year-num', p.yearLabel || p.type);
      var yearSub = createEl('span', 'pub-year-caption', p.year ? 'Year' : 'Index');
      yearCol.appendChild(yearNum);
      yearCol.appendChild(yearSub);

      var mainCol = createEl('div', 'pub-main');
      var badges = createEl('div', 'pub-badges');
      badges.appendChild(createEl('span', badgeClassFor(p.type), p.type));

      var venueWrap = createEl('span', 'pub-venue-wrap');
      venueWrap.appendChild(createEl('span', 'pub-venue-dot'));
      venueWrap.appendChild(createEl('span', '', p.venue));
      badges.appendChild(venueWrap);

      if (p.year) {
        badges.appendChild(createEl('span', 'pub-mobile-year', '(' + p.year + ')'));
      }

      if (p.statusBadge) {
        var roleBadge = createEl('span', 'badge-role');
        roleBadge.appendChild(createSvg(10, 10, 2, [
          { attrs: { d: 'M16 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z' } },
          { attrs: { d: 'M5 3a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2 1 1 0 0 1 1 1v1a2 2 0 0 1-2 2 1 1 0 0 0-1 1v2a1 1 0 0 0 1 1 6 6 0 0 0 6-6V5a2 2 0 0 0-2-2z' } }
        ]));
        roleBadge.appendChild(document.createTextNode(p.statusBadge));
        badges.appendChild(roleBadge);
      }

      var title = createEl('h3', 'pub-title', p.title || '');
      var roleLine = createEl('p', 'pub-role-line', p.role || '');
      var summary = createEl('p', 'pub-abstract line-clamp-2', p.summary || '');

      var toggleBtn = createEl('button', 'pub-toggle-btn', 'Read details');
      toggleBtn.type = 'button';
      toggleBtn.setAttribute('aria-expanded', 'false');
      toggleBtn.addEventListener('click', function () {
        var isExpanded = !expandedMap[p.id];
        expandedMap[p.id] = isExpanded;
        summary.classList.toggle('line-clamp-2', !isExpanded);
        toggleBtn.textContent = isExpanded ? 'Show less' : 'Read details';
        toggleBtn.setAttribute('aria-expanded', String(isExpanded));
      });

      var tagsWrap = createEl('div', 'pub-tags');
      var tagsList = Array.isArray(p.tags) ? p.tags : [];
      tagsList.forEach(function (tagText) {
        tagsWrap.appendChild(createEl('span', 'pub-tag', tagText));
      });

      mainCol.appendChild(badges);
      mainCol.appendChild(title);
      mainCol.appendChild(roleLine);
      mainCol.appendChild(summary);
      mainCol.appendChild(toggleBtn);
      mainCol.appendChild(tagsWrap);

      var ctaCol = createEl('div', 'pub-cta-col');
      if (isSafeHttpUrl(p.link)) {
        var linkEl = createEl('a', 'pub-link-btn');
        linkEl.href = p.link;
        linkEl.target = '_blank';
        linkEl.rel = 'noopener noreferrer';
        linkEl.setAttribute('aria-label', 'Open paper: ' + p.title);
        linkEl.appendChild(document.createTextNode('Paper '));
        linkEl.appendChild(createSvg(15, 15, 2, [
          { attrs: { d: 'M15 3h6v6' } },
          { attrs: { d: 'M10 14 21 3' } },
          { attrs: { d: 'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6' } }
        ]));
        ctaCol.appendChild(linkEl);
      } else {
        var label = p.type === 'Book' ? 'Textbook' : 'CV Record';
        ctaCol.appendChild(createEl('span', 'pub-static-pill', label));
      }

      row.appendChild(yearCol);
      row.appendChild(mainCol);
      row.appendChild(ctaCol);
      card.appendChild(row);
      wrapper.appendChild(card);

      nodeCache[p.id] = wrapper;
      return wrapper;
    }

    function getFilteredList() {
      var q = searchQuery.trim().toLowerCase();
      var matches = pubs.filter(function (p) {
        var matchesType = activeType === 'All' || p.type === activeType;
        if (!matchesType) return false;
        if (!q) return true;
        return (
          (p.title || '').toLowerCase().indexOf(q) > -1 ||
          (p.venue || '').toLowerCase().indexOf(q) > -1 ||
          (p.role || '').toLowerCase().indexOf(q) > -1 ||
          (p.summary || '').toLowerCase().indexOf(q) > -1 ||
          (Array.isArray(p.tags) ? p.tags : []).some(function (t) {
            return String(t).toLowerCase().indexOf(q) > -1;
          })
        );
      });

      if (sortBy === 'newest') {
        matches.sort(function (a, b) {
          return (b.year || 0) - (a.year || 0);
        });
      } else if (sortBy === 'oldest') {
        matches.sort(function (a, b) {
          var ay = a.year || 9999;
          var by = b.year || 9999;
          return ay - by;
        });
      } else if (sortBy === 'first-author') {
        matches.sort(function (a, b) {
          return (a.authorRank || 99) - (b.authorRank || 99);
        });
      }
      return matches;
    }

    function renderPublications(animateNew) {
      var list = getFilteredList();
      var visible = list.slice(0, limit);
      countEl.textContent = list.length + ' ' + (list.length === 1 ? 'result' : 'results');

      typeButtons.forEach(function (btn) {
        var on = btn.getAttribute('data-filter') === activeType;
        btn.setAttribute('aria-pressed', String(on));
        btn.classList.toggle('is-active', on);
      });

      if (!visible.length) {
        grid.replaceChildren(createEmptyState());
      } else {
        var frag = document.createDocumentFragment();
        var freshNodes = [];
        visible.forEach(function (pub, idx) {
          var existed = Boolean(nodeCache[pub.id]);
          var node = buildPublicationNode(pub);
          if (animateNew && !reduced) {
            pubDelays.forEach(function (d) { node.classList.remove(d); });
            node.classList.add(pubDelays[Math.min(idx, pubDelays.length - 1)]);
            if (!existed || !node.classList.contains('is-revealed')) {
              node.classList.remove('is-revealed');
              freshNodes.push(node);
            }
          }
          frag.appendChild(node);
        });
        grid.replaceChildren(frag);

        if (animateNew) {
          if (freshNodes.length && 'requestAnimationFrame' in window) {
            window.requestAnimationFrame(function () {
              window.requestAnimationFrame(function () {
                freshNodes.forEach(function (n) { initReveal(n); });
                revealVisibleElements();
              });
            });
          } else {
            freshNodes.forEach(function (n) { initReveal(n); });
          }
        }
      }

      moreWrap.classList.toggle('is-hidden', limit >= list.length);
    }

    searchInput.addEventListener('input', function () {
      searchQuery = searchInput.value;
      limit = 6;
      renderPublications(true);
    });

    sortSelect.addEventListener('change', function () {
      sortBy = sortSelect.value;
      limit = 6;
      renderPublications(true);
    });

    typeButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeType = btn.getAttribute('data-filter') || 'All';
        limit = 6;
        renderPublications(true);
      });
    });

    moreBtn.addEventListener('click', function () {
      limit += 6;
      renderPublications(true);
    });

    renderPublications(false);

    updatePublicationsData = function (nextPubs) {
      if (!Array.isArray(nextPubs)) return;
      pubs = nextPubs;
      nodeCache = {};
      expandedMap = {};
      renderPublications(false);
    };
  }

  /* ---------- Finalize Initial Hash Position & Scroll Reveals ---------- */
  function alignInitialHashAndReveals() {
    var hash = window.location.hash;
    if (hash && /^#[A-Za-z0-9_-]+$/.test(hash)) {
      var target = document.getElementById(hash.slice(1));
      if (target) {
        try {
          target.scrollIntoView({ behavior: 'instant', block: 'start' });
        } catch (_e) {
          target.scrollIntoView();
        }
        if (NAV_ITEMS.some(function (item) { return item[1] === hash; })) {
          activeHref = hash;
        }
      }
    }

    scrolled = window.scrollY > 20;
    paintHeader();
    revealVisibleElements();
    Array.prototype.forEach.call(document.querySelectorAll('[data-reveal]:not(.is-revealed)'), function (el) {
      initReveal(el);
    });
    if (!reduced) {
      document.documentElement.classList.add('js-ready');
    }
  }

  if (window.location.hash && window.history && 'scrollRestoration' in window.history) {
    try {
      window.history.scrollRestoration = 'manual';
    } catch (_err) {
      /* ignore */
    }
  }

  alignInitialHashAndReveals();
  if ('requestAnimationFrame' in window) {
    window.requestAnimationFrame(function () {
      document.documentElement.classList.add('nav-transitions');
    });
  } else {
    document.documentElement.classList.add('nav-transitions');
  }
  window.addEventListener('load', alignInitialHashAndReveals);
  window.addEventListener('scroll', revealVisibleElements, { passive: true });
  window.addEventListener('hashchange', revealVisibleElements);

  /* ---------- Live Portfolio Data Hydration (from assets/portfolio-data.json) ---------- */
  var RESEARCH_ICONS = {
    'heart-pulse': [
      { attrs: { d: 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z' } },
      { attrs: { d: 'M3.22 12H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27' } }
    ],
    scan: [
      { attrs: { d: 'M3 7V5a2 2 0 0 1 2-2h2' } },
      { attrs: { d: 'M17 3h2a2 2 0 0 1 2 2v2' } },
      { attrs: { d: 'M21 17v2a2 2 0 0 1-2 2h-2' } },
      { attrs: { d: 'M7 21H5a2 2 0 0 1-2-2v-2' } },
      { attrs: { d: 'M7 12h10' } }
    ],
    brain: [
      { attrs: { d: 'M12 18V5' } },
      { attrs: { d: 'M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4' } },
      { attrs: { d: 'M17.598 6.5A3 3 0 1 0 12 5a3 3 0 1 0-5.598 1.5' } },
      { attrs: { d: 'M17.997 5.125a4 4 0 0 1 2.526 5.77' } },
      { attrs: { d: 'M18 18a4 4 0 0 0 2-7.464' } },
      { attrs: { d: 'M19.967 17.483A4 4 0 1 1 12 18a4 4 0 1 1-7.967-.517' } },
      { attrs: { d: 'M6 18a4 4 0 0 1-2-7.464' } },
      { attrs: { d: 'M6.003 5.125a4 4 0 0 0-2.526 5.77' } }
    ],
    network: [
      { tag: 'rect', attrs: { x: '16', y: '16', width: '6', height: '6', rx: '1' } },
      { tag: 'rect', attrs: { x: '2', y: '16', width: '6', height: '6', rx: '1' } },
      { tag: 'rect', attrs: { x: '9', y: '2', width: '6', height: '6', rx: '1' } },
      { attrs: { d: 'M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3' } },
      { attrs: { d: 'M12 12V8' } }
    ],
    shield: [
      { attrs: { d: 'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z' } },
      { attrs: { d: 'm9 12 2 2 4-4' } }
    ],
    calculator: [
      { tag: 'rect', attrs: { width: '16', height: '20', x: '4', y: '2', rx: '2' } },
      { tag: 'line', attrs: { x1: '8', x2: '16', y1: '6', y2: '6' } },
      { tag: 'line', attrs: { x1: '16', x2: '16', y1: '14', y2: '18' } },
      { attrs: { d: 'M16 10h.01' } },
      { attrs: { d: 'M12 10h.01' } },
      { attrs: { d: 'M8 10h.01' } },
      { attrs: { d: 'M12 14h.01' } },
      { attrs: { d: 'M8 14h.01' } }
    ],
    database: [
      { tag: 'ellipse', attrs: { cx: '12', cy: '5', rx: '9', ry: '3' } },
      { attrs: { d: 'M3 5V19A9 3 0 0 0 21 19V5' } },
      { attrs: { d: 'M3 12A9 3 0 0 0 21 12' } }
    ],
    cpu: [
      { tag: 'rect', attrs: { width: '16', height: '16', x: '4', y: '4', rx: '2' } },
      { tag: 'rect', attrs: { width: '6', height: '6', x: '9', y: '9', rx: '1' } },
      { attrs: { d: 'M15 2v2' } },
      { attrs: { d: 'M15 20v2' } },
      { attrs: { d: 'M2 15h2' } },
      { attrs: { d: 'M2 9h2' } },
      { attrs: { d: 'M20 15h2' } },
      { attrs: { d: 'M20 9h2' } },
      { attrs: { d: 'M9 2v2' } },
      { attrs: { d: 'M9 20v2' } }
    ],
    book: [
      { attrs: { d: 'M12 7v14' } },
      { attrs: { d: 'M3 18a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h5a4 4 0 0 1 4 4 4 4 0 0 1 4-4h5a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1h-6a3 3 0 0 0-3 3 3 3 0 0 0-3-3z' } }
    ]
  };

  function getBindEl(name) {
    return document.querySelector('[data-bind="' + name + '"]');
  }

  function setBindText(name, value) {
    if (typeof value !== 'string') return;
    var el = getBindEl(name);
    if (el) el.textContent = value;
  }

  function padTwo(num) {
    return num < 10 ? '0' + num : String(num);
  }

  function isSafeEmail(raw) {
    return typeof raw === 'string' && /^[^\s@<>]{1,100}@[^\s@<>]{1,120}\.[^\s@<>]{2,40}$/.test(raw.trim());
  }

  function isSafePhone(raw) {
    return typeof raw === 'string' && /^\+?[0-9\s\-().]{5,25}$/.test(raw.trim());
  }

  function renderChipList(containerName, items, chipClass) {
    var container = getBindEl(containerName);
    if (!container || !Array.isArray(items)) return;
    var nodes = items.map(function (label) {
      return createEl('span', chipClass, String(label));
    });
    container.replaceChildren.apply(container, nodes);
  }

  function renderCvList(containerName, items) {
    var container = getBindEl(containerName);
    if (!container || !Array.isArray(items)) return;
    var nodes = items.map(function (entry) {
      var li = createEl('li');
      li.appendChild(createEl('p', 'cv-item-title', entry.title || ''));
      if (entry.meta) li.appendChild(createEl('p', 'cv-item-meta', entry.meta));
      if (entry.note) li.appendChild(createEl('p', 'cv-item-note', entry.note));
      return li;
    });
    container.replaceChildren.apply(container, nodes);
  }

  function hydrateHero(hero) {
    if (!hero || typeof hero !== 'object') return;
    setBindText('hero-badge', hero.badge);
    setBindText('hero-title-1', hero.titleLine1);
    setBindText('hero-title-highlight', hero.titleHighlight);
    setBindText('hero-subtitle', hero.subtitle);

    var statsEl = getBindEl('hero-stats');
    if (statsEl && Array.isArray(hero.stats)) {
      var statNodes = hero.stats.map(function (stat) {
        var box = createEl('div', 'stat-item');
        box.appendChild(createEl('span', 'stat-val', stat.value || ''));
        box.appendChild(createEl('span', 'stat-label', stat.label || ''));
        return box;
      });
      statsEl.replaceChildren.apply(statsEl, statNodes);
    }

    var actionsEl = getBindEl('hero-actions');
    if (actionsEl && Array.isArray(hero.extraLinks)) {
      Array.prototype.forEach.call(actionsEl.querySelectorAll('[data-extra-link="true"]'), function (oldLink) {
        actionsEl.removeChild(oldLink);
      });
      hero.extraLinks.forEach(function (linkItem) {
        if (!linkItem || !linkItem.label || !isSafeHttpUrl(linkItem.url)) return;
        var a = createEl('a', 'btn-secondary', linkItem.label);
        a.href = linkItem.url.trim();
        a.target = '_blank';
        a.rel = 'noopener noreferrer';
        a.setAttribute('data-extra-link', 'true');
        actionsEl.appendChild(a);
      });
    }

    if (hero.dossier && typeof hero.dossier === 'object') {
      var d = hero.dossier;
      setBindText('dossier-crest', d.crest);
      setBindText('dossier-role-pill', d.rolePill);
      setBindText('dossier-name', d.name);
      setBindText('dossier-affiliation', d.affiliation);
      setBindText('dossier-thesis-label', d.thesisLabel);
      setBindText('dossier-thesis-title', d.thesisTitle);
      setBindText('floating-title', d.floatingTitle);
      setBindText('floating-sub', d.floatingSub);

      var dl = getBindEl('dossier-list');
      if (dl && Array.isArray(d.facts)) {
        var rows = d.facts.map(function (fact) {
          var row = createEl('div', 'dossier-row');
          row.appendChild(createEl('dt', 'dossier-key', fact.key || ''));
          row.appendChild(createEl('dd', 'dossier-val', fact.value || ''));
          return row;
        });
        dl.replaceChildren.apply(dl, rows);
      }
    }
  }

  function hydrateAbout(about) {
    if (!about || typeof about !== 'object') return;
    setBindText('about-kicker', about.kicker);
    setBindText('about-heading', about.heading);
    setBindText('about-location', about.location);
    setBindText('about-languages', about.languagesSummary);

    var parasEl = getBindEl('about-paragraphs');
    if (parasEl && Array.isArray(about.paragraphs)) {
      var pNodes = about.paragraphs.map(function (text, idx) {
        return createEl('p', idx === 0 ? 'body-copy' : 'body-copy body-copy--spaced', text);
      });
      parasEl.replaceChildren.apply(parasEl, pNodes);
    }

    renderCvList('education-list', about.education);
    renderCvList('career-list', about.career);

    var adminGrid = getBindEl('admin-grid');
    if (adminGrid && Array.isArray(about.administration)) {
      var svcNodes = about.administration.map(function (svc) {
        var box = createEl('div', 'service-item');
        box.appendChild(createEl('p', 'service-title', svc.title || ''));
        if (svc.desc) box.appendChild(createEl('p', 'service-desc', svc.desc));
        return box;
      });
      adminGrid.replaceChildren.apply(adminGrid, svcNodes);
    }

    renderChipList('skills-list', about.skills, 'skill-chip');
  }

  function hydrateResearch(sec) {
    if (!sec || typeof sec !== 'object') return;
    setBindText('research-kicker', sec.kicker);
    setBindText('research-heading', sec.heading);
    setBindText('research-lead', sec.lead);

    var gridEl = getBindEl('research-grid');
    if (!gridEl || !Array.isArray(sec.items)) return;
    var cards = sec.items.map(function (item, idx) {
      var card = createEl('article', 'research-card');
      card.setAttribute('data-reveal', '');
      var meta = createEl('div', 'research-meta');
      meta.appendChild(createEl('span', 'research-num', padTwo(idx + 1)));
      var rule = createEl('span', 'research-rule');
      rule.setAttribute('aria-hidden', 'true');
      meta.appendChild(rule);
      var iconSpecs = RESEARCH_ICONS[item.icon] || RESEARCH_ICONS['heart-pulse'];
      meta.appendChild(createSvg(16, 16, 1.5, iconSpecs));

      card.appendChild(meta);
      card.appendChild(createEl('h3', 'research-title', item.title || ''));
      card.appendChild(createEl('p', 'research-desc', item.desc || ''));
      if (item.keywords) card.appendChild(createEl('p', 'research-keywords', item.keywords));
      return card;
    });
    gridEl.replaceChildren.apply(gridEl, cards);
    applyStaggerClasses('#research .research-card[data-reveal]');
  }

  function hydrateProjects(sec) {
    if (!sec || typeof sec !== 'object') return;
    setBindText('projects-kicker', sec.kicker);
    setBindText('projects-heading', sec.heading);
    setBindText('projects-total-num', sec.totalNum);
    setBindText('projects-total-sub', sec.totalSub);
    setBindText('projects-footnote', sec.footnote);

    var rowsWrap = getBindEl('projects-rows');
    if (!rowsWrap || !Array.isArray(sec.items)) return;
    var rows = sec.items.map(function (item, idx) {
      var row = createEl('div', 'project-row');
      row.setAttribute('data-reveal', '');
      row.appendChild(createEl('div', 'project-idx', padTwo(idx + 1)));

      var mainCol = createEl('div', 'project-col-main');
      mainCol.appendChild(createEl('h3', 'project-title', item.title || ''));
      if (item.desc) mainCol.appendChild(createEl('p', 'project-desc', item.desc));
      row.appendChild(mainCol);

      var agencyCol = createEl('div', 'project-col-agency');
      agencyCol.appendChild(createEl('p', 'project-agency', item.agency || ''));
      if (item.role) agencyCol.appendChild(createEl('p', 'project-role', item.role));
      row.appendChild(agencyCol);

      var grantCol = createEl('div', 'project-col-grant');
      grantCol.appendChild(createEl('span', 'grant-amount tabular-nums', item.amount || ''));
      if (item.unit) grantCol.appendChild(createEl('span', 'grant-unit', item.unit));
      var track = createEl('div', 'grant-bar-track');
      track.setAttribute('aria-hidden', 'true');
      var variant = item.variant === 'secondary' ? 'grant-bar-fill--secondary' : 'grant-bar-fill--primary';
      var fill = createEl('div', 'grant-bar-fill ' + variant);
      var pct = Number(item.barPercent);
      if (Number.isFinite(pct)) {
        fill.style.width = Math.max(5, Math.min(100, pct)) + '%';
      }
      track.appendChild(fill);
      grantCol.appendChild(track);
      row.appendChild(grantCol);
      return row;
    });
    rowsWrap.replaceChildren.apply(rowsWrap, rows);
    applyStaggerClasses('#projects .project-row[data-reveal]');
  }

  function hydrateSupervision(sec) {
    if (!sec || typeof sec !== 'object') return;
    setBindText('guided-heading', sec.guidedHeading);
    setBindText('guided-lead', sec.guidedLead);
    setBindText('milestones-heading', sec.milestonesHeading);
    setBindText('milestones-lead', sec.milestonesLead);
    setBindText('conferences-heading', sec.conferencesHeading);
    setBindText('certifications-heading', sec.certificationsHeading);

    var guidedEl = getBindEl('guided-list');
    if (guidedEl && Array.isArray(sec.guided)) {
      var delays = ['delay-0', 'delay-80', 'delay-160', 'delay-240'];
      var guidedNodes = sec.guided.map(function (item, idx) {
        var wrap = createEl('div', delays[idx % delays.length]);
        wrap.setAttribute('data-reveal', '');
        var card = createEl('div', 'supervision-card');
        var iconBox = createEl('div', 'supervision-icon');
        iconBox.setAttribute('aria-hidden', 'true');
        iconBox.appendChild(createSvg(16, 16, 1.5, [
          { attrs: { d: 'm15.477 12.89 1.515 8.526a.5.5 0 0 1-.81.47l-3.58-2.687a1 1 0 0 0-1.197 0l-3.586 2.686a.5.5 0 0 1-.81-.469l1.514-8.526' } },
          { tag: 'circle', attrs: { cx: '12', cy: '8', r: '6' } }
        ]));
        var body = createEl('div', 'supervision-body');
        var top = createEl('div', 'supervision-top');
        top.appendChild(createEl('h3', 'supervision-title', item.title || ''));
        if (item.pill) {
          var pillCls = item.pillVariant === 'blue' ? 'status-pill status-pill--blue' : 'status-pill';
          top.appendChild(createEl('span', pillCls, item.pill));
        }
        body.appendChild(top);
        if (item.desc) body.appendChild(createEl('p', 'supervision-desc', item.desc));
        card.appendChild(iconBox);
        card.appendChild(body);
        wrap.appendChild(card);
        return wrap;
      });
      guidedEl.replaceChildren.apply(guidedEl, guidedNodes);
    }

    var milestonesEl = getBindEl('milestones-list');
    if (milestonesEl && Array.isArray(sec.milestones)) {
      var mDelays = ['delay-0', 'delay-80', 'delay-160', 'delay-240'];
      var mNodes = sec.milestones.map(function (item, idx) {
        var wrap = createEl('div', mDelays[idx % mDelays.length]);
        wrap.setAttribute('data-reveal', '');
        var tl = createEl('div', 'timeline-item');
        var dot = createEl('div', 'timeline-dot');
        dot.setAttribute('aria-hidden', 'true');
        tl.appendChild(dot);
        if (item.year) tl.appendChild(createEl('span', 'timeline-year', item.year));
        tl.appendChild(createEl('h3', 'timeline-title', item.title || ''));
        if (item.desc) tl.appendChild(createEl('p', 'timeline-desc', item.desc));
        wrap.appendChild(tl);
        return wrap;
      });
      milestonesEl.replaceChildren.apply(milestonesEl, mNodes);
    }

    var confEl = getBindEl('conferences-list');
    if (confEl && Array.isArray(sec.conferences)) {
      var cNodes = sec.conferences.map(function (text) {
        var li = createEl('li', 'bullet-item');
        var dot = createEl('span', 'bullet-dot');
        dot.setAttribute('aria-hidden', 'true');
        li.appendChild(dot);
        li.appendChild(createEl('span', '', String(text)));
        return li;
      });
      confEl.replaceChildren.apply(confEl, cNodes);
    }

    renderChipList('certifications-list', sec.certifications, 'cert-pill');
  }

  function hydrateContact(contact) {
    if (!contact || typeof contact !== 'object') return;
    setBindText('contact-name', contact.name);
    setBindText('contact-role', contact.role);
    setBindText('contact-summary', contact.summary);

    var addrEl = getBindEl('contact-address');
    if (addrEl && Array.isArray(contact.addressLines)) {
      var frag = document.createDocumentFragment();
      contact.addressLines.forEach(function (line, idx) {
        if (idx > 0) frag.appendChild(document.createElement('br'));
        frag.appendChild(document.createTextNode(String(line)));
      });
      addrEl.replaceChildren(frag);
    }

    var emailEl = getBindEl('contact-email');
    var copyEmailBtn = document.querySelector('[data-copy-email]');
    if (isSafeEmail(contact.email)) {
      var cleanEmail = contact.email.trim();
      if (emailEl) {
        emailEl.textContent = cleanEmail;
        emailEl.setAttribute('href', 'mailto:' + cleanEmail);
      }
      if (copyEmailBtn) {
        copyEmailBtn.setAttribute('data-copy-email', cleanEmail);
      }
    }

    var phoneEl = getBindEl('contact-phone');
    if (phoneEl && isSafePhone(contact.phone)) {
      var cleanPhone = contact.phone.trim();
      phoneEl.textContent = cleanPhone;
      phoneEl.setAttribute('href', 'tel:' + cleanPhone.replace(/[^\d+]/g, ''));
    }

    renderChipList('contact-languages', contact.languages, 'cert-pill');

    var linksWrap = getBindEl('contact-links-wrap');
    var linksEl = getBindEl('contact-links');
    if (linksWrap && linksEl) {
      var validLinks = Array.isArray(contact.links)
        ? contact.links.filter(function (l) { return l && l.label && isSafeHttpUrl(l.url); })
        : [];
      if (!validLinks.length) {
        linksEl.replaceChildren();
        linksWrap.hidden = true;
      } else {
        var linkNodes = validLinks.map(function (l) {
          var a = createEl('a', 'profile-pill-link', l.label);
          a.href = l.url.trim();
          a.target = '_blank';
          a.rel = 'noopener noreferrer';
          return a;
        });
        linksEl.replaceChildren.apply(linksEl, linkNodes);
        linksWrap.hidden = false;
      }
    }
  }

  function hydrateCustomSections(sections) {
    var container = getBindEl('custom-sections');
    if (!container) return;
    if (!Array.isArray(sections) || !sections.length) {
      container.replaceChildren();
      return;
    }

    var built = sections.map(function (sec, sIdx) {
      var shellCls = sIdx % 2 === 0 ? 'section-shell section-shell--tinted' : 'section-shell';
      var sectionEl = createEl('section', shellCls);
      if (sec.id && /^[A-Za-z0-9_-]{1,50}$/.test(sec.id)) {
        sectionEl.id = sec.id;
      }
      var inner = createEl('div', 'container section-inner');

      var headReveal = createEl('div', 'delay-0');
      headReveal.setAttribute('data-reveal', '');
      var headRow = createEl('div', 'section-head-row section-head-row--compact');
      var titleGroup = createEl('div');
      if (sec.kicker) titleGroup.appendChild(createEl('span', 'section-kicker section-kicker--editorial', sec.kicker));
      titleGroup.appendChild(createEl('h2', 'section-heading section-heading--medium', sec.heading || 'Additional Highlights'));
      headRow.appendChild(titleGroup);
      if (sec.lead) headRow.appendChild(createEl('p', 'section-lead', sec.lead));
      headReveal.appendChild(headRow);
      inner.appendChild(headReveal);

      var items = Array.isArray(sec.items) ? sec.items : [];
      if (sec.layout === 'list') {
        var listWrap = createEl('div', 'supervision-cards');
        items.forEach(function (item, idx) {
          var wrap = createEl('div', DELAY_CLASSES[idx % DELAY_CLASSES.length]);
          wrap.setAttribute('data-reveal', '');
          var card = createEl('div', 'supervision-card');
          var iconBox = createEl('div', 'supervision-icon');
          iconBox.setAttribute('aria-hidden', 'true');
          iconBox.appendChild(createSvg(16, 16, 1.5, RESEARCH_ICONS.book));
          var body = createEl('div', 'supervision-body');
          var top = createEl('div', 'supervision-top');
          top.appendChild(createEl('h3', 'supervision-title', item.title || ''));
          if (item.badge) top.appendChild(createEl('span', 'status-pill', item.badge));
          body.appendChild(top);
          if (item.meta) body.appendChild(createEl('p', 'cv-item-meta', item.meta));
          if (item.desc) body.appendChild(createEl('p', 'supervision-desc', item.desc));
          if (isSafeHttpUrl(item.link)) {
            var ext = createEl('a', 'custom-item-link', 'Open Link →');
            ext.href = item.link.trim();
            ext.target = '_blank';
            ext.rel = 'noopener noreferrer';
            body.appendChild(ext);
          }
          card.appendChild(iconBox);
          card.appendChild(body);
          wrap.appendChild(card);
          listWrap.appendChild(wrap);
        });
        inner.appendChild(listWrap);
      } else {
        var grid = createEl('div', 'research-grid');
        items.forEach(function (item, idx) {
          var card = createEl('article', 'research-card');
          card.setAttribute('data-reveal', '');
          card.classList.add(DELAY_CLASSES[idx % DELAY_CLASSES.length]);
          var meta = createEl('div', 'research-meta');
          meta.appendChild(createEl('span', 'research-num', padTwo(idx + 1)));
          var rule = createEl('span', 'research-rule');
          rule.setAttribute('aria-hidden', 'true');
          meta.appendChild(rule);
          if (item.badge) {
            meta.appendChild(createEl('span', 'status-pill', item.badge));
          } else {
            meta.appendChild(createSvg(16, 16, 1.5, RESEARCH_ICONS.book));
          }
          card.appendChild(meta);
          card.appendChild(createEl('h3', 'research-title', item.title || ''));
          if (item.meta) card.appendChild(createEl('p', 'cv-item-meta', item.meta));
          if (item.desc) card.appendChild(createEl('p', 'research-desc', item.desc));
          if (isSafeHttpUrl(item.link)) {
            var ext = createEl('a', 'custom-item-link', 'Open Link →');
            ext.href = item.link.trim();
            ext.target = '_blank';
            ext.rel = 'noopener noreferrer';
            card.appendChild(ext);
          }
          grid.appendChild(card);
        });
        inner.appendChild(grid);
      }

      sectionEl.appendChild(inner);
      return sectionEl;
    });

    container.replaceChildren.apply(container, built);
  }

  function applyPortfolioData(data) {
    if (!data || typeof data !== 'object') return;
    if (data.meta && typeof data.meta === 'object') {
      if (typeof data.meta.pageTitle === 'string' && data.meta.pageTitle.trim()) {
        document.title = data.meta.pageTitle.trim();
      }
      setBindText('brand-name', data.meta.brandName);
      setBindText('brand-sub', data.meta.brandSub);
      setBindText('footer-copy', data.meta.footerCopy);
      setBindText('footer-inst', data.meta.footerInstitution);
    }
    hydrateHero(data.hero);
    hydrateAbout(data.about);
    if (data.publicationsSection && typeof data.publicationsSection === 'object') {
      setBindText('pub-kicker', data.publicationsSection.kicker);
      setBindText('pub-heading', data.publicationsSection.heading);
      setBindText('pub-lead', data.publicationsSection.lead);
    }
    if (Array.isArray(data.publications)) {
      updatePublicationsData(data.publications);
    }
    hydrateResearch(data.researchSection);
    hydrateProjects(data.projectsSection);
    hydrateSupervision(data.supervisionSection);
    hydrateCustomSections(data.customSections);
    hydrateContact(data.contact);

    revealVisibleElements();
    Array.prototype.forEach.call(document.querySelectorAll('[data-reveal]:not(.is-revealed)'), function (el) {
      initReveal(el);
    });
  }

  function loadFallbackJson() {
    return window.fetch('assets/portfolio-data.json', { cache: 'no-store' })
      .then(function (res) {
        if (!res.ok) throw new Error('Portfolio data load failed');
        return res.json();
      })
      .then(applyPortfolioData);
  }

  if (typeof window.fetch === 'function' && window.location.protocol !== 'file:') {
    var fb = window.PORTFOLIO_FIREBASE;
    if (fb && typeof fb.loadPortfolio === 'function') {
      fb.loadPortfolio()
        .then(function (result) {
          if (result && result.exists && result.data) {
            applyPortfolioData(result.data);
            return null;
          }
          return loadFallbackJson();
        })
        .catch(function () {
          return loadFallbackJson();
        })
        .catch(function () {
          /* Fallback to static progressive-enhancement HTML and assets/publications.js */
        });
    } else {
      loadFallbackJson().catch(function () {
        /* Fallback to static progressive-enhancement HTML and assets/publications.js */
      });
    }
  }

  /* ---------- Copy Email Action (non-blocking inline feedback) ---------- */
  var copyBtn = document.querySelector('[data-copy-email]');
  if (copyBtn && navigator.clipboard && navigator.clipboard.writeText) {
    copyBtn.addEventListener('click', function () {
      var addr = copyBtn.getAttribute('data-copy-email') || '';
      if (!addr) return;
      navigator.clipboard.writeText(addr).then(function () {
        copyBtn.textContent = 'Copied';
        window.setTimeout(function () {
          copyBtn.textContent = 'Copy';
        }, 2000);
      }).catch(function () {
        copyBtn.textContent = 'Email link ready';
      });
    });
  }
})();
