<?php
require_once 'db.php';
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);
$action = $data['action'] ?? 'get';

if ($action === 'get') {
    $producto_id = $data['producto_id'] ?? 0;
    try {
        $stmt = $pdo->prepare("SELECT r.*, u.nombre as usuario_nombre FROM resenas r JOIN usuarios u ON r.usuario_id = u.id WHERE r.producto_id = ? ORDER BY r.fecha DESC");
        $stmt->execute([$producto_id]);
        $resenas = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["success" => true, "data" => $resenas]);
    } catch (PDOException $e) {
        echo json_encode(["success" => false, "message" => "Error al obtener reseñas."]);
    }
} elseif ($action === 'post') {
    $producto_id = $data['producto_id'] ?? 0;
    $usuario_id = $data['usuario_id'] ?? 0;
    $calificacion = $data['calificacion'] ?? 5;
    $comentario = $data['comentario'] ?? '';

    if (!$usuario_id) {
        echo json_encode(["success" => false, "message" => "Debes iniciar sesión para comentar."]);
        exit;
    }

    try {
        $stmt = $pdo->prepare("INSERT INTO resenas (producto_id, usuario_id, calificacion, comentario) VALUES (?, ?, ?, ?)");
        $stmt->execute([$producto_id, $usuario_id, $calificacion, $comentario]);
        echo json_encode(["success" => true, "message" => "¡Reseña publicada!"]);
    } catch (PDOException $e) {
        echo json_encode(["success" => false, "message" => "Error al guardar la reseña."]);
    }
}
?>
