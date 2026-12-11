
/* ========================================
   ABSENSI SIMPEL PKL
   Menghubungkan absensi ke database PHP
======================================== */

// Menentukan jenis absensi
let currentAttendanceType = 'Masuk';

// Menyimpan timer simulasi Face ID
let scanTimer = null;

// ========================================
// JAM DIGITAL
// ========================================

function updateClock() {
  const clock = document.getElementById('live-clock');

  if (!clock) return;

  const now = new Date();
  const pad = n => String(n).padStart(2, '0');

  clock.textContent =
    `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} WIB`;
}

// Memperbarui jam setiap detik
setInterval(updateClock, 1000);
updateClock();


// ========================================
// MEMBUKA MODAL FACE ID
// ========================================

function openFaceIdModal(type) {

  currentAttendanceType = type;

  document.getElementById('faceid-type-badge').textContent =
    'Absen ' + type;

  document.getElementById('faceid-status-icon').textContent =
    'center_focus_strong';

  document.getElementById('faceid-status-icon').className =
    'material-symbols-outlined text-[18px] text-light-primary';

  document.getElementById('faceid-status-text').textContent =
    'Memindai wajah (Face ID)...';

  document.getElementById('faceid-icon').textContent = 'face';

  document.getElementById('faceid-notes').value = '';

  document.getElementById('faceid-modal').classList.remove('hidden');

  if (scanTimer) {
    clearTimeout(scanTimer);
  }

  // Simulasi tampilan proses pemindaian
  scanTimer = setTimeout(() => {

    document.getElementById('faceid-status-icon').textContent =
      'verified_user';

    document.getElementById('faceid-status-icon').className =
      'material-symbols-outlined text-[18px] text-success';

    document.getElementById('faceid-status-text').textContent =
      'Pemeriksaan simulasi selesai';

    document.getElementById('faceid-icon').textContent =
      'check_circle';

  }, 1200);
}


// ========================================
// MENUTUP MODAL FACE ID
// ========================================

function closeFaceIdModal() {

  if (scanTimer) {
    clearTimeout(scanTimer);
  }

  document.getElementById('faceid-modal').classList.add('hidden');
}


// ========================================
// MENYIMPAN ABSENSI KE DATABASE
// ========================================

async function saveAttendance() {

  const notes = document.getElementById('faceid-notes').value.trim();

  const button = document.querySelector(
    '#faceid-modal button[onclick="saveAttendance()"]'
  );

  try {

    // Mencegah tombol diklik berulang kali
    if (button) {
      button.disabled = true;
      button.textContent = 'Menyimpan...';
    }

    // Mengirim data ke API PHP
    const response = await fetch('api/absensi.php', {

      method: 'POST',

      headers: {
        'Content-Type': 'application/json'
      },

      credentials: 'same-origin',

      body: JSON.stringify({
        jenis: currentAttendanceType
      })

    });

    const result = await response.json();

    // Memeriksa hasil penyimpanan
    if (!response.ok || !result.success) {
      throw new Error(
        result.message || 'Absensi gagal disimpan.'
      );
    }

    // Menutup modal setelah berhasil
    closeFaceIdModal();

    const nowText = document.getElementById('live-clock').textContent;

    // Menampilkan modal sukses
    document.getElementById('success-detail').textContent =
      `Absen ${currentAttendanceType} berhasil disimpan ke database.`;

    document.getElementById('success-time').textContent =
      result.data.jam + ' WIB';

    document.getElementById('success-modal').classList.remove('hidden');

    // Menampilkan notifikasi pada halaman absensi
    const fb = document.getElementById('absensi-feedback');
    const fbText = document.getElementById('absensi-feedback-text');

    fb.classList.remove('hidden');

    fbText.textContent =
      `Absen ${currentAttendanceType} berhasil disimpan pada ${result.data.jam} WIB.`;

    // Memperbarui status absensi masuk
    const badge = document.getElementById('today-status-badge');

    if (currentAttendanceType === 'Masuk') {

      document.getElementById('checkin-time').textContent =
        result.data.jam.slice(0, 5) + ' WIB';

      badge.innerHTML = `
                <span class="material-symbols-outlined text-[14px]">
                    check_circle
                </span>
                <span data-design-text-token="label-sm" class="text-label-sm">
                    Sudah Masuk
                </span>
            `;

    } else {

      badge.innerHTML = `
                <span class="material-symbols-outlined text-[14px]">
                    task_alt
                </span>
                <span data-design-text-token="label-sm" class="text-label-sm">
                    Selesai Dinas
                </span>
            `;

    }

  } catch (error) {

    // Menampilkan pesan jika gagal
    alert(error.message);

  } finally {

    // Mengaktifkan tombol kembali
    if (button) {
      button.disabled = false;
      button.textContent = 'Verifikasi & Simpan';
    }

  }
}


// ========================================
// MENUTUP MODAL SUKSES
// ========================================

function closeSuccessModal() {

  document.getElementById('success-modal').classList.add('hidden');

}


// ========================================
// FORM PENGAJUAN IZIN
// ========================================

function toggleLeaveForm() {

  document.getElementById('leave-form').classList.toggle('hidden');

}

function submitLeave(e) {

  e.preventDefault();

  document.getElementById('leave-form').classList.add('hidden');

  const fb = document.getElementById('absensi-feedback');
  const fbText = document.getElementById('absensi-feedback-text');

  fb.classList.remove('hidden');

  fbText.textContent =
    'Form izin belum terhubung ke database.';

}


// ========================================
// LOKASI GPS
// ========================================

function refreshLocation() {

  const badge = document.getElementById('gps-radius-badge');
  const coords = document.getElementById('gps-coords');

  badge.textContent = 'Lokasi belum diperiksa';
  coords.textContent = 'Menunggu pemeriksaan GPS';

}
