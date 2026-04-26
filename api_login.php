<?php
require_once 'db.php';
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);
$action = $data['action'] ?? '';

if ($action === 'register') {
    $nombre = $data['nombre'] ?? '';
    $correo = $data['correo'] ?? '';
    $password = $data['password'] ?? '';

    if (!$nombre || !$correo || !$password) {
        echo json_encode(["success" => false, "message" => "Faltan datos."]);
        exit;
    }

    $hashed_password = password_hash($password, PASSWORD_DEFAULT);

    try {
        $stmt = $pdo->prepare("INSERT INTO usuarios (nombre, correo, password) VALUES (?, ?, ?)");
        $stmt->execute([$nombre, $correo, $hashed_password]);
        $user_id = $pdo->lastInsertId();
        
        echo json_encode(["success" => true, "message" => "Registro exitoso", "user" => ["id" => $user_id, "nombre" => $nombre, "correo" => $correo]]);
    } catch (PDOException $e) {
        if ($e->getCode() == 23000) { // Error de entrada duplicada (correo ya existe)
            echo json_encode(["success" => false, "message" => "El correo ya está registrado."]);
        } else {
            echo json_encode(["success" => false, "message" => "Error en servidor."]);
        }
    }
} elseif ($action === 'login') {
    $correo = $data['correo'] ?? '';
    $password = $data['password'] ?? '';

    try {
        $stmt = $pdo->prepare("SELECT * FROM usuarios WHERE correo = ?");
        $stmt->execute([$correo]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user && password_verify($password, $user['password'])) {
            unset($user['password']); // No enviamos el password de vuelta
            echo json_encode(["success" => true, "message" => "Login exitoso", "user" => $user]);
        } else {
            echo json_encode(["success" => false, "message" => "Correo o contraseña incorrectos."]);
        }
    } catch (PDOException $e) {
        echo json_encode(["success" => false, "message" => "Error en servidor."]);
    }
} else {
    echo json_encode(["success" => false, "message" => "Acción no válida."]);
}
?>
