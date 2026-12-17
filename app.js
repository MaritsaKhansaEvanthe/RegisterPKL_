
/* ========================================
   LOGO & AVATAR
======================================== */

// LOGO_SRC ada di js/logo.js
const AVATAR_FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#DAE6D9"/><circle cx="32" cy="24" r="11" fill="#0D7A43"/><path d="M10 58c2-14 12-20 22-20s20 6 22 20z" fill="#0D7A43"/></svg>'
);

// Memasang logo
document.querySelectorAll("img[data-logo]").forEach(img => {
  if (typeof LOGO_SRC !== "undefined") {
    img.src = LOGO_SRC;
  }
});

// Memasang avatar sementara
document.querySelectorAll("img[data-avatar]").forEach(img => {
  img.src = AVATAR_FALLBACK;
  img.addEventListener("error", () => {
    img.src = AVATAR_FALLBACK;
  }, { once: true });
});


/* ========================================
   MENGGANTI DATA CONTOH DENGAN DATA DATABASE
======================================== */

function replaceStudentText(oldText, newText) {
  if (!newText) return;

  // Membaca seluruh teks di halaman
  const walker = document.createTreeWalker(
    document.body,
    NodeFilter.SHOW_TEXT
  );

  const textNodes = [];

  while (walker.nextNode()) {
    textNodes.push(walker.currentNode);
  }

  // Mengganti teks yang cocok
  textNodes.forEach(node => {
    if (node.textContent.trim() === oldText) {
      node.textContent = newText;
    }
  });
}


/* ========================================
   MENGAMBIL PROFIL SISWA DARI DATABASE
======================================== */

let profileLoading = false;

async function loadStudentProfile() {

  if (profileLoading) return;

  profileLoading = true;

  try {
    const response = await fetch("api/profil.php", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: {
        "Accept": "application/json"
      }
    });

    const result = await response.json();

    if (!response.ok || !result.success) {
      console.error("Gagal mengambil profil:", result.message);
      return;
    }

    const siswa = result.data;

    console.log("Data siswa berhasil diambil:", siswa);

    // Mengganti nama siswa
    replaceStudentText("Siti Rahmawati", siswa.nama);

    // Mengganti asal sekolah
    replaceStudentText(
      "SMK Kesehatan Bhakti Husada",
      siswa.asal_sekolah
    );

    // Mengganti jurusan
    replaceStudentText(
      "Farmasi Klinis",
      siswa.jurusan
    );

    // Mengganti unit penempatan
    replaceStudentText(
      "Instalasi Farmasi",
      siswa.unit || "Belum ditentukan"
    );

    // Memperbarui foto profil
    document.querySelectorAll("img[data-avatar]").forEach(img => {

      img.alt = "Foto profil " + siswa.nama;

      if (siswa.foto && siswa.foto.trim() !== "") {
        img.src = siswa.foto;
      } else {
        img.src = AVATAR_FALLBACK;
      }

    });

  } catch (error) {
    console.error("Kesalahan mengambil profil:", error);

  } finally {
    profileLoading = false;
  }
}


/* ========================================
   ROUTER SEDERHANA BERBASIS HASH
======================================== */

const SCREENS = [
  "splash",
  "login",
  "register",
  "dashboard",
  "absensi",
  "catatan",
  "profil",
  "rekap",
  "admin"
];

let splashTimer = null;
let currentScreen = null;

function showScreen(name) {

  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.toggle(
      "hidden",
      screen.dataset.screen !== name
    );
  });

  document.body.classList.toggle(
    "is-splash",
    name === "splash"
  );

  window.scrollTo(0, 0);

  clearTimeout(splashTimer);

  // Mengarahkan splash screen ke halaman login
  if (name === "splash") {
    splashTimer = setTimeout(() => {
      if (currentScreen === "splash") {
        location.hash = "#login";
      }
    }, 3500);
  }

  // Mengambil data profil saat dashboard atau profil dibuka
  if (name === "dashboard" || name === "profil") {
    loadStudentProfile();
  }
}


// Memeriksa halaman berdasarkan hash URL
function route() {

  const name = location.hash.replace("#", "") || "splash";

  if (!SCREENS.includes(name)) {
    return;
  }

  currentScreen = name;

  showScreen(name);
}


// Menjalankan router ketika hash berubah
window.addEventListener("hashchange", route);


// Klik splash screen untuk menuju login
const splashScreen = document.querySelector('[data-screen="splash"]');

if (splashScreen) {
  splashScreen.addEventListener("click", () => {
    location.hash = "#login";
  });
}


// Menjalankan router pertama kali
route();
