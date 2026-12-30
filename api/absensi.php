
<?php
// =====================================================
// API ABSENSI SISWA SIMPEL PKL
// Face ID + Pencocokan Descriptor + Database
// =====================================================

require_once __DIR__ . "/config.php";
require_once __DIR__ . "/face-security.php";

session_start();
date_default_timezone_set("Asia/Jakarta");

// =====================================================
// =====================================================
// VALIDASI LOGIN SISWA
// =====================================================

if (
    !isset($_SESSION["login"]) ||
    $_SESSION["login"] !== true ||
    !isset($_SESSION["id_siswa"]) ||
    (int) $_SESSION["id_siswa"] <= 0
) {
    http_response_code(401);
    responseJSON(false, "Silakan login terlebih dahulu.");
}

$idSiswa = (int) $_SESSION["id_siswa"];

// =====================================================
// GET: AMBIL RINGKASAN KEHADIRAN SISWA
// =====================================================

if ($_SERVER["REQUEST_METHOD"] === "GET") {
    try {
        $query = $koneksi->prepare("
            SELECT
                COUNT(*) AS TotalHari,

                COALESCE(SUM(
                    CASE WHEN Status = 'Hadir'
                    THEN 1 ELSE 0 END
                ), 0) AS TotalHadir,

                COALESCE(SUM(
                    CASE WHEN Status IN ('Izin', 'Sakit')
                    THEN 1 ELSE 0 END
                ), 0) AS TotalIzin,

                COALESCE(SUM(
                    CASE WHEN Status = 'Alpa'
                    THEN 1 ELSE 0 END
                ), 0) AS TotalAlpa

            FROM absensi
            WHERE IdSiswa = ?
        ");

        $query->execute([$idSiswa]);
        $rekap = $query->fetch(PDO::FETCH_ASSOC);

        $totalHari = (int) $rekap["TotalHari"];
        $totalHadir = (int) $rekap["TotalHadir"];
        $totalIzin = (int) $rekap["TotalIzin"];
        $totalAlpa = (int) $rekap["TotalAlpa"];

        $persentase = $totalHari > 0
            ? round(($totalHadir / $totalHari) * 100)
            : 0;

        // Mengambil status absensi hari ini.
        $queryHariIni = $koneksi->prepare("
            SELECT Status, JamMasuk, JamKeluar
            FROM absensi
            WHERE IdSiswa = ?
              AND Tanggal = ?
            LIMIT 1
        ");

        $queryHariIni->execute([
            $idSiswa,
            date("Y-m-d")
        ]);

        $hariIni = $queryHariIni->fetch(PDO::FETCH_ASSOC);

        responseJSON(
            true,
            "Ringkasan kehadiran berhasil diambil.",
            [
                "total_hari" => $totalHari,
                "hadir" => $totalHadir,
                "izin_sakit" => $totalIzin,
                "alpa" => $totalAlpa,
                "persentase" => $persentase,
                "status_hari_ini" => $hariIni["Status"] ?? null,
                "jam_masuk" => $hariIni["JamMasuk"] ?? null,
                "jam_keluar" => $hariIni["JamKeluar"] ?? null
            ]
        );

    } catch (Throwable $e) {
        error_log("Error rekap absensi: " . $e->getMessage());

        http_response_code(500);
        responseJSON(false, "Gagal mengambil ringkasan kehadiran.");
    }
    exit;
}

// =====================================================
// VALIDASI REQUEST POST
// =====================================================

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    responseJSON(false, "Metode request tidak diizinkan.");
}

// =====================================================
// MEMBACA DATA JSON
// =====================================================

$input = json_decode(file_get_contents("php://input"), true);

if (!is_array($input)) {
    http_response_code(400);
    responseJSON(false, "Data yang dikirim tidak valid.");
}

$jenis = $input["jenis"] ?? "";
$faceDescriptor = $input["face_descriptor"] ?? null;

if (!in_array($jenis, ["Masuk", "Keluar"], true)) {
    http_response_code(400);
    responseJSON(false, "Jenis absensi tidak valid.");
}

// =====================================================
// VALIDASI FACE DESCRIPTOR DARI KAMERA
// =====================================================

if (
    !is_array($faceDescriptor) ||
    count($faceDescriptor) !== 128
) {
    http_response_code(400);
    responseJSON(false, "Data wajah tidak valid. Silakan pindai wajah kembali.");
}

foreach ($faceDescriptor as $value) {
    if (
        !is_numeric($value) ||
        !is_finite((float) $value)
    ) {
        http_response_code(400);
        responseJSON(false, "Data descriptor wajah tidak valid.");
    }
}

$faceDescriptor = array_map(
    "floatval",
    array_values($faceDescriptor)
);

// =====================================================
// PROSES PENCOCOKAN FACE ID
// =====================================================

try {

    // Mengambil descriptor wajah yang tersimpan saat registrasi.
    $queryFace = $koneksi->prepare("
        SELECT FaceDescriptor
        FROM facedata
        WHERE IdSiswa = ?
        LIMIT 1
    ");

    $queryFace->execute([$idSiswa]);

    $faceData = $queryFace->fetch(PDO::FETCH_ASSOC);

    if (!$faceData || empty($faceData["FaceDescriptor"])) {
        http_response_code(404);
        responseJSON(
            false,
            "Data Face ID belum terdaftar. Silakan lakukan registrasi wajah terlebih dahulu."
        );
    }

    // Mendekripsi descriptor dari database.
    $registeredDescriptor = decryptFaceDescriptor(
        $faceData["FaceDescriptor"]
    );

    if (
        !is_array($registeredDescriptor) ||
        count($registeredDescriptor) !== 128
    ) {
        throw new RuntimeException(
            "Data Face ID yang tersimpan tidak valid."
        );
    }

    $registeredDescriptor = array_values($registeredDescriptor);

    // =================================================
    // MENGHITUNG JARAK DESCRIPTOR
    // =================================================

    $distance = 0.0;

    for ($i = 0; $i < 128; $i++) {

        if (
            !is_numeric($registeredDescriptor[$i]) ||
            !is_finite((float) $registeredDescriptor[$i])
        ) {
            throw new RuntimeException(
                "Format descriptor wajah terdaftar tidak valid."
            );
        }

        $difference =
            $faceDescriptor[$i] -
            (float) $registeredDescriptor[$i];

        $distance += $difference * $difference;
    }

    $distance = sqrt($distance);

    // Ambang awal pencocokan.
    // Nilai ini perlu diuji menggunakan sampel yang sah
    // sebelum sistem digunakan untuk absensi sebenarnya.
    $FACE_THRESHOLD = 0.50;

    if ($distance > $FACE_THRESHOLD) {
        http_response_code(403);

        responseJSON(
            false,
            "Wajah tidak cocok dengan data saat registrasi. Silakan coba kembali."
        );
    }

    // =================================================
    // PENCOCOKAN BERHASIL, LANJUT SIMPAN ABSENSI
    // =================================================

    $koneksi->beginTransaction();

    $tanggal = date("Y-m-d");
    $jam = date("H:i:s");

    // Mengunci data absensi hari ini.
    $query = $koneksi->prepare("
        SELECT IdAbsensi, JamMasuk, JamKeluar
        FROM absensi
        WHERE IdSiswa = ?
          AND Tanggal = ?
        LIMIT 1
        FOR UPDATE
    ");

    $query->execute([
        $idSiswa,
        $tanggal
    ]);

    $absensi = $query->fetch(PDO::FETCH_ASSOC);

    // =================================================
    // ABSENSI MASUK
    // =================================================

    if ($jenis === "Masuk") {

        if ($absensi) {
            $koneksi->rollBack();

            responseJSON(
                false,
                "Kamu sudah melakukan absen masuk hari ini."
            );
        }

        $simpan = $koneksi->prepare("
            INSERT INTO absensi
            (
                IdSiswa,
                Tanggal,
                JamMasuk,
                Status,
                VerifikasiFaceId
            )
            VALUES (?, ?, ?, 'Hadir', 1)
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
            "Absensi masuk berhasil diverifikasi dan disimpan.",
            [
                "id_absensi" => $idAbsensi,
                "jenis" => "Masuk",
                "tanggal" => $tanggal,
                "jam" => $jam,
                "status" => "Hadir",
                "verifikasi_face_id" => true
            ]
        );
    }

    // =================================================
    // ABSENSI PULANG
    // =================================================

    if ($jenis === "Keluar") {

        if (!$absensi) {
            $koneksi->rollBack();

            responseJSON(
                false,
                "Kamu belum melakukan absen masuk hari ini."
            );
        }

        if (empty($absensi["JamMasuk"])) {
            $koneksi->rollBack();

            responseJSON(
                false,
                "Data absensi masuk belum tersedia."
            );
        }

        if (!empty($absensi["JamKeluar"])) {
            $koneksi->rollBack();

            responseJSON(
                false,
                "Kamu sudah melakukan absen pulang hari ini."
            );
        }

        $update = $koneksi->prepare("
            UPDATE absensi
            SET
                JamKeluar = ?,
                VerifikasiFaceId = 1
            WHERE IdAbsensi = ?
              AND IdSiswa = ?
        ");

        $update->execute([
            $jam,
            $absensi["IdAbsensi"],
            $idSiswa
        ]);

        $koneksi->commit();

        responseJSON(
            true,
            "Absensi pulang berhasil diverifikasi dan disimpan.",
            [
                "id_absensi" => $absensi["IdAbsensi"],
                "jenis" => "Keluar",
                "tanggal" => $tanggal,
                "jam" => $jam,
                "verifikasi_face_id" => true
            ]
        );
    }

} catch (Throwable $e) {

    // Membatalkan transaksi jika masih berjalan.
    if ($koneksi->inTransaction()) {
        $koneksi->rollBack();
    }

    // Detail error hanya dicatat di log server.
    error_log(
        "Error API Absensi Face ID: " . $e->getMessage()
    );

    http_response_code(500);

    responseJSON(
        false,
        "Terjadi kesalahan saat memproses verifikasi dan penyimpanan absensi."
    );
}
?>
