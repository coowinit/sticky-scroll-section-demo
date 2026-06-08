const menuLinks = Array.from(document.querySelectorAll(".sticky-menu a"));
const sections = Array.from(document.querySelectorAll(".content-panel"));
const mobileMenu = document.querySelector(".sticky-menu");

let activeMenuId = "";

function centerActiveMenu(link) {
  if (!link || !mobileMenu || window.innerWidth > 760) return;

  window.requestAnimationFrame(() => {
    const menuRect = mobileMenu.getBoundingClientRect();
    const linkRect = link.getBoundingClientRect();

    const scrollOffset =
      linkRect.left -
      menuRect.left -
      menuRect.width / 2 +
      linkRect.width / 2;

    mobileMenu.scrollTo({
      left: mobileMenu.scrollLeft + scrollOffset,
      behavior: "smooth",
    });
  });
}

function setActiveMenu(id) {
  if (activeMenuId === id) return;

  activeMenuId = id;
  let activeLink = null;

  menuLinks.forEach((link) => {
    const isActive = link.getAttribute("href") === `#${id}`;
    link.classList.toggle("is-active", isActive);

    if (isActive) {
      activeLink = link;
    }
  });

  centerActiveMenu(activeLink);
}

function getCurrentSection() {
  const triggerY = window.innerHeight * 0.35;
  let currentSection = sections[0];

  sections.forEach((section) => {
    const rect = section.getBoundingClientRect();

    if (rect.top <= triggerY) {
      currentSection = section;
    }
  });

  return currentSection;
}

function updateActiveOnScroll() {
  const currentSection = getCurrentSection();

  if (currentSection) {
    setActiveMenu(currentSection.id);
  }
}

function initRevealAnimation() {
  if (!("IntersectionObserver" in window)) {
    sections.forEach((section) => section.classList.add("is-visible"));
    return;
  }

  const revealObserver = new IntersectionObserver(
    (entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;

        entry.target.classList.add("is-visible");
        observer.unobserve(entry.target);
      });
    },
    {
      threshold: 0.22,
      rootMargin: "0px 0px -12% 0px",
    }
  );

  sections.forEach((section) => revealObserver.observe(section));
}

let ticking = false;

function onScroll() {
  if (!ticking) {
    window.requestAnimationFrame(() => {
      updateActiveOnScroll();
      ticking = false;
    });
    ticking = true;
  }
}

window.addEventListener("scroll", onScroll, { passive: true });
window.addEventListener("resize", () => {
  activeMenuId = "";
  updateActiveOnScroll();
});
window.addEventListener("load", () => {
  initRevealAnimation();
  updateActiveOnScroll();
});

menuLinks.forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();

    const targetSelector = link.getAttribute("href");
    const target = document.querySelector(targetSelector);

    if (!target) return;

    target.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
  });
});
