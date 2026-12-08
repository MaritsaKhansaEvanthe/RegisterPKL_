/* ===== absensi ===== */

    let currentAttendanceType = 'Masuk';
    let scanTimer = null;

    function updateClock() {
      const now = new Date();
      const pad = n => String(n).padStart(2, '0');
      document.getElementById('live-clock').textContent =
        `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())} WIB`;
    }
    setInterval(updateClock, 1000);
    updateClock();

    function openFaceIdModal(type) {
      currentAttendanceType = type;
      document.getElementById('faceid-type-badge').textContent = 'Absen ' + type;
      document.getElementById('faceid-status-icon').textContent = 'center_focus_strong';
      document.getElementById('faceid-status-icon').className = 'material-symbols-outlined text-[18px] text-light-primary';
      document.getElementById('faceid-status-text').textContent = 'Memindai wajah (Face ID)...';
      document.getElementById('faceid-icon').textContent = 'face';
      document.getElementById('faceid-notes').value = '';
      document.getElementById('faceid-modal').classList.remove('hidden');

      if (scanTimer) clearTimeout(scanTimer);
      scanTimer = setTimeout(() => {
        document.getElementById('faceid-status-icon').textContent = 'verified_user';
        document.getElementById('faceid-status-icon').className = 'material-symbols-outlined text-[18px] text-success';
        document.getElementById('faceid-status-text').textContent = 'Wajah terverifikasi • Siti Rahmawati';
        document.getElementById('faceid-icon').textContent = 'check_circle';
      }, 1200);
    }

    function closeFaceIdModal() {
      if (scanTimer) clearTimeout(scanTimer);
      document.getElementById('faceid-modal').classList.add('hidden');
    }

    function saveAttendance() {
      const notes = document.getElementById('faceid-notes').value.trim();
      closeFaceIdModal();
      const nowText = document.getElementById('live-clock').textContent;
      document.getElementById('success-detail').textContent =
        `Absen ${currentAttendanceType} dengan verifikasi Face ID berhasil disimpan.`;
      document.getElementById('success-time').textContent = nowText;
      document.getElementById('success-modal').classList.remove('hidden');

      const fb = document.getElementById('absensi-feedback');
      const fbText = document.getElementById('absensi-feedback-text');
      const badge = document.getElementById('today-status-badge');
      fb.classList.remove('hidden');
      fbText.textContent = notes
        ? `Absen ${currentAttendanceType} berhasil disimpan pada ${nowText} • Catatan: "${notes}"`
        : `Absen ${currentAttendanceType} berhasil disimpan pada ${nowText}`;

      if (currentAttendanceType === 'Masuk') {
        document.getElementById('checkin-time').textContent = nowText.slice(0, 5) + ' WIB';
        badge.innerHTML = '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">check_circle</span><span data-design-text-token="label-sm" class="text-label-sm">Sudah Masuk</span>';
      } else {
        badge.innerHTML = '<span class="material-symbols-outlined text-[14px]" aria-hidden="true">task_alt</span><span data-design-text-token="label-sm" class="text-label-sm">Selesai Dinas</span>';
      }
    }

    function closeSuccessModal() {
      document.getElementById('success-modal').classList.add('hidden');
    }

    function toggleLeaveForm() {
      document.getElementById('leave-form').classList.toggle('hidden');
    }

    function submitLeave(e) {
      e.preventDefault();
      document.getElementById('leave-form').classList.add('hidden');
      const fb = document.getElementById('absensi-feedback');
      const fbText = document.getElementById('absensi-feedback-text');
      fb.classList.remove('hidden');
      fbText.textContent = 'Pengajuan keterangan izin/sakit berhasil dikirim ke pembimbing.';
    }

    function refreshLocation() {
      const badge = document.getElementById('gps-radius-badge');
      const coords = document.getElementById('gps-coords');
      badge.textContent = 'Dalam Radius (14 m)';
      coords.textContent = '-7.4367, 109.2666';
    }
