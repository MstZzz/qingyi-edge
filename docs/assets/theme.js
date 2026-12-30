// Run before styles are applied, including when entering via a privacy link.
(() => {
  'use strict';
  const key = 'qingyi-edge:theme';
  const root = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const tint = document.querySelector('meta[name="theme-color"]');
  let button, choice;

  function readChoice() {
    try {
      const saved = localStorage.getItem(key);
      choice = saved === 'dark' || saved === 'light' ? saved : null;
    } catch {
      // In restricted contexts keep the current tab's choice in memory.
    }
  }

  function apply() {
    const dark = choice ? choice === 'dark' : system.matches;
    root.dataset.theme = dark ? 'dark' : 'light';
    tint.content = dark ? '#071637' : '#f7fbff';
    if (button) {
      button.setAttribute('aria-checked', String(dark));
      button.title = dark ? '切换到浅色模式' : '切换到深色模式';
    }
  }

  function sync() {
    readChoice();
    apply();
  }
  sync();
  system.addEventListener('change', apply);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) sync();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) sync();
  });

  document.addEventListener('DOMContentLoaded', () => {
    button = document.querySelector('.theme');
    apply();
    button.hidden = false;
    button.addEventListener('click', () => {
      const dark = choice ? choice === 'dark' : system.matches;
      choice = dark ? 'light' : 'dark';
      try {
        localStorage.setItem(key, choice);
      } catch {
        // An explicit choice can still be applied without storage.
      }
      if (reduced.matches || !document.startViewTransition) {
        apply();
        return;
      }
      const rect = button.getBoundingClientRect();
      const x = rect.left + rect.width / 2;
      const y = rect.top + rect.height / 2;
      const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.style.setProperty('--origin', x + 'px ' + y + 'px');
      root.style.setProperty('--radius', Math.ceil(radius) + 'px');
      // A second click can supersede the previous reveal before it starts.
      const transition = document.startViewTransition(apply);
      transition.ready.catch(error => {
        if (error.name !== 'AbortError') transition.skipTransition();
      });
    });
  });
})();
