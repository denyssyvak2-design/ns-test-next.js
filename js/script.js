// Shared UI interactions, translations and smooth page animations.
(function () {
    var LANGUAGE_STORAGE_KEY = "nansen-language";
    var translations = window.NANSEN_TRANSLATIONS || {};
    var prefersReducedMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    var pageKey = document.body.getAttribute("data-page") || "index";

    function toArray(nodeList) {
        return Array.prototype.slice.call(nodeList || []);
    }

    function forEachNode(selector, callback, root) {
        toArray((root || document).querySelectorAll(selector)).forEach(callback);
    }

    function uniqueElements(elements) {
        var seen = [];

        return elements.filter(function (element) {
            if (!element || seen.indexOf(element) !== -1) return false;
            seen.push(element);
            return true;
        });
    }

    function isVisibleElement(element) {
        return !!(element && element.getClientRects && element.getClientRects().length);
    }

    function setText(selector, value, root) {
        var node = (root || document).querySelector(selector);
        if (!node || typeof value !== "string") return;
        node.textContent = value;
    }

    function setHTML(selector, value, root) {
        var node = (root || document).querySelector(selector);
        if (!node || typeof value !== "string") return;
        node.innerHTML = value;
    }

    function setAttribute(selector, attribute, value, root) {
        var node = (root || document).querySelector(selector);
        if (!node || typeof value !== "string") return;
        node.setAttribute(attribute, value);
    }

    function getUrlLanguage() {
        try {
            return new URLSearchParams(window.location.search).get("lang");
        } catch (error) {
            return null;
        }
    }

    function getStoredLanguage() {
        try {
            return window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
        } catch (error) {
            return null;
        }
    }

    function storeLanguage(language) {
        try {
            window.localStorage.setItem(LANGUAGE_STORAGE_KEY, language);
        } catch (error) {
            // Ignore storage issues and keep the current page language.
        }
    }

    function normalizeLanguage(language) {
        return translations[language] ? language : "pl";
    }

    function buildLocalizedHref(href, language) {
        if (!href) return href;
        if (href.charAt(0) === "#") return href;
        if (/^(https?:|mailto:|tel:)/i.test(href)) return href;
        if (href.toLowerCase().indexOf(".html") === -1) return href;

        var hashParts = href.split("#");
        var hrefWithoutHash = hashParts[0];
        var hash = hashParts[1] ? "#" + hashParts[1] : "";
        var searchParts = hrefWithoutHash.split("?");
        var basePath = searchParts[0];
        var params = new URLSearchParams(searchParts[1] || "");

        params.set("lang", language);
        return basePath + "?" + params.toString() + hash;
    }

    function updateLocalizedLinks(language) {
        forEachNode("a[href]", function (link) {
            var originalHref = link.getAttribute("data-base-href") || link.getAttribute("href");
            if (!originalHref) return;

            if (!link.hasAttribute("data-base-href")) {
                link.setAttribute("data-base-href", originalHref);
            }

            link.setAttribute("href", buildLocalizedHref(originalHref, language));
        });
    }

    function syncCurrentUrl(language) {
        if (!window.history || !window.history.replaceState) return;

        try {
            var url = new URL(window.location.href);
            url.searchParams.set("lang", language);
            window.history.replaceState({}, "", url.toString());
        } catch (error) {
            // Ignore URL rewrite issues in restricted environments.
        }
    }

    function setCommonTranslations(languageData) {
        setAttribute(".language-switcher", "aria-label", languageData.switcherLabel);
        setAttribute("#nav-toggle", "aria-label", languageData.navToggleLabel);
        setAttribute("#nav-logo img", "alt", languageData.logoAlt);
        setHTML("#nav-logo h3", languageData.logoHtml);

        setText("#nav-links > ul > li:nth-child(1) > a", languageData.nav.home);
        setText("#nav-links > ul > li:nth-child(2) > button", languageData.nav.documents);
        setText("#nav-links > ul > li:nth-child(2) .nav-dropdown-menu li:nth-child(1) > a", languageData.nav.safety);
        setText("#nav-links > ul > li:nth-child(2) .nav-dropdown-menu li:nth-child(2) > a", languageData.nav.parents);
        setText("#nav-links > ul > li:nth-child(3) > button", languageData.nav.applicants);
        setText("#nav-links > ul > li:nth-child(3) .nav-dropdown-menu li:nth-child(1) > a", languageData.nav.recruitment);
        setText("#nav-links > ul > li:nth-child(3) .nav-dropdown-menu li:nth-child(2) > a", languageData.nav.uniform);
        setText("#nav-links > ul > li:nth-child(4) > a", languageData.nav.support);
        setText("#nav-links > ul > li:nth-child(5) > a", languageData.nav.contact);

        setText(".footer-brand h3", languageData.footer.brandTitle);
        setHTML(".footer-brand p", languageData.footer.brandText);
        setText(".footer-bottom p", languageData.footer.copyright);
        setText(".footer-bottom div a:nth-of-type(1)", languageData.footer.bottomLinks[0]);
        setText(".footer-bottom div a:nth-of-type(2)", languageData.footer.bottomLinks[1]);
        setText(".footer-bottom div a:nth-of-type(3)", languageData.footer.bottomLinks[2]);

        var footerGroups = document.querySelectorAll(".footer-top .footer-links");
        if (footerGroups[0]) {
            setText("h4", languageData.footer.schoolsTitle, footerGroups[0]);
            setText("a:nth-of-type(1)", languageData.footer.schoolLinks[0], footerGroups[0]);
            setText("a:nth-of-type(2)", languageData.footer.schoolLinks[1], footerGroups[0]);
            setText("a:nth-of-type(3)", languageData.footer.schoolLinks[2], footerGroups[0]);
        }
        if (footerGroups[1]) {
            setText("h4", languageData.footer.candidatesTitle, footerGroups[1]);
            setText("a:nth-of-type(1)", languageData.footer.candidateLinks[0], footerGroups[1]);
            setText("a:nth-of-type(2)", languageData.footer.candidateLinks[1], footerGroups[1]);
            setText("a:nth-of-type(3)", languageData.footer.candidateLinks[2], footerGroups[1]);
            setText("a:nth-of-type(4)", languageData.footer.candidateLinks[3], footerGroups[1]);
        }
        if (footerGroups[2]) {
            setText("h4", languageData.footer.navTitle, footerGroups[2]);
            setText("a:nth-of-type(1)", languageData.footer.navLinks[0], footerGroups[2]);
            setText("a:nth-of-type(2)", languageData.footer.navLinks[1], footerGroups[2]);
            setText("a:nth-of-type(3)", languageData.footer.navLinks[2], footerGroups[2]);
            setText("a:nth-of-type(4)", languageData.footer.navLinks[3], footerGroups[2]);
        }

        forEachNode(".footer-social a", function (link, index) {
            if (languageData.footer.socialLabels[index]) {
                link.setAttribute("aria-label", languageData.footer.socialLabels[index]);
            }
        });
    }

    function setHomePageTranslations(pageData) {
        var cooperationItems = document.querySelectorAll(".cooperation-item");
        var cards = document.querySelectorAll(".info-card");
        var socialCards = document.querySelectorAll(".social-card");
        var contactItems = document.querySelectorAll(".contact-item");

        document.title = pageData.title;
        setText("#hero-info #text-main", pageData.heroKicker);
        setHTML("#hero-info h1", pageData.heroTitle);
        setText("#hero-info > p:last-of-type", pageData.heroLead);
        setHTML("#about-info", pageData.aboutHtml);
        setText("#cards-info .card-text h1", pageData.cardsIntroTitle);
        setHTML("#cards-info .card-text p", pageData.cardsIntroLead);

        cards.forEach(function (card, index) {
            var data = pageData.cards[index];
            if (!data) return;

            setAttribute("img", "alt", data.alt, card);
            setHTML(".card-info h3", data.title, card);
            setText(".card-info p", data.body, card);
            setHTML(".card-btn", data.button + ' <img src="images/card/Container.png" alt="">', card);
        });

        setText(".social-header h2", pageData.socialTitle);
        setText(".social-header p", pageData.socialLead);

        socialCards.forEach(function (card, index) {
            var data = pageData.socialSteps[index];
            if (!data) return;
            setText("h3", data.title, card);
            setText("p", data.body, card);
        });

        setText(".action-kicker", pageData.action.kicker);
        setText(".action-header h2", pageData.action.title);
        setText(".action-pill", pageData.action.featurePill);
        setText(".action-card-feature h3", pageData.action.featureTitle);
        setText(".action-card-feature p", pageData.action.featureBody);
        setText(".action-card-blue h3", pageData.action.studentsTitle);
        setText(".action-card-blue p", pageData.action.studentsBody);
        setText(".action-card-green h3", pageData.action.clubTitle);
        setText(".action-card-green p", pageData.action.clubBody);
        setText(".action-card-gallery h3", pageData.action.galleryTitle);
        setText(".action-card-gallery p", pageData.action.galleryBody);

        setText(".cooperation-container h2", pageData.cooperationTitle);
        cooperationItems.forEach(function (item, index) {
            var image = item.querySelector("img");
            if (!pageData.cooperationItems[index]) return;
            item.innerHTML = (image ? image.outerHTML + " " : "") + pageData.cooperationItems[index];
        });

        setText(".contact-info > h2", pageData.contact.title);
        setText(".contact-info > p", pageData.contact.lead);
        contactItems.forEach(function (item, index) {
            var data = pageData.contact.items[index];
            if (!data) return;
            setText("h3", data.title, item);
            setText("p", data.body, item);
        });
        setHTML(".contact-form", pageData.contact.formHtml);
    }

    function setRecruitmentTranslations(pageData) {
        var cards = document.querySelectorAll(".recruitment-card");

        document.title = pageData.title;
        setText(".recruitment-kicker", pageData.heroKicker);
        setText(".recruitment-hero-content h1", pageData.heroTitle);
        setText(".recruitment-lead", pageData.heroLead);
        setText(".recruitment-hero-link", pageData.heroButton);
        setText(".recruitment-header .section-kicker", pageData.sectionKicker);
        setText(".recruitment-header h2", pageData.sectionTitle);
        setText(".section-description", pageData.sectionLead);

        cards.forEach(function (card, index) {
            var data = pageData.cards[index];
            if (!data) return;
            setText(".recruitment-badge", data.badge, card);
            setText("h3", data.title, card);
            setText("p", data.body, card);
            setText(".recruitment-button", data.button, card);
        });
    }

    function setUniformTranslations(pageData) {
        var cards = document.querySelectorAll(".uniform-card");
        var stats = document.querySelectorAll(".uniform-stat");
        var detailCards = document.querySelectorAll(".uniform-detail-card");

        document.title = pageData.title;
        setText(".uniform-kicker", pageData.heroKicker);
        setText(".uniform-hero-content h1", pageData.heroTitle);
        setText(".uniform-lead", pageData.heroLead);
        setText(".uniform-hero-link", pageData.heroButton);
        setText(".uniform-header .uniform-section-kicker", pageData.headerKicker);
        setText(".uniform-header h2", pageData.headerTitle);
        setText(".uniform-section-description", pageData.headerLead);

        cards.forEach(function (card, index) {
            var data = pageData.highlightCards[index];
            if (!data) return;
            setText(".uniform-badge", data.badge, card);
            setText("h3", data.title, card);
            setText("p", data.body, card);
        });

        setText(".uniform-panel-intro .uniform-section-kicker", pageData.introKicker);
        setText(".uniform-panel-intro h2", pageData.introTitle);
        setText(".uniform-panel-intro p:nth-of-type(1)", pageData.introParagraphs[0]);
        setText(".uniform-panel-intro p:nth-of-type(2)", pageData.introParagraphs[1]);

        stats.forEach(function (stat, index) {
            var data = pageData.stats[index];
            if (!data) return;
            setText("strong", data.strong, stat);
            setText("span", data.body, stat);
        });

        detailCards.forEach(function (card, index) {
            var data = pageData.detailCards[index];
            if (!data) return;

            if (data.list) {
                card.innerHTML =
                    '<p class="uniform-section-kicker">' + data.kicker + '</p>' +
                    '<ul class="uniform-benefits">' +
                    data.list.map(function (item) { return "<li>" + item + "</li>"; }).join("") +
                    "</ul>" +
                    "<p>" + data.paragraph + "</p>";
                return;
            }

            card.innerHTML = '<p class="uniform-section-kicker">' + data.kicker + "</p>" + data.html;
        });
    }

    function setSupportTranslations(pageData) {
        var phoneCards = document.querySelectorAll(".support-phone-card");

        document.title = pageData.title;
        setText(".support-kicker", pageData.heroKicker);
        setText(".support-hero-content h1", pageData.heroTitle);
        setText(".support-lead", pageData.heroLead);
        setText("#support-hours .support-section-kicker", pageData.hoursKicker);
        setText("#support-hours h2", pageData.hoursTitle);
        setText("#support-hours .support-section-description", pageData.hoursLead);
        setHTML(".support-table", pageData.tableHtml);
        setText("#support-phones .support-section-kicker", pageData.phonesKicker);
        setText("#support-phones h2", pageData.phonesTitle);

        phoneCards.forEach(function (card, index) {
            var data = pageData.phoneCards[index];
            if (!data) return;
            setText("h3", data.title, card);
            setText("p", data.body, card);
        });
    }

    function setSafetyTranslations(pageData) {
        document.title = pageData.title;
        setText(".procedure-kicker", pageData.heroKicker);
        setText(".procedure-hero-content h1", pageData.heroTitle);
        setText(".procedure-lead", pageData.heroLead);
        setText(".procedure-badge", pageData.badge);
        setText(".procedure-card h2", pageData.cardTitle);
        setText(".procedure-intro", pageData.intro);
        setText(".procedure-note", pageData.note);
        setText(".procedure-button", pageData.button);
    }

    function setParentProcedureTranslations(pageData) {
        document.title = pageData.title;
        setText(".procedure-kicker", pageData.heroKicker);
        setText(".procedure-hero-content h1", pageData.heroTitle);
        setText(".procedure-lead", pageData.heroLead);
        setHTML(".procedure-card", pageData.cardHtml);
    }

    function applyPageTranslations(languageData) {
        var pageData = languageData.pages[pageKey];
        if (!pageData) return;

        if (pageKey === "index") {
            setHomePageTranslations(pageData);
            return;
        }

        if (pageKey === "rekrutacja") {
            setRecruitmentTranslations(pageData);
            return;
        }

        if (pageKey === "klasa-mundurowa") {
            setUniformTranslations(pageData);
            return;
        }

        if (pageKey === "pomoc") {
            setSupportTranslations(pageData);
            return;
        }

        if (pageKey === "procedury-bezpieczenstwa") {
            setSafetyTranslations(pageData);
            return;
        }

        if (pageKey === "procedura-kontaktow") {
            setParentProcedureTranslations(pageData);
            return;
        }

        document.title = pageData.title;
    }

    function updateLanguageButtons(language) {
        forEachNode(".language-switcher__button", function (button) {
            button.classList.toggle("is-active", button.getAttribute("data-lang") === language);
        });
    }

    function applyLanguage(language) {
        var resolvedLanguage = normalizeLanguage(language);
        var languageData = translations[resolvedLanguage];

        if (!languageData) return;

        document.documentElement.lang = languageData.languageCode;
        setCommonTranslations(languageData);
        applyPageTranslations(languageData);
        updateLanguageButtons(resolvedLanguage);
        updateLocalizedLinks(resolvedLanguage);
        syncCurrentUrl(resolvedLanguage);
        storeLanguage(resolvedLanguage);
        initInteractions();
    }

    function initLanguageSwitcher() {
        forEachNode(".language-switcher__button", function (button) {
            if (button.dataset.langBound === "true") return;

            button.dataset.langBound = "true";
            button.addEventListener("click", function () {
                applyLanguage(button.getAttribute("data-lang"));
            });
        });
    }

    // Navbar animation, sticky scroll state and mobile menu.
    function initNav() {
        var nav = document.querySelector("nav");
        var toggle = document.getElementById("nav-toggle");
        var links = document.getElementById("nav-links");
        var backdrop = document.getElementById("nav-backdrop");

        requestAnimationFrame(function () {
            document.body.classList.add("page-loaded");
        });

        if (!nav || !toggle || !links || !backdrop) return;

        function syncScrolledState() {
            nav.classList.toggle("is-scrolled", window.scrollY > 18);
        }

        function closeMenu() {
            document.body.classList.remove("nav-open");
            toggle.setAttribute("aria-expanded", "false");
            forEachNode(".nav-dropdown", function (item) {
                item.classList.remove("is-open");
            });
            forEachNode(".nav-dropdown-toggle", function (button) {
                button.setAttribute("aria-expanded", "false");
            });
        }

        function openMenu() {
            document.body.classList.add("nav-open");
            toggle.setAttribute("aria-expanded", "true");
        }

        toggle.addEventListener("click", function () {
            if (document.body.classList.contains("nav-open")) {
                closeMenu();
                return;
            }

            openMenu();
        });

        forEachNode(".nav-dropdown-toggle", function (button) {
            if (button.dataset.navBound === "true") return;

            button.dataset.navBound = "true";
            button.addEventListener("click", function (event) {
                var item = event.currentTarget.parentElement;
                var isOpen = item.classList.contains("is-open");

                forEachNode("#nav-links > ul > .nav-dropdown", function (dropdown) {
                    dropdown.classList.remove("is-open");
                    var topButton = dropdown.querySelector(".nav-dropdown-toggle");
                    if (topButton) topButton.setAttribute("aria-expanded", "false");
                });

                if (!isOpen) {
                    item.classList.add("is-open");
                    event.currentTarget.setAttribute("aria-expanded", "true");
                }
            });
        });

        backdrop.addEventListener("click", closeMenu);
        links.addEventListener("click", function (event) {
            if (event.target.tagName === "A") closeMenu();
        });
        document.addEventListener("keydown", function (event) {
            if (event.key === "Escape") closeMenu();
        });

        window.addEventListener("scroll", syncScrolledState, { passive: true });
        syncScrolledState();
    }

    // Hero copy appears with staggered fade + slide.
    function initHeroIntro() {
        var containers = document.querySelectorAll(
            "#hero-info, .recruitment-hero-content, .uniform-hero-content, .support-hero-content, .procedure-hero-content"
        );

        Array.prototype.forEach.call(containers, function (container) {
            Array.prototype.forEach.call(container.children, function (child, index) {
                if (child.classList.contains("js-hero-item")) return;

                child.classList.add("js-hero-item");

                if (prefersReducedMotion) {
                    child.classList.add("is-visible");
                    return;
                }

                window.setTimeout(function () {
                    child.classList.add("is-visible");
                }, 140 + index * 120);
            });
        });
    }

    // Subtle parallax only on hero wrappers, throttled with requestAnimationFrame.
    function initHeroParallax() {
        if (prefersReducedMotion) return;

        var heroes = Array.prototype.slice.call(document.querySelectorAll(
            "#hero, #recruitment-hero, #uniform-hero, #support-hero, #procedure-hero"
        ));
        if (!heroes.length) return;

        var ticking = false;

        function update() {
            var viewportHeight = window.innerHeight || document.documentElement.clientHeight;

            heroes.forEach(function (hero) {
                var rect = hero.getBoundingClientRect();
                var isHomeHero = document.body.classList.contains("home-page") && hero.id === "hero";
                var heroFactor = isHomeHero ? 0.028 : 0.05;
                var overlayFactor = isHomeHero ? 0.18 : 0.35;
                if (rect.bottom < 0 || rect.top > viewportHeight) return;

                var offset = rect.top * -heroFactor;
                var content = hero.querySelector(
                    "#hero-info, .recruitment-hero-content, .uniform-hero-content, .support-hero-content, .procedure-hero-content"
                );
                var overlay = hero.querySelector(
                    "#hero-blur, .recruitment-hero-overlay, .uniform-hero-overlay, .support-hero-overlay, .procedure-hero-overlay"
                );

                hero.style.setProperty("--hero-glow-offset", (offset * 0.4).toFixed(1) + "px");
                hero.style.setProperty("--hero-glow-scale", (1 + Math.min(Math.abs(offset) / 1400, 0.03)).toFixed(3));

                if (content) {
                    content.classList.add("js-parallax-layer");
                    content.style.transform = "translate3d(0, " + offset.toFixed(1) + "px, 0)";
                }

                if (overlay) {
                    overlay.classList.add("js-parallax-layer");
                    overlay.style.transform = "translate3d(0, " + (offset * overlayFactor).toFixed(1) + "px, 0)";
                }
            });

            ticking = false;
        }

        function requestUpdate() {
            if (ticking) return;
            ticking = true;
            window.requestAnimationFrame(update);
        }

        window.addEventListener("scroll", requestUpdate, { passive: true });
        window.addEventListener("resize", requestUpdate);
        requestUpdate();
    }

    function decorateRevealTarget(element, delayIndex) {
        element.classList.add("js-reveal");
        element.classList.add("js-reveal-delay-" + Math.min(delayIndex, 4));

        if (element.matches(".cooperation-item, .contact-item, .contact-map, .footer-top, .footer-bottom")) {
            element.classList.add("js-reveal-soft");
        }

        if (element.matches("#about-img, .action-card, .recruitment-card-featured, .uniform-card-featured, .support-table-card, .procedure-card")) {
            element.classList.add("js-reveal-shift");
        }
    }

    function collectRevealTargets() {
        var selectors = [
            "#about-img",
            "#about-info",
            "#cards-info .card-text",
            ".info-card",
            ".social-header",
            ".social-card",
            ".action-header",
            ".action-card",
            ".cooperation-container h2",
            ".cooperation-item",
            ".contact-info > h2",
            ".contact-info > p",
            ".contact-item",
            ".contact-map",
            ".contact-form-card",
            ".recruitment-header",
            ".recruitment-card",
            ".uniform-header",
            ".uniform-card",
            ".uniform-panel",
            ".uniform-detail-card",
            ".support-header",
            ".support-table-card",
            ".support-phone-card",
            ".procedure-card",
            ".procedure-subsection",
            ".footer-top",
            ".footer-bottom"
        ];
        var collected = [];

        selectors.forEach(function (selector) {
            collected = collected.concat(toArray(document.querySelectorAll(selector)));
        });

        return uniqueElements(collected).filter(isVisibleElement);
    }

    // Reveal sections, cards and footer smoothly on scroll.
    function initScrollReveal() {
        var targets = collectRevealTargets();
        var groups = [];

        if (!targets.length) return;

        targets.forEach(function (element) {
            var parent = element.parentElement || document.body;
            var group = null;

            groups.forEach(function (entry) {
                if (entry.node === parent) {
                    group = entry;
                }
            });

            if (!group) {
                group = { node: parent, count: 0 };
                groups.push(group);
            }

            decorateRevealTarget(element, group.count);
            group.count += 1;
        });

        if (prefersReducedMotion || !("IntersectionObserver" in window)) {
            targets.forEach(function (element) {
                element.classList.add("is-visible");
            });
            return;
        }

        var observer = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            });
        }, {
            threshold: 0.14,
            rootMargin: "0px 0px -8% 0px"
        });

        targets.forEach(function (element) {
            observer.observe(element);
        });
    }

    // Adds hover state to cards and press feedback to buttons.
    function initInteractions() {
        var cardSelector = [
            ".info-card",
            ".social-card",
            ".action-card",
            ".recruitment-card",
            ".uniform-card",
            ".uniform-panel",
            ".uniform-detail-card",
            ".support-phone-card",
            ".support-table-card",
            ".procedure-card"
        ].join(", ");

        var buttonSelector = [
            "button",
            ".card-btn",
            ".recruitment-button",
            ".procedure-button",
            ".uniform-hero-link",
            ".recruitment-hero-link",
            ".support-phone-card a"
        ].join(", ");

        forEachNode(cardSelector, function (card) {
            card.classList.add("js-card");
        });

        forEachNode(buttonSelector, function (button) {
            if (button.dataset.interactionBound === "true") {
                button.classList.add("js-button");
                return;
            }

            button.dataset.interactionBound = "true";
            button.classList.add("js-button");

            function press() {
                button.classList.add("is-pressed");
            }

            function release() {
                button.classList.remove("is-pressed");
            }

            button.addEventListener("mousedown", press);
            button.addEventListener("mouseup", release);
            button.addEventListener("mouseleave", release);
            button.addEventListener("touchstart", press, { passive: true });
            button.addEventListener("touchend", release);
            button.addEventListener("touchcancel", release);
        });
    }

    function init() {
        initLanguageSwitcher();
        applyLanguage(getUrlLanguage() || getStoredLanguage() || document.documentElement.lang || "pl");
        initNav();
        initHeroIntro();
        initHeroParallax();
        initScrollReveal();
        initInteractions();
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
