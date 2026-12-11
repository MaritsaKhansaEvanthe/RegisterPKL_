
/* =====================================================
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
    const alertBox = document.getElementById('reg-alert');
    const alertIcon = document.getElementById('reg-alert-icon');
    const alertText = document.getElementById('reg-alert-text');

    if (!alertBox || !alertIcon || !alertText) return;

    alertBox.className =
        type === 'error'
            ? 'rounded-md bg-light-error-container text-light-on-error-container p-gutter-md flex items-start gap-gutter-sm'
            : 'rounded-md bg-success-container text-on-success-container p-gutter-md flex items-start gap-gutter-sm';

    alertIcon.textContent =
        type === 'error' ? 'error' : 'check_circle';

    alertText.textContent = message;
}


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

        if (
            !name || !nisn || !induk || !phone ||
            !address || !school || !major || !unit ||
            !start || !end || !email || !pass
        ) {
            showRegisterAlert(
                'error',
                'Mohon lengkapi seluruh data registrasi PKL.'
            );
            return;
        }

        if (new Date(end) < new Date(start)) {
            showRegisterAlert(
                'error',
                'Tanggal selesai PKL tidak boleh sebelum tanggal mulai.'
            );
            return;
        }

        if (
            pass.length < 6 ||
            !/[A-Z]/.test(pass) ||
            !/[a-z]/.test(pass)
        ) {
            showRegisterAlert(
                'error',
                'Password minimal 6 karakter dan wajib mengandung huruf besar dan huruf kecil.'
            );
            return;
        }

        if (!faceConsent || !faceConsent.checked) {
            showRegisterAlert(
                'error',
                'Mohon setujui penggunaan kamera untuk melanjutkan.'
            );
            return;
        }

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
