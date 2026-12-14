
<?php

// Memanggil file koneksi database
require_once "config.php";

// Mengecek apakah database bisa diakses
try {
    $hasil = $koneksi->query("SELECT DATABASE() AS nama_database");
    $data = $hasil->fetch();

    responseJSON(
        true,
        "Koneksi database SIMPEL PKL berhasil!",
        [
            "database" => $data["nama_database"]
        ]
    );

} catch (PDOException $e) {
    responseJSON(false, "Database tidak dapat diakses");
}

?>
