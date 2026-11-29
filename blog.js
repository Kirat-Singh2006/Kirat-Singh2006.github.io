/**
 * Kirat Singh Blog Data and Renderer (blog.js)
 * Fetches post metadata from blog-data/posts.json and post content from blog-data/[slug].md
 *
 * posts.json entries: { slug, title, date, snippet, category? }  (category is optional)
 * Reading time is computed from the post's markdown, never typed in by hand.
 *
 * blog.html has a single mount point, #blog-post-content, that this file routes into
 * based on the URL hash: the archive (no hash) or a single post (#slug).
 */
document.addEventListener('DOMContentLoaded', () => {

    // --- Markdown Utility Functions ---
    function parseMarkdown(markdown) {
        const parts = markdown.split('---');
        if (parts.length < 3) return { data: {}, body: markdown };
        const frontMatter = parts[1];
        const body = parts.slice(2).join('---').trim();
        const lines = frontMatter.split('\n').filter(line => line.trim() !== '');
        const data = {};
        lines.forEach(line => {
            const [key, ...valueParts] = line.split(':');
            const value = valueParts.join(':').trim().replace(/"/g, '');
            data[key.trim()] = value;
        });
        return { data, body };
    }

    function renderMarkdown(markdown) {
        let html = markdown;

        html = html
            .replace(/^### (.*$)/gim, '<h3>$1</h3>')
            .replace(/^## (.*$)/gim, '<h2>$1</h2>')
            .replace(/^# (.*$)/gim, '<h1>$1</h1>')
            .replace(/`([^`]+)`/gim, '<code>$1</code>');

        html = html.replace(/^- (.*$)/gim, '<li>$1</li>');
        const listRegex = /(<li>.*<\/li>(\n<li>.*<\/li>)*)/g;
        html = html.replace(listRegex, '<ul>$1</ul>');

        html = html
            .replace(/\*\*(.*)\*\*/gim, '<strong>$1</strong>')
            .replace(/\*(.*)\*/gim, '<em>$1</em>');

        html = html.replace(/!\[(.*?)\]\((.*?)\)/gim, '<img alt="$1" src="$2">');
        html = html.replace(/\[(.*?)\]\((.*?)\)/gim, '<a href="$2" target="_blank">$1</a>');

        const lines = html.split('\n').filter(line => line.trim() !== '');
        html = lines.map(line => {
            if (line.match(/^<(h|u|p|img|d|t)/i)) {
                return line;
            } else {
                return `<p>${line}</p>`;
            }
        }).join('');

        return html;
    }

    function formatDate(dateStr) {
        const d = new Date(dateStr);
        if (isNaN(d)) return dateStr;
        return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    }

    function esc(str) {
        return String(str == null ? '' : str).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    }

    function minutesFor(body) {
        const words = body.replace(/[#*`>\[\]()!_-]/g, ' ').split(/\s+/).filter(Boolean).length;
        return Math.max(1, Math.round(words / 200));
    }

    // Reading time for a list of posts: fetch each markdown file once, cache for the session.
    function fillReadingTimes(container, posts) {
        posts.forEach(post => {
            const el = container.querySelector('[data-read="' + post.slug + '"]');
            if (!el) return;
            let cached = null;
            try { cached = sessionStorage.getItem('rt:' + post.slug); } catch (e) {}
            if (cached) { el.textContent = cached + ' min read'; return; }
            fetch('blog-data/' + post.slug + '.md')
                .then(r => (r.ok ? r.text() : Promise.reject()))
                .then(text => {
                    const mins = minutesFor(parseMarkdown(text).body);
                    try { sessionStorage.setItem('rt:' + post.slug, String(mins)); } catch (e) {}
                    el.textContent = mins + ' min read';
                })
                .catch(() => {});
        });
    }

    function postRowHtml(post) {
        return `
            <a href="blog.html#${esc(post.slug)}" class="post-row">
                <time class="post-date" datetime="${esc(post.date)}">${formatDate(post.date)}</time>
                <span class="post-main">
                    <h3>${esc(post.title)}</h3>
                    <span class="post-snippet">${esc(post.snippet || '')}</span>
                </span>
                <span class="post-aside">
                    ${post.category ? `<span class="post-cat">${esc(post.category)}</span>` : ''}
                    <span data-read="${esc(post.slug)}"></span>
                </span>
            </a>
        `;
    }

    function fetchPosts() {
        const url = `blog-data/posts.json?v=${new Date().getTime()}`;
        return fetch(url).then(response => {
            if (!response.ok) throw new Error('Could not load blog-data/posts.json');
            return response.json();
        }).then(posts => {
            posts.sort((a, b) => new Date(b.date) - new Date(a.date));
            return posts;
        });
    }

    // --- Homepage preview (index.html): fixed, never routes on hash ---
    const HOMEPAGE_LIMIT = 3;
    const isBlogPage = !!document.getElementById('blog-post-content') || window.location.pathname.includes('blog');

    if (!isBlogPage) {
        const blogListContainer = document.getElementById('blog-list');
        if (blogListContainer) {
            fetchPosts()
                .then(posts => {
                    const shown = posts.slice(0, HOMEPAGE_LIMIT);
                    blogListContainer.innerHTML = shown.map(postRowHtml).join('');
                    fillReadingTimes(blogListContainer, shown);
                })
                .catch(error => {
                    blogListContainer.innerHTML = `<p>Couldn't load posts right now. Check the console.</p>`;
                    console.error('Error fetching blog posts index:', error);
                });
        }
        return;
    }

    // --- blog.html: router driven by the URL hash ---
    const mount = document.getElementById('blog-post-content');
    if (!mount) return;

    function renderArchive() {
        document.title = 'Writing // Wrench';
        mount.innerHTML = `
            <div class="blog-view">
              <div class="page blog-page-head">
                <h1>Writing</h1>
                <div class="issue g">
                  <p>experiments, wins, and the occasional "why did i even try this"</p>
                  <p class="mono label" id="post-count"></p>
                  <p class="mono label">Newest first</p>
                </div>
              </div>
              <div class="page blog-list-full"><div id="blog-list" class="post-list">Loading…</div></div>
            </div>
        `;
        const listEl = document.getElementById('blog-list');
        fetchPosts()
            .then(posts => {
                listEl.innerHTML = posts.map(postRowHtml).join('');
                document.getElementById('post-count').textContent = posts.length + (posts.length === 1 ? ' entry' : ' entries');
                fillReadingTimes(listEl, posts);
            })
            .catch(error => {
                listEl.innerHTML = `<p>Couldn't load posts right now. Check the console.</p>`;
                console.error('Error fetching blog posts index:', error);
            });
    }

    function renderPost(slug) {
        mount.innerHTML = `<div class="page" style="padding-top:56px">Loading…</div>`;
        Promise.all([
            fetch(`blog-data/${slug}.md`).then(response => {
                if (!response.ok) throw new Error(`Post not found at blog-data/${slug}.md`);
                return response.text();
            }),
            fetchPosts().catch(() => [])
        ])
            .then(([markdown, posts]) => {
                const { data, body } = parseMarkdown(markdown);
                const i = posts.findIndex(p => p.slug === slug);
                const meta = i >= 0 ? posts[i] : {};
                const category = data.category || meta.category || '';
                const newer = i > 0 ? posts[i - 1] : null;
                const older = i >= 0 && i < posts.length - 1 ? posts[i + 1] : null;
                document.title = (data.title || 'Post') + ' // Wrench';
                mount.innerHTML = `
                    <article class="blog-view page blog-post g">
                        <div class="post-top">
                            <a class="label" href="blog.html">Writing</a>
                            ${category ? `<span class="label">${esc(category)}</span>` : ''}
                        </div>
                        <h1 class="post-title">${esc(data.title)}</h1>
                        <dl class="post-meta">
                            <div><dt class="label">Published</dt><dd class="mono"><time datetime="${esc(data.date)}">${formatDate(data.date)}</time></dd></div>
                            <div><dt class="label">Reading time</dt><dd class="mono">${minutesFor(body)} min</dd></div>
                            ${category ? `<div><dt class="label">Category</dt><dd class="mono">${esc(category)}</dd></div>` : ''}
                        </dl>
                        <div class="post-body">${renderMarkdown(body)}</div>
                        <nav class="post-nav" aria-label="More posts">
                            ${older ? `<a href="blog.html#${esc(older.slug)}"><span class="label">Older</span>${esc(older.title)}</a>` : '<span></span>'}
                            ${newer ? `<a href="blog.html#${esc(newer.slug)}"><span class="label">Newer</span>${esc(newer.title)}</a>` : '<span></span>'}
                        </nav>
                        <a class="back-link" href="blog.html">&larr; All posts</a>
                    </article>
                `;
            })
            .catch(error => {
                mount.innerHTML = `<div class="page" style="padding-top:56px">Couldn't load that post. ${esc(error.message)}</div>`;
                console.error('Error fetching post:', error);
            });
    }

    function route() {
        const slug = decodeURIComponent(window.location.hash.substring(1));
        if (slug) {
            renderPost(slug);
        } else {
            renderArchive();
        }
        window.scrollTo(0, 0);
    }

    window.addEventListener('hashchange', route);
    route();
});
