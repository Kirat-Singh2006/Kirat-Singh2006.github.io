/**
 * Kirat Singh — script.js
 * 1. Click the donut caption to step the ASCII donut through a few frames.
 * 2. Light/dark toggle (remembers the choice; otherwise follows the system).
 * 3. Nav feedback: the link for the section you're reading is marked current.
 * No ambient animation.
 */

const DONUT_FRAMES = [
`     ,ad8888ba,
    d8"'    \`"8b
   d8'        \`8b
   88          88
   88          88
   Y8,        ,8P
    Y8a.    .a8P
     \`"Y8888Y"'`,
`      _.-""-._
    .'        '.
   /   .------.  \\
  |   /        \\  |
  |   \\        /  |
   \\   '------'  /
    '.        .'
      '-.__.-'`,
`   ▄▄▄▄▄▄▄▄▄▄
  ██        ██
 ██    ██    ██
 ██   ████   ██
 ██   ████   ██
 ██    ██    ██
  ██        ██
   ▀▀▀▀▀▀▀▀▀▀`,
`    .:oo88888oo:.
  .8888888888888.
 :8888888888888888:
 88888:      :88888
 88888:      :88888
 :8888888888888888:
  '8888888888888.
    ':oo88888oo:'`
];

document.addEventListener('DOMContentLoaded', () => {
    // 1. Donut
    const donutBtn = document.getElementById('donut-btn');
    const donutFrame = document.getElementById('donut-frame');
    if (donutBtn && donutFrame) {
        let frameIndex = 0;
        donutBtn.addEventListener('click', () => {
            frameIndex = (frameIndex + 1) % DONUT_FRAMES.length;
            donutFrame.textContent = DONUT_FRAMES[frameIndex];
        });
    }

    // 2. Theme toggle
    const root = document.documentElement;
    const toggle = document.getElementById('theme-toggle');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const isDark = () => (root.getAttribute('data-theme') || (systemDark.matches ? 'dark' : 'light')) === 'dark';
    const paint = () => {
        if (!toggle) return;
        toggle.textContent = isDark() ? 'light' : 'dark';
        toggle.setAttribute('aria-label', 'Switch to ' + (isDark() ? 'light' : 'dark') + ' theme');
    };
    if (toggle) {
        toggle.hidden = false;
        paint();
        toggle.addEventListener('click', () => {
            const next = isDark() ? 'light' : 'dark';
            root.setAttribute('data-theme', next);
            try { localStorage.setItem('theme', next); } catch (e) {}
            paint();
        });
        systemDark.addEventListener('change', paint);
    }

    // 3. Current-section marker in the nav (homepage only)
    const links = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
    const sections = links.map(a => document.querySelector(a.getAttribute('href'))).filter(Boolean);
    if ('IntersectionObserver' in window && sections.length) {
        const mark = id => links.forEach(a => {
            if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'true');
            else a.removeAttribute('aria-current');
        });
        const observer = new IntersectionObserver(entries => {
            entries.forEach(e => { if (e.isIntersecting) mark(e.target.id); });
        }, { rootMargin: '-30% 0px -60% 0px' });
        sections.forEach(sec => observer.observe(sec));
    }
});
