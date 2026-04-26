<?php
require_once 'db.php';
try {
    $pdo->exec("ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS rol VARCHAR(20) DEFAULT 'cliente'");
    // Hacemos admin al usuario con ID 1 (o el primer usuario registrado)
    $pdo->exec("UPDATE usuarios SET rol = 'admin' WHERE id = 1");
    echo "Roles configurados. El usuario ID 1 ahora es Administrador.";
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage();
}
?>
