
<?php
// ========================================
// REGISTER SISWA SIMPEL PKL
// Menyimpan biodata, akun login, dan Face ID
// ========================================

require_once "config.php";
require_once "face-security.php";

// Hanya menerima request POST
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    responseJSON(false, "Metode request tidak diizinkan.");
}

// Mengambil data JSON dari JavaScript
$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);
    responseJSON(false, "Data registrasi tidak valid.");
}

// Mengambil data formulir
$nama = trim($data["nama"] ?? "");
$nisn = trim($data["nisn"] ?? "");
$nis = trim($data["nis"] ?? "");
$noHp = trim($data["no_hp"] ?? "");
$alamat = trim($data["alamat"] ?? "");
$asalSekolah = trim($data["asal_sekolah"] ?? "");
$jurusan = trim($data["jurusan"] ?? "");
$unit = trim($data["unit"] ?? "");
$tanggalMulai = trim($data["tanggal_mulai"] ?? "");
$tanggalSelesai = trim($data["tanggal_selesai"] ?? "");
$email = trim($data["email"] ?? "");
$passwordUser = $data["password"] ?? "";

// Mengambil Face Descriptor
$faceDescriptor = $data["face_descriptor"] ?? null;

// Memeriksa data wajib
if (
    $nama === "" ||
    $nisn === "" ||
    $nis === "" ||
    $noHp === "" ||
    $alamat === "" ||
    $asalSekolah === "" ||
    $jurusan === "" ||
    $unit === "" ||
    $tanggalMulai === "" ||
    $tanggalSelesai === "" ||
    $email === "" ||
    $passwordUser === ""
) {
    http_response_code(400);
    responseJSON(false, "Mohon lengkapi seluruh data registrasi.");
}

// Memeriksa persetujuan penggunaan Face ID
if (($data["face_consent"] ?? false) !== true) {
    http_response_code(400);
    responseJSON(false, "Persetujuan penggunaan data wajah diperlukan.");
}

// Memeriksa Face Descriptor
if (
    !is_array($faceDescriptor) ||
    count($faceDescriptor) !== 128
) {
    http_response_code(400);
    responseJSON(false, "Data Face ID tidak valid. Silakan pindai wajah kembali.");
}

// Memastikan semua nilai descriptor berupa angka valid
foreach ($faceDescriptor as $value) {
    if (
        !is_numeric($value) ||
        !is_finite((float) $value)
    ) {
        http_response_code(400);
        responseJSON(false, "Format Face Descriptor tidak valid.");
    }
}

// Mengubah descriptor menjadi array angka
$faceDescriptor = array_map(
    "floatval",
    $faceDescriptor
);

// Memeriksa format email
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    responseJSON(false, "Format email tidak valid.");
}

// Memeriksa panjang data
if (
    strlen($nisn) > 20 ||
    strlen($nis) > 20 ||
    strlen($nama) > 100 ||
    strlen($asalSekolah) > 150 ||
    strlen($jurusan) > 100 ||
    strlen($noHp) > 20 ||
    strlen($unit) > 100 ||
    strlen($email) > 50
) {
    http_response_code(400);
    responseJSON(false, "Ada data yang melebihi batas karakter database.");
}

// Memeriksa password
if (
    strlen($passwordUser) < 6 ||
    !preg_match("/[A-Z]/", $passwordUser) ||
    !preg_match("/[a-z]/", $passwordUser)
) {
    http_response_code(400);
    responseJSON(
        false,
        "Password minimal 6 karakter dan harus mengandung huruf besar serta huruf kecil."
    );
}

// Memeriksa format tanggal
$formatTanggal = "/^\d{4}-\d{2}-\d{2}$/";

if (
    !preg_match($formatTanggal, $tanggalMulai) ||
    !preg_match($formatTanggal, $tanggalSelesai)
) {
    http_response_code(400);
    responseJSON(false, "Format tanggal tidak valid.");
}

// Memastikan tanggal benar-benar valid
$tanggalMulaiObj = DateTime::createFromFormat("!Y-m-d", $tanggalMulai);
$tanggalSelesaiObj = DateTime::createFromFormat("!Y-m-d", $tanggalSelesai);

if (
    !$tanggalMulaiObj ||
    !$tanggalSelesaiObj ||
    $tanggalMulaiObj->format("Y-m-d") !== $tanggalMulai ||
    $tanggalSelesaiObj->format("Y-m-d") !== $tanggalSelesai
) {
    http_response_code(400);
    responseJSON(false, "Tanggal PKL tidak valid.");
}

// Memeriksa urutan tanggal PKL
if ($tanggalSelesai < $tanggalMulai) {
    http_response_code(400);
    responseJSON(false, "Tanggal selesai tidak boleh sebelum tanggal mulai.");
}

try {
    // Memeriksa apakah email sudah digunakan
    $cekLogin = $koneksi->prepare(
        "SELECT IdLogin FROM login
         WHERE Username = ?
         LIMIT 1"
    );

    $cekLogin->execute([$email]);

    if ($cekLogin->fetch()) {
        http_response_code(409);
        responseJSON(false, "Email sudah digunakan.");
    }

    // Memeriksa apakah NISN sudah terdaftar
    $cekNISN = $koneksi->prepare(
        "SELECT IdSiswa FROM siswa
         WHERE NISN = ?
         LIMIT 1"
    );

    $cekNISN->execute([$nisn]);

    if ($cekNISN->fetch()) {
        http_response_code(409);
        responseJSON(false, "NISN sudah terdaftar.");
    }

    // Mengenkripsi descriptor sebelum transaksi
    $encryptedDescriptor = encryptFaceDescriptor($faceDescriptor);

    // Memulai transaksi database
    $koneksi->beginTransaction();

    // Mengamankan password
    $passwordHash = password_hash(
        $passwordUser,
        PASSWORD_DEFAULT
    );

    // Menyimpan biodata siswa
    $sqlSiswa = "
        INSERT INTO siswa (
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
        ) VALUES (?, ?, ?, ?, ?, ?, ?, NULL, ?, ?, ?)
    ";

    $stmtSiswa = $koneksi->prepare($sqlSiswa);

    $stmtSiswa->execute([
        $nisn,
        $nis,
        $nama,
        $asalSekolah,
        $jurusan,
        $noHp,
        $alamat,
        $unit,
        $tanggalMulai,
        $tanggalSelesai
    ]);

    // Mengambil ID siswa
    $idSiswa = $koneksi->lastInsertId();

    if (!$idSiswa) {
        throw new RuntimeException("ID siswa gagal dibuat.");
    }

    // Menyimpan akun login
    $sqlLogin = "
        INSERT INTO login (
            Username,
            Password,
            Level,
            IdAdmin,
            IdSiswa
        ) VALUES (?, ?, 2, NULL, ?)
    ";

    $stmtLogin = $koneksi->prepare($sqlLogin);

    $stmtLogin->execute([
        $email,
        $passwordHash,
        $idSiswa
    ]);

    // Menyimpan Face Descriptor terenkripsi
    $sqlFace = "
        INSERT INTO facedata (
            IdSiswa,
            FaceDescriptor
        ) VALUES (?, ?)
    ";

    $stmtFace = $koneksi->prepare($sqlFace);

    $stmtFace->execute([
        $idSiswa,
        $encryptedDescriptor
    ]);

    // Menyelesaikan seluruh transaksi
    $koneksi->commit();

    responseJSON(
        true,
        "Registrasi siswa dan Face ID berhasil!",
        [
            "id_siswa" => $idSiswa,
            "username" => $email,
            "face_id_registered" => true
        ]
    );

} catch (PDOException $e) {

    if ($koneksi->inTransaction()) {
        $koneksi->rollBack();
    }

    error_log("Registrasi SIMPEL PKL: " . $e->getMessage());

    http_response_code(500);

    responseJSON(
        false,
        "Registrasi gagal. Periksa struktur database dan koneksi server."
    );

} catch (Throwable $e) {

    if ($koneksi->inTransaction()) {
        $koneksi->rollBack();
    }

    error_log("Registrasi SIMPEL PKL: " . $e->getMessage());

    http_response_code(500);

    responseJSON(
        false,
        "Terjadi kesalahan pada proses registrasi Face ID."
    );
}
?>
