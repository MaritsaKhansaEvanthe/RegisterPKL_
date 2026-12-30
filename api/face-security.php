<?php
// ========================================
// FACE ID SECURITY
// Enkripsi dan dekripsi Face Descriptor
// ========================================

function getFaceEncryptionKey(): string
{
<<<<<<< HEAD
    $keyPath = "C:/xampp/private/face_key.php";
=======
$keyPath = "C:/xampp2/private/face_key.php";
>>>>>>> aa53799 (Fix admin login authentication and update login.js)

    if (!is_file($keyPath)) {
        throw new RuntimeException("Kunci enkripsi Face ID tidak ditemukan.");
    }

    $key = require $keyPath;

    if (!is_string($key)) {
        throw new RuntimeException("Format kunci enkripsi tidak valid.");
    }

    $decodedKey = base64_decode($key, true);

    if ($decodedKey === false || strlen($decodedKey) !== 32) {
        throw new RuntimeException("Kunci enkripsi harus berukuran 256-bit.");
    }

    return $decodedKey;
}

function encryptFaceDescriptor(array $descriptor): string
{
    $key = getFaceEncryptionKey();

    $plaintext = json_encode($descriptor, JSON_THROW_ON_ERROR);

    $iv = random_bytes(12);
    $tag = "";

    $ciphertext = openssl_encrypt(
        $plaintext,
        "aes-256-gcm",
        $key,
        OPENSSL_RAW_DATA,
        $iv,
        $tag
    );

    if ($ciphertext === false) {
        throw new RuntimeException("Enkripsi Face Descriptor gagal.");
    }

    return json_encode([
        "version" => 1,
        "iv" => base64_encode($iv),
        "tag" => base64_encode($tag),
        "data" => base64_encode($ciphertext)
    ], JSON_THROW_ON_ERROR);
}

function decryptFaceDescriptor(string $encryptedData): array
{
    $key = getFaceEncryptionKey();

    $payload = json_decode($encryptedData, true);

    if (
        !is_array($payload) ||
        ($payload["version"] ?? null) !== 1
    ) {
        throw new RuntimeException("Data Face Descriptor tidak valid.");
    }

    $iv = base64_decode($payload["iv"] ?? "", true);
    $tag = base64_decode($payload["tag"] ?? "", true);
    $ciphertext = base64_decode($payload["data"] ?? "", true);

    if (
        $iv === false || strlen($iv) !== 12 ||
        $tag === false || strlen($tag) !== 16 ||
        $ciphertext === false
    ) {
        throw new RuntimeException("Format data terenkripsi tidak valid.");
    }

    $plaintext = openssl_decrypt(
        $ciphertext,
        "aes-256-gcm",
        $key,
        OPENSSL_RAW_DATA,
        $iv,
        $tag
    );

    if ($plaintext === false) {
        throw new RuntimeException("Dekripsi Face Descriptor gagal.");
    }

    $descriptor = json_decode($plaintext, true);

    if (!is_array($descriptor)) {
        throw new RuntimeException("Face Descriptor tidak valid.");
    }

    return $descriptor;
}