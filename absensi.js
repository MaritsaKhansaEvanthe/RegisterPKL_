
/* ===== ABSENSI + KAMERA FACE ID ===== */

let currentAttendanceType = 'Masuk';
let attendanceCameraStream = null;


/* ===== ELEMEN KAMERA ===== */

const attendanceVideo = document.getElementById('attendance-camera');
const attendancePlaceholder = document.getElementById('attendance-camera-placeholder');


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

    if (statusIcon) {
        statusIcon.textContent = icon;
        statusIcon.className =
            `material-symbols-outlined text-[18px] ${color}`;
    }

    if (statusText) {
        statusText.textContent = message;
    }
}


/* ===== AKTIFKAN KAMERA ABSENSI ===== */

async function startAttendanceCamera() {
    if (!attendanceVideo) {
        setFaceStatus('error', 'Elemen kamera tidak ditemukan.', 'text-light-error');
        return;
    }

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setFaceStatus(
            'error',
            'Browser tidak mendukung akses kamera. Gunakan localhost atau HTTPS.',
            'text-light-error'
        );
        return;
    }

    try {
        stopAttendanceCamera();

        setFaceStatus('videocam', 'Menghubungkan kamera...');

        attendanceCameraStream = await navigator.mediaDevices.getUserMedia({
            video: {
                facingMode: 'user',
                width: { ideal: 640 },
                height: { ideal: 480 }
            },
            audio: false
        });

        attendanceVideo.srcObject = attendanceCameraStream;

        await attendanceVideo.play();

        if (attendancePlaceholder) {
            attendancePlaceholder.classList.add('hidden');
        }

        setFaceStatus(
            'videocam',
            'Kamera aktif. Posisikan wajah di tengah bingkai.'
        );

        const saveButton = document.getElementById('btn-simpan-absen');

        if (saveButton) {
            saveButton.disabled = true;
            saveButton.title = 'Pencocokan Face ID belum diimplementasikan.';
        }

    } catch (error) {
        console.error('Kesalahan kamera absensi:', error);

        let message = 'Kamera gagal diaktifkan.';

        if (error.name === 'NotAllowedError') {
            message = 'Izin kamera ditolak. Izinkan akses kamera melalui browser.';
        } else if (error.name === 'NotFoundError') {
            message = 'Kamera tidak ditemukan pada perangkat.';
        } else if (error.name === 'NotReadableError') {
            message = 'Kamera sedang digunakan aplikasi lain.';
        }

        setFaceStatus('error', message, 'text-light-error');
    }
}


/* ===== MATIKAN KAMERA ===== */

function stopAttendanceCamera() {
    if (attendanceCameraStream) {
        attendanceCameraStream.getTracks().forEach(track => track.stop());
        attendanceCameraStream = null;
    }

    if (attendanceVideo) {
        attendanceVideo.srcObject = null;
    }

    if (attendancePlaceholder) {
        attendancePlaceholder.classList.remove('hidden');
    }
}


/* ===== BUKA MODAL FACE ID ===== */

function openFaceIdModal(type) {
    currentAttendanceType = type;

    const modal = document.getElementById('faceid-modal');
    const typeBadge = document.getElementById('faceid-type-badge');
    const notes = document.getElementById('faceid-notes');
    const saveButton = document.getElementById('btn-simpan-absen');

    if (!modal) return;

    if (typeBadge) {
        typeBadge.textContent = 'Absen ' + type;
    }

    if (notes) {
        notes.value = '';
    }

    if (saveButton) {
        saveButton.disabled = true;
    }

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
}


/* ===== SIMPAN ABSENSI ===== */

function saveAttendance() {
    /*
      Belum boleh menyimpan absensi karena:
      1. Deteksi wajah belum diimplementasikan.
      2. Pencocokan wajah belum diimplementasikan.
      3. Database belum terhubung.
    */

    setFaceStatus(
        'info',
        'Absensi belum dapat disimpan. Pencocokan Face ID dan database belum terhubung.',
        'text-light-error'
    );

    const feedback = document.getElementById('absensi-feedback');
    const feedbackText = document.getElementById('absensi-feedback-text');

    if (feedback && feedbackText) {
        feedback.classList.remove('hidden');
        feedbackText.textContent =
            'Absensi belum disimpan. Menunggu integrasi Face ID dan database.';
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
    const feedback = document.getElementById('absensi-feedback');
    const feedbackText = document.getElementById('absensi-feedback-text');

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
    const badge = document.getElementById('gps-radius-badge');
    const coords = document.getElementById('gps-coords');
    const locationName = document.getElementById('gps-location-name');

    if (!navigator.geolocation) {
        if (badge) badge.textContent = 'GPS tidak didukung';
        return;
    }

    if (badge) badge.textContent = 'Mengambil lokasi...';

    navigator.geolocation.getCurrentPosition(
        function (position) {
            const latitude = position.coords.latitude;
            const longitude = position.coords.longitude;

            if (coords) {
                coords.textContent =
                    `${latitude.toFixed(6)}, ${longitude.toFixed(6)}`;
            }

            if (badge) {
                badge.textContent = 'Lokasi berhasil diperbarui';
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
