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

      var title = createEl('h3', 'pub-title', p.title);
      var roleLine = createEl('p', 'pub-role-line', p.role);
      var summary = createEl('p', 'pub-abstract line-clamp-2', p.summary);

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
      p.tags.forEach(function (tagText) {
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
          p.title.toLowerCase().indexOf(q) > -1 ||
          p.venue.toLowerCase().indexOf(q) > -1 ||
          p.role.toLowerCase().indexOf(q) > -1 ||
          p.summary.toLowerCase().indexOf(q) > -1 ||
          p.tags.some(function (t) { return t.toLowerCase().indexOf(q) > -1; })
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
