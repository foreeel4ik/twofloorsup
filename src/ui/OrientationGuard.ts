export function initOrientationGuard(): void {
  const overlay = document.getElementById('rotate-overlay');
  const dismissBtn = document.getElementById('rotate-dismiss');
  if (!overlay) return;

  let dismissed = false;

  const updateOverlay = () => {
    const isPortraitPhone =
      !dismissed &&
      window.innerHeight > window.innerWidth &&
      window.innerWidth < 680 &&
      window.matchMedia('(pointer: coarse)').matches;
    overlay.classList.toggle('hidden', !isPortraitPhone);
  };

  dismissBtn?.addEventListener('click', () => {
    dismissed = true;
    overlay.classList.add('hidden');
  });

  window.addEventListener('resize', updateOverlay);
  window.addEventListener('orientationchange', updateOverlay);
  updateOverlay();
}
