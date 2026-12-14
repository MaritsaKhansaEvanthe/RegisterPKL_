/* ========================================
   LOGO & AVATAR
======================================== */

const AVATAR_FALLBACK = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" fill="#DAE6D9"/><circle cx="32" cy="24" r="11" fill="#0D7A43"/><path d="M10 58c2-14 12-20 22-20s20 6 22 20z" fill="#0D7A43"/></svg>'
);

document.querySelectorAll("img[data-logo]").forEach(img => {
  if (typeof LOGO_SRC !== "undefined") img.src = LOGO_SRC;
});

document.querySelectorAll("img[data-avatar]").forEach(img => {
  img.src = AVATAR_FALLBACK;
  img.addEventListener("error", () => { img.src = AVATAR_FALLBACK; }, { once: true });
});


/* ========================================
   DATA CONTOH YANG DIGANTI DATA DATABASE
======================================== */

const SAMPLES = {
  nama:           "Siti Rahmawati",
  namaUnderscore: "Siti_Rahmawati",
  sekolah:        "SMK Kesehatan Bhakti Husada",
  jurusan:        "Farmasi Klinis",
  unit:           "Instalasi Farmasi",
  idpkl:          "PKL-2026-0001",
  email:          "siti.rahma@smkkesehatan.sch.id",
  periode:        "01 Okt – 31 Des 2026",
  pembimbing:     "Apt. Budi Santoso"
};

// Yang paling panjang diganti duluan supaya tidak saling tabrakan
const SAMPLE_KEYS = Object.keys(SAMPLES)
  .sort((a, b) => SAMPLES[b].length - SAMPLES[a].length);

const studentNodes = [];

function collectStudentNodes() {
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);

  while (walker.nextNode()) {
    const node = walker.currentNode;
    if (!node.parentElement) continue;
    const tag = node.parentElement.tagName;
    if (tag === "SCRIPT" || tag === "STYLE") continue;

    const text = node.textContent;
    if (SAMPLE_KEYS.some(k => text.includes(SAMPLES[k]))) {
      studentNodes.push({ node: node, original: text });
    }
  }
}

function renderStudentText(values) {
  studentNodes.forEach(item => {
    let t = item.original;
    SAMPLE_KEYS.forEach(k => {
      if (values[k]) t = t.split(SAMPLES[k]).join(values[k]);
    });
    item.node.textContent = t;
  });
}

function resetStudentText() {
  studentNodes.forEach(item => { item.node.textContent = item.original; });

  document.querySelectorAll("img[data-avatar]").forEach(img => {
    img.src = AVATAR_FALLBACK;
    img.alt = "Foto profil";
  });
}

collectStudentNodes();


/* ========================================
   BERSIHKAN ISIAN CONTOH DI FORM
======================================== */

function clearLoginForm() {
  const u = document.getElementById("login-username");
  const p = document.getElementById("login-password");
  if (u) u.value = "";
  if (p) p.value = "";
}

function setUnitInput(unit) {
  const el = document.getElementById("act-unit");
  if (el) el.value = unit || "";
}

// Form login dikosongkan saat halaman pertama dibuka
clearLoginForm();


/* ========================================
   BANTUAN FORMAT DATA
======================================== */

function pick(obj, keys) {
  for (const k of keys) {
    if (obj[k] !== undefined && obj[k] !== null && String(obj[k]).trim() !== "") {
      return String(obj[k]).trim();
    }
  }
  return "";
}

const BULAN = ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"];

function formatTanggal(str) {
  const d = new Date(str);
  if (isNaN(d)) return "";
  return String(d.getDate()).padStart(2, "0") + " " + BULAN[d.getMonth()];
}

function formatPeriode(mulai, selesai) {
  const a = new Date(mulai), b = new Date(selesai);
  if (isNaN(a) || isNaN(b)) return "";
  return formatTanggal(mulai) + " – " + formatTanggal(selesai) + " " + b.getFullYear();
}


/* ========================================
   MENGAMBIL PROFIL SISWA DARI DATABASE
======================================== */

let profileLoading = false;

function applyStudentData(siswa) {

  const nama = pick(siswa, ["nama", "Nama"]);

  let idpkl = pick(siswa, ["id_pkl", "kode_pkl", "no_pkl", "kode", "IdPKL"]);
  if (!idpkl) {
    const idSiswa = pick(siswa, ["id_siswa", "IdSiswa", "id"]);
    if (idSiswa) {
      idpkl = "PKL-" + new Date().getFullYear() + "-" + String(idSiswa).padStart(4, "0");
    }
  }

  const mulai   = pick(siswa, ["tanggal_mulai", "tgl_mulai", "periode_mulai", "mulai", "TglMulai"]);
  const selesai = pick(siswa, ["tanggal_selesai", "tgl_selesai", "periode_selesai", "selesai", "TglSelesai"]);
  const unit    = pick(siswa, ["unit", "unit_penempatan", "Unit"]) || "Belum ditentukan";

  const values = {
    nama:           nama,
    namaUnderscore: nama.replace(/\s+/g, "_"),
    sekolah:        pick(siswa, ["asal_sekolah", "sekolah", "AsalSekolah"]) || "-",
    jurusan:        pick(siswa, ["jurusan", "Jurusan"]) || "-",
    unit:           unit,
    idpkl:          idpkl || "-",
    email:          pick(siswa, ["email", "Email", "username"]) || "-",
    periode:        (mulai && selesai) ? formatPeriode(mulai, selesai) : "-",
    pembimbing:     pick(siswa, ["pembimbing", "pembimbing_lapangan", "Pembimbing"]) || "Belum ditentukan"
  };

  renderStudentText(values);
  setUnitInput(unit === "Belum ditentukan" ? "" : unit);

  document.querySelectorAll("img[data-avatar]").forEach(img => {
    img.alt = "Foto profil " + nama;
    img.src = (siswa.foto && siswa.foto.trim() !== "") ? siswa.foto : AVATAR_FALLBACK;
  });
}

async function loadStudentProfile() {

  if (profileLoading) return;
  profileLoading = true;

  // Nama dari login langsung ditampilkan dulu
  const namaLogin = sessionStorage.getItem("namaSiswa");
  if (namaLogin) {
    renderStudentText({
      nama: namaLogin,
      namaUnderscore: namaLogin.replace(/\s+/g, "_")
    });
  }

  try {
    const response = await fetch("api/profil.php", {
      method: "GET",
      credentials: "same-origin",
      cache: "no-store",
      headers: { "Accept": "application/json" }
    });

    // Belum login / session habis
    if (response.status === 401) {
      location.hash = "#login";
      return;
    }

    const result = await response.json();

    if (!response.ok || !result.success) {
      console.error("Gagal mengambil profil:", result.message);
      return;
    }

    console.log("Data siswa dari server:", result.data);

    applyStudentData(result.data);

  } catch (error) {
    console.error("Kesalahan mengambil profil:", error);

  } finally {
    profileLoading = false;
  }
}


/* ========================================
   LOGOUT: HAPUS SESSION & DATA LAMA
======================================== */

function doLogout() {
  sessionStorage.removeItem("namaSiswa");
  resetStudentText();
  clearLoginForm();

  fetch("api/logout.php", {
    method: "POST",
    credentials: "same-origin"
  }).catch(() => {});
}


/* ========================================
   ROUTER SEDERHANA BERBASIS HASH
======================================== */

const SCREENS = [
  "splash", "login", "register", "dashboard",
  "absensi", "catatan", "profil", "rekap"
];

let splashTimer = null;
let currentScreen = null;

function showScreen(name) {

  document.querySelectorAll(".screen").forEach(screen => {
    screen.classList.toggle("hidden", screen.dataset.screen !== name);
  });

  document.body.classList.toggle("is-splash", name === "splash");

  window.scrollTo(0, 0);

  clearTimeout(splashTimer);

  if (name === "splash") {
    splashTimer = setTimeout(() => {
      if (currentScreen === "splash") location.hash = "#login";
    }, 3500);
  }

  // Halaman login = keluar dari akun sebelumnya
  if (name === "login") {
    doLogout();
  }

  // Halaman siswa = ambil data profil
  if (["dashboard", "absensi", "catatan", "profil", "rekap"].includes(name)) {
    loadStudentProfile();
  }
}

function route() {
  const name = location.hash.replace("#", "") || "splash";
  if (!SCREENS.includes(name)) return;
  currentScreen = name;
  showScreen(name);
}

window.addEventListener("hashchange", route);

const splashScreen = document.querySelector('[data-screen="splash"]');
if (splashScreen) {
  splashScreen.addEventListener("click", () => { location.hash = "#login"; });
}

route();