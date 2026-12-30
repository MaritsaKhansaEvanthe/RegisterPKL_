<?php
$path = "C:/xampp2/private/face_key.php";

if (is_file($path)) {
    echo "BERHASIL: File kunci ditemukan!";
} else {
    echo "GAGAL: File kunci tidak ditemukan!";
}