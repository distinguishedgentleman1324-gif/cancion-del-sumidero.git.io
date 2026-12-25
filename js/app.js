document.addEventListener('DOMContentLoaded', () => {
    const nav = document.getElementById('main-nav');
    const heroImg = document.getElementById('hero-parallax-img');
    const expandTrack = document.getElementById('expand-track');
    const expandFrame = document.getElementById('expand-frame');
    const expandImg = document.getElementById('expand-img');
    const expandCaption = document.getElementById('expand-caption');

    const horizontalTrack = document.getElementById('horizontal-track');
    const horizontalStrip = document.getElementById('horizontal-strip');
    const galleryCounter = document.getElementById('gallery-counter');
    const galleryProgress = document.getElementById('gallery-progress');

    // Language state: starts in English ("en") by default
    const translations = typeof SITE_TRANSLATIONS !== 'undefined' ? SITE_TRANSLATIONS : { en: {}, es: {} };
    const STORAGE_KEY = 'sumidero_lang';
    let currentLang = localStorage.getItem(STORAGE_KEY) || 'en';
    if (!translations[currentLang]) currentLang = 'en';

    const langToggleBtn = document.getElementById('lang-toggle-btn');

    // 1. Scroll-Triggered Editorial Reveals
    const revealElements = document.querySelectorAll('.reveal-on-scroll');
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
            if (entry.isIntersecting) {
                entry.target.classList.add('is-visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.16 });

    revealElements.forEach((el) => revealObserver.observe(el));

    // 2. Smooth Scroll Loop (Hero Parallax + Rolls-Royce Scroll-Expand + 9-Item Horizontal Gallery)
    let currentScroll = window.scrollY;
    let smoothScroll = window.scrollY;

    const clamp = (val, min, max) => Math.min(Math.max(val, min), max);
    const lerp = (start, end, factor) => start + (end - start) * factor;

    function updateScrollEffects() {
        currentScroll = window.scrollY;
        smoothScroll = lerp(smoothScroll, currentScroll, 0.12);

        if (smoothScroll > 60) {
            nav.classList.add('nav-scrolled');
        } else {
            nav.classList.remove('nav-scrolled');
        }

        const vh = window.innerHeight;
        if (heroImg && smoothScroll < vh * 1.4) {
            const parallaxY = smoothScroll * 0.28;
            const heroScale = 1.08 + (smoothScroll / vh) * 0.08;
            heroImg.style.transform = `translate3d(0, ${parallaxY}px, 0) scale(${heroScale.toFixed(4)})`;
        }

        if (expandTrack && expandFrame && expandImg) {
            const rect = expandTrack.getBoundingClientRect();
            const scrollable = expandTrack.offsetHeight - vh;
            const progress = clamp(-rect.top / scrollable, 0, 1);

            const widthVw = lerp(78, 100, progress);
            const heightVh = lerp(62, 100, progress);
            const innerScale = lerp(1.14, 1.0, progress);

            expandFrame.style.width = `${widthVw.toFixed(2)}vw`;
            expandFrame.style.height = `${heightVh.toFixed(2)}vh`;
            expandImg.style.transform = `scale(${innerScale.toFixed(4)})`;

            if (expandCaption) {
                expandCaption.style.opacity = progress > 0.72 ? '1' : '0';
            }
        }

        if (horizontalTrack && horizontalStrip) {
            const hRect = horizontalTrack.getBoundingClientRect();
            const hScrollable = horizontalTrack.offsetHeight - vh;
            const hProgress = clamp(-hRect.top / hScrollable, 0, 1);

            const maxTranslate = Math.max(0, horizontalStrip.scrollWidth - window.innerWidth + 64);
            const translateX = -hProgress * maxTranslate;
            horizontalStrip.style.transform = `translate3d(${translateX.toFixed(2)}px, 0, 0)`;

            const activeIndex = Math.min(9, Math.max(1, Math.round(hProgress * 8) + 1));
            if (galleryCounter) {
                galleryCounter.textContent = `${String(activeIndex).padStart(2, '0')} / 09`;
            }
            if (galleryProgress) {
                const pct = 11.11 + hProgress * 88.89;
                galleryProgress.style.width = `${pct.toFixed(1)}%`;
            }
        }

        requestAnimationFrame(updateScrollEffects);
    }

    requestAnimationFrame(updateScrollEffects);

    // 3. Monthly Articles Renderer + Month & Category Filtering + Reader Modal
    const articles = Array.isArray(window.MONTHLY_ARTICLES)
        ? window.MONTHLY_ARTICLES
        : (typeof MONTHLY_ARTICLES !== 'undefined' ? MONTHLY_ARTICLES : []);

    const articlesGrid = document.getElementById('monthly-articles-grid');
    const monthSelect = document.getElementById('month-filter-select');
    const categoryButtons = document.querySelectorAll('.filter-cat-btn');
    const navCategoryLinks = document.querySelectorAll('.nav-category-filter');

    const articleModal = document.getElementById('article-modal');
    const closeArticleBtn = document.getElementById('close-article-btn');
    const readerMonth = document.getElementById('reader-month');
    const readerCategory = document.getElementById('reader-category');
    const readerTitle = document.getElementById('reader-title');
    const readerImage = document.getElementById('reader-image');
    const readerBody = document.getElementById('reader-body');

    let selectedCategory = 'All';
    let selectedMonth = 'All';
    let activeModalArticleId = null;

    function getLocalizedMonth(post, lang) {
        return lang === 'es' && post.monthEs ? post.monthEs : post.month;
    }

    function getLocalizedTitle(post, lang) {
        return lang === 'es' && post.titleEs ? post.titleEs : post.title;
    }

    function getLocalizedExcerpt(post, lang) {
        return lang === 'es' && post.excerptEs ? post.excerptEs : post.excerpt;
    }

    function getLocalizedBody(post, lang) {
        return lang === 'es' && Array.isArray(post.bodyEs) && post.bodyEs.length ? post.bodyEs : post.body;
    }

    function getLocalizedCategory(categoryName, lang) {
        if (lang === 'es') {
            if (categoryName === 'Category 1') return translations.es.navCat1 || 'Categoría 1';
            if (categoryName === 'Category 2') return translations.es.navCat2 || 'Categoría 2';
        }
        return categoryName;
    }

    function populateMonthOptions() {
        if (!monthSelect) return;
        const prevValue = selectedMonth;
        const dict = translations[currentLang] || translations.en;
        monthSelect.innerHTML = `<option value="All">${dict.allMonthsOption || 'All Months'}</option>`;

        const seen = new Set();
        articles.forEach((item) => {
            if (seen.has(item.month)) return;
            seen.add(item.month);
            const option = document.createElement('option');
            option.value = item.month;
            option.textContent = getLocalizedMonth(item, currentLang);
            monthSelect.appendChild(option);
        });

        selectedMonth = [...monthSelect.options].some((o) => o.value === prevValue) ? prevValue : 'All';
        monthSelect.value = selectedMonth;
    }

    function syncModalLanguage() {
        if (!activeModalArticleId || !articleModal || articleModal.classList.contains('hidden')) return;
        const post = articles.find((item) => item.id === activeModalArticleId);
        if (!post) return;
        readerMonth.textContent = getLocalizedMonth(post, currentLang);
        readerCategory.textContent = getLocalizedCategory(post.category, currentLang);
        readerTitle.textContent = getLocalizedTitle(post, currentLang);
        readerBody.innerHTML = getLocalizedBody(post, currentLang).map((p) => `<p>${p}</p>`).join('');
    }

    function openArticleById(id) {
        const post = articles.find((item) => item.id === id);
        if (!post || !articleModal) return;

        activeModalArticleId = post.id;
        readerMonth.textContent = getLocalizedMonth(post, currentLang);
        readerCategory.textContent = getLocalizedCategory(post.category, currentLang);
        readerTitle.textContent = getLocalizedTitle(post, currentLang);
        readerImage.src = post.image;
        readerImage.alt = getLocalizedTitle(post, currentLang);
        readerBody.innerHTML = getLocalizedBody(post, currentLang).map((p) => `<p>${p}</p>`).join('');

        articleModal.classList.remove('hidden');
        articleModal.classList.add('flex');
    }

    function closeArticleModal() {
        if (!articleModal) return;
        activeModalArticleId = null;
        articleModal.classList.add('hidden');
        articleModal.classList.remove('flex');
    }

    if (closeArticleBtn) closeArticleBtn.addEventListener('click', closeArticleModal);
    if (articleModal) {
        articleModal.addEventListener('click', (e) => {
            if (e.target === articleModal) closeArticleModal();
        });
    }

    function renderArticles() {
        if (!articlesGrid) return;
        const dict = translations[currentLang] || translations.en;

        const filtered = articles.filter((item) => {
            const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
            const matchMonth = selectedMonth === 'All' || item.month === selectedMonth;
            return matchCat && matchMonth;
        });

        if (filtered.length === 0) {
            articlesGrid.innerHTML = `
                <div class="col-span-full bg-white border border-slate-200 p-10 text-center">
                    <p class="font-display text-[32px] text-[#0f172a] mb-2">${dict.emptyFilterTitle || 'No articles match this filter yet'}</p>
                    <p class="text-[15px] text-[hsl(215,25%,32%)]">${dict.emptyFilterDesc || 'Add a new entry in js/articles.js.'}</p>
                </div>
            `;
            return;
        }

        articlesGrid.innerHTML = filtered.map((post) => {
            const title = getLocalizedTitle(post, currentLang);
            const month = getLocalizedMonth(post, currentLang);
            const excerpt = getLocalizedExcerpt(post, currentLang);
            const category = getLocalizedCategory(post.category, currentLang);
            return `
                <article class="bg-white border border-slate-200/80 overflow-hidden flex flex-col justify-between group" data-cursor="Read">
                    <div>
                        <div class="aspect-[16/10] overflow-hidden bg-[hsl(201,100%,13%)]">
                            <img src="${post.image}" alt="${title}" class="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-105">
                        </div>
                        <div class="p-7">
                            <div class="flex items-center justify-between text-[12px] font-medium uppercase tracking-widest text-[hsl(215,25%,32%)] mb-3">
                                <span>${month}</span>
                                <span>${category}</span>
                            </div>
                            <h3 class="font-display text-[32px] leading-[1.02] text-[#0f172a] mb-3">${title}</h3>
                            <p class="text-[15px] leading-[1.625] text-[hsl(215,25%,32%)]">${excerpt}</p>
                        </div>
                    </div>
                    <div class="px-7 pb-7 pt-2">
                        <button type="button" data-article-id="${post.id}" class="read-article-btn text-[13px] font-medium uppercase tracking-widest text-[#0f172a] border-b border-[#0f172a] pb-1 hover:opacity-65 transition-opacity">
                            ${dict.readIssueBtn || 'Read Monthly Issue'}
                        </button>
                    </div>
                </article>
            `;
        }).join('');

        articlesGrid.querySelectorAll('.read-article-btn').forEach((btn) => {
            btn.addEventListener('click', () => openArticleById(btn.dataset.articleId));
        });

        bindCursorTargets();
    }

    function applyLanguage(lang) {
        currentLang = translations[lang] ? lang : 'en';
        localStorage.setItem(STORAGE_KEY, currentLang);
        document.documentElement.lang = currentLang;

        const dict = translations[currentLang];
        document.querySelectorAll('[data-i18n]').forEach((el) => {
            const key = el.getAttribute('data-i18n');
            if (dict[key] !== undefined) {
                el.textContent = dict[key];
            }
        });

        if (langToggleBtn) {
            langToggleBtn.textContent = dict.toggleBtnLabel || (currentLang === 'en' ? 'ES' : 'EN');
            langToggleBtn.setAttribute('data-cursor', dict.toggleCursor || (currentLang === 'en' ? 'ES' : 'EN'));
        }

        populateMonthOptions();
        renderArticles();
        syncModalLanguage();
    }

    if (langToggleBtn) {
        langToggleBtn.addEventListener('click', () => {
            const nextLang = currentLang === 'en' ? 'es' : 'en';
            applyLanguage(nextLang);
        });
    }

    function setCategoryFilter(cat) {
        selectedCategory = cat;
        categoryButtons.forEach((btn) => {
            btn.classList.toggle('is-active', btn.dataset.filterCategory === cat);
        });
        renderArticles();
    }

    categoryButtons.forEach((btn) => {
        btn.addEventListener('click', () => setCategoryFilter(btn.dataset.filterCategory));
    });

    navCategoryLinks.forEach((link) => {
        link.addEventListener('click', () => {
            const cat = link.dataset.category;
            if (cat) setCategoryFilter(cat);
        });
    });

    if (monthSelect) {
        monthSelect.addEventListener('change', (e) => {
            selectedMonth = e.target.value;
            renderArticles();
        });
    }

    applyLanguage(currentLang);

    // 4. Custom Magnetic Cursor Follower
    const cursor = document.getElementById('custom-cursor');
    const cursorLabel = document.getElementById('cursor-label');

    function bindCursorTargets() {
        if (!cursor) return;
        document.querySelectorAll('[data-cursor]').forEach((target) => {
            if (target.dataset.cursorBound === 'true') return;
            target.dataset.cursorBound = 'true';
            target.addEventListener('mouseenter', () => {
                cursor.classList.add('is-expanded');
                if (cursorLabel) {
                    cursorLabel.textContent = target.getAttribute('data-cursor') || '';
                }
            });
            target.addEventListener('mouseleave', () => {
                cursor.classList.remove('is-expanded');
                if (cursorLabel) {
                    cursorLabel.textContent = '';
                }
            });
        });
    }

    if (cursor && window.matchMedia('(pointer: fine)').matches) {
        let mouseX = -100;
        let mouseY = -100;
        let cursorX = -100;
        let cursorY = -100;

        window.addEventListener('mousemove', (e) => {
            mouseX = e.clientX;
            mouseY = e.clientY;
        });

        bindCursorTargets();

        function renderCursor() {
            cursorX = lerp(cursorX, mouseX, 0.18);
            cursorY = lerp(cursorY, mouseY, 0.18);
            const offset = cursor.classList.contains('is-expanded') ? 38 : 8;
            cursor.style.transform = `translate3d(${(cursorX - offset).toFixed(1)}px, ${(cursorY - offset).toFixed(1)}px, 0)`;
            requestAnimationFrame(renderCursor);
        }

        requestAnimationFrame(renderCursor);
    }
});
