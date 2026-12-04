/* Home v3: mobile menu and the video block. Lead flow, quiz and goals stay in script.js. */
(() => {
  "use strict";

  const burger = document.querySelector(".hdr__burger");
  const menu = document.getElementById("mnav");
  const setMenu = (open) => {
    if (!burger || !menu) return;
    burger.setAttribute("aria-expanded", String(open));
    menu.hidden = !open;
  };
  burger?.addEventListener("click", () => setMenu(burger.getAttribute("aria-expanded") !== "true"));
  menu?.addEventListener("click", (event) => {
    if (event.target.closest("a, button")) setMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && menu && !menu.hidden) {
      setMenu(false);
      burger?.focus();
    }
  });

  const previews = [...document.querySelectorAll(".reel video")];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (!reduceMotion && "IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(({ target, isIntersecting }) => {
        if (isIntersecting) {
          if (!target.src) target.src = target.dataset.src || "";
          target.play().catch(() => { /* Autoplay can be blocked; the poster stays visible. */ });
        } else {
          target.pause();
        }
      });
    }, { threshold: 0.5 });
    previews.forEach((video) => observer.observe(video));
  }

  const player = document.querySelector(".player");
  const playerVideo = player?.querySelector("video");
  const canUseDialog = typeof player?.showModal === "function";

  document.querySelectorAll(".reel").forEach((reel) => {
    reel.addEventListener("click", () => {
      const src = reel.dataset.full || "";
      if (!src) return;
      if (!player || !playerVideo || !canUseDialog) {
        window.open(src, "_blank", "noopener");
        return;
      }
      playerVideo.src = src;
      player.showModal();
      playerVideo.play().catch(() => { /* The viewer can press play. */ });
    });
  });

  const closePlayer = () => {
    playerVideo?.pause();
    if (player?.open) player.close();
  };
  player?.querySelector(".player__close")?.addEventListener("click", closePlayer);
  player?.addEventListener("click", (event) => {
    if (event.target === player) closePlayer();
  });
  player?.addEventListener("close", () => {
    playerVideo?.pause();
    playerVideo?.removeAttribute("src");
    playerVideo?.load();
  });
  /* Reviews carousel: arrows, «Читать полностью» for long texts, photo viewer. */
  const reviewsTrack = document.querySelector("[data-reviews-track]");
  const scrollReviews = (direction) => {
    if (!reviewsTrack) return;
    const card = reviewsTrack.querySelector(".rv");
    const step = card ? card.getBoundingClientRect().width + 16 : reviewsTrack.clientWidth * 0.8;
    reviewsTrack.scrollBy({ left: direction * step, behavior: reduceMotion ? "auto" : "smooth" });
  };
  document.querySelector("[data-reviews-prev]")?.addEventListener("click", () => scrollReviews(-1));
  document.querySelector("[data-reviews-next]")?.addEventListener("click", () => scrollReviews(1));

  document.querySelectorAll(".rv__text").forEach((text) => {
    if (text.scrollHeight <= text.clientHeight + 2) return;
    const toggle = document.createElement("button");
    toggle.type = "button";
    toggle.className = "rv__toggle";
    toggle.textContent = "Читать полностью";
    toggle.setAttribute("aria-expanded", "false");
    toggle.addEventListener("click", () => {
      const open = text.classList.toggle("is-open");
      toggle.textContent = open ? "Свернуть" : "Читать полностью";
      toggle.setAttribute("aria-expanded", String(open));
    });
    text.after(toggle);
  });

  const viewer = document.querySelector(".rv-viewer");
  const viewerImg = viewer?.querySelector("img");
  let viewerPhotos = [];
  let viewerIndex = 0;
  const showPhoto = (index) => {
    if (!viewerImg || !viewerPhotos.length) return;
    viewerIndex = (index + viewerPhotos.length) % viewerPhotos.length;
    viewerImg.src = viewerPhotos[viewerIndex];
    viewer.classList.toggle("is-single", viewerPhotos.length < 2);
  };
  document.querySelectorAll("[data-review-photo]").forEach((button) => {
    button.addEventListener("click", () => {
      const list = button.closest("[data-review-photos]")?.dataset.reviewPhotos.split(" ").filter(Boolean) || [];
      if (!viewer || typeof viewer.showModal !== "function") {
        window.open(list[Number(button.dataset.reviewPhoto)] || "", "_blank", "noopener");
        return;
      }
      viewerPhotos = list;
      showPhoto(Number(button.dataset.reviewPhoto) || 0);
      viewer.showModal();
    });
  });
  viewer?.querySelector(".rv-viewer__prev")?.addEventListener("click", () => showPhoto(viewerIndex - 1));
  viewer?.querySelector(".rv-viewer__next")?.addEventListener("click", () => showPhoto(viewerIndex + 1));
  viewer?.querySelector(".player__close")?.addEventListener("click", () => viewer.close());
  viewer?.addEventListener("click", (event) => { if (event.target === viewer) viewer.close(); });
  viewer?.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") showPhoto(viewerIndex - 1);
    if (event.key === "ArrowRight") showPhoto(viewerIndex + 1);
  });
})();
