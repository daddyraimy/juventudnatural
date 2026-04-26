<?php
require_once 'db.php';
try {
    $pdo->exec("ALTER TABLE usuarios ADD COLUMN IF NOT EXISTS foto VARCHAR(255) DEFAULT NULL");
    if (!file_exists('uploads/avatars')) {
        mkdir('uploads/avatars', 0777, true);
    }
    echo "Base de datos y carpetas listas.";
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage();
}
?>
