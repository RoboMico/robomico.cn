const ACK_STORAGE_KEY = 'music-download-copyright-acknowledged-until';
const ACK_DURATION = 24 * 60 * 60 * 1000;

const root = document.getElementById('music-project');

if (root) {
  initEntryDetails(root);
  initResourceDownloads(root);
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getAcknowledgementExpiry() {
  try {
    const expiry = Number.parseInt(
      window.localStorage.getItem(ACK_STORAGE_KEY),
      10
    );
    return Number.isFinite(expiry) ? expiry : 0;
  } catch {
    return 0;
  }
}

function acknowledgeFor24Hours() {
  try {
    window.localStorage.setItem(
      ACK_STORAGE_KEY,
      String(Date.now() + ACK_DURATION)
    );
  } catch {
    // Storage may be unavailable (for example in private browsing modes).
  }
}

function hasAcknowledged() {
  return getAcknowledgementExpiry() > Date.now();
}

function getFilename(url, fallback) {
  if (fallback) {
    return fallback;
  }
  try {
    const { pathname } = new URL(url, window.location.href);
    const name = decodeURIComponent(pathname.split('/').pop() || '');
    return name || 'download';
  } catch {
    return 'download';
  }
}

function triggerDownload(url, filename) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.rel = 'noopener';
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  link.remove();
}

function initResourceDownloads(root) {
  const items = root.querySelectorAll('.music-resource-item');
  const dialog = root.querySelector('[data-music-download-dialog]');
  if (items.length === 0 || !dialog) {
    return;
  }

  const confirmButton = dialog.querySelector('[data-music-download-confirm]');
  const closeButtons = dialog.querySelectorAll('[data-music-download-close]');
  let pendingDownload = null;

  const closeDialog = () => {
    pendingDownload = null;
    if (dialog.open) {
      dialog.close();
    }
  };

  const completeDownload = () => {
    const pending = pendingDownload;
    pendingDownload = null;
    acknowledgeFor24Hours();
    if (dialog.open) {
      dialog.close();
    }
    if (pending) {
      triggerDownload(pending.url, pending.filename);
    }
  };

  items.forEach((item) => {
    item.addEventListener('click', (event) => {
      const url = item.href;
      if (!url) {
        return;
      }

      if (hasAcknowledged()) {
        return;
      }

      event.preventDefault();
      const filename = getFilename(url, item.dataset.downloadFilename);
      pendingDownload = { url, filename };
      if (!dialog.open) {
        dialog.showModal();
      }
    });
  });

  if (confirmButton) {
    confirmButton.addEventListener('click', completeDownload);
  }

  closeButtons.forEach((button) => {
    button.addEventListener('click', closeDialog);
  });

  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) {
      closeDialog();
    }
  });

  dialog.addEventListener('cancel', () => {
    pendingDownload = null;
  });
}

function initEntryDetails(root) {
  const entries = root.querySelectorAll('.music-entry');
  if (entries.length === 0 || prefersReducedMotion()) {
    return;
  }

  entries.forEach((details) => {
    const summary = details.querySelector('.music-entry-summary');
    const body = details.querySelector('.music-entry-body');
    if (!summary || !body) {
      return;
    }

    let animation = null;
    let expanded = details.open;

    const stopAnimation = () => {
      if (!animation) {
        return;
      }
      animation.onfinish = null;
      animation.cancel();
      animation = null;
    };

    const animate = (fromHeight, fromOpacity, toHeight, toOpacity, duration) => {
      details.classList.add('is-animating');
      details.classList.toggle('is-closing', !expanded);

      const currentAnimation = body.animate(
        [
          { height: `${fromHeight}px`, opacity: fromOpacity },
          { height: `${toHeight}px`, opacity: toOpacity }
        ],
        {
          duration,
          easing: 'cubic-bezier(0.25, 0.8, 0.25, 1)',
          fill: 'both'
        }
      );
      animation = currentAnimation;

      currentAnimation.onfinish = () => {
        if (animation === currentAnimation) {
          animation = null;
        }
        currentAnimation.onfinish = null;
        currentAnimation.cancel();
        details.classList.remove('is-animating', 'is-closing');
        details.open = expanded;
      };
    };

    summary.addEventListener('click', (event) => {
      event.preventDefault();

      if (prefersReducedMotion()) {
        stopAnimation();
        expanded = !expanded;
        details.open = expanded;
        details.classList.remove('is-animating', 'is-closing');
        return;
      }

      const wasAnimating = details.classList.contains('is-animating');
      const currentHeight = wasAnimating
        ? body.getBoundingClientRect().height
        : details.open
          ? body.offsetHeight
          : 0;
      const currentOpacity = wasAnimating
        ? Number.parseFloat(window.getComputedStyle(body).opacity) || 0
        : details.open
          ? 1
          : 0;

      stopAnimation();
      expanded = !expanded;

      if (expanded) {
        details.open = true;
        details.classList.remove('is-closing');
        animate(currentHeight, currentOpacity, body.offsetHeight, 1, 260);
      } else {
        animate(currentHeight, currentOpacity, 0, 0, 210);
      }
    });
  });
}
