
<?php
// ========================================
// LOGIN SISWA SIMPEL PKL
// Memeriksa akun dari database
// ========================================

require_once "config.php";

// Memulai session login
if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

// Hanya menerima POST
if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    responseJSON(false, "Metode request tidak diizinkan.");
}

// Mengambil data dari JavaScript
$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);
    responseJSON(false, "Data login tidak valid.");
}

// Mengambil username dan password
$username = trim($data["username"] ?? "");
$passwordUser = $data["password"] ?? "";

if ($username === "" || $passwordUser === "") {
    http_response_code(400);
    responseJSON(false, "Username dan password wajib diisi.");
}

try {

    // Mencari akun siswa berdasarkan username
    $sql = "
        SELECT
            l.IdLogin,
            l.Username,
            l.Password,
            l.Level,
            l.IdSiswa,
            s.Nama
        FROM login l
        INNER JOIN siswa s ON l.IdSiswa = s.IdSiswa
        WHERE l.Username = ?
        AND l.Level = 2
        LIMIT 1
    ";

    $stmt = $koneksi->prepare($sql);
    $stmt->execute([$username]);

    $akun = $stmt->fetch();

    // Memeriksa apakah akun ditemukan
    if (!$akun) {
        http_response_code(401);
        responseJSON(false, "Username atau password salah.");
    }

    // Memeriksa password dengan password hash
    if (!password_verify($passwordUser, $akun["Password"])) {
        http_response_code(401);
        responseJSON(false, "Username atau password salah.");
    }

    // Membuat session baru setelah login berhasil
    session_regenerate_id(true);

    $_SESSION["login"] = true;
    $_SESSION["id_login"] = $akun["IdLogin"];
    $_SESSION["id_siswa"] = $akun["IdSiswa"];
    $_SESSION["nama"] = $akun["Nama"];
    $_SESSION["username"] = $akun["Username"];
    $_SESSION["level"] = (int) $akun["Level"];

    responseJSON(
        true,
        "Login berhasil!",
        [
            "id_siswa" => $akun["IdSiswa"],
            "nama" => $akun["Nama"],
            "username" => $akun["Username"]
        ]
    );

} catch (PDOException $e) {

    error_log("Login SIMPEL PKL: " . $e->getMessage());

    http_response_code(500);

    responseJSON(false, "Terjadi kesalahan pada server.");
}
?>
