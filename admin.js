
document.addEventListener("DOMContentLoaded", () => {
    const API_ADMIN = "api/admin.php";

    const menuButtons = document.querySelectorAll("[data-admin-view]");
    const adminViews = document.querySelectorAll("[data-admin-section]");

    // =====================================
    // FUNGSI MENGAMBIL DATA DARI API
    // =====================================
    async function ambilData(aksi) {
        try {
            const response = await fetch(
                `${API_ADMIN}?aksi=${encodeURIComponent(aksi)}`,
                {
                    method: "GET",
                    credentials: "same-origin"
                }
            );

            const hasil = await response.json();

            if (!response.ok || !hasil.success) {
                throw new Error(hasil.message || "Gagal mengambil data.");
            }

            return hasil.data;
        } catch (error) {
            console.error(error);
            alert(error.message);
            return null;
        }
    }

    // =====================================
    // GANTI HALAMAN ADMIN
    // =====================================
    function bukaHalaman(nama) {
        adminViews.forEach(view => {
            view.classList.toggle(
                "hidden",
                view.dataset.adminSection !== nama
            );
        });

        menuButtons.forEach(button => {
            button.classList.toggle(
                "active",
                button.dataset.adminView === nama
            );
        });

        if (nama === "dashboard") tampilkanDashboard();
        if (nama === "siswa") tampilkanSiswa();
        if (nama === "absensi") tampilkanAbsensi();
        if (nama === "catatan") tampilkanCatatan();
        if (nama === "izin") tampilkanIzin();
    }

    menuButtons.forEach(button => {
        button.addEventListener("click", () => {
            bukaHalaman(button.dataset.adminView);
        });
    });

    // =====================================
    // FUNGSI AMAN UNTUK MENAMPILKAN TEKS
    // =====================================
    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);
    }

    function isiTabel(id, html) {
        const tbody = document.getElementById(id);

        if (tbody) tbody.innerHTML = html;
    }

    // =====================================
    // DASHBOARD
    // =====================================
    async function tampilkanDashboard() {
        const data = await ambilData("dashboard");
        if (!data) return;

        const elemen = {
            "stat-total": data.total_siswa,
            "stat-hadir": data.total_hadir,
            "stat-catatan": data.catatan_menunggu,
            "stat-izin": data.izin_menunggu
        };

        Object.entries(elemen).forEach(([id, nilai]) => {
            const el = document.getElementById(id);
            if (el) el.textContent = nilai ?? 0;
        });
    }

    // =====================================
    // DATA SISWA
    // =====================================
    async function tampilkanSiswa() {
        const data = await ambilData("siswa");
        if (!data) return;

        if (data.length === 0) {
            isiTabel("admin-siswa-body",
                `<tr><td colspan="7">Belum ada data siswa.</td></tr>`
            );
            return;
        }

        isiTabel("admin-siswa-body", data.map(siswa => `
            <tr>
                <td>${escapeHTML(siswa.NIS)}</td>
                <td>${escapeHTML(siswa.Nama)}</td>
                <td>${escapeHTML(siswa.AsalSekolah)}</td>
                <td>${escapeHTML(siswa.Jurusan)}</td>
                <td>${escapeHTML(siswa.NoHp)}</td>
                <td>${escapeHTML(siswa.Unit)}</td>
                <td>${escapeHTML(siswa.TanggalMulai)}</td>
            </tr>
        `).join(""));
    }

    // =====================================
    // DATA ABSENSI
    // =====================================
    async function tampilkanAbsensi() {
        const data = await ambilData("absensi");
        if (!data) return;

        if (data.length === 0) {
            isiTabel("admin-absensi-body",
                `<tr><td colspan="6">Belum ada data absensi.</td></tr>`
            );
            return;
        }

        isiTabel("admin-absensi-body", data.map(item => `
            <tr>
                <td>${escapeHTML(item.Nama)}</td>
                <td>${escapeHTML(item.Tanggal)}</td>
                <td>${escapeHTML(item.JamMasuk)}</td>
                <td>${escapeHTML(item.JamKeluar)}</td>
                <td>${escapeHTML(item.Status)}</td>
            </tr>
        `).join(""));
    }

    // =====================================
    // DATA CATATAN KEGIATAN
    // =====================================
    async function tampilkanCatatan() {
        const data = await ambilData("catatan");
        if (!data) return;

        if (data.length === 0) {
            isiTabel("admin-catatan-body",
                `<tr><td colspan="6">Belum ada catatan kegiatan.</td></tr>`
            );
            return;
        }

        isiTabel("admin-catatan-body", data.map(item => `
            <tr>
                <td>${escapeHTML(item.Nama)}</td>
                <td>${escapeHTML(item.Tanggal)}</td>
                <td>${escapeHTML(item.Kegiatan)}</td>
                <td>${escapeHTML(item.JamMulai)} - ${escapeHTML(item.JamSelesai)}</td>
                <td>${escapeHTML(item.Status)}</td>
                <td>
                    ${tombolVerifikasi("verifikasi-catatan", item.IdCatatan, item.Status)}
                </td>
            </tr>
        `).join(""));
    }

    // =====================================
    // DATA PENGAJUAN IZIN
    // =====================================
    async function tampilkanIzin() {
        const data = await ambilData("izin");
        if (!data) return;

        if (data.length === 0) {
            isiTabel("admin-izin-body",
                `<tr><td colspan="6">Belum ada pengajuan izin.</td></tr>`
            );
            return;
        }

        isiTabel("admin-izin-body", data.map(item => `
            <tr>
                <td>${escapeHTML(item.Nama)}</td>
                <td>${escapeHTML(item.JenisIzin)}</td>
                <td>${escapeHTML(item.TanggalMulai)}</td>
                <td>${escapeHTML(item.TanggalSelesai)}</td>
                <td>${escapeHTML(item.Status)}</td>
                <td>
                    ${tombolVerifikasi("verifikasi-izin", item.IdIzin, item.Status)}
                </td>
            </tr>
        `).join(""));
    }

    // =====================================
    // TOMBOL VERIFIKASI
    // =====================================
    function tombolVerifikasi(aksi, id, status) {
        if (status !== "Menunggu") {
            return escapeHTML(status);
        }

        return `
            <button type="button"
                class="btn-setujui"
                data-aksi="${aksi}"
                data-id="${Number(id)}"
                data-status="Disetujui">
                Setujui
            </button>

            <button type="button"
                class="btn-tolak"
                data-aksi="${aksi}"
                data-id="${Number(id)}"
                data-status="Ditolak">
                Tolak
            </button>
        `;
    }

    document.addEventListener("click", async event => {
        const button = event.target.closest("[data-aksi]");
        if (!button) return;

        const konfirmasi = confirm(
            `Yakin ingin mengubah status menjadi ${button.dataset.status}?`
        );

        if (!konfirmasi) return;

        button.disabled = true;

        try {
            const response = await fetch(API_ADMIN, {
                method: "POST",
                credentials: "same-origin",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    aksi: button.dataset.aksi,
                    id: Number(button.dataset.id),
                    status: button.dataset.status
                })
            });

            const hasil = await response.json();

            if (!response.ok || !hasil.success) {
                throw new Error(hasil.message || "Verifikasi gagal.");
            }

            alert(hasil.message || "Verifikasi berhasil.");

            if (button.dataset.aksi === "verifikasi-catatan") {
                tampilkanCatatan();
            } else {
                tampilkanIzin();
            }

            tampilkanDashboard();

        } catch (error) {
            alert(error.message);
            button.disabled = false;
        }
    });

    // =====================================
    // MULAI DASHBOARD
    // =====================================
    if (document.querySelector('[data-admin-section="dashboard"]')) {
        bukaHalaman("dashboard");
    }
});
