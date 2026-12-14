
<?php
// ========================================
// KONEKSI DATABASE SIMPEL PKL
// ========================================

$host = "localhost";
$username = "root";
$password = "";
$database = "registrasipkl";

try {
    $koneksi = new PDO(
        "mysql:host=$host;dbname=$database;charset=utf8mb4",
        $username,
        $password,
        [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false
        ]
    );

} catch (PDOException $e) {
    http_response_code(500);

    header("Content-Type: application/json; charset=UTF-8");

    echo json_encode([
        "success" => false,
        "message" => "Koneksi database gagal."
    ]);

    exit;
}

// Mengatur format response JSON
header("Content-Type: application/json; charset=UTF-8");

// Fungsi untuk mengirim response
function responseJSON($success, $message, $data = null) {
    echo json_encode([
        "success" => $success,
        "message" => $message,
        "data" => $data
    ]);

    exit;
}
?>
