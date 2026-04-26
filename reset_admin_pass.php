<?php
require_once 'db.php';
try {
    $new_password = password_hash('admin123', PASSWORD_DEFAULT);
    // Cambiamos la contraseña del usuario con ID 1
    $stmt = $pdo->prepare("UPDATE usuarios SET password = ? WHERE id = 1");
    $stmt->execute([$new_password]);
    echo "Contraseña actualizada con éxito. Tu nueva clave es: admin123";
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage();
}
?>
