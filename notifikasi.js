
/* ===== NOTIFIKASI SIMPEL PKL ===== */

document.addEventListener('DOMContentLoaded', function () {

    const notificationButtons = document.querySelectorAll(
        'button[aria-label="Lihat notifikasi"]'
    );

    // Ambil catatan yang memiliki status Perlu Revisi
    function getRevisionNotes() {
        const articles = document.querySelectorAll('#timeline-list article');

        return Array.from(articles)
            .filter(article => article.innerText.includes('Perlu Revisi'))
            .map((article, index) => {
                const title = article.querySelector('h2');
                const date = article.querySelector('.font-mono');
                const comment = article.querySelector(
                    '.bg-light-surface-container-low p'
                );

                return {
                    id: index,
                    title: title ? title.textContent.trim() : 'Catatan PKL',
                    date: date ? date.textContent.trim() : '',
                    comment: comment
                        ? comment.textContent.trim()
                        : 'Silakan periksa kembali catatan kegiatan Anda.'
                };
            });
    }

    // Buat panel notifikasi
    function createNotificationPanel() {
        let panel = document.getElementById('notification-panel');

        if (panel) return panel;

        panel = document.createElement('div');
        panel.id = 'notification-panel';

        Object.assign(panel.style, {
            position: 'fixed',
            top: '85px',
            right: 'max(12px, calc((100vw - 390px) / 2 + 12px))',
            width: 'min(340px, calc(100vw - 24px))',
            maxHeight: '70vh',
            overflowY: 'auto',
            background: '#FFFFFF',
            borderRadius: '14px',
            boxShadow: '0 8px 30px rgba(0,0,0,0.18)',
            border: '1px solid #D5E0D5',
            zIndex: '99999',
            display: 'none'
        });

        document.body.appendChild(panel);
        return panel;
    }

    // Perbarui angka badge
    function updateNotificationBadge(count) {
        document.querySelectorAll(
            'button[aria-label="Lihat notifikasi"] [data-component-id="badge-numeric"]'
        ).forEach(badge => {
            badge.style.display = count > 0 ? 'flex' : 'none';

            const number = badge.querySelector('span');
            if (number) number.textContent = count;
        });
    }

    // Tampilkan daftar notifikasi
    function renderNotifications() {
        const panel = createNotificationPanel();
        const notes = getRevisionNotes();

        updateNotificationBadge(notes.length);

        panel.innerHTML = `
            <div style="
                padding: 16px;
                border-bottom: 1px solid #E5E7EB;
                display: flex;
                justify-content: space-between;
                align-items: center;
            ">
                <strong style="font-size:16px;color:#005F32;">
                    Notifikasi
                </strong>

                <button id="close-notification"
                    style="
                        border:none;
                        background:none;
                        color:#666;
                        font-size:22px;
                        cursor:pointer;
                    ">×</button>
            </div>

            <div id="notification-list" style="padding:10px;">
                ${
                    notes.length
                    ? notes.map(note => `
                        <button type="button"
                            class="revision-notification"
                            data-note-id="${note.id}"
                            style="
                                width:100%;
                                display:block;
                                text-align:left;
                                padding:12px;
                                margin-bottom:8px;
                                border:1px solid #E5E7EB;
                                border-radius:10px;
                                background:#F6FBF3;
                                cursor:pointer;
                            ">

                            <div style="
                                display:flex;
                                align-items:center;
                                gap:8px;
                                margin-bottom:6px;
                            ">
                                <span style="
                                    color:#D97706;
                                    font-size:20px;
                                ">●</span>

                                <strong style="
                                    color:#005F32;
                                    font-size:14px;
                                ">
                                    Catatan Perlu Direvisi
                                </strong>
                            </div>

                            <div style="
                                color:#222;
                                font-size:13px;
                                font-weight:bold;
                                margin-bottom:5px;
                            ">
                                ${escapeNotificationText(note.title)}
                            </div>

                            <div style="
                                color:#666;
                                font-size:12px;
                                line-height:1.5;
                            ">
                                ${escapeNotificationText(note.comment)}
                            </div>

                            <div style="
                                color:#888;
                                font-size:11px;
                                margin-top:8px;
                            ">
                                ${escapeNotificationText(note.date)}
                                • Ketuk untuk membuka
                            </div>
                        </button>
                    `).join('')
                    : `
                        <p style="
                            text-align:center;
                            padding:20px 10px;
                            color:#666;
                            font-size:13px;
                        ">
                            Tidak ada catatan yang perlu direvisi.
                        </p>
                    `
                }
            </div>
        `;

        panel.style.display = 'block';

        document.getElementById('close-notification')
            .addEventListener('click', function () {
                panel.style.display = 'none';
            });

        panel.querySelectorAll('.revision-notification')
            .forEach(button => {
                button.addEventListener('click', function () {
                    panel.style.display = 'none';

                    // Buka halaman Catatan
                    window.location.hash = 'catatan';

                    // Arahkan ke catatan yang perlu direvisi
                    setTimeout(() => {
                        const articles = document.querySelectorAll(
                            '#timeline-list article'
                        );

                        const selected = articles[
                            Number(this.dataset.noteId)
                        ];

                        if (selected) {
                            selected.scrollIntoView({
                                behavior: 'smooth',
                                block: 'center'
                            });

                            selected.style.outline = '2px solid #D97706';
                            selected.style.outlineOffset = '3px';

                            setTimeout(() => {
                                selected.style.outline = '';
                                selected.style.outlineOffset = '';
                            }, 3000);
                        }
                    }, 400);
                });
            });
    }

    // Amankan teks dari HTML
    function escapeNotificationText(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Aktifkan semua tombol lonceng
    notificationButtons.forEach(button => {
        button.addEventListener('click', function (event) {
            event.stopPropagation();

            const panel = createNotificationPanel();

            if (panel.style.display === 'block') {
                panel.style.display = 'none';
            } else {
                renderNotifications();
            }
        });
    });

    // Tutup panel jika klik di luar
    document.addEventListener('click', function (event) {
        const panel = document.getElementById('notification-panel');

        if (
            panel &&
            !panel.contains(event.target) &&
            !event.target.closest('button[aria-label="Lihat notifikasi"]')
        ) {
            panel.style.display = 'none';
        }
    });

    // Hitung notifikasi saat halaman dibuka
    updateNotificationBadge(getRevisionNotes().length);

});
