<?php
require_once 'db.php';
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);
$action = $data['action'] ?? '';
$correo = $data['correo'] ?? '';

try {
    if ($action === 'check_email') {
        $stmt = $pdo->prepare("SELECT id FROM usuarios WHERE correo = ?");
        $stmt->execute([$correo]);
        if ($stmt->fetch()) {
            echo json_encode(["success" => true, "message" => "Usuario encontrado."]);
        } else {
            echo json_encode(["success" => false, "message" => "El correo no está registrado."]);
        }
    } elseif ($action === 'reset') {
        $new_password = password_hash($data['password'], PASSWORD_DEFAULT);
        $stmt = $pdo->prepare("UPDATE usuarios SET password = ? WHERE correo = ?");
        $stmt->execute([$new_password, $correo]);
        echo json_encode(["success" => true, "message" => "Tu contraseña ha sido actualizada con éxito."]);
    }
} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => "Error en el servidor."]);
}
?>
