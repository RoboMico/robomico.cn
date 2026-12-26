/**
 * Sets up the theme mode dropdowns, allowing users to switch between light,
 * dark, and system themes.
 *
 * Dependencies:
 *  - Theme (${JS_ROOT}/theme.js)
 */

import 'bootstrap/js/src/dropdown.js';

const ACTIVE_CLASS = 'active';
const dropdowns = document.querySelectorAll(
  '#mode-toggle + .dropdown-menu, #topbar-mode-toggle + .dropdown-menu'
);

function currentMode() {
  return Theme.isSystemTheme ? Theme.Mode.SYSTEM : Theme.resolvedTheme;
}

function markActive(mode) {
  dropdowns.forEach((dropdown) => {
    dropdown.querySelectorAll('.dropdown-item').forEach((option) => {
      option.classList.toggle(ACTIVE_CLASS, option.dataset.themeMode === mode);
    });
  });
}

export function modeWatcher() {
  if (!Theme.isToggleable) {
    return;
  }

  markActive(currentMode());

  dropdowns.forEach((dropdown) => {
    dropdown.addEventListener('click', (event) => {
      const current = event.target.closest('.dropdown-item');

      if (!current) {
        return;
      }

      const mode = current.dataset.themeMode;

      if (mode === currentMode()) {
        return;
      }

      Theme.update(mode);
      markActive(mode);
    });
  });
}
