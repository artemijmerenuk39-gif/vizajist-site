/* ==========================================================================
   Mira Ellis — Makeup Artistry
   Vanilla JavaScript: navigation, portfolio lightbox, booking validation.
   ========================================================================== */
(() => {
  'use strict';

  /* ----------------------------------------------------------------------
     Helpers & shared references
     ---------------------------------------------------------------------- */
  const $ = (selector, scope = document) => scope.querySelector(selector);
  const $$ = (selector, scope = document) => Array.from(scope.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const pad2 = (value) => String(value).padStart(2, '0');

  // Placeholder WhatsApp number for the demo. Replace with the real business number.
  const WHATSAPP_NUMBER = '37360000000';

  const root = document.documentElement;
  const body = document.body;
  const main = $('#main-content');
  const header = $('#site-header');
  const footer = $('#site-footer');
  const skipLink = $('.skip-link');
  const backToTop = $('#back-to-top');
  const headerLogo = $('.site-header .logo');

  const setInert = (element, state) => {
    if (!element) return;
    element.inert = state;
    if (state) element.setAttribute('inert', '');
    else element.removeAttribute('inert');
  };

  const getScrollTop = () => window.scrollY || window.pageYOffset || 0;

  const scrollWindowTo = (top) => {
    if (reduceMotion.matches) {
      window.scrollTo(0, top);
    } else {
      window.scrollTo({ top, behavior: 'smooth' });
    }
  };

  /* ----------------------------------------------------------------------
     Dynamic copyright year
     ---------------------------------------------------------------------- */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ----------------------------------------------------------------------
     Graceful image fallbacks
     ---------------------------------------------------------------------- */
  $$('[data-fallback]').forEach((wrapper) => {
    if (wrapper.id === 'lightbox-stage') return; // handled by the lightbox
    const image = $('img', wrapper);
    if (!image) return;

    const markFallback = () => wrapper.classList.add('is-fallback');
    const clearFallback = () => wrapper.classList.remove('is-fallback');

    image.addEventListener('error', markFallback);
    image.addEventListener('load', clearFallback);

    // Catch images that already failed before this deferred script ran.
    if (image.complete && image.naturalWidth === 0 && image.currentSrc) markFallback();
  });

  /* ----------------------------------------------------------------------
     Smooth in-page scrolling, header state, scrollspy & back-to-top
     ---------------------------------------------------------------------- */
  const sections = $$('main section[id]');
  const navLinks = $$('.nav-link, .mobile-nav__link');
  let activeSection = null;

  const setActiveSection = (id) => {
    if (id === activeSection) return;
    activeSection = id;
    navLinks.forEach((link) => {
      const target = (link.getAttribute('href') || '').replace('#', '');
      const isCurrent = target === id;
      link.classList.toggle('is-active', isCurrent);
      if (isCurrent) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    });
  };

  const updateOnScroll = () => {
    const y = getScrollTop();
    if (header) header.classList.toggle('is-scrolled', y > 24);
    if (backToTop) {
      // Step aside once the footer's own "Back to top" link is on screen.
      const footerBottom = footer && $('.footer__bottom', footer);
      const footerInView = footerBottom && footerBottom.getBoundingClientRect().top < window.innerHeight - 8;
      backToTop.classList.toggle('is-visible', y > 520 && !footerInView);
    }

    const probe = y + Math.min(window.innerHeight * 0.4, 320);
    let current = sections.length ? sections[0].id : 'home';
    for (const section of sections) {
      const top = section.getBoundingClientRect().top + y;
      if (top <= probe) current = section.id;
      else break;
    }
    setActiveSection(current);
  };

  let scrollTicking = false;
  const requestScrollUpdate = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(() => {
      updateOnScroll();
      scrollTicking = false;
    });
  };

  window.addEventListener('scroll', requestScrollUpdate, { passive: true });
  window.addEventListener('resize', requestScrollUpdate);

  const scrollToTarget = (target, { moveFocus = true } = {}) => {
    if (!target) return;
    const headerHeight = header ? header.getBoundingClientRect().height : 0;
    const top = target.getBoundingClientRect().top + getScrollTop() - headerHeight - 16;
    scrollWindowTo(Math.max(0, top));

    if (moveFocus) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    }

    if (target.id && window.history && typeof window.history.replaceState === 'function') {
      try {
        window.history.replaceState(null, '', `#${target.id}`);
      } catch (error) {
        // Hash updates can be blocked in sandboxed or local file contexts.
      }
    }
  };

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      scrollWindowTo(0);
      if (headerLogo) headerLogo.focus({ preventScroll: true });
    });
  }

  /* ----------------------------------------------------------------------
     Mobile menu
     ---------------------------------------------------------------------- */
  const menu = $('#mobile-menu');
  const navToggle = $('#nav-toggle');
  const navToggleLabel = navToggle ? $('.nav-toggle__label', navToggle) : null;
  let menuOpen = false;

  const getMenuFocusables = () => {
    if (!menu || !navToggle) return [];
    return [navToggle, ...$$('a[href], button:not([disabled])', menu)].filter(
      (el) => !el.disabled && el.getClientRects().length > 0
    );
  };

  const trapMenuFocus = (event) => {
    const focusables = getMenuFocusables();
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const current = document.activeElement;

    if (event.shiftKey) {
      if (current === first || !focusables.includes(current)) {
        event.preventDefault();
        last.focus();
      }
    } else if (current === last || !focusables.includes(current)) {
      event.preventDefault();
      first.focus();
    }
  };

  const openMenu = () => {
    if (menuOpen || !menu || !navToggle) return;
    menuOpen = true;
    menu.classList.add('is-open');
    setInert(menu, false);
    menu.setAttribute('aria-hidden', 'false');
    navToggle.setAttribute('aria-expanded', 'true');
    navToggle.setAttribute('aria-label', 'Close menu');
    if (navToggleLabel) navToggleLabel.textContent = 'Close';
    if (header) header.classList.add('is-menu-open');
    root.classList.add('no-scroll');
    body.classList.add('no-scroll');
    setInert(main, true);
    setInert(footer, true);
    setInert(backToTop, true);

    const firstLink = $('.mobile-nav__link', menu);
    if (firstLink) {
      window.requestAnimationFrame(() => firstLink.focus({ preventScroll: true }));
    }
  };

  const closeMenu = ({ restoreFocus = true } = {}) => {
    if (!menuOpen || !menu || !navToggle) return;
    menuOpen = false;
    menu.classList.remove('is-open');
    menu.setAttribute('aria-hidden', 'true');
    setInert(menu, true);
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
    if (navToggleLabel) navToggleLabel.textContent = 'Menu';
    if (header) header.classList.remove('is-menu-open');
    root.classList.remove('no-scroll');
    body.classList.remove('no-scroll');
    setInert(main, false);
    setInert(footer, false);
    setInert(backToTop, false);
    if (restoreFocus) navToggle.focus({ preventScroll: true });
  };

  if (navToggle) {
    navToggle.addEventListener('click', () => {
      if (menuOpen) closeMenu();
      else openMenu();
    });
  }

  const desktopMedia = window.matchMedia('(min-width: 1080px)');
  const handleDesktopChange = (event) => {
    if (event.matches && menuOpen) closeMenu({ restoreFocus: false });
  };
  if (typeof desktopMedia.addEventListener === 'function') {
    desktopMedia.addEventListener('change', handleDesktopChange);
  } else if (typeof desktopMedia.addEventListener !== 'function' && typeof desktopMedia.addListener === 'function') {
    desktopMedia.addListener(handleDesktopChange);
  }

  /* ----------------------------------------------------------------------
     Scroll-reveal animations
     ---------------------------------------------------------------------- */
  const initRevealAnimations = () => {
    const elements = $$('.reveal');
    if (!elements.length) return;

    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      elements.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -7% 0px', threshold: 0.01 }
    );

    elements.forEach((el) => observer.observe(el));
  };

  /* ----------------------------------------------------------------------
     Services: single source of truth for prices
     Edit data-service-price on each .service-card in index.html and both
     the card and the booking dropdown update from it.
     ---------------------------------------------------------------------- */
  const serviceSelect = $('#service');
  const serviceInfo = new Map();

  $$('.service-card[data-service-id]').forEach((card) => {
    const id = card.dataset.serviceId;
    const name = card.dataset.serviceName || '';
    const price = card.dataset.servicePrice || '';
    serviceInfo.set(id, { name, price });

    const display = $('[data-price-display]', card);
    if (display && price) display.textContent = price;

    if (serviceSelect && name && price) {
      const option = Array.from(serviceSelect.options).find((opt) => opt.value === id);
      if (option) option.textContent = `${name} \u2014 ${price}`;
    }
  });

  /* ----------------------------------------------------------------------
     Portfolio filters
     ---------------------------------------------------------------------- */
  const galleryItems = $$('.gallery-item');
  const filterButtons = $$('.filter-btn');
  const portfolioGrid = $('#portfolio-grid');
  const portfolioStatus = $('#portfolio-status');
  const filterLabels = {
    bridal: 'bridal',
    evening: 'evening',
    natural: 'natural',
    editorial: 'editorial'
  };

  const getVisibleGalleryItems = () => galleryItems.filter((item) => !item.classList.contains('is-hidden'));

  const applyFilter = (filter) => {
    if (!filterButtons.some((btn) => btn.dataset.filter === filter)) return;

    filterButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', String(btn.dataset.filter === filter));
    });

    let visibleCount = 0;
    galleryItems.forEach((item) => {
      const matches = filter === 'all' || item.dataset.category === filter;
      item.classList.toggle('is-hidden', !matches);
      if (matches) visibleCount += 1;
    });

    if (portfolioGrid) portfolioGrid.classList.toggle('is-compact', filter !== 'all');

    if (portfolioStatus) {
      portfolioStatus.textContent =
        filter === 'all'
          ? `Showing all ${visibleCount} looks.`
          : `Showing ${visibleCount} ${filterLabels[filter] || ''} looks.`;
    }

    requestScrollUpdate();
  };

  filterButtons.forEach((btn) => {
    btn.addEventListener('click', () => applyFilter(btn.dataset.filter || 'all'));
  });

  /* ----------------------------------------------------------------------
     Portfolio lightbox
     ---------------------------------------------------------------------- */
  const lightbox = $('#lightbox');
  const lightboxStage = $('#lightbox-stage');
  const lightboxImage = $('#lightbox-image');
  const lightboxCategory = $('#lightbox-category');
  const lightboxTitle = $('#lightbox-title');
  const lightboxDesc = $('#lightbox-desc');
  const lightboxCounter = $('#lightbox-counter');
  const lightboxClose = lightbox ? $('.lightbox__close', lightbox) : null;
  const lightboxPrev = lightbox ? $('.lightbox__nav--prev', lightbox) : null;
  const lightboxNext = lightbox ? $('.lightbox__nav--next', lightbox) : null;
  const lightboxDialog = lightbox ? $('.lightbox__dialog', lightbox) : null;

  let lightboxOpen = false;
  let lightboxItems = [];
  let lightboxIndex = 0;
  let lightboxReturnFocus = null;
  let lightboxRequest = 0;
  let lightboxHideTimer = 0;

  const setLightboxBackgroundInert = (state) => {
    setInert(header, state);
    setInert(skipLink, state);
    setInert(main, state);
    setInert(footer, state);
    setInert(backToTop, state);
  };

  const renderLightbox = (index) => {
    if (!lightbox || !lightboxItems.length) return;

    lightboxIndex = ((index % lightboxItems.length) + lightboxItems.length) % lightboxItems.length;
    const item = lightboxItems[lightboxIndex];
    const sourceImage = $('img', item);
    const title = item.dataset.title || 'Portfolio image';
    const category = item.dataset.categoryLabel || item.dataset.category || '';
    const caption = item.dataset.caption || '';

    if (lightboxCategory) lightboxCategory.textContent = category;
    if (lightboxDesc) lightboxDesc.textContent = caption;
    if (lightboxCounter) {
      lightboxCounter.textContent = `${pad2(lightboxIndex + 1)} / ${pad2(lightboxItems.length)}`;
    }
    if (lightboxTitle) {
      lightboxTitle.textContent = title;
      lightboxTitle.style.animation = 'none';
      void lightboxTitle.offsetWidth;
      lightboxTitle.style.animation = '';
    }

    if (!lightboxStage || !lightboxImage || !sourceImage) return;

    lightboxStage.dataset.fallback = `${title} \u2014 image unavailable`;
    lightboxStage.classList.remove('is-fallback');
    lightboxImage.classList.remove('is-loaded');
    lightboxImage.alt = sourceImage.alt || `${title} makeup look`;

    const source = sourceImage.getAttribute('src') || '';
    const request = ++lightboxRequest;
    lightboxImage.onload = null;
    lightboxImage.onerror = null;

    if (!source) {
      lightboxStage.classList.add('is-fallback');
      return;
    }

    lightboxImage.onload = () => {
      if (request !== lightboxRequest) return;
      lightboxStage.classList.remove('is-fallback');
      lightboxImage.classList.add('is-loaded');
    };
    lightboxImage.onerror = () => {
      if (request !== lightboxRequest) return;
      lightboxImage.classList.remove('is-loaded');
      lightboxStage.classList.add('is-fallback');
    };

    lightboxImage.src = source;

    if (lightboxImage.complete && lightboxImage.naturalWidth > 0) {
      lightboxStage.classList.remove('is-fallback');
      lightboxImage.classList.add('is-loaded');
    }

    // Warm the cache for neighbouring images so arrow navigation feels immediate.
    if (lightboxItems.length > 1) {
      [-1, 1].forEach((offset) => {
        const neighbour = lightboxItems[(lightboxIndex + offset + lightboxItems.length) % lightboxItems.length];
        const neighbourImage = neighbour ? $('img', neighbour) : null;
        const neighbourSource = neighbourImage ? neighbourImage.getAttribute('src') : '';
        if (neighbourSource) {
          const preload = new Image();
          preload.src = neighbourSource;
        }
      });
    }
  };

  const openLightbox = (index) => {
    if (!lightbox) return;
    lightboxItems = getVisibleGalleryItems();
    if (!lightboxItems.length) return;

    if (menuOpen) closeMenu({ restoreFocus: false });
    lightboxReturnFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    lightboxOpen = true;
    window.clearTimeout(lightboxHideTimer);

    lightbox.hidden = false;
    void lightbox.offsetWidth;
    lightbox.classList.add('is-open');

    root.classList.add('no-scroll');
    body.classList.add('no-scroll');
    setLightboxBackgroundInert(true);

    renderLightbox(index);
    if (lightboxClose) lightboxClose.focus({ preventScroll: true });
  };

  const closeLightbox = () => {
    if (!lightboxOpen || !lightbox) return;
    lightboxOpen = false;
    lightboxRequest += 1;
    lightbox.classList.remove('is-open');
    setLightboxBackgroundInert(false);
    root.classList.remove('no-scroll');
    body.classList.remove('no-scroll');

    const finish = () => {
      if (lightboxOpen) return;
      lightbox.hidden = true;
      if (lightboxStage) lightboxStage.classList.remove('is-fallback');
      if (lightboxImage) {
        lightboxImage.classList.remove('is-loaded');
        lightboxImage.onload = null;
        lightboxImage.onerror = null;
      }
    };

    window.clearTimeout(lightboxHideTimer);
    lightboxHideTimer = window.setTimeout(finish, reduceMotion.matches ? 0 : 320);

    if (lightboxReturnFocus && document.contains(lightboxReturnFocus)) {
      lightboxReturnFocus.focus({ preventScroll: true });
    }
    lightboxReturnFocus = null;
  };

  const stepLightbox = (delta) => {
    if (!lightboxOpen || !lightboxItems.length) return;
    renderLightbox(lightboxIndex + delta);
  };

  const trapLightboxFocus = (event) => {
    if (!lightbox) return;
    const focusables = $$('button:not([disabled])', lightbox).filter((btn) => btn.getClientRects().length > 0);
    if (!focusables.length) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    const current = document.activeElement;

    if (event.shiftKey) {
      if (current === first || !lightbox.contains(current)) {
        event.preventDefault();
        last.focus();
      }
    } else if (current === last || !lightbox.contains(current)) {
      event.preventDefault();
      first.focus();
    }
  };

  if (lightbox) {
    galleryItems.forEach((item) => {
      item.addEventListener('click', () => {
        const visible = getVisibleGalleryItems();
        const index = visible.indexOf(item);
        openLightbox(index < 0 ? 0 : index);
      });
    });

    $$('[data-lightbox-close]', lightbox).forEach((el) => {
      el.addEventListener('click', closeLightbox);
    });
    if (lightboxPrev) lightboxPrev.addEventListener('click', () => stepLightbox(-1));
    if (lightboxNext) lightboxNext.addEventListener('click', () => stepLightbox(1));

    // Touch swipe on mobile
    let swipeStartX = 0;
    let swipeStartY = 0;
    let swipeTracking = false;

    if (lightboxDialog) {
      lightboxDialog.addEventListener(
        'touchstart',
        (event) => {
          if (!lightboxOpen || event.touches.length !== 1) return;
          swipeTracking = true;
          swipeStartX = event.touches[0].clientX;
          swipeStartY = event.touches[0].clientY;
        },
        { passive: true }
      );

      lightboxDialog.addEventListener(
        'touchend',
        (event) => {
          if (!lightboxOpen || !swipeTracking) return;
          swipeTracking = false;
          const touch = event.changedTouches[0];
          if (!touch) return;
          const deltaX = touch.clientX - swipeStartX;
          const deltaY = touch.clientY - swipeStartY;
          if (Math.abs(deltaX) > 50 && Math.abs(deltaX) > Math.abs(deltaY) * 1.2) {
            stepLightbox(deltaX < 0 ? 1 : -1);
          }
        },
        { passive: true }
      );

      lightboxDialog.addEventListener('touchcancel', () => {
        swipeTracking = false;
      }, { passive: true });
    }
  }

  /* ----------------------------------------------------------------------
     Booking form
     ---------------------------------------------------------------------- */
  const bookingSection = $('#booking');
  const bookingPanel = $('.booking__panel');
  const bookingForm = $('#booking-form');
  const bookingFormHead = $('.booking__form-head');
  const bookingSuccess = $('#booking-success');
  const successTitle = $('#success-title');
  const successName = $('#success-name');
  const successService = $('#success-service');
  const successDate = $('#success-date');
  const successPhone = $('#success-phone');
  const successWhatsApp = $('#success-whatsapp');
  const newRequestBtn = $('#new-request-btn');
  const messageInput = $('#message');
  const messageCount = $('#message-count');
  const dateInput = $('#date');

  const toISODate = (date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

  const formatDate = (value) => {
    const parts = String(value).split('-').map(Number);
    if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return value;
    const date = new Date(parts[0], parts[1] - 1, parts[2]);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat('en-GB', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  };

  const NAME_PATTERN = /^[\p{L}\p{M}\s.'\u2019-]+$/u;

  const validateFullName = (raw) => {
    const value = raw.trim().replace(/\s+/g, ' ');
    if (!value) return 'Please enter your full name.';
    if (value.length < 2) return 'Your name needs at least 2 characters.';
    if (value.length > 60) return 'Please keep your name under 60 characters.';
    if (!NAME_PATTERN.test(value)) return 'Please enter your name using letters only.';
    return '';
  };

  const validatePhone = (raw) => {
    const value = raw.trim();
    if (!value) return 'Please enter your phone number.';
    if (!/^[+\d\s().-]+$/.test(value)) return 'Use only digits, spaces and an optional + sign.';
    const digits = value.replace(/\D/g, '');
    if (digits.length < 7 || digits.length > 15) {
      return 'Enter a valid phone number (7-15 digits), e.g. +373 60 000 000.';
    }
    return '';
  };

  const validateService = (value) => {
    if (!value) return 'Please choose the service you are interested in.';
    if (!serviceInfo.has(value)) return 'Please choose a service from the list.';
    return '';
  };

  const validateDate = (value) => {
    if (!value) return 'Please choose your preferred date.';
    const parts = String(value).split('-').map(Number);
    if (parts.length !== 3 || parts.some((part) => Number.isNaN(part))) return 'Please enter a valid date.';
    const [year, month, day] = parts;
    const chosen = new Date(year, month - 1, day);
    if (
      Number.isNaN(chosen.getTime()) ||
      chosen.getFullYear() !== year ||
      chosen.getMonth() !== month - 1 ||
      chosen.getDate() !== day
    ) {
      return 'Please enter a valid date.';
    }
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (chosen.getTime() < today.getTime()) return 'Please choose today or a future date.';
    return '';
  };

  const validateMessage = (value) => {
    if (value.length > 500) return 'Please keep your message under 500 characters.';
    return '';
  };

  const fieldEntries = [
    { name: 'fullName', input: $('#full-name'), error: $('#full-name-error'), validate: validateFullName },
    { name: 'phone', input: $('#phone'), error: $('#phone-error'), validate: validatePhone },
    { name: 'service', input: serviceSelect, error: $('#service-error'), validate: validateService },
    { name: 'date', input: dateInput, error: $('#date-error'), validate: validateDate },
    { name: 'message', input: messageInput, error: $('#message-error'), validate: validateMessage }
  ]
    .filter((entry) => entry.input && entry.error)
    .map((entry) => ({ ...entry, field: entry.input.closest('.field') }));

  const updateMessageCount = () => {
    if (!messageInput || !messageCount) return;
    const length = messageInput.value.length;
    messageCount.textContent = `${length} / 500`;
    messageCount.classList.toggle('is-near-limit', length >= 450);
  };

  const setFieldError = (entry, message) => {
    if (!entry || !entry.field) return;
    if (message) {
      entry.field.classList.add('has-error');
      entry.error.textContent = message;
      entry.input.setAttribute('aria-invalid', 'true');
    } else {
      entry.field.classList.remove('has-error');
      entry.error.textContent = '';
      entry.input.removeAttribute('aria-invalid');
    }
  };

  const validateEntry = (entry) => {
    const message = entry.validate(entry.input.value);
    setFieldError(entry, message);
    return !message;
  };

  const setBookingView = (showForm) => {
    if (!bookingForm || !bookingSuccess) return;
    bookingForm.hidden = !showForm;
    if (bookingFormHead) bookingFormHead.hidden = !showForm;
    bookingSuccess.hidden = showForm;
  };

  const resetBookingState = () => {
    if (!bookingForm) return;
    bookingForm.reset();
    fieldEntries.forEach((entry) => {
      setFieldError(entry, '');
      if (entry.field) entry.field.classList.remove('is-highlighted');
    });
    if (dateInput) dateInput.min = toISODate(new Date());
    updateMessageCount();
  };

  const selectService = (id, { highlight = true } = {}) => {
    if (!serviceSelect || !serviceInfo.has(id)) return false;

    if (bookingForm && bookingForm.hidden) {
      resetBookingState();
      setBookingView(true);
    }

    serviceSelect.value = id;
    const entry = fieldEntries.find((item) => item.name === 'service');
    if (entry) setFieldError(entry, '');
    const field = entry ? entry.field : serviceSelect.closest('.field');

    if (field) {
      field.classList.remove('is-highlighted');
      if (highlight) {
        void field.offsetWidth;
        field.classList.add('is-highlighted');
        window.setTimeout(() => field.classList.remove('is-highlighted'), 2000);
      }
    }

    return true;
  };

  function startNewRequest({ reset = true, moveFocus = true } = {}) {
    if (reset) resetBookingState();
    setBookingView(true);
    if (bookingPanel) scrollToTarget(bookingPanel, { moveFocus: false });
    if (moveFocus) {
      const nameInput = $('#full-name');
      if (nameInput) nameInput.focus({ preventScroll: true });
    }
    updateOnScroll();
  }

  if (dateInput) dateInput.min = toISODate(new Date());
  updateMessageCount();

  fieldEntries.forEach((entry) => {
    const isChoice = entry.input.tagName === 'SELECT' || entry.input.type === 'date';

    entry.input.addEventListener('blur', () => {
      if (entry.name === 'message' && !entry.input.value) {
        setFieldError(entry, '');
        return;
      }
      validateEntry(entry);
    });

    entry.input.addEventListener('input', () => {
      if (entry.name === 'message') updateMessageCount();
      if (entry.field && entry.field.classList.contains('has-error')) validateEntry(entry);
    });

    if (isChoice) {
      entry.input.addEventListener('change', () => {
        entry.field && entry.field.classList.remove('is-highlighted');
        validateEntry(entry);
      });
    }
  });

  if (bookingForm) {
    bookingForm.addEventListener('submit', (event) => {
      event.preventDefault();

      let firstInvalid = null;
      fieldEntries.forEach((entry) => {
        const isValid = validateEntry(entry);
        if (!isValid && !firstInvalid) firstInvalid = entry;
      });

      if (firstInvalid) {
        scrollToTarget(firstInvalid.field || firstInvalid.input, { moveFocus: false });
        firstInvalid.input.focus({ preventScroll: true });
        return;
      }

      const valueOf = (name) => {
        const entry = fieldEntries.find((item) => item.name === name);
        return entry ? entry.input.value : '';
      };

      const name = valueOf('fullName').trim().replace(/\s+/g, ' ');
      const phone = valueOf('phone').trim();
      const serviceId = serviceSelect ? serviceSelect.value : '';
      const info = serviceInfo.get(serviceId) || { name: 'Makeup service', price: '' };
      const dateValue = valueOf('date');
      const message = valueOf('message').trim();
      const prettyDate = formatDate(dateValue);

      const firstWord = name.split(/\s+/)[0] || 'there';
      const firstName = firstWord.charAt(0).toUpperCase() + firstWord.slice(1);

      if (successName) successName.textContent = firstName;
      if (successService) {
        const priceLabel = info.price.replace(/(\d)\s+(MDL)\b/, '$1\u00A0$2');
        successService.textContent = priceLabel ? `${info.name} \u2014 ${priceLabel}` : info.name;
      }
      if (successDate) successDate.textContent = prettyDate;
      if (successPhone) successPhone.textContent = phone;

      if (successWhatsApp) {
        const chatMessage = [
          'Hello Mira, I would like to request a makeup appointment.',
          `Name: ${name}`,
          `Service: ${info.name}${info.price ? ` (${info.price})` : ''}`,
          `Preferred date: ${prettyDate}`,
          `Phone: ${phone}`,
          message ? `Notes: ${message}` : ''
        ]
          .filter(Boolean)
          .join('\n');
        successWhatsApp.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(chatMessage)}`;
      }

      // Demo only: nothing is transmitted. In a live site, send the data to a backend here.
      setBookingView(false);
      if (bookingPanel) scrollToTarget(bookingPanel, { moveFocus: false });
      if (successTitle) successTitle.focus({ preventScroll: true });
      updateOnScroll();
    });
  }

  if (newRequestBtn) {
    newRequestBtn.addEventListener('click', () => startNewRequest());
  }

  /* ----------------------------------------------------------------------
     Shared keyboard handling: lightbox first, then mobile menu
     ---------------------------------------------------------------------- */
  document.addEventListener('keydown', (event) => {
    if (lightboxOpen) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeLightbox();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        stepLightbox(1);
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        stepLightbox(-1);
      } else if (event.key === 'Home') {
        event.preventDefault();
        renderLightbox(0);
      } else if (event.key === 'End') {
        event.preventDefault();
        renderLightbox(lightboxItems.length - 1);
      } else if (event.key === 'Tab') {
        trapLightboxFocus(event);
      }
      return;
    }

    if (menuOpen) {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeMenu();
      } else if (event.key === 'Tab') {
        trapMenuFocus(event);
      }
    }
  });

  /* ----------------------------------------------------------------------
     Service triggers: "Reserve" buttons and footer service links
     ---------------------------------------------------------------------- */
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-book-service]');
    if (!trigger) return;
    if (!selectService(trigger.dataset.bookService)) return;

    if (trigger.tagName === 'BUTTON') {
      event.preventDefault();
      if (bookingSection) scrollToTarget(bookingSection, { moveFocus: false });
      if (serviceSelect) serviceSelect.focus({ preventScroll: true });
    }
  });

  /* ----------------------------------------------------------------------
     In-page anchors: close the menu, scroll with header offset, move focus
     ---------------------------------------------------------------------- */
  document.addEventListener('click', (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

    const link = event.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href');
    if (!href || href.charAt(0) !== '#' || href.length < 2) return;

    const target = document.getElementById(href.slice(1));
    if (!target) return;

    event.preventDefault();
    if (menuOpen) closeMenu({ restoreFocus: false });
    if (lightboxOpen) return;
    scrollToTarget(target);
  });

  /* ----------------------------------------------------------------------
     Initialise
     ---------------------------------------------------------------------- */
  initRevealAnimations();
  updateOnScroll();

  // If the page loads with a hash (e.g. index.html#services), align it below the fixed header.
  if (window.location.hash && window.location.hash.length > 1) {
    const initialTarget = document.getElementById(window.location.hash.slice(1));
    if (initialTarget && initialTarget !== main) {
      window.requestAnimationFrame(() => {
        const headerHeight = header ? header.getBoundingClientRect().height : 0;
        const top = initialTarget.getBoundingClientRect().top + getScrollTop() - headerHeight - 16;
        if (top > 0) window.scrollTo(0, top);
        updateOnScroll();
      });
    }
  }
})();
