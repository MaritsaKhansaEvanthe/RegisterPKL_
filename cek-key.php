<?php

$keyPath = "C:/xampp/private/face_key.php";

echo "Lokasi file: " . $keyPath . "<br>";
echo "File ditemukan: ";
var_dump(is_file($keyPath));

echo "<br>File dapat dibaca: ";
var_dump(is_readable($keyPath));

if (is_file($keyPath) && is_readable($keyPath)) {
    $key = require $keyPath;

    echo "<br>Format kunci valid: ";
    var_dump(
        is_string($key) &&
        strlen(base64_decode($key, true) ?: '') === 32
    );
}