(() => {
  const app = document.querySelector('[data-invest-app]');
  if (!app) return;
  const config = window.INVEST_CONFIG || {};
  const money = (value) => new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 0 }).format(value) + ' ₽';
  const safeHttps = (value) => {
    try { const url = new URL(value); return url.protocol === 'https:' ? url.href : null; }
    catch { return null; }
  };
  const checkoutUrl = safeHttps(config.checkoutUrl);
  if (Number.isFinite(config.price) && config.price > 0) {
    app.querySelectorAll('[data-price]').forEach((el) => { el.textContent = money(config.price); el.hidden = false; });
    app.querySelectorAll('[data-buy]>span:first-child').forEach((el) => { el.textContent = 'Купить практикум'; });
  }
  const dialog = app.querySelector('#checkout');
  const widget = app.querySelector('[data-checkout-widget]');
  const widgetStatus = app.querySelector('[data-widget-status]');
  let widgetLoaded = false;
  function loadCheckoutWidget() {
    if (widgetLoaded) return;
    widgetLoaded = true;
    widgetStatus.hidden = false;
    widgetStatus.textContent = 'Загружаем форму оформления…';
    const script = document.createElement('script');
    script.id = '6bf000ab1a5b3f2afb48eee9b3c94e23182ea205';
    script.src = 'https://cryptoblabla.getcourse.ru/pl/lite/widget/script?id=1709033';
    script.async = true;
    script.onload = () => {
      if (!widget.querySelector('iframe')) {
        document.dispatchEvent(new Event('StartWidget6bf000ab1a5b3f2afb48eee9b3c94e23182ea205'));
      }
      const frame = widget.querySelector('iframe');
      if (frame) {
        frame.title = 'Оформление практикума «Прибыльные инвестиции в 2027 году»';
        frame.addEventListener('load', () => { widgetStatus.hidden = true; }, { once: true });
      }
    };
    script.onerror = () => {
      widgetLoaded = false;
      script.remove();
      widgetStatus.textContent = 'Форма не загрузилась. Откройте её по ссылке ниже или попробуйте ещё раз.';
    };
    widget.append(script);
  }
  let previousOverflow = '';
  let opener = null;
  app.querySelectorAll('[data-buy]').forEach((button) => {
    button.addEventListener('click', () => {
      if (checkoutUrl) { window.location.assign(checkoutUrl); return; }
      opener = button;
      previousOverflow = document.documentElement.style.overflow;
      dialog.showModal();
      document.documentElement.style.overflow = 'hidden';
      loadCheckoutWidget();
    });
  });
  app.querySelector('[data-close-checkout]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => { document.documentElement.style.overflow = previousOverflow; opener?.focus({ preventScroll: true }); });
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  app.querySelector('[data-play-video]').addEventListener('click', () => {
    const id = /^[a-zA-Z0-9]+$/.test(config.videoId || '') ? config.videoId : '4RLhxqr2qr1oopmBoF2E4g';
    const frame = document.createElement('iframe');
    frame.src = `https://kinescope.io/embed/${id}?autoplay=1&playsinline=1&title=0`;
    frame.title = 'Бесплатный вводный урок Александра Фирсова: как вывести портфель из просадки';
    frame.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
    frame.allowFullscreen = true;
    app.querySelector('[data-video-container]').replaceChildren(frame);
    frame.focus();
  }, { once: true });
  let monthlyBudget = 5000;
  const horizonInput = app.querySelector('#invest-horizon');
  const yearLabel = (years) => `${years} ${years === 1 ? 'год' : years < 5 ? 'года' : 'лет'}`;
  // Illustrative allocation scale. The author can replace these educational weights.
  const horizonScale = [
    { years: 1, bonds: 30, stocks: 5, cash: 65, gold: 0 },
    { years: 2, bonds: 38, stocks: 10, cash: 50, gold: 2 },
    { years: 3, bonds: 45, stocks: 20, cash: 30, gold: 5 },
    { years: 5, bonds: 40, stocks: 35, cash: 15, gold: 10 },
    { years: 10, bonds: 30, stocks: 45, cash: 10, gold: 15 },
    { years: 15, bonds: 25, stocks: 50, cash: 10, gold: 15 }
  ];
  function allocationForYears(years) {
    const upperIndex = horizonScale.findIndex((point) => point.years >= years);
    if (upperIndex <= 0) {
      const { bonds, stocks, cash, gold } = horizonScale[0];
      return { bonds, stocks, cash, gold };
    }
    const lower = horizonScale[upperIndex - 1];
    const upper = horizonScale[upperIndex];
    const fraction = (years - lower.years) / (upper.years - lower.years);
    const allocation = {};
    ['bonds', 'stocks', 'cash'].forEach((key) => {
      allocation[key] = Math.round(lower[key] + (upper[key] - lower[key]) * fraction);
    });
    allocation.gold = 100 - allocation.bonds - allocation.stocks - allocation.cash;
    return allocation;
  }
  function renderPortfolio() {
    const years = Number(horizonInput.value);
    const allocation = allocationForYears(years);
    app.querySelector('[data-budget-total]').textContent = money(monthlyBudget);
    app.querySelector('[data-horizon-output]').textContent = yearLabel(years);
    app.querySelector('[data-donut-horizon]').textContent = `на ${yearLabel(years)}`;
    horizonInput.setAttribute('aria-valuetext', yearLabel(years));
    horizonInput.style.setProperty('--horizon-progress', `${(years - 1) / 14 * 100}%`);
    app.querySelector('[data-horizon-explanation]').textContent = years < 3
      ? 'До 3 лет — меньше акций и золота, больше денежных инструментов.'
      : years <= 5
        ? 'Средний горизонт — баланс между ростом и устойчивостью.'
        : 'Долгий горизонт — больше доля акций и золота.';
    Object.entries(allocation).forEach(([key, percentage]) => {
      app.querySelector(`[data-percent="${key}"]`).textContent = `${percentage}%`;
      app.querySelector(`[data-share="${key}"]`).textContent = money(monthlyBudget * percentage / 100);
    });
    const donut = app.querySelector('.donut');
    donut.style.setProperty('--bond-end', `${allocation.bonds}%`);
    donut.style.setProperty('--stock-end', `${allocation.bonds + allocation.stocks}%`);
    donut.style.setProperty('--cash-end', `${100 - allocation.gold}%`);
    donut.setAttribute('aria-label', `Учебный портфель на ${yearLabel(years)}: облигации ${allocation.bonds}%, акции ${allocation.stocks}%, денежный рынок ${allocation.cash}%, золото ${allocation.gold}%`);
    const projection = window.InvestProjection.computeCapital({ monthlyContribution: monthlyBudget, years, allocation });
    app.querySelector('[data-result-term]').textContent = `Через ${yearLabel(years)}`;
    app.querySelector('[data-result-total]').textContent = money(projection.total);
    app.querySelector('[data-result-contributed]').textContent = money(projection.contributed);
    app.querySelector('[data-result-gain]').textContent = '+' + money(projection.gain);
  }
  app.querySelectorAll('[data-budget]').forEach((button) => {
    button.addEventListener('click', () => {
      monthlyBudget = Number(button.dataset.budget);
      app.querySelectorAll('[data-budget]').forEach((other) => { other.setAttribute('aria-pressed', String(other === button)); });
      renderPortfolio();
    });
  });
  horizonInput.addEventListener('input', renderPortfolio);
  renderPortfolio();
  const reviewTrack = app.querySelector('[data-carousel-track]');
  if (reviewTrack) {
    const previousReview = app.querySelector('[data-carousel-prev]');
    const nextReview = app.querySelector('[data-carousel-next]');
    const reviewCount = app.querySelector('[data-carousel-count]');
    const slides = Array.from(reviewTrack.querySelectorAll('.review-slide'));
    const reviewMetrics = () => {
      const gap = parseFloat(getComputedStyle(reviewTrack).columnGap) || 0;
      const stride = slides[0].getBoundingClientRect().width + gap;
      const visible = Math.max(1, Math.round((reviewTrack.clientWidth + gap) / stride));
      const maximum = Math.max(0, slides.length - visible);
      const index = Math.min(maximum, Math.max(0, Math.round(reviewTrack.scrollLeft / stride)));
      return { stride, visible, maximum, index };
    };
    const updateReviewControls = () => {
      const { visible, maximum, index } = reviewMetrics();
      previousReview.disabled = index === 0;
      nextReview.disabled = index === maximum;
      reviewCount.textContent = visible > 1
        ? `${index + 1}–${Math.min(slides.length, index + visible)} / ${slides.length}`
        : `${index + 1} / ${slides.length}`;
    };
    const goToReview = (requestedIndex) => {
      const { stride, maximum } = reviewMetrics();
      const index = Math.max(0, Math.min(maximum, requestedIndex));
      reviewTrack.scrollTo({ left: Math.min(index * stride, reviewTrack.scrollWidth - reviewTrack.clientWidth), behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    };
    previousReview.addEventListener('click', () => goToReview(reviewMetrics().index - 1));
    nextReview.addEventListener('click', () => goToReview(reviewMetrics().index + 1));
    reviewTrack.addEventListener('keydown', (event) => {
      const { index, maximum } = reviewMetrics();
      const targets = { ArrowRight: index + 1, ArrowLeft: index - 1, Home: 0, End: maximum };
      if (event.key in targets) { event.preventDefault(); goToReview(targets[event.key]); }
    });
    reviewTrack.addEventListener('scroll', updateReviewControls, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(updateReviewControls).observe(reviewTrack);
    updateReviewControls();
  }
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('IntersectionObserver' in window && !reducedMotion) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { entry.target.classList.add('is-visible'); observer.unobserve(entry.target); }
      });
    }, { threshold: 0.06 });
    app.classList.add('js-motion');
    app.querySelectorAll('[data-reveal]').forEach((el) => observer.observe(el));
  }
  if ('IntersectionObserver' in window) {
    const mobileLesson = app.querySelector('.mobile-lesson');
    let firstStepVisible = true;
    const updateSticky = () => { mobileLesson.classList.toggle('is-visible', !firstStepVisible && window.scrollY > 600 && !dialog.open); };
    const observer = new IntersectionObserver((entries) => { firstStepVisible = entries[0].isIntersecting; updateSticky(); }, { threshold: 0 });
    observer.observe(app.querySelector('#first-step'));
    window.addEventListener('scroll', updateSticky, { passive: true });
    dialog.addEventListener('close', updateSticky);
  }
})();
