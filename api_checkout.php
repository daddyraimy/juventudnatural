<?php
require_once 'db.php';
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);

$usuario_id = $data['usuario_id'] ?? null;
$direccion = $data['direccion'] ?? '';
$total = $data['total'] ?? 0;
$cart = $data['cart'] ?? [];
$cupon_codigo = $data['cupon'] ?? '';

if (!$usuario_id || empty($cart) || empty($direccion)) {
    echo json_encode(["success" => false, "message" => "Datos de compra incompletos."]);
    exit;
}

try {
    // Aplicar descuento y aumentar usos si hay cupón
    if ($cupon_codigo) {
        $stmtCupon = $pdo->prepare("SELECT id, descuento, limite, usos FROM cupones WHERE codigo = ? AND activo = TRUE");
        $stmtCupon->execute([$cupon_codigo]);
        $cupon = $stmtCupon->fetch(PDO::FETCH_ASSOC);
        
        if ($cupon && $cupon['usos'] < $cupon['limite']) {
            $descuento = $total * ($cupon['descuento'] / 100);
            $total = $total - $descuento;
            
            // Incrementar usos
            $stmtUpdateCupon = $pdo->prepare("UPDATE cupones SET usos = usos + 1 WHERE id = ?");
            $stmtUpdateCupon->execute([$cupon['id']]);
        }
    }

    $stmt = $pdo->prepare("INSERT INTO pedidos (usuario_id, direccion, total, estado) VALUES (?, ?, ?, 'Pendiente')");
    $stmt->execute([$usuario_id, $direccion, $total]);
    $pedido_id = $pdo->lastInsertId();

    // Guardar detalles de los productos
    $stmtDetalle = $pdo->prepare("INSERT INTO pedido_detalles (pedido_id, producto_nombre, cantidad, precio) VALUES (?, ?, ?, ?)");
    foreach ($cart as $item) {
        $stmtDetalle->execute([$pedido_id, $item['name'], $item['qty'], $item['price']]);
    }
    
    echo json_encode(["success" => true, "message" => "¡Compra exitosa! Ya puedes ver el detalle en tu perfil."]);
} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => "Error al procesar el pago: " . $e->getMessage()]);
}
?>
