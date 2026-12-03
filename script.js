(() => {
  const menuButton = document.querySelector('.menu-toggle');
  const navigation = document.querySelector('.site-nav');

  menuButton.addEventListener('click', () => {
    const isOpen = menuButton.getAttribute('aria-expanded') === 'true';
    menuButton.setAttribute('aria-expanded', String(!isOpen));
    menuButton.setAttribute('aria-label', isOpen ? 'Open navigation' : 'Close navigation');
    navigation.classList.toggle('is-open', !isOpen);
  });
  navigation.addEventListener('click', event => {
    if (!event.target.closest('a')) return;
    navigation.classList.remove('is-open');
    menuButton.setAttribute('aria-expanded', 'false');
    menuButton.setAttribute('aria-label', 'Open navigation');
  });

  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const loadingScreen = document.querySelector('.loading-screen');
  if (loadingScreen && !reduceMotion) {
    const startedAt = performance.now();
    const meter = loadingScreen.querySelector('.loader-meter');
    const percentLabel = loadingScreen.querySelector('.loader-percent');
    const ring = loadingScreen.querySelector('.loader-ring-progress');
    const circumference = 276.46;
    const progress = { value: 0 };
    let closing = false;
    let fallbackTimer;
    let fallbackProgressTimer;
    const updateProgress = () => {
      const percent = Math.round(progress.value);
      percentLabel.textContent = `${percent}%`;
      meter.setAttribute('aria-valuenow', String(percent));
      ring.style.strokeDashoffset = String(circumference * (1 - progress.value / 100));
    };
    loadingScreen.hidden = false;
    document.body.classList.add('is-loading');
    updateProgress();

    if (window.gsap) {
      gsap.fromTo('.loader-center', { opacity: 0 }, {
        opacity: 1, duration: 0.55, ease: 'power2.out'
      });
      gsap.to(progress, {
        value: 88,
        duration: 1.15,
        ease: 'power1.out',
        onUpdate: updateProgress
      });
    } else {
      fallbackProgressTimer = window.setInterval(() => {
        progress.value = Math.min(88, ((performance.now() - startedAt) / 1150) * 88);
        updateProgress();
        if (progress.value >= 88) window.clearInterval(fallbackProgressTimer);
      }, 16);
    }

    const dismissLoader = () => {
      if (closing) return;
      closing = true;
      window.clearTimeout(fallbackTimer);
      window.clearInterval(fallbackProgressTimer);
      const minimumTime = 700;
      const delay = Math.max(0, minimumTime - (performance.now() - startedAt));
      window.setTimeout(() => {
        const finish = () => {
          loadingScreen.hidden = true;
          loadingScreen.classList.remove('is-leaving');
          document.body.classList.remove('is-loading');
        };
        const leave = () => {
          if (window.gsap) {
            gsap.to(loadingScreen, { autoAlpha: 0, duration: 0.3, ease: 'power1.out', onComplete: finish });
          } else {
            loadingScreen.classList.add('is-leaving');
            window.setTimeout(finish, 320);
          }
        };
        if (window.gsap) {
          gsap.killTweensOf(progress);
          gsap.to(progress, { value: 100, duration: 0.24, ease: 'power1.out', onUpdate: updateProgress, onComplete: leave });
        } else {
          progress.value = 100;
          updateProgress();
          leave();
        }
      }, delay);
    };

    fallbackTimer = window.setTimeout(dismissLoader, 2200);
    if (document.readyState === 'complete') dismissLoader();
    else window.addEventListener('load', dismissLoader, { once: true });
  }

  if (reduceMotion || !window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const isMobile = window.matchMedia('(max-width: 760px)').matches;

  // Hero entrance: the name, details, and research focus arrive in sequence.
  const hero = gsap.timeline({ defaults: { ease: 'power3.out' } });
  hero.from('.hero-in', {
    y: 24,
    opacity: 0,
    duration: isMobile ? 1.15 : 0.85,
    stagger: isMobile ? 0.2 : 0.14,
    clearProps: 'all'
  });
  hero.from('.aside-rule', { scaleX: 0, duration: 0.6 }, '-=0.25');

  // Each reveal wipes in from one edge; alternate edges for visual rhythm.
  let revealIndex = 0;
  const assignDirection = element => {
    return revealIndex++ % 2 === 0 ? 1 : -1;
  };
  const revealStates = direction => ({
    from: {
      x: direction * 56,
      opacity: 0.05,
      clipPath: direction > 0 ? 'inset(0% 100% 0% 0%)' : 'inset(0% 0% 0% 100%)'
    },
    to: {
      x: 0,
      opacity: 1,
      clipPath: 'inset(0% 0% 0% 0%)',
      duration: isMobile ? 1.2 : 0.82,
      ease: 'power2.out'
    }
  });
  const repeatOnScroll = (trigger, start, end = 'bottom 12%') => ({
    trigger,
    start,
    end,
    toggleActions: 'play reverse play reverse',
    invalidateOnRefresh: true
  });

  // Headings wipe in with alternating directions and reverse when scrolled past.
  gsap.utils.toArray('.section-heading').forEach(heading => {
    const text = [...heading.querySelectorAll('.eyebrow, h2')];
    const timeline = gsap.timeline({
      scrollTrigger: repeatOnScroll(heading, 'top 84%', 'bottom 14%')
    });
    text.forEach((element, index) => {
      const states = revealStates(assignDirection(element));
      timeline.fromTo(element, states.from, states.to, index === 0 ? 0 : '-=0.5');
    });
    timeline.fromTo(heading, { '--rule-scale': 0 }, {
      '--rule-scale': 1,
      duration: 0.75,
      ease: 'power2.out'
    }, '-=0.4');
  });

  // Reveal the actual text lines, alternating direction within each entry.
  ['.experience-item', '.research-item', '.education-item', '.learning-item', '.skill-block'].forEach(selector => {
    gsap.utils.toArray(selector).forEach(item => {
      const fragments = item.querySelectorAll('.item-date, .research-date, h3, .item-place, .workshop-title, p, li, time');
      const timeline = gsap.timeline({
        scrollTrigger: repeatOnScroll(item, 'top 90%', 'bottom 10%')
      });
      fragments.forEach((fragment, index) => {
        const states = revealStates(assignDirection(fragment));
        timeline.fromTo(fragment, states.from, states.to, index * 0.055);
      });
    });
  });

  // Section numbers move slightly against the scroll for depth and orientation.
  gsap.utils.toArray('.section-number').forEach(number => {
    gsap.fromTo(number, { y: 28, opacity: 0.35 }, {
      y: -12,
      opacity: 1,
      ease: 'none',
      scrollTrigger: {
        trigger: number.closest('.section'),
        start: 'top bottom',
        end: 'bottom top',
        scrub: isMobile ? 0.9 : 0.5
      }
    });
  });

  // Subtle parallax on the research label block.
  gsap.to('.parallax-note', {
    yPercent: -14,
    xPercent: 2,
    ease: 'none',
    scrollTrigger: {
      trigger: '.research-section',
      start: 'top bottom',
      end: 'bottom top',
      scrub: isMobile ? 1 : 0.6
    }
  });

  // Animate each metric only when it enters the viewport.
  gsap.utils.toArray('.stat strong').forEach(number => {
    const target = Number(number.dataset.count);
    const counter = { value: 0 };
    gsap.fromTo(counter, { value: 0 }, {
      value: target,
      duration: 1.4,
      ease: 'power1.out',
      onUpdate: () => { number.textContent = Math.round(counter.value).toLocaleString(); },
      scrollTrigger: repeatOnScroll(number, 'top 86%', 'bottom 14%')
    });
  });

  // Reading progress and current-section navigation state.
  gsap.to('.scroll-progress span', {
    scaleX: 1,
    ease: 'none',
    scrollTrigger: {
      trigger: document.documentElement,
      start: 'top top',
      end: 'bottom bottom',
      scrub: 0.15
    }
  });

  document.querySelectorAll('main section[id], footer[id]').forEach(section => {
    const link = navigation.querySelector(`a[href="#${section.id}"]`);
    if (!link) return;
    ScrollTrigger.create({
      trigger: section,
      start: 'top center',
      end: 'bottom center',
      onToggle: self => {
        if (self.isActive) link.setAttribute('aria-current', 'location');
        else link.removeAttribute('aria-current');
      }
    });
  });

  // Recalculate trigger positions after the browser finishes layout and loading.
  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
})();
