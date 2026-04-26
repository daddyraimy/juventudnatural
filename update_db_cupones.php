<?php
require_once 'db.php';
try {
    $pdo->exec("ALTER TABLE cupones ADD COLUMN IF NOT EXISTS limite INT DEFAULT 100");
    $pdo->exec("ALTER TABLE cupones ADD COLUMN IF NOT EXISTS usos INT DEFAULT 0");
    echo "Base de datos actualizada con éxito.";
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage();
}
?>
