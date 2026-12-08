/* ===== catatan ===== */

    function toggleAddActivity() {
      document.getElementById('add-activity-form').classList.toggle('hidden');
    }

    function saveActivity(e) {
      e.preventDefault();
      const title = document.getElementById('act-title').value.trim();
      const time = document.getElementById('act-time').value || '08:30';
      const unit = document.getElementById('act-unit').value.trim();
      const assigner = document.getElementById('act-assigner').value.trim();
      const desc = document.getElementById('act-desc').value.trim();
      if (!title || !desc) return;

      const card = document.createElement('article');
      card.className = 'w-full rounded-lg bg-light-surface-container-lowest border border-light-outline-variant p-gutter-lg shadow-sm flex flex-col gap-gutter-sm';
      card.innerHTML = `
        <header class="flex items-start justify-between gap-gutter-sm">
          <div>
            <span class="font-mono text-mono-sm text-light-primary"></span>
            <h2 class="font-title text-title-md text-light-on-surface"></h2>
            <p class="text-body-sm text-light-on-surface-variant"></p>
          </div>
          <span class="inline-flex items-center gap-1 px-gutter-sm py-1 rounded-full bg-warning-container text-on-warning-container shrink-0">
            <span class="material-symbols-outlined text-[14px]" aria-hidden="true">schedule</span>
            <span class="text-label-sm">Menunggu</span>
          </span>
        </header>
        <p class="text-body-md text-light-on-surface-variant text-pretty"></p>
      `;
      card.querySelector('header span').textContent = `06 Des 2026 • ${time} WIB`;
      card.querySelector('h2').textContent = title;
      card.querySelector('header p').textContent = assigner
        ? `${unit} • Pemberi Tugas: ${assigner}`
        : unit;
      card.querySelector('article > p').textContent = desc;

      document.getElementById('timeline-list').prepend(card);
      document.getElementById('add-activity-form').reset();
      document.getElementById('add-activity-form').classList.add('hidden');
    }

    function showOlderNotice(e) {
      e.preventDefault();
      document.getElementById('older-notice').classList.toggle('hidden');
    }
