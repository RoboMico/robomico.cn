function revealSpoiler(spoiler) {
  if (spoiler.classList.contains('is-revealed')) {
    return;
  }

  spoiler.classList.add('is-revealed');
  spoiler.setAttribute('aria-expanded', 'true');
  spoiler.removeAttribute('role');
  spoiler.removeAttribute('tabindex');
  spoiler.removeAttribute('aria-label');
}

export function initSpoiler() {
  document.querySelectorAll('.spoiler').forEach((spoiler) => {
    spoiler.addEventListener(
      'click',
      () => {
        revealSpoiler(spoiler);
      },
      { once: true }
    );

    spoiler.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        revealSpoiler(spoiler);
      }
    });
  });
}
