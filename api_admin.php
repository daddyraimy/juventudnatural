<?php
require_once 'db.php';
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);
$action = $data['action'] ?? 'get_stats';
$usuario_id = $data['usuario_id'] ?? 0;

try {
    // VERIFICAR ROL DE ADMIN
    $stmtCheck = $pdo->prepare("SELECT rol FROM usuarios WHERE id = ?");
    $stmtCheck->execute([$usuario_id]);
    $user = $stmtCheck->fetch(PDO::FETCH_ASSOC);

    if (!$user || $user['rol'] !== 'admin') {
        echo json_encode(["success" => false, "message" => "Acceso denegado. No eres administrador."]);
        exit;
    }

    if ($action === 'get_stats') {
        // Ventas Totales
        $stmtVentas = $pdo->query("SELECT SUM(total) as total FROM pedidos");
        $ventas = $stmtVentas->fetch(PDO::FETCH_ASSOC)['total'] ?? 0;

        // Total Pedidos
        $stmtPedidos = $pdo->query("SELECT COUNT(*) as total FROM pedidos");
        $totalPedidos = $stmtPedidos->fetch(PDO::FETCH_ASSOC)['total'] ?? 0;

        // Total Usuarios
        $stmtUsuarios = $pdo->query("SELECT COUNT(*) as total FROM usuarios");
        $totalUsuarios = $stmtUsuarios->fetch(PDO::FETCH_ASSOC)['total'] ?? 0;

        echo json_encode([
            "success" => true,
            "stats" => [
                "ventas" => $ventas,
                "pedidos" => $totalPedidos,
                "usuarios" => $totalUsuarios
            ]
        ]);
    } elseif ($action === 'get_orders') {
        $stmt = $pdo->query("SELECT p.*, u.nombre as usuario_nombre FROM pedidos p JOIN usuarios u ON p.usuario_id = u.id ORDER BY p.fecha_pedido DESC");
        $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["success" => true, "orders" => $orders]);
    } elseif ($action === 'get_coupons') {
        $stmt = $pdo->query("SELECT * FROM cupones ORDER BY id DESC");
        $coupons = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo json_encode(["success" => true, "coupons" => $coupons]);
    } elseif ($action === 'add_coupon') {
        $codigo = $data['codigo'];
        $descuento = $data['descuento'];
        $limite = $data['limite'] ?? 100;
        $stmt = $pdo->prepare("INSERT INTO cupones (codigo, descuento, limite, usos, activo) VALUES (?, ?, ?, 0, TRUE)");
        $stmt->execute([$codigo, $descuento, $limite]);
        echo json_encode(["success" => true, "message" => "Cupón creado exitosamente."]);
    } elseif ($action === 'delete_coupon') {
        $id = $data['id'];
        $stmt = $pdo->prepare("DELETE FROM cupones WHERE id = ?");
        $stmt->execute([$id]);
        echo json_encode(["success" => true, "message" => "Cupón eliminado."]);
    }
} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => $e->getMessage()]);
}
?>
