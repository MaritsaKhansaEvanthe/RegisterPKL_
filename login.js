/* ===== login ===== */

    function togglePasswordVisibility() {
      const input = document.getElementById('login-password');
      const icon = document.getElementById('eye-icon');
      const btn = document.getElementById('toggle-password');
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

    function showForgotNotice(e) {
      e.preventDefault();
      const alertBox = document.getElementById('login-alert');
      const alertText = document.getElementById('login-alert-text');
      alertBox.className = 'rounded-md bg-warning-container text-on-warning-container p-gutter-md flex items-start gap-gutter-sm';
      alertText.textContent = 'Hubungi Admin DIKLAT RSUD Margono untuk reset kata sandi akun PKL Anda.';
    }

    function showRegisterNotice(e) {
      e.preventDefault();
      const alertBox = document.getElementById('login-alert');
      const alertText = document.getElementById('login-alert-text');
      alertBox.className = 'rounded-md bg-success-container text-on-success-container p-gutter-md flex items-start gap-gutter-sm';
      alertText.textContent = 'Halaman Registrasi Siswa PKL siap ditambahkan pada langkah berikutnya.';
    }

    let isSlideVerified = false;
    const slideRange = document.getElementById('slide-range');
    const slideFill = document.getElementById('slide-fill');
    const slideThumb = document.getElementById('slide-thumb');
    const slideThumbIcon = document.getElementById('slide-thumb-icon');
    const slideLabel = document.getElementById('slide-label');
    const slideStatusBadge = document.getElementById('slide-status-badge');
    const slideTrack = document.getElementById('slide-track');

    function updateSliderUI(val) {
      const maxOffset = slideTrack.clientWidth - slideThumb.clientWidth - 8;
      const px = Math.max(0, (val / 100) * maxOffset);
      slideThumb.style.transform = `translateX(${px}px)`;
      slideFill.style.width = `${val}%`;
    }

    slideRange.addEventListener('input', function() {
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
        slideThumb.className = 'absolute left-1 top-1 bottom-1 w-10 rounded bg-success text-light-on-primary flex items-center justify-center shadow-sm pointer-events-none z-10';
        slideThumbIcon.textContent = 'check_circle';
        slideLabel.textContent = 'Terverifikasi';
        slideLabel.className = 'relative z-10 w-full text-center text-label-md text-on-success-container pointer-events-none pr-10';
        slideStatusBadge.textContent = 'Terverifikasi';
        slideStatusBadge.className = 'text-label-sm text-success font-semibold';
      }
    });

    slideRange.addEventListener('change', function() {
      if (!isSlideVerified && Number(this.value) < 95) {
        this.value = 0;
        updateSliderUI(0);
      }
    });

    document.getElementById('login-form').addEventListener('submit', function(e) {
      e.preventDefault();
      const user = document.getElementById('login-username').value.trim();
      const pass = document.getElementById('login-password').value.trim();
      const alertBox = document.getElementById('login-alert');
      const alertText = document.getElementById('login-alert-text');

      if (!user || !pass) {
        alertBox.className = 'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm';
        alertText.textContent = 'Username/email dan kata sandi wajib diisi sebelum masuk.';
        return;
      }
      if (pass.length < 6) {
        alertBox.className = 'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm';
        alertText.textContent = 'Kata sandi minimal 6 karakter.';
        return;
      }
      if (!isSlideVerified) {
        alertBox.className = 'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm';
        alertText.textContent = 'Silakan geser verifikasi keamanan ke kanan terlebih dahulu.';
        return;
      }
      location.hash = '#dashboard';
    });
