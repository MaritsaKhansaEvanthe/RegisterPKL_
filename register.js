
<<<<<<< HEAD
/* =====================================================
   REGISTER + REAL-TIME FACE DETECTION
   SIMPEL PKL - MediaPipe Face Detector
===================================================== */

// KAMERA
let registerFaceStream = null;
let registerFaceDetector = null;
let registerDetec/* =====================================================
   REGISTER + REAL-TIME FACE DETECTION
   SIMPEL PKL - MediaPipe Face Detector
===================================================== */

// KAMERA
let registerFaceStream = null;
let registerFaceDetector = null;
let registerDetectionAnimation = null;
let registerFaceDetected = false;
let registerDetectorLoading = false;

// ELEMEN HTML
const registerFaceVideo = document.getElementById('register-camera');
const registerCameraPlaceholder = document.getElementById('register-camera-placeholder');
const startRegisterCameraBtn = document.querySelector('[onclick="startRegisterCamera()"]');
const registerCameraStatus = document.getElementById('register-camera-status');
const faceConsent = document.getElementById('face-consent');
const registerForm = document.getElementById('register-form');


/* =====================================================
   TOGGLE PASSWORD
===================================================== */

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


/* =====================================================
   VALIDASI PASSWORD
===================================================== */

function updateRuleBadge(id, passed) {
    const el = document.getElementById(id);
    if (!el) return;

    const icon = el.querySelector('.material-symbols-outlined');
    if (!icon) return;

    if (passed) {
        el.className =
            'inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container text-label-sm';

        icon.textContent = 'check_circle';
    } else {
        el.className =
            'inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-label-sm';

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


/* =====================================================
   MEMUAT MEDIAPIPE FACE DETECTOR
===================================================== */

async function loadRegisterFaceDetector() {
    if (registerFaceDetector) {
        return registerFaceDetector;
    }

    if (registerDetectorLoading) {
        throw new Error('Model deteksi wajah sedang dimuat. Coba kembali sebentar.');
    }

    registerDetectorLoading = true;

    try {
        const vision = await import(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'
        );

        const visionFiles =
            await vision.FilesetResolver.forVisionTasks(
                'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
            );

        registerFaceDetector =
            await vision.FaceDetector.createFromOptions(
                visionFiles,
                {
                    baseOptions: {
                        modelAssetPath:
                            'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
                        delegate: 'CPU'
                    },
                    runningMode: 'VIDEO',
                    minDetectionConfidence: 0.6
                }
            );

        return registerFaceDetector;

    } finally {
        registerDetectorLoading = false;
    }
}


/* =====================================================
   AKTIFKAN KAMERA REGISTRASI
===================================================== */

async function startRegisterCamera() {
    if (!registerFaceVideo || !registerCameraStatus) {
        console.error('Elemen kamera registrasi tidak ditemukan.');
        return;
    }

    if (!faceConsent || !faceConsent.checked) {
        registerCameraStatus.textContent =
            'Centang persetujuan penggunaan kamera terlebih dahulu.';
        return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
        registerCameraStatus.textContent =
            'Browser tidak mendukung akses kamera. Gunakan localhost atau HTTPS.';
        return;
    }

    if (registerFaceStream?.active) {
        registerCameraStatus.textContent = 'Kamera sudah aktif.';
        return;
    }

    try {
        registerCameraStatus.textContent = 'Menghubungkan kamera...';

        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'user',
                width: { ideal: 640 },
                height: { ideal: 480 }
            },
            audio: false
        });

        registerFaceStream = stream;
        registerFaceVideo.srcObject = stream;

        // Tunggu metadata video siap
        await new Promise((resolve, reject) => {
            if (registerFaceVideo.readyState >= 1) {
                resolve();
                return;
            }

            const onLoaded = () => {
                cleanup();
                resolve();
            };

            const onError = () => {
                cleanup();
                reject(new Error('Video kamera gagal dimuat.'));
            };

            const cleanup = () => {
                registerFaceVideo.removeEventListener('loadedmetadata', onLoaded);
                registerFaceVideo.removeEventListener('error', onError);
            };

            registerFaceVideo.addEventListener(
                'loadedmetadata',
                onLoaded,
                { once: true }
            );

            registerFaceVideo.addEventListener(
                'error',
                onError,
                { once: true }
            );
        });

        if (!stream.active || registerFaceVideo.srcObject !== stream) {
            throw new Error('Sumber kamera berubah sebelum video siap.');
        }

        await registerFaceVideo.play();

        if (!stream.active || registerFaceVideo.srcObject !== stream) {
            throw new Error('Kamera terhenti saat video mulai diputar.');
        }

        if (registerCameraPlaceholder) {
            registerCameraPlaceholder.classList.add('hidden');
        }

        if (startRegisterCameraBtn) {
            startRegisterCameraBtn.textContent = 'Kamera Aktif';
        }

        registerCameraStatus.textContent =
            'Kamera aktif. Memuat model deteksi wajah...';

        try {
            await loadRegisterFaceDetector();

        } catch (modelError) {
            console.error('Kesalahan memuat MediaPipe:', modelError);

            registerCameraStatus.textContent =
                'Kamera aktif, tetapi model deteksi wajah gagal dimuat. Periksa koneksi internet.';
            return;
        }

        if (!stream.active || registerFaceVideo.srcObject !== stream) {
            return;
        }

        registerCameraStatus.textContent =
            'Model siap. Sedang mendeteksi wajah...';

        startRegisterFaceDetection();

    } catch (error) {
        console.error('Kesalahan mengaktifkan kamera:', error);

        stopRegisterCamera();

        if (error.name === 'NotAllowedError') {
            registerCameraStatus.textContent =
                'Izin kamera ditolak. Izinkan akses kamera melalui browser.';

        } else if (error.name === 'NotFoundError') {
            registerCameraStatus.textContent =
                'Kamera tidak ditemukan pada perangkat.';

        } else if (error.name === 'NotReadableError') {
            registerCameraStatus.textContent =
                'Kamera sedang digunakan aplikasi lain.';

        } else if (error.name === 'AbortError') {
            registerCameraStatus.textContent =
                'Pemutaran kamera terhenti. Muat ulang halaman lalu coba aktifkan kamera satu kali.';

        } else {
            registerCameraStatus.textContent =
                error.message || 'Kamera gagal diaktifkan.';
        }
    }
}


/* =====================================================
   DETEKSI WAJAH REAL-TIME
===================================================== */

function startRegisterFaceDetection() {
    if (!registerFaceDetector || !registerFaceVideo) return;

    registerFaceDetected = false;

    function detectFrame() {
        if (
            !registerFaceStream ||
            !registerFaceStream.active ||
            registerFaceVideo.readyState < 2
        ) {
            registerDetectionAnimation =
                requestAnimationFrame(detectFrame);
            return;
        }

        try {
            const result =
                registerFaceDetector.detectForVideo(
                    registerFaceVideo,
                    performance.now()
                );

            const detections = result.detections || [];

            registerFaceDetected = false;

            if (detections.length === 0) {
                registerCameraStatus.textContent =
                    'Wajah belum terdeteksi. Posisikan wajah di depan kamera.';

            } else if (detections.length > 1) {
                registerCameraStatus.textContent =
                    'Terdeteksi lebih dari satu wajah. Pastikan hanya satu orang di depan kamera.';

            } else {
                const box = detections[0].boundingBox;

                const centerX = box.originX + box.width / 2;
                const centerY = box.originY + box.height / 2;

                const frameWidth = registerFaceVideo.videoWidth;
                const frameHeight = registerFaceVideo.videoHeight;

                const normalizedX = centerX / frameWidth;
                const normalizedY = centerY / frameHeight;

                const centered =
                    normalizedX >= 0.2 &&
                    normalizedX <= 0.8 &&
                    normalizedY >= 0.15 &&
                    normalizedY <= 0.85;

                if (centered) {
                    registerFaceDetected = true;

                    registerCameraStatus.textContent =
                        'Wajah terdeteksi! Posisi wajah sudah berada di tengah bingkai.';

                } else {
                    registerCameraStatus.textContent =
                        'Wajah terdeteksi. Posisikan wajah lebih ke tengah bingkai.';
                }
            }

        } catch (error) {
            console.error('Kesalahan deteksi wajah:', error);

            registerCameraStatus.textContent =
                'Terjadi kesalahan saat mendeteksi wajah.';
        }

        registerDetectionAnimation =
            requestAnimationFrame(detectFrame);
    }

    detectFrame();
}


/* =====================================================
   MATIKAN KAMERA
===================================================== */

function stopRegisterCamera() {
    if (registerDetectionAnimation !== null) {
        cancelAnimationFrame(registerDetectionAnimation);
        registerDetectionAnimation = null;
    }

    if (registerFaceStream) {
        registerFaceStream.getTracks().forEach(track => {
            track.stop();
        });

        registerFaceStream = null;
    }

    registerFaceDetected = false;

    if (registerFaceVideo) {
        registerFaceVideo.srcObject = null;
    }

    if (registerCameraPlaceholder) {
        registerCameraPlaceholder.classList.remove('hidden');
    }

    if (startRegisterCameraBtn) {
        startRegisterCameraBtn.textContent = 'Aktifkan Kamera';
    }
}


/* =====================================================
   PERSETUJUAN KAMERA
===================================================== */

if (faceConsent) {
    faceConsent.addEventListener('change', function () {
        if (!this.checked) {
            stopRegisterCamera();

            if (registerCameraStatus) {
                registerCameraStatus.textContent =
                    'Persetujuan dibatalkan. Kamera telah dimatikan.';
            }

        } else {
            registerCameraStatus.textContent =
                'Persetujuan diberikan. Klik Aktifkan Kamera.';
        }
    });
}


/* =====================================================
   ALERT REGISTRASI
===================================================== */

function showRegisterAlert(type, message) {
    const alertBox = document.getElementById('reg-alert');
    const alertIcon = document.getElementById('reg-alert-icon');
    const alertText = document.getElementById('reg-alert-text');

    if (!alertBox || !alertIcon || !alertText) return;

    alertBox.className = type === 'success'
        ? 'rounded-md bg-success-container text-on-success-container p-gutter-md flex items-start gap-gutter-sm'
        : 'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm';

    alertIcon.textContent =
        type === 'success' ? 'check_circle' : 'error';

    alertText.textContent = message;
}


/* =====================================================
   POPUP REGISTRASI BERHASIL
===================================================== */

function showRegisterSuccess() {
    const oldModal = document.getElementById('register-success-modal');

    if (oldModal) {
        oldModal.remove();
    }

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


/* =====================================================
   TUTUP POPUP DAN KEMBALI KE LOGIN
===================================================== */

function closeRegisterSuccess() {
    const modal = document.getElementById('register-success-modal');

    if (modal) {
        modal.remove();
    }

    window.location.hash = 'login';
}


/* =====================================================
   PESAN VALIDASI
===================================================== */

function showRegisterError(message) {
    showRegisterAlert('error', message);
}


/* =====================================================
   FORM REGISTRASI
===================================================== */

if (registerForm) {
    registerForm.addEventListener('submit', function (e) {
        e.preventDefault();

        const getValue = id =>
            document.getElementById(id)?.value.trim() || '';

        const name = getValue('reg-name');
        const nisn = getValue('reg-nisn');
        const induk = getValue('reg-induk');
        const phone = getValue('reg-phone');
        const address = getValue('reg-address');
        const school = getValue('reg-school');
        const major = getValue('reg-major');
        const unit = getValue('reg-unit');
        const start = getValue('reg-start');
        const end = getValue('reg-end');
        const email = getValue('reg-email');

        const pass =
            document.getElementById('reg-password')?.value || '';

        // Periksa kelengkapan data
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

        // Periksa format email
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            showRegisterError('Format email tidak valid.');
            return;
        }

        // Periksa password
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

        // Periksa periode PKL
        if (new Date(end) < new Date(start)) {
            showRegisterError(
                'Tanggal selesai PKL tidak boleh sebelum tanggal mulai.'
            );
            return;
        }

        // Periksa persetujuan kamera
        if (!faceConsent || !faceConsent.checked) {
            showRegisterError(
                'Mohon setujui penggunaan kamera untuk melanjutkan.'
            );
            return;
        }

        // Periksa kamera
        if (!registerFaceStream || !registerFaceStream.active) {
            showRegisterError(
                'Aktifkan kamera terlebih dahulu.'
            );
            return;
        }

        // Periksa deteksi wajah
        if (!registerFaceDetected) {
            showRegisterError(
                'Wajah belum terdeteksi dengan benar. Posisikan satu wajah di tengah kamera.'
            );
            return;
        }

        // Deteksi wajah berhasil.
        // Belum melakukan pencocokan identitas biometrik
        // dan belum menyimpan data ke database.
        showRegisterAlert(
            'success',
            `Wajah ${name} berhasil terdeteksi. Validasi kamera selesai; data akun belum disimpan ke database.`
        );
    });
}


/* =====================================================
   MATIKAN KAMERA SAAT MENINGGALKAN REGISTRASI
===================================================== */

window.addEventListener('hashchange', function () {
    if (window.location.hash !== '#register') {
        stopRegisterCamera();
    }
});

window.addEventListener('pagehide', function () {
    stopRegisterCamera();
});tionAnimation = null;
let registerFaceDetected = false;
let registerDetectorLoading = false;

// ELEMEN HTML
const registerFaceVideo = document.getElementById('register-camera');
const registerCameraPlaceholder = document.getElementById('register-camera-placeholder');
const startRegisterCameraBtn = document.querySelector('[onclick="startRegisterCamera()"]');
const registerCameraStatus = document.getElementById('register-camera-status');
const faceConsent = document.getElementById('face-consent');
const registerForm = document.getElementById('register-form');


/* =====================================================
   TOGGLE PASSWORD
===================================================== */
=======
/* ===== REGISTER PASSWORD ===== */
>>>>>>> origin/main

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
<<<<<<< HEAD
    }
}


/* =====================================================
   VALIDASI PASSWORD
===================================================== */

function updateRuleBadge(id, passed) {
    const el = document.getElementById(id);
    if (!el) return;

    const icon = el.querySelector('.material-symbols-outlined');

    if (passed) {
        el.className =
            'inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-success-container text-on-success-container text-label-sm';

        if (icon) icon.textContent = 'check_circle';
    } else {
        el.className =
            'inline-flex items-center gap-1 px-gutter-sm py-0.5 rounded-full bg-light-surface-container-low text-light-on-surface-variant text-label-sm';

        if (icon) icon.textContent = 'radio_button_unchecked';
    }
}

function checkPasswordRules() {
    const passwordInput = document.getElementById('reg-password');
    if (!passwordInput) return;

    const pass = passwordInput.value;

    updateRuleBadge('rule-len', pass.length >= 6);
    updateRuleBadge('rule-upper', /[A-Z]/.test(pass));
    updateRuleBadge('rule-lower', /[a-z]/.test(pass));
}


/* =====================================================
   MEMUAT MEDIAPIPE FACE DETECTOR
===================================================== */

async function loadRegisterFaceDetector() {
    if (registerFaceDetector) {
        return registerFaceDetector;
=======
>>>>>>> origin/main
    }
}

<<<<<<< HEAD
    if (registerDetectorLoading) {
        throw new Error('Model deteksi wajah sedang dimuat. Coba kembali sebentar.');
=======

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
>>>>>>> origin/main
    }
}

<<<<<<< HEAD
    registerDetectorLoading = true;

    try {
        const vision = await import(
            'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/vision_bundle.mjs'
        );

        const visionFiles =
            await vision.FilesetResolver.forVisionTasks(
                'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm'
            );

        registerFaceDetector =
            await vision.FaceDetector.createFromOptions(
                visionFiles,
                {
                    baseOptions: {
                        modelAssetPath:
                            'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/1/blaze_face_short_range.tflite',
                        delegate: 'CPU'
                    },
                    runningMode: 'VIDEO',
                    minDetectionConfidence: 0.6
                }
            );

        return registerFaceDetector;

    } finally {
        registerDetectorLoading = false;
    }
}


/* =====================================================
   AKTIFKAN KAMERA REGISTRASI
===================================================== */

async function startRegisterCamera() {
    if (!registerFaceVideo || !registerCameraStatus) {
        console.error('Elemen kamera registrasi tidak ditemukan.');
        return;
    }

    if (!faceConsent || !faceConsent.checked) {
        registerCameraStatus.textContent =
            'Centang persetujuan penggunaan kamera terlebih dahulu.';
        return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
        registerCameraStatus.textContent =
            'Browser tidak mendukung akses kamera. Gunakan localhost atau HTTPS.';
        return;
    }

    // Jangan jalankan proses aktivasi kamera berulang kali.
    if (registerFaceStream?.active) {
        registerCameraStatus.textContent = 'Kamera sudah aktif.';
        return;
    }

    try {
        registerCameraStatus.textContent = 'Menghubungkan kamera...';

        const stream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'user',
                width: { ideal: 640 },
                height: { ideal: 480 }
            },
            audio: false
        });

        registerFaceStream = stream;
        registerFaceVideo.srcObject = stream;

        // Tunggu metadata video siap sebelum memanggil play().
        await new Promise((resolve, reject) => {
            if (registerFaceVideo.readyState >= 1) {
                resolve();
                return;
            }

            const onLoaded = () => {
                cleanup();
                resolve();
            };

            const onError = () => {
                cleanup();
                reject(new Error('Video kamera gagal dimuat.'));
            };

            const cleanup = () => {
                registerFaceVideo.removeEventListener('loadedmetadata', onLoaded);
                registerFaceVideo.removeEventListener('error', onError);
            };

            registerFaceVideo.addEventListener('loadedmetadata', onLoaded, { once: true });
            registerFaceVideo.addEventListener('error', onError, { once: true });
        });

        if (!stream.active || registerFaceVideo.srcObject !== stream) {
            throw new Error('Sumber kamera berubah sebelum video siap.');
        }

        await registerFaceVideo.play();

        if (!stream.active || registerFaceVideo.srcObject !== stream) {
            throw new Error('Kamera terhenti saat video mulai diputar.');
        }

        if (registerCameraPlaceholder) {
            registerCameraPlaceholder.classList.add('hidden');
        }

        if (startRegisterCameraBtn) {
            startRegisterCameraBtn.textContent = 'Kamera Aktif';
        }

        registerCameraStatus.textContent =
            'Kamera aktif. Memuat model deteksi wajah...';

        // Pisahkan error pemuatan model dari error kamera.
        try {
            await loadRegisterFaceDetector();
        } catch (modelError) {
            console.error('Kesalahan memuat MediaPipe:', modelError);
            registerCameraStatus.textContent =
                'Kamera aktif, tetapi model deteksi wajah gagal dimuat. Periksa koneksi internet.';
            return;
        }

        if (!stream.active || registerFaceVideo.srcObject !== stream) {
            return;
        }

        registerCameraStatus.textContent =
            'Model siap. Sedang mendeteksi wajah...';

        startRegisterFaceDetection();

    } catch (error) {
        console.error('Kesalahan mengaktifkan kamera:', error);

        stopRegisterCamera();

        if (error.name === 'NotAllowedError') {
            registerCameraStatus.textContent =
                'Izin kamera ditolak. Izinkan akses kamera melalui browser.';
        } else if (error.name === 'NotFoundError') {
            registerCameraStatus.textContent =
                'Kamera tidak ditemukan pada perangkat.';
        } else if (error.name === 'NotReadableError') {
            registerCameraStatus.textContent =
                'Kamera sedang digunakan aplikasi lain.';
        } else if (error.name === 'AbortError') {
            registerCameraStatus.textContent =
                'Pemutaran kamera terhenti. Muat ulang halaman lalu coba aktifkan kamera satu kali.';
        } else {
            registerCameraStatus.textContent =
                error.message || 'Kamera gagal diaktifkan.';
        }
    }
}


/* =====================================================
   DETEKSI WAJAH REAL-TIME
===================================================== */

function startRegisterFaceDetection() {
    if (!registerFaceDetector || !registerFaceVideo) return;

    registerFaceDetected = false;

    function detectFrame() {
        if (
            !registerFaceStream ||
            !registerFaceStream.active ||
            registerFaceVideo.readyState < 2
        ) {
            registerDetectionAnimation =
                requestAnimationFrame(detectFrame);
            return;
        }

        try {
            const result =
                registerFaceDetector.detectForVideo(
                    registerFaceVideo,
                    performance.now()
                );

            const detections = result.detections || [];
            registerFaceDetected = false;

            if (detections.length === 0) {
                registerCameraStatus.textContent =
                    'Wajah belum terdeteksi. Posisikan wajah di depan kamera.';

            } else if (detections.length > 1) {
                registerCameraStatus.textContent =
                    'Terdeteksi lebih dari satu wajah. Pastikan hanya satu orang di depan kamera.';

            } else {
                const box = detections[0].boundingBox;

                const centerX = box.originX + box.width / 2;
                const centerY = box.originY + box.height / 2;

                const frameWidth = registerFaceVideo.videoWidth;
                const frameHeight = registerFaceVideo.videoHeight;

                const normalizedX = centerX / frameWidth;
                const normalizedY = centerY / frameHeight;

                const centered =
                    normalizedX >= 0.2 &&
                    normalizedX <= 0.8 &&
                    normalizedY >= 0.15 &&
                    normalizedY <= 0.85;

                if (centered) {
                    registerFaceDetected = true;

                    registerCameraStatus.textContent =
                        'Wajah terdeteksi! Posisi wajah sudah berada di tengah bingkai.';
                } else {
                    registerCameraStatus.textContent =
                        'Wajah terdeteksi. Posisikan wajah lebih ke tengah bingkai.';
                }
            }

        } catch (error) {
            console.error('Kesalahan deteksi wajah:', error);

            registerCameraStatus.textContent =
                'Terjadi kesalahan saat mendeteksi wajah.';
        }

        registerDetectionAnimation =
            requestAnimationFrame(detectFrame);
    }

    detectFrame();
}


/* =====================================================
   MATIKAN KAMERA
===================================================== */

function stopRegisterCamera() {
    if (registerDetectionAnimation !== null) {
        cancelAnimationFrame(registerDetectionAnimation);
        registerDetectionAnimation = null;
    }

    if (registerFaceStream) {
        registerFaceStream.getTracks().forEach(track => {
            track.stop();
        });

        registerFaceStream = null;
    }

    registerFaceDetected = false;

    if (registerFaceVideo) {
        registerFaceVideo.srcObject = null;
    }

    if (registerCameraPlaceholder) {
        registerCameraPlaceholder.classList.remove('hidden');
    }

    if (startRegisterCameraBtn) {
        startRegisterCameraBtn.textContent = 'Aktifkan Kamera';
    }
}


/* =====================================================
   PERSETUJUAN KAMERA
===================================================== */

if (faceConsent) {
    faceConsent.addEventListener('change', function () {
        if (!this.checked) {
            stopRegisterCamera();

            if (registerCameraStatus) {
                registerCameraStatus.textContent =
                    'Persetujuan dibatalkan. Kamera telah dimatikan.';
            }
        } else {
            registerCameraStatus.textContent =
                'Persetujuan diberikan. Klik Aktifkan Kamera.';
        }
    });
}


/* =====================================================
   ALERT REGISTRASI
===================================================== */

function showRegisterAlert(type, message) {
=======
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
    // Hapus popup sebelumnya jika ada
    const oldModal = document.getElementById('register-success-modal');
    if (oldModal) oldModal.remove();

    // Buat background popup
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

    // Isi popup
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

    // Tombol OK
    document.getElementById('register-success-ok')
        .addEventListener('click', closeRegisterSuccess);
}


/* ===== TUTUP POPUP DAN KEMBALI KE LOGIN ===== */

function closeRegisterSuccess() {
    const modal = document.getElementById('register-success-modal');

    if (modal) {
        modal.remove();
    }

    window.location.hash = 'login';
}


/* ===== PESAN VALIDASI ===== */

function showRegisterError(message) {
>>>>>>> origin/main
    const alertBox = document.getElementById('reg-alert');
    const alertIcon = document.getElementById('reg-alert-icon');
    const alertText = document.getElementById('reg-alert-text');

    if (!alertBox || !alertIcon || !alertText) return;

    alertBox.className =
<<<<<<< HEAD
        type === 'error'
            ? 'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm'
            : 'rounded-md bg-success-container text-on-success-container p-gutter-md flex items-start gap-gutter-sm';

    alertIcon.textContent =
        type === 'error' ? 'error' : 'check_circle';

=======
        'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm';

    alertIcon.textContent = 'error';
>>>>>>> origin/main
    alertText.textContent = message;
}


<<<<<<< HEAD
/* =====================================================
   FORM REGISTRASI
===================================================== */

if (registerForm) {
    registerForm.addEventListener('submit', function (e) {
        e.preventDefault();

        const name = document.getElementById('reg-name')?.value.trim() || '';
        const nisn = document.getElementById('reg-nisn')?.value.trim() || '';
        const induk = document.getElementById('reg-induk')?.value.trim() || '';
        const phone = document.getElementById('reg-phone')?.value.trim() || '';
        const address = document.getElementById('reg-address')?.value.trim() || '';
        const school = document.getElementById('reg-school')?.value.trim() || '';
        const major = document.getElementById('reg-major')?.value.trim() || '';
        const unit = document.getElementById('reg-unit')?.value.trim() || '';
        const start = document.getElementById('reg-start')?.value || '';
        const end = document.getElementById('reg-end')?.value || '';
        const email = document.getElementById('reg-email')?.value.trim() || '';
        const pass = document.getElementById('reg-password')?.value || '';

=======
/* ===== SUBMIT REGISTRASI ===== */

const registerForm = document.getElementById('register-form');

if (registerForm) {
    registerForm.addEventListener('submit', function(e) {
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

        const alertBox = document.getElementById('reg-alert');

        // Periksa semua data
>>>>>>> origin/main
        if (
            !name || !nisn || !induk || !phone ||
            !address || !school || !major || !unit ||
            !start || !end || !email || !pass
        ) {
<<<<<<< HEAD
            showRegisterAlert(
                'error',
=======
            showRegisterError(
>>>>>>> origin/main
                'Mohon lengkapi seluruh data registrasi PKL.'
            );
            return;
        }

<<<<<<< HEAD
        if (new Date(end) < new Date(start)) {
            showRegisterAlert(
                'error',
                'Tanggal selesai PKL tidak boleh sebelum tanggal mulai.'
            );
            return;
        }

=======
        // Periksa format email
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        if (!emailPattern.test(email)) {
            showRegisterError('Format email tidak valid.');
            return;
        }

        // Periksa password
>>>>>>> origin/main
        if (
            pass.length < 6 ||
            !/[A-Z]/.test(pass) ||
            !/[a-z]/.test(pass)
        ) {
<<<<<<< HEAD
            showRegisterAlert(
                'error',
=======
            showRegisterError(
>>>>>>> origin/main
                'Password minimal 6 karakter dan wajib mengandung huruf besar dan huruf kecil.'
            );
            return;
        }

<<<<<<< HEAD
        if (!faceConsent || !faceConsent.checked) {
            showRegisterAlert(
                'error',
                'Mohon setujui penggunaan kamera untuk melanjutkan.'
=======
        // Periksa periode PKL
        if (new Date(end) < new Date(start)) {
            showRegisterError(
                'Tanggal selesai PKL tidak boleh sebelum tanggal mulai.'
>>>>>>> origin/main
            );
            return;
        }

<<<<<<< HEAD
        if (!registerFaceStream || !registerFaceStream.active) {
            showRegisterAlert(
                'error',
                'Aktifkan kamera terlebih dahulu.'
            );
            return;
        }

        if (!registerFaceDetected) {
            showRegisterAlert(
                'error',
                'Wajah belum terdeteksi dengan benar. Posisikan satu wajah di tengah kamera.'
            );
            return;
        }

        showRegisterAlert(
            'success',
            `Wajah ${name} berhasil terdeteksi. Ini belum merupakan verifikasi identitas dan data belum disimpan ke database.`
        );
    });
}


/* =====================================================
   MATIKAN KAMERA SAAT MENINGGALKAN REGISTRASI
===================================================== */

window.addEventListener('hashchange', function () {
    if (window.location.hash !== '#register') {
        stopRegisterCamera();
    }
});

window.addEventListener('pagehide', function () {
    stopRegisterCamera();
});
=======
        // Hilangkan pesan error
        if (alertBox) {
            alertBox.className = 'hidden';
        }

        // Tampilkan popup berhasil
        showRegisterSuccess();
    });
}
>>>>>>> origin/main
