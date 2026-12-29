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

$identifier   = trim($data["username"] ?? $data["email"] ?? "");
$passwordUser = $data["password"] ?? "";
$loginType = $data["login_type"] ?? "siswa";

if ($identifier === "" || $passwordUser === "") {
    http_response_code(400);
    responseJSON(false, "Email/username dan password wajib diisi.");
}

try {
    // 1. LOGIN ADMIN (bisa pakai Email atau Username di tabel administrator, Level 1)
    $sqlAdmin = "SELECT IdAdmin, Nama, Username, Email, Password, Level
                 FROM administrator
                 WHERE (Email = ? OR Username = ?)
                   AND Level = 1
                 LIMIT 1";

    // =====================================
    // LOGIN KHUSUS ADMIN
    // =====================================
    if ($loginType === "admin") {

        $sqlAdmin = "SELECT IdAdmin, Nama, Username, Password, Level
                     FROM administrator
                     WHERE Username = ?
                     LIMIT 1";

    $stmtAdmin = $koneksi->prepare($sqlAdmin);
    $stmtAdmin->execute([$identifier, $identifier]);
    $admin = $stmtAdmin->fetch();
        $stmtAdmin = $koneksi->prepare($sqlAdmin);
        $stmtAdmin->execute([$username]);
        $admin = $stmtAdmin->fetch();

        if (!$admin || !password_verify($passwordUser, $admin["Password"])) {
            http_response_code(401);
            responseJSON(false, "Username atau password admin salah.");
        }

        session_regenerate_id(true);

        $_SESSION["login"]    = true;
        $_SESSION["role"]     = "admin";
        $_SESSION["id_admin"] = (int) $admin["IdAdmin"];
        $_SESSION["nama"]     = $admin["Nama"];
        $_SESSION["username"] = $admin["Username"];
        $_SESSION["email"]    = $admin["Email"];
        $_SESSION["level"]    = (int) $admin["Level"];

        responseJSON(true, "Login admin berhasil!", [
            "role"     => "admin",
            "redirect" => "admin.html", // ganti jika halaman admin kamu pakai nama/ekstensi lain
            "id_admin" => (int) $admin["IdAdmin"],
            "nama"     => $admin["Nama"],
            "username" => $admin["Username"],
            "email"    => $admin["Email"]
        ]);
    }

    // 2. LOGIN SISWA / USER (tetap seperti sistem sebelumnya, Level 2)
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
    // =====================================
    // LOGIN SISWA
    // =====================================
    $sql = "SELECT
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
            LIMIT 1";

    $stmt = $koneksi->prepare($sql);
    $stmt->execute([$identifier]);
    $akun = $stmt->fetch();

    if (!$akun || !password_verify($passwordUser, $akun["Password"])) {
        http_response_code(401);
        responseJSON(false, "Email/username atau password salah.");
    }

    session_regenerate_id(true);

    $_SESSION["login"]    = true;
    $_SESSION["role"]     = "siswa";
    $_SESSION["id_login"] = (int) $akun["IdLogin"];
    $_SESSION["id_siswa"] = (int) $akun["IdSiswa"];
    $_SESSION["nama"]     = $akun["Nama"];
    $_SESSION["username"] = $akun["Username"];
    $_SESSION["level"]    = (int) $akun["Level"];

    responseJSON(true, "Login berhasil!", [
        "role"     => "siswa",
        "redirect" => "index.html", // ganti jika dashboard user kamu pakai nama lain
        "id_siswa" => (int) $akun["IdSiswa"],
        "nama"     => $akun["Nama"],
        "username" => $akun["Username"]
    ]);

} catch (PDOException $e) {

    error_log("Login SIMPEL PKL: " . $e->getMessage());

    http_response_code(500);
    responseJSON(false, "Terjadi kesalahan pada server.");
}
?>