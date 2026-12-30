
<?php
require_once "config.php";

if (session_status() === PHP_SESSION_NONE) {
    session_start();
}

if ($_SERVER["REQUEST_METHOD"] !== "POST") {
    http_response_code(405);
    responseJSON(false, "Metode request tidak diizinkan.");
}

$data = json_decode(file_get_contents("php://input"), true);

if (!is_array($data)) {
    http_response_code(400);
    responseJSON(false, "Data login tidak valid.");
}

$identifier = trim($data["username"] ?? $data["email"] ?? "");
$passwordUser = $data["password"] ?? "";

if ($identifier === "" || $passwordUser === "") {
    http_response_code(400);
    responseJSON(false, "Email dan password wajib diisi.");
}

try {

    // =====================================
    // 1. CEK AKUN ADMIN TERLEBIH DAHULU
    // =====================================

    $sqlAdmin = "
        SELECT IdAdmin, Nama, Username, Email, Password, Level
        FROM administrator
        WHERE (Email = ? OR Username = ?)
          AND Level = 1
        LIMIT 1
    ";

    $stmtAdmin = $koneksi->prepare($sqlAdmin);
    $stmtAdmin->execute([$identifier, $identifier]);
    $admin = $stmtAdmin->fetch(PDO::FETCH_ASSOC);

    // Jika akun ditemukan sebagai admin
    if ($admin) {

        if (!password_verify($passwordUser, $admin["Password"])) {
            http_response_code(401);
            responseJSON(false, "Email atau password salah.");
        }

        session_regenerate_id(true);

        $_SESSION["login"] = true;
        $_SESSION["role"] = "admin";
        $_SESSION["id_admin"] = (int) $admin["IdAdmin"];
        $_SESSION["nama"] = $admin["Nama"];
        $_SESSION["username"] = $admin["Username"];
        $_SESSION["email"] = $admin["Email"];
        $_SESSION["level"] = (int) $admin["Level"];

        responseJSON(true, "Login admin berhasil!", [
            "role"     => "admin",
            "redirect" => "index.html#admin",
            "id_admin" => (int) $admin["IdAdmin"],
            "nama" => $admin["Nama"],
            "username" => $admin["Username"],
            "email" => $admin["Email"]
        ]);
    }

    // =====================================
    // 2. CEK AKUN SISWA
    // =====================================

    $sqlSiswa = "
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

    $stmtSiswa = $koneksi->prepare($sqlSiswa);
    $stmtSiswa->execute([$identifier]);
    $akun = $stmtSiswa->fetch(PDO::FETCH_ASSOC);

    if (!$akun || !password_verify($passwordUser, $akun["Password"])) {
        http_response_code(401);
        responseJSON(false, "Email atau password salah.");
    }

    session_regenerate_id(true);

    $_SESSION["login"] = true;
    $_SESSION["role"] = "siswa";
    $_SESSION["id_login"] = (int) $akun["IdLogin"];
    $_SESSION["id_siswa"] = (int) $akun["IdSiswa"];
    $_SESSION["nama"] = $akun["Nama"];
    $_SESSION["username"] = $akun["Username"];
    $_SESSION["level"] = (int) $akun["Level"];

    responseJSON(true, "Login berhasil!", [
        "role"     => "siswa",
        "redirect" => "index.html#dashboard",
        "id_siswa" => (int) $akun["IdSiswa"],
        "nama" => $akun["Nama"],
        "username" => $akun["Username"]
    ]);

} catch (PDOException $e) {

    error_log("Login SIMPEL PKL: " . $e->getMessage());

    http_response_code(500);
    responseJSON(false, "Terjadi kesalahan pada server.");
}
?>
