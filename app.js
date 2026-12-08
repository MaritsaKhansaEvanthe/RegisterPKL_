/* ===== logo & avatar (satu salinan, dipakai di semua layar) ===== */
// LOGO_SRC ada di js/logo.js
const AVATAR_FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#DAE6D9"/><circle cx="32" cy="24" r="11" fill="#0D7A43"/><path d="M10 58c2-14 12-20 22-20s20 6 22 20z" fill="#0D7A43"/></svg>');
document.querySelectorAll('img[data-logo]').forEach(i => i.src = LOGO_SRC);
document.querySelectorAll('img[data-avatar]').forEach(i => {
  i.src = AVATAR_FALLBACK;
  i.addEventListener('error', () => { i.src = AVATAR_FALLBACK; }, { once: true });
});

/* ===== router sederhana berbasis hash ===== */
const SCREENS = ['splash','login','register','dashboard','absensi','catatan','profil','rekap'];
let splashTimer = null;
function showScreen(name) {
  document.querySelectorAll('.screen').forEach(s => s.classList.toggle('hidden', s.dataset.screen !== name));
  document.body.classList.toggle('is-splash', name === 'splash');
  window.scrollTo(0, 0);
  clearTimeout(splashTimer);
  if (name === 'splash') splashTimer = setTimeout(() => { if (currentScreen === 'splash') location.hash = '#login'; }, 3500);
}
let currentScreen = null;
function route() {
  const name = location.hash.replace('#', '') || 'splash';
  if (!SCREENS.includes(name)) return;
  currentScreen = name;
  showScreen(name);
}
window.addEventListener('hashchange', route);
document.querySelector('[data-screen="splash"]').addEventListener('click', () => { location.hash = '#login'; });
route();
