
/* ========================================
   REGISTER SISWA SIMPEL PKL
   Menghubungkan form registrasi ke PHP
======================================== */


/* ===== REGISTER PASSWORD ===== */

function toggleRegPassword() {
    const input = document.getElementById('reg-password');
    const icon = document.getElementById('reg-eye-icon');
    const btn = document.getElementById('toggle-reg-pass');

    if (!input || !icon || !btn) return;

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


/* ===== VALIDASI PASSWORD ===== */

function updateRuleBadge(id, passed) {
    const el = document.getElementById(id);
    if (!el) return;

    const icon = el.querySelector('.material-symbols-outlined');
    if (!icon) return;

    if (passed) {
        el.className = 'inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container text-label-sm';
        icon.textContent = 'check_circle';
    } else {
        el.className = 'inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-label-sm';
        icon.textContent = 'radio_button_unchecked';
    }
}

function checkPasswordRules() {
    const input = document.getElementById('reg-password');
    if (!input) return;

    const pass = input.value;

    updateRuleBadge('rule-len', pass.length >= 6);
    updateRuleBadge('rule-upper', /[A-Z]/.test(pass));
    updateRuleBadge('rule-lower', /[a-z]/.test(pass));
}


/* ===== POPUP REGISTRASI BERHASIL ===== */

function showRegisterSuccess() {
    const oldModal = document.getElementById('register-success-modal');

    if (oldModal) oldModal.remove();

    const modal = document.createElement('div');
    modal.id = 'register-success-modal';

    Object.assign(modal.style, {
        position: 'fixed',
        top: '0',
        left: '0',
        right: '0',
        bottom: '0',
        width: '100%',
        height: '100%',
        background: 'rgba(0, 0, 0, 0.45)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
        boxSizing: 'border-box',
        zIndex: '999999'
    });

    modal.innerHTML = `
        <div style="
            width: 100%;
            max-width: 280px;
            background: #FFFFFF;
            border-radius: 16px;
            padding: 24px 20px;
            text-align: center;
            box-shadow: 0 8px 30px rgba(0,0,0,0.18);
            box-sizing: border-box;
            font-family: Arial, sans-serif;
        ">

            <div style="
                width: 52px;
                height: 52px;
                margin: 0 auto 14px;
                border-radius: 50%;
                background: #DCFCE7;
                color: #006633;
                display: flex;
                align-items: center;
                justify-content: center;
                font-size: 30px;
                font-weight: bold;
            ">
                ✓
            </div>

            <h3 style="
                margin: 0 0 8px;
                font-size: 18px;
                color: #005F32;
                font-weight: bold;
            ">
                Registrasi Berhasil!
            </h3>

            <p style="
                margin: 0 0 20px;
                font-size: 14px;
                color: #555555;
                line-height: 1.5;
            ">
                Akun kamu berhasil didaftarkan.
            </p>

            <button
                type="button"
                id="register-success-ok"
                style="
                    width: 100%;
                    padding: 12px;
                    border: none;
                    border-radius: 9px;
                    background: #006633;
                    color: #FFFFFF;
                    font-size: 14px;
                    font-weight: bold;
                    cursor: pointer;
                "
            >
                OK
            </button>

        </div>
    `;

    document.body.appendChild(modal);

    document.getElementById('register-success-ok')
        .addEventListener('click', closeRegisterSuccess);
}


/* ===== TUTUP POPUP DAN KEMBALI KE LOGIN ===== */

function closeRegisterSuccess() {
    const modal = document.getElementById('register-success-modal');

    if (modal) {
        modal.remove();
    }

    window.location.hash = '#login';
}


/* ===== PESAN VALIDASI ===== */

function showRegisterError(message) {
    const alertBox = document.getElementById('reg-alert');
    const alertIcon = document.getElementById('reg-alert-icon');
    const alertText = document.getElementById('reg-alert-text');

    if (!alertBox || !alertIcon || !alertText) return;

    alertBox.className =
        'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm';

    alertIcon.textContent = 'error';
    alertText.textContent = message;
}


/* ===== SUBMIT REGISTRASI ===== */

const registerForm = document.getElementById('register-form');

if (registerForm) {

    registerForm.addEventListener('submit', async function (e) {

        e.preventDefault();

        const name = document.getElementById('reg-name').value.trim();
        const nisn = document.getElementById('reg-nisn').value.trim();
        const induk = document.getElementById('reg-induk').value.trim();
        const phone = document.getElementById('reg-phone').value.trim();
        const address = document.getElementById('reg-address').value.trim();
        const school = document.getElementById('reg-school').value.trim();
        const major = document.getElementById('reg-major').value.trim();
        const unit = document.getElementById('reg-unit').value.trim();
        const start = document.getElementById('reg-start').value;
        const end = document.getElementById('reg-end').value;
        const email = document.getElementById('reg-email').value.trim();
        const pass = document.getElementById('reg-password').value;

        const submitButton = registerForm.querySelector(
            'button[type="submit"], input[type="submit"]'
        );

        const alertBox = document.getElementById('reg-alert');

        // Memeriksa seluruh data
        if (
            !name || !nisn || !induk || !phone ||
            !address || !school || !major || !unit ||
            !start || !end || !email || !pass
        ) {
            showRegisterError(
                'Mohon lengkapi seluruh data registrasi PKL.'
            );
            return;
        }

        // Memeriksa format email
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            showRegisterError('Format email tidak valid.');
            return;
        }

        // Memeriksa password
        if (
            pass.length < 6 ||
            !/[A-Z]/.test(pass) ||
            !/[a-z]/.test(pass)
        ) {
            showRegisterError(
                'Password minimal 6 karakter dan wajib mengandung huruf besar dan huruf kecil.'
            );
            return;
        }

        // Memeriksa periode PKL
        if (new Date(end) < new Date(start)) {
            showRegisterError(
                'Tanggal selesai PKL tidak boleh sebelum tanggal mulai.'
            );
            return;
        }

        // Menyiapkan data untuk dikirim ke PHP
        const dataRegistrasi = {
            nama: name,
            nisn: nisn,
            nis: induk,
            no_hp: phone,
            alamat: address,
            asal_sekolah: school,
            jurusan: major,
            unit: unit,
            tanggal_mulai: start,
            tanggal_selesai: end,
            email: email,
            password: pass
        };

        try {

            // Mencegah tombol ditekan berulang kali
            if (submitButton) {
                submitButton.disabled = true;
                submitButton.dataset.oldText =
                    submitButton.textContent;

                submitButton.textContent = 'Memproses...';
            }

            if (alertBox) {
                alertBox.className = 'hidden';
            }

            // Mengirim data ke PHP
            const response = await fetch('api/register.php', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(dataRegistrasi)
            });

            const hasil = await response.json();

            // Memeriksa hasil dari PHP
            if (!response.ok || !hasil.success) {
                throw new Error(
                    hasil.message || 'Registrasi gagal. Silakan coba lagi.'
                );
            }

            // Popup hanya muncul jika database berhasil menyimpan data
            showRegisterSuccess();

        } catch (error) {

            console.error('Registrasi error:', error);

            showRegisterError(
                error.message ||
                'Tidak dapat menghubungi server. Periksa koneksi localhost.'
            );

        } finally {

            // Mengaktifkan kembali tombol
            if (submitButton) {
                submitButton.disabled = false;
                submitButton.textContent =
                    submitButton.dataset.oldText || 'Daftar';
            }

        }

    });

}
