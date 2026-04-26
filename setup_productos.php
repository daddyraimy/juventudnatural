<?php
require_once 'db.php';
try {
    $pdo->exec("CREATE TABLE IF NOT EXISTS productos (
        id INT AUTO_INCREMENT PRIMARY KEY,
        nombre VARCHAR(100) NOT NULL,
        precio DECIMAL(10,2) NOT NULL,
        imagen VARCHAR(255) NOT NULL,
        activo BOOLEAN DEFAULT TRUE
    )");

    // Insertar productos iniciales si la tabla está vacía
    $stmt = $pdo->query("SELECT COUNT(*) FROM productos");
    if ($stmt->fetchColumn() == 0) {
        $initial_products = [
            ['Cereza', 50.00, 'assets/cereza-real.png'],
            ['Avena con Limón', 50.00, 'assets/green_juice_product.png'],
            ['Piña', 50.00, 'assets/pineapple_juice_product.png'],
            ['Zanahoria', 50.00, 'assets/orange_juice_product.png']
        ];
        $stmtInsert = $pdo->prepare("INSERT INTO productos (nombre, precio, imagen) VALUES (?, ?, ?)");
        foreach ($initial_products as $p) {
            $stmtInsert->execute($p);
        }
    }
    echo "Tabla de productos creada e inicializada con éxito.";
} catch (PDOException $e) {
    echo "Error: " . $e->getMessage();
}
?>
