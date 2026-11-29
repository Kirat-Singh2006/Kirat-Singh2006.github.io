/**
 * Kirat Singh — script.js
 * 1. Masthead: sizes "WRENCH" to the full column width (and again after fonts load / resize).
 * 2. Click the donut caption to step the ASCII donut through a few frames.
 * 3. Light/dark toggle (remembers the choice; otherwise follows the system).
 * 4. Mobile menu, and a vermilion marker on the nav link for the section you're reading.
 * No ambient animation, no scroll-triggered effects.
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
    const root = document.documentElement;

    // 1. Masthead fit
    const word = document.querySelector('.mast-word');
    const fit = document.querySelector('.mast-fit');
    if (word && fit) {
        const size = () => {
            const box = word.parentElement.clientWidth;
            word.style.fontSize = '100px';
            const w = fit.getBoundingClientRect().width;
            if (w > 0) word.style.fontSize = Math.floor((box / w) * 100 * 1.012) + 'px';
        };
        size();
        if (document.fonts && document.fonts.ready) document.fonts.ready.then(size);
        if ('ResizeObserver' in window) new ResizeObserver(size).observe(word.parentElement);
        else window.addEventListener('resize', size);
    }

    // 2. Donut
    const donutBtn = document.getElementById('donut-btn');
    const donutFrame = document.getElementById('donut-frame');
    if (donutBtn && donutFrame) {
        let frameIndex = 0;
        donutBtn.addEventListener('click', () => {
            frameIndex = (frameIndex + 1) % DONUT_FRAMES.length;
            donutFrame.textContent = DONUT_FRAMES[frameIndex];
        });
    }

    // 3. Theme toggle
    const toggle = document.getElementById('theme-toggle');
    const systemDark = window.matchMedia('(prefers-color-scheme: dark)');
    const isDark = () => (root.getAttribute('data-theme') || (systemDark.matches ? 'dark' : 'light')) === 'dark';
    const paint = () => {
        if (!toggle) return;
        toggle.textContent = isDark() ? 'Light' : 'Dark';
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

    // 4a. Mobile menu
    const menuBtn = document.getElementById('menu-toggle');
    const nav = document.getElementById('site-nav');
    if (menuBtn && nav) {
        const setOpen = open => {
            root.classList.toggle('menu-open', open);
            menuBtn.setAttribute('aria-expanded', String(open));
            menuBtn.textContent = open ? 'Close' : 'Menu';
        };
        menuBtn.addEventListener('click', () => setOpen(!root.classList.contains('menu-open')));
        nav.addEventListener('click', e => { if (e.target.closest('a')) setOpen(false); });
        document.addEventListener('keydown', e => { if (e.key === 'Escape') setOpen(false); });
    }

    // 4b. Current-section marker (homepage only)
    const links = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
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
        const cover = document.getElementById('top');
        if (cover) new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) mark(''); }), { rootMargin: '-30% 0px -60% 0px' }).observe(cover);
    }
});
