
/* =========================================================
   ABSENSI SIMPEL PKL
   Face ID + Kamera + GPS + Penyimpanan Database
   Kamera NO MIRROR
========================================================= */

let currentAttendanceType = 'Masuk';
let attendanceCameraStream = null;
let attendanceDetectionActive = false;
let attendanceDetectionTimer = null;
let attendanceDetectionRunning = false;
let attendanceFaceDetected = false;
let attendanceFaceDescriptor = null;
let attendanceSaving = false;

/* ===== ELEMEN KAMERA ===== */
const attendanceVideo = document.getElementById('attendance-camera');
const attendancePlaceholder = document.getElementById('attendance-camera-placeholder');

/* ===== ATUR KAMERA MIRROR ===== */
function setAttendanceCameraNoMirror() {
    if (!attendanceVideo) return;

    attendanceVideo.style.setProperty('transform', 'scaleX(-1)', 'important');
    attendanceVideo.style.setProperty('-webkit-transform', 'scaleX(-1)', 'important');
    attendanceVideo.style.setProperty('scale', 'none', 'important');
    attendanceVideo.style.setProperty('object-fit', 'cover');
    attendanceVideo.style.setProperty('object-position', 'center');
}

/* ===== JAM DIGITAL ===== */
function updateClock() {
    const clock = document.getElementById('live-clock');
    if (!clock) return;

    const now = new Date();
    const pad = n => String(n).padStart(2, '0');

    clock.textContent =
        `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} WIB`;
}

updateClock();
setInterval(updateClock, 1000);

/* ===== STATUS FACE ID ===== */
function setFaceStatus(icon, message, color = 'text-light-primary') {
    const statusIcon = document.getElementById('faceid-status-icon');
    const statusText = document.getElementById('faceid-status-text');
    const faceIcon = document.getElementById('faceid-icon');

    if (statusIcon) {
        statusIcon.textContent = icon;
        statusIcon.className =
            `material-symbols-outlined text-[18px] ${color}`;
    }

    if (statusText) {
        statusText.textContent = message;
    }

    if (faceIcon) {
        faceIcon.textContent = attendanceFaceDetected
            ? 'face'
            : 'center_focus_strong';
    }
}

/* ===== TOMBOL SIMPAN ABSENSI ===== */
function setAttendanceSaveButton(enabled) {
    const button = document.getElementById('btn-simpan-absen');
    if (!button) return;

    button.disabled = !enabled || attendanceSaving;

    button.title = enabled
        ? 'Wajah terdeteksi. Absensi dapat dikirim.'
        : 'Tunggu sampai wajah terdeteksi oleh kamera.';
}

/* ===== DETEKSI DAN AMBIL FACE DESCRIPTOR ===== */
async function detectAttendanceFace() {
    if (!attendanceDetectionActive || attendanceDetectionRunning) {
        return;
    }

    if (!attendanceVideo || attendanceVideo.readyState < 2) {
        scheduleNextFaceDetection();
        return;
    }

    attendanceDetectionRunning = true;

    try {
        if (!window.faceapi || !window.faceModelsReady) {
            throw new Error('Library atau model Face ID belum tersedia.');
        }

        const modelsReady = await window.faceModelsReady;

        if (!attendanceDetectionActive) return;

        if (!modelsReady) {
            throw new Error(
                'Model deteksi wajah gagal dimuat. Periksa folder models.'
            );
        }

        const result = await faceapi
            .detectSingleFace(
                attendanceVideo,
                new faceapi.TinyFaceDetectorOptions({
                    inputSize: 320,
                    scoreThreshold: 0.5
                })
            )
            .withFaceLandmarks()
            .withFaceDescriptor();

        if (!attendanceDetectionActive) return;

        if (
            result &&
            result.descriptor &&
            result.descriptor.length === 128
        ) {
            attendanceFaceDetected = true;
            attendanceFaceDescriptor = Array.from(result.descriptor);

            setAttendanceSaveButton(true);

            setFaceStatus(
                'face',
                'Wajah terbaca. Tekan Verifikasi & Simpan untuk mencocokkan identitas.',
                'text-light-primary'
            );

        } else {
            attendanceFaceDetected = false;
            attendanceFaceDescriptor = null;

            setAttendanceSaveButton(false);

            setFaceStatus(
                'center_focus_strong',
                'Wajah belum terbaca. Posisikan wajah di tengah kamera.'
            );
        }

    } catch (error) {
        console.error(
            'Kesalahan deteksi wajah absensi:',
            error
        );

        if (attendanceDetectionActive) {
            attendanceFaceDetected = false;
            attendanceFaceDescriptor = null;

            setAttendanceSaveButton(false);

            setFaceStatus(
                'error',
                error.message || 'Deteksi wajah mengalami kendala.',
                'text-light-error'
            );
        }

    } finally {
        attendanceDetectionRunning = false;
        scheduleNextFaceDetection();
    }
}

/* ===== JADWAL DETEKSI WAJAH ===== */
function scheduleNextFaceDetection() {
    if (!attendanceDetectionActive) return;

    clearTimeout(attendanceDetectionTimer);

    attendanceDetectionTimer = setTimeout(() => {
        detectAttendanceFace();
    }, 400);
}

/* ===== AKTIFKAN KAMERA ABSENSI ===== */
async function startAttendanceCamera() {
    if (!attendanceVideo) {
        setFaceStatus(
            'error',
            'Elemen kamera tidak ditemukan.',
            'text-light-error'
        );
        return;
    }

    if (
        !navigator.mediaDevices ||
        !navigator.mediaDevices.getUserMedia
    ) {
        setFaceStatus(
            'error',
            'Browser tidak mendukung akses kamera. Gunakan localhost atau HTTPS.',
            'text-light-error'
        );
        return;
    }

    stopAttendanceCamera();

    setFaceStatus('videocam', 'Menghubungkan kamera...');
    setAttendanceSaveButton(false);

    try {
        attendanceCameraStream =
            await navigator.mediaDevices.getUserMedia({
                video: {
                    facingMode: 'user',
                    width: { ideal: 640 },
                    height: { ideal: 480 }
                },
                audio: false
            });

        attendanceVideo.srcObject = attendanceCameraStream;

        // Terapkan tampilan kamera tanpa mirror.
        setAttendanceCameraNoMirror();

        await attendanceVideo.play();

        // Terapkan ulang setelah video mulai diputar.
        setAttendanceCameraNoMirror();

        if (attendancePlaceholder) {
            attendancePlaceholder.classList.add('hidden');
        }

        setFaceStatus(
            'hourglass_top',
            'Memuat model deteksi wajah...'
        );

        if (!window.faceapi || !window.faceModelsReady) {
            throw new Error(
                'Library face-api.js atau konfigurasi model tidak ditemukan.'
            );
        }

        const modelsReady = await window.faceModelsReady;

        if (!modelsReady) {
            throw new Error(
                'Model deteksi dan pengenalan wajah gagal dimuat. Periksa folder models.'
            );
        }

        attendanceDetectionActive = true;
        attendanceFaceDetected = false;
        attendanceFaceDescriptor = null;

        setFaceStatus(
            'center_focus_strong',
            'Kamera aktif. Posisikan wajah di tengah bingkai.'
        );

        detectAttendanceFace();

    } catch (error) {
        console.error(
            'Kesalahan kamera absensi:',
            error
        );

        let message = error.message || 'Kamera gagal diaktifkan.';

        if (error.name === 'NotAllowedError') {
            message = 'Izin kamera ditolak. Izinkan akses kamera melalui browser.';
        } else if (error.name === 'NotFoundError') {
            message = 'Kamera tidak ditemukan pada perangkat.';
        } else if (error.name === 'NotReadableError') {
            message = 'Kamera sedang digunakan aplikasi lain.';
        } else if (error.name === 'AbortError') {
            message = 'Kamera terhenti saat sedang dimuat. Coba aktifkan kembali.';
        }

        setFaceStatus(
            'error',
            message,
            'text-light-error'
        );

        stopAttendanceCamera();
    }
}

/* ===== MATIKAN KAMERA ===== */
function stopAttendanceCamera() {
    attendanceDetectionActive = false;
    attendanceFaceDetected = false;
    attendanceFaceDescriptor = null;
    attendanceDetectionRunning = false;

    clearTimeout(attendanceDetectionTimer);
    attendanceDetectionTimer = null;

    if (attendanceCameraStream) {
        attendanceCameraStream.getTracks().forEach(track => {
            track.stop();
        });

        attendanceCameraStream = null;
    }

    if (attendanceVideo) {
        attendanceVideo.pause();
        attendanceVideo.srcObject = null;

        setAttendanceCameraNoMirror();
    }

    if (attendancePlaceholder) {
        attendancePlaceholder.classList.remove('hidden');
    }

    setAttendanceSaveButton(false);
}

/* ===== BUKA MODAL FACE ID ===== */
function openFaceIdModal(type) {
    currentAttendanceType =
        type === 'Pulang' ? 'Pulang' : type;

    const modal = document.getElementById('faceid-modal');
    const typeBadge = document.getElementById('faceid-type-badge');
    const notes = document.getElementById('faceid-notes');

    if (!modal) return;

    if (typeBadge) {
        typeBadge.textContent = 'Absen ' + currentAttendanceType;
    }

    if (notes) {
        notes.value = '';
    }

    attendanceSaving = false;
    attendanceFaceDetected = false;
    attendanceFaceDescriptor = null;

    setAttendanceSaveButton(false);

    setFaceStatus(
        'center_focus_strong',
        'Menyiapkan kamera...'
    );

    modal.classList.remove('hidden');

    startAttendanceCamera();
}

/* ===== TUTUP MODAL FACE ID ===== */
function closeFaceIdModal() {
    const modal = document.getElementById('faceid-modal');

    if (modal) {
        modal.classList.add('hidden');
    }

    stopAttendanceCamera();
    attendanceSaving = false;

    const button = document.getElementById('btn-simpan-absen');

    if (button) {
        button.textContent = 'Verifikasi & Simpan';
    }
}

/* ===== SIMPAN ABSENSI KE DATABASE ===== */
async function saveAttendance() {
    if (attendanceSaving) return;

    if (
        !attendanceFaceDetected ||
        !Array.isArray(attendanceFaceDescriptor) ||
        attendanceFaceDescriptor.length !== 128
    ) {
        setFaceStatus(
            'error',
            'Wajah belum terdeteksi. Absensi belum dapat dikirim.',
            'text-light-error'
        );
        return;
    }

    const button = document.getElementById('btn-simpan-absen');

    // HTML menggunakan Pulang, API PHP menerima Keluar.
    const apiJenis =
        currentAttendanceType === 'Pulang'
            ? 'Keluar'
            : currentAttendanceType;

    attendanceSaving = true;
    setAttendanceSaveButton(false);

    if (button) {
        button.textContent = 'Menyimpan...';
    }

    try {
        const response = await fetch('api/absensi.php', {
            method: 'POST',

            headers: {
                'Content-Type': 'application/json'
            },

            credentials: 'same-origin',

            body: JSON.stringify({
                jenis: apiJenis,
                face_descriptor: attendanceFaceDescriptor
            })
        });

        let result;

        try {
            result = await response.json();
        } catch {
            throw new Error(
                'Respons server tidak valid. Periksa api/absensi.php.'
            );
        }

        if (!response.ok || !result.success) {
            throw new Error(
                result.message || 'Absensi gagal disimpan.'
            );
        }

        // Wajib ada konfirmasi pencocokan identitas dari server.
        if (
            !result.data ||
            result.data.verifikasi_face_id !== true
        ) {
            throw new Error(
                'Server belum mengonfirmasi kecocokan Face ID. Absensi tidak dinyatakan berhasil.'
            );
        }

        const savedTime = result.data.jam || '';
        const savedType = currentAttendanceType;

        closeFaceIdModal();

        /* ===== MODAL SUKSES ===== */
        const successDetail =
            document.getElementById('success-detail');

        const successTime =
            document.getElementById('success-time');

        const successModal =
            document.getElementById('success-modal');

        if (successDetail) {
            successDetail.textContent =
                `Absen ${savedType} berhasil diverifikasi dan disimpan ke database.`;
        }

        if (successTime) {
            successTime.textContent = savedTime + ' WIB';
        }

        if (successModal) {
            successModal.classList.remove('hidden');
        }

        // Perbarui ringkasan kehadiran dashboard
         await loadAttendanceSummary();

        /* ===== FEEDBACK HALAMAN ===== */
        const feedback =
            document.getElementById('absensi-feedback');

        const feedbackText =
            document.getElementById('absensi-feedback-text');

        if (feedback) {
            feedback.classList.remove('hidden');
        }

        if (feedbackText) {
            feedbackText.textContent =
                `Absen ${savedType} berhasil disimpan pada ${savedTime} WIB.`;
        }

        /* ===== PERBARUI STATUS ABSENSI ===== */
        const badge =
            document.getElementById('today-status-badge');

        if (apiJenis === 'Masuk') {
            const checkinTime =
                document.getElementById('checkin-time');

            if (checkinTime) {
                checkinTime.textContent =
                    savedTime.slice(0, 5) + ' WIB';
            }

            if (badge) {
                badge.innerHTML = `
                    <span class="material-symbols-outlined text-[14px]">
                        check_circle
                    </span>
                    <span data-design-text-token="label-sm" class="text-label-sm">
                        Sudah Masuk
                    </span>
                `;
            }

        } else if (badge) {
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
        console.error(
            'Kesalahan penyimpanan absensi:',
            error
        );

        setFaceStatus(
            'error',
            error.message,
            'text-light-error'
        );

        if (
             error.message &&
              error.message.toLowerCase().includes("sudah melakukan absen masuk")
)          {
             tampilkanPopupAbsenSudah();
} else {
            tampilkanPopupAbsensi(error.message || "Terjadi kesalahan saat menyimpan absensi.");
    }

    } finally {
        attendanceSaving = false;

        if (button) {
            button.textContent = 'Verifikasi & Simpan';

            const modal =
                document.getElementById('faceid-modal');

            if (
                modal &&
                !modal.classList.contains('hidden')
            ) {
                setAttendanceSaveButton(
                    attendanceFaceDetected
                );
            } else {
                setAttendanceSaveButton(false);
            }
        }
    }
}

/* ===== MODAL SUKSES ===== */
function closeSuccessModal() {
    const modal = document.getElementById('success-modal');

    if (modal) {
        modal.classList.add('hidden');
    }
}

/* ===== FORM IZIN / SAKIT ===== */
function toggleLeaveForm() {
    const form = document.getElementById('leave-form');

    if (form) {
        form.classList.toggle('hidden');
    }
}

function submitLeave(e) {
    e.preventDefault();

    const form = document.getElementById('leave-form');

    const feedback =
        document.getElementById('absensi-feedback');

    const feedbackText =
        document.getElementById('absensi-feedback-text');

    if (form) {
        form.classList.add('hidden');
        form.reset();
    }

    if (feedback && feedbackText) {
        feedback.classList.remove('hidden');

        feedbackText.textContent =
            'Form keterangan telah divalidasi di tampilan. Pengiriman ke pembimbing belum terhubung ke database.';
    }
}

/* ===== LOKASI GPS ===== */
function refreshLocation() {
    const badge =
        document.getElementById('gps-radius-badge');

    const coords =
        document.getElementById('gps-coords');

    const locationName =
        document.getElementById('gps-location-name');

    if (!navigator.geolocation) {
        if (badge) {
            badge.textContent = 'GPS tidak didukung';
        }
        return;
    }

    if (badge) {
        badge.textContent = 'Mengambil lokasi...';
    }

    navigator.geolocation.getCurrentPosition(
        function (position) {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            if (coords) {
                coords.textContent =
                    `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
            }

            if (badge) {
                badge.textContent =
                    'Lokasi berhasil diperbarui';
            }

            if (locationName) {
                locationName.textContent =
                    'Lokasi perangkat saat ini';
            }
        },

        function (error) {
            console.error('Kesalahan GPS:', error);

            if (badge) {
                badge.textContent =
                    error.code === 1
                        ? 'Izin lokasi ditolak'
                        : 'Lokasi gagal diperoleh';
            }
        },

        {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 0
        }
    );
}

/* ===== BERSIHKAN KAMERA SAAT MENINGGALKAN HALAMAN ===== */
window.addEventListener('hashchange', function () {
    if (window.location.hash !== '#absensi') {
        closeFaceIdModal();
    }
});

window.addEventListener('beforeunload', function () {
    stopAttendanceCamera();
});

/* =====================================================
   RINGKASAN KEHADIRAN DASHBOARD
   Mengambil data asli dari database
===================================================== */

async function loadAttendanceSummary() {
    const hadirElement = document.getElementById('summary-hadir');
    const izinElement = document.getElementById('summary-izin');
    const persentaseElement = document.getElementById('summary-persentase');
    const tanggalElement = document.getElementById('attendance-summary-date');
    const badgeElement = document.getElementById('attendance-summary-badge');

    if (!hadirElement || !izinElement || !persentaseElement) {
        return;
    }

    try {
        const response = await fetch('api/absensi.php', {
            method: 'GET',
            credentials: 'same-origin',
            cache: 'no-store'
        });

        const result = await response.json();

        if (!response.ok || !result.success || !result.data) {
            throw new Error(
                result.message || 'Gagal mengambil data kehadiran.'
            );
        }

        const data = result.data;

        hadirElement.textContent = data.hadir ?? 0;
        izinElement.textContent = data.izin_sakit ?? 0;
        persentaseElement.textContent = `${data.persentase ?? 0}%`;

        if (tanggalElement) {
            tanggalElement.textContent =
                new Date().toLocaleDateString('id-ID', {
                    weekday: 'long',
                    day: '2-digit',
                    month: 'short',
                    year: 'numeric'
                });
        }

        if (badgeElement) {
            let status = data.status_hari_ini;
            let warna = 'bg-light-surface-container-low text-light-on-surface-variant';
            let icon = 'schedule';
            let tulisan = 'Belum Absen';

            if (status === 'Hadir') {
                warna = 'bg-success-container text-on-success-container';
                icon = 'check_circle';
                tulisan = 'Hadir';
            } else if (status === 'Izin' || status === 'Sakit') {
                warna = 'bg-warning-container text-light-on-surface';
                icon = 'info';
                tulisan = status;
            } else if (status === 'Alpa') {
                warna = 'bg-light-surface-container-low text-light-on-surface-variant';
                icon = 'cancel';
                tulisan = 'Alpa';
            }

            badgeElement.className =
                `inline-flex items-center gap-1 px-gutter-md py-1 rounded-full ${warna}`;

            badgeElement.innerHTML = `
                <span class="material-symbols-outlined text-[14px]">
                    ${icon}
                </span>
                <span class="text-label-sm">${tulisan}</span>
            `;
        }

    } catch (error) {
        console.error('Gagal memuat ringkasan kehadiran:', error);

        if (tanggalElement) {
            tanggalElement.textContent = 'Data kehadiran belum tersedia';
        }
    }
}

// Muat ketika halaman pertama kali dibuka.
document.addEventListener('DOMContentLoaded', loadAttendanceSummary);

// Muat ulang ketika berpindah halaman.
window.addEventListener('hashchange', function () {
    if (window.location.hash === '#dashboard') {
        loadAttendanceSummary();
    }
});
function tampilkanPopupAbsenSudah() {
    document.getElementById('popup-absen-sudah')
        ?.classList.remove('hidden');
}

function tutupPopupAbsenSudah() {
    document.getElementById('popup-absen-sudah')
        ?.classList.add('hidden');
}