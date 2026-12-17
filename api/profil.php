<?php
// ========================================
// PROFIL SISWA SIMPEL PKL
// Mengambil data siswa dari database
// ========================================

require_once "config.php";

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Memastikan yang login adalah siswa
if (
    !isset($_SESSION["login"]) ||
    $_SESSION["login"] !== true ||
    !isset($_SESSION["role"]) ||
    $_SESSION["role"] !== "siswa" ||
    !isset($_SESSION["id_siswa"])
) {
    http_response_code(401);
    responseJSON(false, "Silakan login sebagai siswa terlebih dahulu.");
    exit;
}

try {
    $sql = "
        SELECT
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
            TanggalMulai,
            TanggalSelesai
        FROM siswa
        WHERE IdSiswa = ?
        LIMIT 1
    ";

    $stmt = $koneksi->prepare($sql);
    $stmt->execute([$_SESSION["id_siswa"]]);

    $siswa = $stmt->fetch(PDO::FETCH_ASSOC);

    if (!$siswa) {
        http_response_code(404);
        responseJSON(false, "Data siswa tidak ditemukan.");
    }

    responseJSON(true, "Data profil berhasil diambil.", [
        "id_siswa" => $siswa["IdSiswa"],
        "nisn" => $siswa["NISN"],
        "nis" => $siswa["NIS"],
        "nama" => $siswa["Nama"],
        "asal_sekolah" => $siswa["AsalSekolah"],
        "jurusan" => $siswa["Jurusan"],
        "no_hp" => $siswa["NoHp"],
        "alamat" => $siswa["Alamat"],
        "foto" => $siswa["Foto"],
        "unit" => $siswa["Unit"],
        "tanggal_mulai" => $siswa["TanggalMulai"],
        "tanggal_selesai" => $siswa["TanggalSelesai"]
    ]);

} catch (PDOException $e) {
    error_log("Profil SIMPEL PKL: " . $e->getMessage());

    http_response_code(500);
    responseJSON(false, "Terjadi kesalahan saat mengambil profil.");
}
?>