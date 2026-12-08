<?php
declare(strict_types=1);
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$host = 'localhost';
$db   = 'cleanflow_erp';
$user = 'root';
$pass = ''; // Sesuaikan jika MySQL Anda memakai password.

function respond(int $status, array $payload): void {
    http_response_code($status);
    echo json_encode($payload, JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $pdo = new PDO(
        "mysql:host={$host};dbname={$db};charset=utf8mb4",
        $user,
        $pass,
        [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
         PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]
    );

    $action = $_GET['action'] ?? '';
    if ($action === 'load' && $_SERVER['REQUEST_METHOD'] === 'GET') {
        $stmt = $pdo->query("SELECT data_json FROM app_state WHERE id = 1");
        $row = $stmt->fetch();
        respond(200, [
            'success' => true,
            'data' => $row ? json_decode($row['data_json'], true) : null
        ]);
    }

    if ($action === 'save' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $raw = file_get_contents('php://input');
        $data = json_decode($raw, true);
        if (!is_array($data)) respond(400, ['success' => false, 'message' => 'Format data tidak valid.']);

        $json = json_encode($data, JSON_UNESCAPED_UNICODE);
        $stmt = $pdo->prepare(
            "INSERT INTO app_state (id, data_json, updated_at)
             VALUES (1, :data, NOW())
             ON DUPLICATE KEY UPDATE data_json = VALUES(data_json), updated_at = NOW()"
        );
        $stmt->execute([':data' => $json]);
        respond(200, ['success' => true, 'message' => 'Data berhasil disimpan.']);
    }

    respond(400, ['success' => false, 'message' => 'Aksi API tidak dikenal.']);
} catch (Throwable $e) {
    respond(500, ['success' => false, 'message' => 'Koneksi database gagal. Periksa konfigurasi api.php dan database.sql.']);
}
