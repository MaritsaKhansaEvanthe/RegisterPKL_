/* ========================================
   LOGIN SISWA SIMPEL PKL
   Menghubungkan login ke PHP
======================================== */


/* ===== LIHAT PASSWORD ===== */

function togglePasswordVisibility() {
  const input = document.getElementById('login-password');
  const icon = document.getElementById('eye-icon');
  const btn = document.getElementById('toggle-password');

  if (!input || !icon || !btn) return;

  if (input.type === 'password') {
    input.type = 'text';
    icon.textContent = 'visibility_off';
    btn.setAttribute('aria-label', 'Sembunyikan kata sandi');
  } else {
    input.type = 'password';
    icon.textContent = 'visibility';
    btn.setAttribute('aria-label', 'Lihat kata sandi');
  }
}


/* ===== PESAN LUPA PASSWORD ===== */

function showForgotNotice(e) {
  e.preventDefault();

  const alertBox = document.getElementById('login-alert');
  const alertText = document.getElementById('login-alert-text');

  if (!alertBox || !alertText) return;

  alertBox.className =
    'rounded-md bg-warning-container text-on-warning-container p-gutter-md flex items-start gap-gutter-sm';

  alertText.textContent =
    'Hubungi Admin DIKLAT RSUD Margono untuk reset kata sandi akun PKL Anda.';
}


/* ===== PESAN REGISTRASI ===== */

function showRegisterNotice(e) {
  e.preventDefault();
  window.location.hash = '#register';
}


/* ===== PESAN ERROR LOGIN ===== */

function showLoginError(message) {
  const alertBox = document.getElementById('login-alert');
  const alertText = document.getElementById('login-alert-text');

  if (!alertBox || !alertText) return;

  alertBox.className =
    'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm';

  alertText.textContent = message;
}


/* ===== SLIDER VERIFIKASI ===== */

let isSlideVerified = false;

const slideRange = document.getElementById('slide-range');
const slideFill = document.getElementById('slide-fill');
const slideThumb = document.getElementById('slide-thumb');
const slideThumbIcon = document.getElementById('slide-thumb-icon');
const slideLabel = document.getElementById('slide-label');
const slideStatusBadge = document.getElementById('slide-status-badge');
const slideTrack = document.getElementById('slide-track');


function updateSliderUI(val) {
  if (!slideTrack || !slideThumb || !slideFill) return;

  const maxOffset =
    slideTrack.clientWidth - slideThumb.clientWidth - 8;

  const px = Math.max(0, (val / 100) * maxOffset);

  slideThumb.style.transform = `translateX(${px}px)`;
  slideFill.style.width = `${val}%`;
}


if (slideRange) {

  slideRange.addEventListener('input', function () {

    if (isSlideVerified) {
      this.value = 100;
      return;
    }

    const val = Number(this.value);

    updateSliderUI(val);

    if (val >= 95) {

      isSlideVerified = true;
      this.value = 100;
      this.disabled = true;

      updateSliderUI(100);

      if (slideThumb) {
        slideThumb.className =
          'absolute left-1 top-1 bottom-1 w-10 rounded bg-success text-light-on-primary flex items-center justify-center shadow-sm pointer-events-none z-10';
      }

      if (slideThumbIcon) {
        slideThumbIcon.textContent = 'check_circle';
      }

      if (slideLabel) {
        slideLabel.textContent = 'Terverifikasi';
        slideLabel.className =
          'relative z-10 w-full text-center text-label-md text-on-success-container pointer-events-none pr-10';
      }

      if (slideStatusBadge) {
        slideStatusBadge.textContent = 'Terverifikasi';
        slideStatusBadge.className =
          'text-label-sm text-success font-semibold';
      }
    }
  });


  slideRange.addEventListener('change', function () {

    if (!isSlideVerified && Number(this.value) < 95) {
      this.value = 0;
      updateSliderUI(0);
    }

  });

}


/* ===== PROSES LOGIN ===== */

const loginForm = document.getElementById('login-form');

if (loginForm) {

  loginForm.addEventListener('submit', async function (e) {

    e.preventDefault();

    const user = document
      .getElementById('login-username').value.trim();

    const pass = document
      .getElementById('login-password').value;

    const submitButton = loginForm.querySelector(
      'button[type="submit"], input[type="submit"]'
    );

    if (!user || !pass) {
      showLoginError(
        'Username/email dan kata sandi wajib diisi sebelum masuk.'
      );
      return;
    }

    if (pass.length < 6) {
      showLoginError(
        'Kata sandi minimal 6 karakter.'
      );
      return;
    }

    if (!isSlideVerified) {
      showLoginError(
        'Silakan geser verifikasi keamanan ke kanan terlebih dahulu.'
      );
      return;
    }

    try {

      // Menonaktifkan tombol selama proses login
      if (submitButton) {
        submitButton.disabled = true;
        submitButton.dataset.oldText =
          submitButton.textContent;

        submitButton.textContent = 'Memeriksa...';
      }

      // Mengirim username/email dan password ke PHP
      const response = await fetch('api/login.php', {
        method: 'POST',
        credentials: 'same-origin',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          username: user,
          password: pass
        })
      });

      const hasil = await response.json();

      // Memeriksa hasil login dari server
      if (!response.ok || !hasil.success) {
        throw new Error(
          hasil.message || 'Login gagal.'
        );
      }

      // Menyimpan nama akun & role
      sessionStorage.setItem('namaSiswa', hasil.data.nama || '');
      sessionStorage.setItem('role', hasil.data.role || '');

      // Mengarahkan sesuai jenis akun di SPA hash (#admin / #dashboard)
      if (hasil.data.role === 'admin') {
        window.location.hash = '#admin';
      } else if (hasil.data.role === 'siswa') {
        window.location.hash = '#dashboard';
      } else if (hasil.data.redirect) {
        window.location.href = hasil.data.redirect;
      } else {
        showLoginError('Jenis akun tidak dikenali.');
      }

    } catch (error) {

      console.error('Login error:', error);

      showLoginError(
        error.message ||
        'Tidak dapat menghubungi server. Periksa koneksi localhost.'
      );

    } finally {

      if (submitButton) {
        submitButton.disabled = false;

        submitButton.textContent =
          submitButton.dataset.oldText || 'Masuk';
      }

    }

  });

}