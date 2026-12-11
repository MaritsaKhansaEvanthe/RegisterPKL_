
<?php
// ========================================
// REGISTER SISWA SIMPEL PKL
// Menyimpan data siswa dan akun login
// ========================================

require_once "config.php";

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

// Memeriksa format email
if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    responseJSON(false, "Format email tidak valid.");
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

    // Mengamankan password menggunakan hash
    $passwordHash = password_hash(
        $passwordUser,
        PASSWORD_DEFAULT
    );

    // Memulai transaksi database
    $koneksi->beginTransaction();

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

    // Mengambil ID siswa yang baru dibuat
    $idSiswa = $koneksi->lastInsertId();

    // Menyimpan akun login siswa
    // Level 2 ditetapkan sebagai level siswa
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

    // Menyelesaikan transaksi
    $koneksi->commit();

    responseJSON(
        true,
        "Registrasi siswa berhasil!",
        [
            "id_siswa" => $idSiswa,
            "username" => $email
        ]
    );

} catch (PDOException $e) {

    // Membatalkan transaksi jika terjadi kesalahan
    if ($koneksi->inTransaction()) {
        $koneksi->rollBack();
    }

    error_log("Registrasi SIMPEL PKL: " . $e->getMessage());

    http_response_code(500);

    responseJSON(
        false,
        "Registrasi gagal. Periksa struktur tabel database."
    );

} catch (Throwable $e) {

    if ($koneksi->inTransaction()) {
        $koneksi->rollBack();
    }

    error_log("Registrasi SIMPEL PKL: " . $e->getMessage());

    http_response_code(500);

    responseJSON(
        false,
        "Terjadi kesalahan pada proses registrasi."
    );
}
?>
