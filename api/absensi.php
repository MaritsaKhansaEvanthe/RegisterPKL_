
<?php
// ========================================
// API ABSENSI SISWA SIMPEL PKL
// Menyimpan absensi masuk dan pulang
// ========================================

require_once "config.php";

session_start();
date_default_timezone_set("Asia/Jakarta");

// Hanya menerima request POST
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    responseJSON(false, "Metode request tidak diizinkan.");
}

// Memastikan siswa sudah login
if (
    !isset($_SESSION["login"]) ||
    $_SESSION["login"] !== true ||
    !isset($_SESSION["id_siswa"]) ||
    (int)$_SESSION["id_siswa"] <= 0
) {
    http_response_code(401);
    responseJSON(false, "Silakan login terlebih dahulu.");
}

// Membaca data JSON dari JavaScript
$input = json_decode(file_get_contents("php://input"), true);

if (!is_array($input)) {
    responseJSON(false, "Data yang dikirim tidak valid.");
}

// Mengambil identitas siswa dari session
$idSiswa = (int) $_SESSION["id_siswa"];

// Mengambil jenis absensi
$jenis = $input["jenis"] ?? "";

// Memastikan jenis absensi benar
if (!in_array($jenis, ["Masuk", "Keluar"], true)) {
    responseJSON(false, "Jenis absensi tidak valid.");
}

try {
    // Memulai transaksi database
    $koneksi->beginTransaction();

    // Mengambil tanggal dan waktu sekarang
    $tanggal = date("Y-m-d");
    $jam = date("H:i:s");

    // Mencari absensi siswa hari ini
    $query = $koneksi->prepare("
        SELECT IdAbsensi, JamMasuk, JamKeluar
        FROM absensi
        WHERE IdSiswa = ? AND Tanggal = ?
        LIMIT 1
        FOR UPDATE
    ");

    $query->execute([$idSiswa, $tanggal]);
    $absensi = $query->fetch();

    // ========================================
    // ABSENSI MASUK
    // ========================================

    if ($jenis === "Masuk") {

        // Mencegah absen masuk dua kali
        if ($absensi) {
            $koneksi->rollBack();
            responseJSON(false, "Kamu sudah melakukan absen masuk hari ini.");
        }

        // Menyimpan absensi masuk
        $simpan = $koneksi->prepare("
            INSERT INTO absensi
            (
                IdSiswa,
                Tanggal,
                JamMasuk,
                Status,
                VerifikasiFaceId
            )
            VALUES (?, ?, ?, 'Hadir', 0)
        ");

        $simpan->execute([
            $idSiswa,
            $tanggal,
            $jam
        ]);

        $idAbsensi = $koneksi->lastInsertId();

        $koneksi->commit();

        responseJSON(
            true,
            "Absensi masuk berhasil disimpan.",
            [
                "id_absensi" => $idAbsensi,
                "jenis" => "Masuk",
                "tanggal" => $tanggal,
                "jam" => $jam,
                "status" => "Hadir"
            ]
        );
    }

    // ========================================
    // ABSENSI PULANG
    // ========================================

    if ($jenis === "Keluar") {

        // Memastikan siswa sudah absen masuk
        if (!$absensi) {
            $koneksi->rollBack();
            responseJSON(false, "Kamu belum melakukan absen masuk hari ini.");
        }

        // Mencegah absen pulang dua kali
        if (!empty($absensi["JamKeluar"])) {
            $koneksi->rollBack();
            responseJSON(false, "Kamu sudah melakukan absen pulang hari ini.");
        }

        // Menyimpan waktu pulang
        $update = $koneksi->prepare("
            UPDATE absensi
            SET JamKeluar = ?
            WHERE IdAbsensi = ? AND IdSiswa = ?
        ");

        $update->execute([
            $jam,
            $absensi["IdAbsensi"],
            $idSiswa
        ]);

        $koneksi->commit();

        responseJSON(
            true,
            "Absensi pulang berhasil disimpan.",
            [
                "id_absensi" => $absensi["IdAbsensi"],
                "jenis" => "Keluar",
                "tanggal" => $tanggal,
                "jam" => $jam
            ]
        );
    }

} catch (PDOException $e) {

    // Membatalkan transaksi jika terjadi error
    if ($koneksi->inTransaction()) {
        $koneksi->rollBack();
    }

    error_log("Error Absensi: " . $e->getMessage());

    http_response_code(500);
    responseJSON(false, "Terjadi kesalahan saat menyimpan absensi.");
}
?>
