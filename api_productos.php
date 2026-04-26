<?php
require_once 'db.php';
header('Content-Type: application/json');

$method = $_SERVER['REQUEST_METHOD'];
$data = json_decode(file_get_contents("php://input"), true);
$action = $data['action'] ?? ($method === 'GET' ? 'list' : '');

try {
    if ($action === 'list') {
        $stmt = $pdo->query("SELECT * FROM productos WHERE activo = TRUE ORDER BY id DESC");
        $productos = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["success" => true, "data" => $productos]);
    } elseif ($action === 'add') {
        // Verificar admin
        $usuario_id = $data['usuario_id'] ?? 0;
        $stmtCheck = $pdo->prepare("SELECT rol FROM usuarios WHERE id = ?");
        $stmtCheck->execute([$usuario_id]);
        $user = $stmtCheck->fetch();
        if (!$user || $user['rol'] !== 'admin') {
            echo json_encode(["success" => false, "message" => "No tienes permiso."]);
            exit;
        }

        $nombre = $data['nombre'];
        $precio = $data['precio'];
        $imagen = $data['imagen'];
        $stmt = $pdo->prepare("INSERT INTO productos (nombre, precio, imagen) VALUES (?, ?, ?)");
        $stmt->execute([$nombre, $precio, $imagen]);
        echo json_encode(["success" => true, "message" => "Producto agregado."]);
    } elseif ($action === 'delete') {
        // Verificar admin
        $usuario_id = $data['usuario_id'] ?? 0;
        $stmtCheck = $pdo->prepare("SELECT rol FROM usuarios WHERE id = ?");
        $stmtCheck->execute([$usuario_id]);
        $user = $stmtCheck->fetch();
        if (!$user || $user['rol'] !== 'admin') {
            echo json_encode(["success" => false, "message" => "No tienes permiso."]);
            exit;
        }

        $id = $data['id'];
        $stmt = $pdo->prepare("UPDATE productos SET activo = FALSE WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(["success" => true, "message" => "Producto eliminado."]);
    }
} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
?>
