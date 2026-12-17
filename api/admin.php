
<?php
require_once "config.php";

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

header("Content-Type: application/json; charset=UTF-8");

// Pastikan hanya admin yang bisa mengakses API ini
if (
    empty($_SESSION["login"]) ||
    ($_SESSION["role"] ?? "") !== "admin" ||
    empty($_SESSION["id_admin"])
) {
    http_response_code(401);
    responseJSON(false, "Akses ditolak. Silakan login sebagai admin.");
}

try {
    $method = $_SERVER["REQUEST_METHOD"];

    // =====================================
    // VERIFIKASI CATATAN DAN IZIN
    // =====================================
    if ($method === "POST") {
        $data = json_decode(file_get_contents("php://input"), true);

        $aksi = $data["aksi"] ?? "";
        $id = (int) ($data["id"] ?? 0);
        $status = $data["status"] ?? "";

        if ($id <= 0 || !in_array($status, ["Disetujui", "Ditolak"], true)) {
            http_response_code(400);
            responseJSON(false, "Data verifikasi tidak valid.");
        }

        if ($aksi === "verifikasi-catatan") {
            $sql = "UPDATE catatankegiatan
                    SET Status = ?
                    WHERE IdCatatan = ?";
        } elseif ($aksi === "verifikasi-izin") {
            $sql = "UPDATE pengajuanizin
                    SET Status = ?
                    WHERE IdIzin = ?";
        } else {
            http_response_code(400);
            responseJSON(false, "Aksi tidak dikenali.");
        }

        $stmt = $koneksi->prepare($sql);
        $stmt->execute([$status, $id]);

        responseJSON(true, "Verifikasi berhasil.");
    }

    if ($method !== "GET") {
        http_response_code(405);
        responseJSON(false, "Metode request tidak diizinkan.");
    }

    $aksi = $_GET["aksi"] ?? "dashboard";

    // =====================================
    // DASHBOARD
    // =====================================
    if ($aksi === "dashboard") {
        $totalSiswa = $koneksi->query(
            "SELECT COUNT(*) FROM siswa"
        )->fetchColumn();

        $totalHadir = $koneksi->query(
            "SELECT COUNT(*) FROM absensi
             WHERE Tanggal = CURDATE()
             AND Status = 'Hadir'"
        )->fetchColumn();

        $catatanMenunggu = $koneksi->query(
            "SELECT COUNT(*) FROM catatankegiatan
             WHERE Status = 'Menunggu'"
        )->fetchColumn();

        $izinMenunggu = $koneksi->query(
            "SELECT COUNT(*) FROM pengajuanizin
             WHERE Status = 'Menunggu'"
        )->fetchColumn();

        responseJSON(true, "Data dashboard berhasil diambil.", [
            "total_siswa" => (int) $totalSiswa,
            "total_hadir" => (int) $totalHadir,
            "catatan_menunggu" => (int) $catatanMenunggu,
            "izin_menunggu" => (int) $izinMenunggu
        ]);
    }

    // =====================================
    // DATA SISWA
    // =====================================
    if ($aksi === "siswa") {
        $sql = "SELECT
                    IdSiswa,
                    NISN,
                    NIS,
                    Nama,
                    AsalSekolah,
                    Jurusan,
                    NoHp,
                    Alamat,
                    Foto,
                    Unit,
                    TanggalMulai
                FROM siswa
                ORDER BY IdSiswa DESC";

        $data = $koneksi->query($sql)->fetchAll(PDO::FETCH_ASSOC);

        responseJSON(true, "Data siswa berhasil diambil.", $data);
    }

    // =====================================
    // DATA ABSENSI
    // =====================================
    if ($aksi === "absensi") {
        $sql = "SELECT
                    a.IdAbsensi,
                    a.IdSiswa,
                    s.Nama,
                    a.Tanggal,
                    a.JamMasuk,
                    a.JamKeluar,
                    a.Status
                FROM absensi a
                INNER JOIN siswa s ON a.IdSiswa = s.IdSiswa
                ORDER BY a.Tanggal DESC, a.IdAbsensi DESC";

        $data = $koneksi->query($sql)->fetchAll(PDO::FETCH_ASSOC);

        responseJSON(true, "Data absensi berhasil diambil.", $data);
    }

    // =====================================
    // DATA CATATAN KEGIATAN
    // =====================================
    if ($aksi === "catatan") {
        $sql = "SELECT
                    c.IdCatatan,
                    c.IdSiswa,
                    s.Nama,
                    c.Tanggal,
                    c.Kegiatan,
                    c.JamMulai,
                    c.JamSelesai,
                    c.Status,
                    c.CreatedAt
                FROM catatankegiatan c
                INNER JOIN siswa s ON c.IdSiswa = s.IdSiswa
                ORDER BY c.CreatedAt DESC";

        $data = $koneksi->query($sql)->fetchAll(PDO::FETCH_ASSOC);

        responseJSON(true, "Data catatan berhasil diambil.", $data);
    }

    // =====================================
    // DATA PENGAJUAN IZIN
    // =====================================
    if ($aksi === "izin") {
        $sql = "SELECT
                    i.IdIzin,
                    i.IdSiswa,
                    s.Nama,
                    i.TanggalMulai,
                    i.TanggalSelesai,
                    i.JenisIzin,
                    i.Alasan,
                    i.Bukti,
                    i.Status,
                    i.CreatedAt
                FROM pengajuanizin i
                INNER JOIN siswa s ON i.IdSiswa = s.IdSiswa
                ORDER BY i.CreatedAt DESC";

        $data = $koneksi->query($sql)->fetchAll(PDO::FETCH_ASSOC);

        responseJSON(true, "Data pengajuan izin berhasil diambil.", $data);
    }

    http_response_code(404);
    responseJSON(false, "Data yang diminta tidak ditemukan.");

} catch (PDOException $e) {
    error_log("Admin SIMPEL PKL: " . $e->getMessage());
    http_response_code(500);
    responseJSON(false, "Terjadi kesalahan saat mengambil data.");
}
?>
