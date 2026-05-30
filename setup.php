<?php
$host = '127.0.0.1';
$user = 'root';
$pass = '';
$dbname = 'walletflow_db';

try {
    $pdo = new PDO("mysql:host=$host", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Create database if not exists
    $pdo->exec("CREATE DATABASE IF NOT EXISTS `$dbname` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
    echo "Database created or checked successfully.\n";
    
    // Connect to the specific database
    $pdo->exec("USE `$dbname`");
    
    // Drop table if exists
    $pdo->exec("DROP TABLE IF EXISTS `transactions`");
    
    // Create transactions table
    $sql = "CREATE TABLE `transactions` (
        `id` INT AUTO_INCREMENT PRIMARY KEY,
        `type` ENUM('income', 'expense') NOT NULL,
        `category` VARCHAR(100) NOT NULL,
        `amount` DECIMAL(15, 2) NOT NULL,
        `currency` VARCHAR(3) NOT NULL DEFAULT 'TRY',
        `converted_amount_try` DECIMAL(15, 2) NOT NULL,
        `rate_used` DECIMAL(15, 6) NOT NULL DEFAULT 1.000000,
        `description` VARCHAR(255) NULL,
        `transaction_date` DATE NOT NULL,
        `created_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;";
    
    $pdo->exec($sql);
    echo "Table 'transactions' created successfully.\n";
    
    // Seed some initial demo data (amounts converted using static rates)
    // TRY to USD/EUR rate: USD = ~32.00 TRY, EUR = ~35.00 TRY
    $seedSql = "INSERT INTO `transactions` (`type`, `category`, `amount`, `currency`, `converted_amount_try`, `rate_used`, `description`, `transaction_date`) VALUES
        ('income', 'Maaş', 45000.00, 'TRY', 45000.00, 1.000000, 'Aylık Maaş Ödemesi', '2026-05-15'),
        ('expense', 'Kira', 12000.00, 'TRY', 12000.00, 1.000000, 'Ev Kirası', '2026-05-16'),
        ('expense', 'Market', 150.00, 'USD', 4800.00, 32.000000, 'Haftalık Market Alışverişi', '2026-05-20'),
        ('expense', 'Eğlence', 80.00, 'EUR', 2800.00, 35.000000, 'Konser Bileti', '2026-05-22'),
        ('income', 'Freelance', 500.00, 'USD', 16000.00, 32.000000, 'Web Arayüz Tasarımı', '2026-05-25')";
        
    $pdo->exec($seedSql);
    echo "Initial transactions seeded successfully.\n";
    
} catch (PDOException $e) {
    die("Database setup failed: " . $e->getMessage() . "\n");
}
?>
