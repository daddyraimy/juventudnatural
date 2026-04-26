<?php
require_once 'db.php';
header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $usuario_id = $_POST['usuario_id'] ?? null;
    
    if (!$usuario_id || !isset($_FILES['foto'])) {
        echo json_encode(["success" => false, "message" => "Datos incompletos."]);
        exit;
    }

    $file = $_FILES['foto'];
    $ext = pathinfo($file['name'], PATHINFO_EXTENSION);
    $filename = "avatar_" . $usuario_id . "_" . time() . "." . $ext;
    $targetPath = "uploads/avatars/" . $filename;

    if (move_uploaded_file($file['tmp_name'], $targetPath)) {
        try {
            $stmt = $pdo->prepare("UPDATE usuarios SET foto = ? WHERE id = ?");
            $stmt->execute([$targetPath, $usuario_id]);
            echo json_encode(["success" => true, "foto_url" => $targetPath]);
        } catch (PDOException $e) {
            echo json_encode(["success" => false, "message" => "Error al actualizar BD."]);
        }
    } else {
        echo json_encode(["success" => false, "message" => "Error al mover el archivo."]);
    }
}
?>
