const root = document.getElementById('memset0x3f-layout');

if (root) {
  initRandomTip();
  initHeroVisibility();
  initDiscographyPagination();
  initDiscographyScroll();
}

function initRandomTip() {
  const tip = root.querySelector('[data-tip]');
  if (!tip) {
    return;
  }

  let candidates = [];
  try {
    candidates = JSON.parse(tip.dataset.tips || '[]');
  } catch {
    return;
  }

  if (!Array.isArray(candidates) || candidates.length === 0) {
    return;
  }

  const render = () => {
    const index = Math.floor(Math.random() * candidates.length);
    tip.innerHTML = candidates[index];
  };

  render();
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) {
      render();
    }
  });
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function initHeroVisibility() {
  const section = document.getElementById('discography');
  if (!section) {
    return;
  }

  const topbar = document.getElementById('topbar-wrapper');
  let ticking = false;

  const update = () => {
    const rect = section.getBoundingClientRect();
    const isVisible = rect.top < window.innerHeight - 1 && rect.bottom > 0;
    root.classList.toggle('is-discography-visible', isVisible);

    if (topbar) {
      const topbarHeight = topbar.offsetHeight;
      const offset = Math.min(
        Math.max(topbarHeight - rect.top, 0),
        topbarHeight
      );
      topbar.style.transform =
        offset > 0 ? `translate3d(0, -${offset}px, 0)` : '';
    }

    ticking = false;
  };

  const schedule = () => {
    if (ticking) {
      return;
    }
    ticking = true;
    window.requestAnimationFrame(update);
  };

  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  window.addEventListener('pageshow', update);
  update();
}

function initDiscographyScroll() {
  const section = document.getElementById('discography');
  if (!section) {
    return;
  }

  const scrollToDiscography = () => {
    const top = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth'
    });
  };

  root.querySelectorAll('[data-scroll-to-discography]').forEach((link) => {
    link.addEventListener('click', (event) => {
      event.preventDefault();
      scrollToDiscography();
    });
  });

  root.scrollToDiscography = scrollToDiscography;
}

function initDiscographyPagination() {
  const discRoot = root.querySelector('[data-music-discography]');
  if (!discRoot) {
    return;
  }

  const groups = discRoot.querySelector('[data-music-groups]');
  if (!groups) {
    return;
  }

  const cards = Array.from(groups.querySelectorAll('.music-project-card'));
  if (cards.length === 0) {
    return;
  }

  const perPage = Math.max(
    1,
    Number.parseInt(discRoot.dataset.perPage, 10) || 10
  );
  const totalPages = Math.max(1, Math.ceil(cards.length / perPage));
  const summaryCurrent = discRoot.querySelector('[data-music-current-page]');
  const nav = discRoot.querySelector('[data-music-pagination]');
  let currentPage = 1;

  const backgroundObserver =
    'IntersectionObserver' in window
      ? new IntersectionObserver(
          (entries, observer) => {
            entries.forEach((entry) => {
              if (!entry.isIntersecting || !entry.target.isConnected) {
                return;
              }
              loadBackground(entry.target);
              observer.unobserve(entry.target);
            });
          },
          { rootMargin: '160px 0px' }
        )
      : null;

  function loadBackground(card) {
    const bg = card.getAttribute('data-bg');
    if (!bg) {
      return;
    }

    card.style.backgroundImage = `url("${bg.replace(/"/g, '\\"')}")`;
    card.removeAttribute('data-bg');
  }

  function observeBackgrounds(visibleCards) {
    if (backgroundObserver) {
      backgroundObserver.disconnect();
    }

    visibleCards.forEach((card) => {
      if (!card.hasAttribute('data-bg')) {
        return;
      }

      if (backgroundObserver) {
        backgroundObserver.observe(card);
      } else {
        loadBackground(card);
      }
    });
  }

  function createYearGroup(year, label) {
    const section = document.createElement('section');
    section.className = 'music-year-group';
    section.dataset.year = year;

    const heading = document.createElement('h2');
    heading.className = 'music-year-divider';
    heading.id = `music-year-${year}`;

    const headingLabel = document.createElement('span');
    headingLabel.className = 'music-year-label';
    headingLabel.textContent = label;
    heading.appendChild(headingLabel);
    section.appendChild(heading);

    const list = document.createElement('div');
    list.className = 'music-project-list';
    section.appendChild(list);

    section.setAttribute('aria-labelledby', heading.id);

    return { section, list };
  }

  function paginationItems(current, total) {
    if (total <= 7) {
      return Array.from({ length: total }, (_, index) => index + 1);
    }

    const windowStart = Math.max(current - 1, 2);
    const windowEnd = Math.min(current + 1, total - 1);
    const items = [1];

    if (windowStart > 2) {
      items.push('ellipsis');
    }

    for (let page = windowStart; page <= windowEnd; page += 1) {
      items.push(page);
    }

    if (windowEnd < total - 1) {
      items.push('ellipsis');
    }

    items.push(total);
    return items;
  }

  function createNavItem(content, className) {
    const li = document.createElement('li');
    li.className = `page-item ${className || ''}`.trim();
    li.appendChild(content);
    return li;
  }

  function createArrowButton(iconClass, label, targetPage, disabled) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'page-link';
    button.disabled = disabled;
    button.setAttribute('aria-label', label);

    const icon = document.createElement('i');
    icon.className = iconClass;
    icon.setAttribute('aria-hidden', 'true');
    button.appendChild(icon);

    if (!disabled) {
      button.addEventListener('click', () => goToPage(targetPage));
    }

    return button;
  }

  function renderPagination() {
    if (!nav || totalPages <= 1) {
      return;
    }

    const list = document.createElement('ul');
    list.className = 'pagination align-items-center mt-4 mb-0';

    const previousLabel = nav.dataset.previousLabel || 'Previous page';
    const nextLabel = nav.dataset.nextLabel || 'Next page';

    list.appendChild(
      createNavItem(
        createArrowButton(
          'fas fa-angle-left',
          previousLabel,
          currentPage - 1,
          currentPage === 1
        ),
        currentPage === 1 ? 'disabled' : ''
      )
    );

    paginationItems(currentPage, totalPages).forEach((item) => {
      if (item === 'ellipsis') {
        const ellipsis = document.createElement('span');
        ellipsis.className = 'page-link';
        ellipsis.textContent = '...';
        list.appendChild(createNavItem(ellipsis, 'disabled'));
        return;
      }

      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'page-link';
      button.textContent = String(item);
      if (item === currentPage) {
        button.setAttribute('aria-current', 'page');
      }
      button.addEventListener('click', () => goToPage(item));

      list.appendChild(
        createNavItem(button, item === currentPage ? 'active' : '')
      );
    });

    const pageIndex = document.createElement('li');
    pageIndex.className = 'page-index align-middle';
    const current = document.createElement('span');
    current.textContent = String(currentPage);
    const total = document.createElement('span');
    total.className = 'text-muted';
    total.textContent = `/ ${totalPages}`;
    pageIndex.append(current, total);
    list.appendChild(pageIndex);

    list.appendChild(
      createNavItem(
        createArrowButton(
          'fas fa-angle-right',
          nextLabel,
          currentPage + 1,
          currentPage === totalPages
        ),
        currentPage === totalPages ? 'disabled' : ''
      )
    );

    nav.replaceChildren(list);
  }

  function goToPage(page) {
    if (page < 1 || page > totalPages || page === currentPage) {
      return;
    }

    renderPage(page);
    if (typeof root.scrollToDiscography === 'function') {
      root.scrollToDiscography();
    } else {
      const top = discRoot.getBoundingClientRect().top + window.scrollY;
      window.scrollTo({
        top,
        behavior: prefersReducedMotion() ? 'auto' : 'smooth'
      });
    }
  }

  function renderPage(page) {
    currentPage = Math.min(Math.max(page, 1), totalPages);

    const start = (currentPage - 1) * perPage;
    const visibleCards = cards.slice(start, start + perPage);

    groups.replaceChildren();

    let currentList = null;
    let currentYear = null;

    visibleCards.forEach((card) => {
      const year = card.dataset.year || 'unknown';

      if (!currentList || currentYear !== year) {
        const group = createYearGroup(
          year,
          card.dataset.yearLabel || year
        );
        groups.appendChild(group.section);
        currentList = group.list;
        currentYear = year;
      }

      currentList.appendChild(card);
    });

    if (summaryCurrent) {
      summaryCurrent.textContent = String(currentPage);
    }

    renderPagination();
    observeBackgrounds(visibleCards);
  }

  renderPage(1);
}
