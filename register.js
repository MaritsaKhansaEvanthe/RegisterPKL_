/* ===== register ===== */

    function toggleRegPassword() {
      const input = document.getElementById('reg-password');
      const icon = document.getElementById('reg-eye-icon');
      const btn = document.getElementById('toggle-reg-pass');
      if (input.type === 'password') {
        input.type = 'text';
        icon.textContent = 'visibility_off';
        btn.setAttribute('aria-label', 'Sembunyikan password');
      } else {
        input.type = 'password';
        icon.textContent = 'visibility';
        btn.setAttribute('aria-label', 'Lihat password');
      }
    }

    function updateRuleBadge(id, passed) {
      const el = document.getElementById(id);
      const icon = el.querySelector('.material-symbols-outlined');
      if (passed) {
        el.className = 'inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container text-label-sm';
        icon.textContent = 'check_circle';
      } else {
        el.className = 'inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-label-sm';
        icon.textContent = 'radio_button_unchecked';
      }
    }

    function checkPasswordRules() {
      const pass = document.getElementById('reg-password').value;
      updateRuleBadge('rule-len', pass.length >= 6);
      updateRuleBadge('rule-upper', /[A-Z]/.test(pass));
      updateRuleBadge('rule-lower', /[a-z]/.test(pass));
    }

    document.getElementById('register-form').addEventListener('submit', function(e) {
      e.preventDefault();
      const name = document.getElementById('reg-name').value.trim();
      const nisn = document.getElementById('reg-nisn').value.trim();
      const induk = document.getElementById('reg-induk').value.trim();
      const phone = document.getElementById('reg-phone').value.trim();
      const address = document.getElementById('reg-address').value.trim();
      const school = document.getElementById('reg-school').value.trim();
      const major = document.getElementById('reg-major').value.trim();
      const email = document.getElementById('reg-email').value.trim();
      const pass = document.getElementById('reg-password').value;
      const alertBox = document.getElementById('reg-alert');
      const alertIcon = document.getElementById('reg-alert-icon');
      const alertText = document.getElementById('reg-alert-text');

      if (!name || !nisn || !induk || !phone || !address || !school || !major || !email || !pass) {
        alertBox.className = 'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm';
        alertIcon.textContent = 'error';
        alertText.textContent = 'Mohon lengkapi seluruh data registrasi PKL.';
        return;
      }
      if (pass.length < 6 || !/[A-Z]/.test(pass) || !/[a-z]/.test(pass)) {
        alertBox.className = 'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm';
        alertIcon.textContent = 'error';
        alertText.textContent = 'Password minimal 6 karakter dan wajib mengandung huruf besar dan huruf kecil.';
        return;
      }

      alertBox.className = 'rounded-md bg-success-container text-on-success-container p-gutter-md flex items-start gap-gutter-sm';
      alertIcon.textContent = 'check_circle';
      alertText.textContent = `Registrasi berhasil untuk ${name}! ID PKL-2026-0002 telah dibuat. Silakan masuk menggunakan email dan password Anda.`;
    });
