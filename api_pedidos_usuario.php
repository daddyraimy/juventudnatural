<?php
require_once 'db.php';
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);
$usuario_id = $data['usuario_id'] ?? 0;

try {
    $stmt = $pdo->prepare("SELECT * FROM pedidos WHERE usuario_id = ? ORDER BY fecha_pedido DESC");
    $stmt->execute([$usuario_id]);
    $pedidos = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo json_encode(["success" => true, "data" => $pedidos]);
} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => "Error al obtener historial."]);
}
?>
