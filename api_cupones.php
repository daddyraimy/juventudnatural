<?php
require_once 'db.php';
header('Content-Type: application/json');

$data = json_decode(file_get_contents("php://input"), true);
$codigo = $data['codigo'] ?? '';

try {
    $stmt = $pdo->prepare("SELECT descuento, limite, usos FROM cupones WHERE codigo = ? AND activo = TRUE");
    $stmt->execute([$codigo]);
    $cupon = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($cupon) {
        if ($cupon['usos'] >= $cupon['limite']) {
            echo json_encode(["success" => false, "message" => "Este cupón se ha agotado."]);
        } else {
            echo json_encode(["success" => true, "descuento" => $cupon['descuento']]);
        }
    } else {
        echo json_encode(["success" => false, "message" => "Cupón no válido o expirado."]);
    }
} catch (PDOException $e) {
    echo json_encode(["success" => false, "message" => "Error al validar cupón."]);
}
?>
