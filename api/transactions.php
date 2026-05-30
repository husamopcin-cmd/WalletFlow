<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, DELETE, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Access-Control-Allow-Headers, Authorization, X-Requested-With');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit;
}

require_once __DIR__ . '/../config/db.php';
$db = getDBConnection();

$method = $_SERVER['REQUEST_METHOD'];

switch ($method) {
    case 'GET':
        handleGet($db);
        break;
    case 'POST':
        handlePost($db);
        break;
    case 'DELETE':
        handleDelete($db);
        break;
    default:
        http_response_code(405);
        echo json_encode(['success' => false, 'message' => 'Method Not Allowed']);
        break;
}

/**
 * Fetch Exchange Rates from external API with safety fallback
 */
function getExchangeRates() {
    $ch = curl_init();
    curl_setopt($ch, CURLOPT_URL, "https://open.er-api.com/v6/latest/TRY");
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_TIMEOUT, 3);
    $response = curl_exec($ch);
    curl_close($ch);
    
    if ($response) {
        $data = json_decode($response, true);
        if ($data && isset($data['result']) && $data['result'] === 'success') {
            $rates = $data['rates'];
            // Return rates converted to "To TRY" multiplier (1 / rates[currency])
            return [
                'TRY' => 1.0,
                'USD' => isset($rates['USD']) ? 1 / $rates['USD'] : 32.5,
                'EUR' => isset($rates['EUR']) ? 1 / $rates['EUR'] : 35.0
            ];
        }
    }
    
    // Fail-safe fallback rates
    return [
        'TRY' => 1.0,
        'USD' => 32.5,
        'EUR' => 35.0
    ];
}

/**
 * Handle GET: Fetch transactions list, summary totals, and category breakdown
 */
function handleGet($db) {
    try {
        // 1. Fetch all transactions
        $stmt = $db->query("SELECT * FROM transactions ORDER BY transaction_date DESC, id DESC");
        $transactions = $stmt->fetchAll();
        
        // 2. Fetch summary totals
        $summaryStmt = $db->query("
            SELECT 
                COALESCE(SUM(CASE WHEN type = 'income' THEN converted_amount_try ELSE 0 END), 0) as total_income,
                COALESCE(SUM(CASE WHEN type = 'expense' THEN converted_amount_try ELSE 0 END), 0) as total_expense
            FROM transactions
        ");
        $summary = $summaryStmt->fetch();
        $total_income = floatval($summary['total_income']);
        $total_expense = floatval($summary['total_expense']);
        $balance = $total_income - $total_expense;
        
        // 3. Fetch category breakdown (only expenses) for Chart.js
        $chartStmt = $db->query("
            SELECT category, SUM(converted_amount_try) as total 
            FROM transactions 
            WHERE type = 'expense' 
            GROUP BY category 
            ORDER BY total DESC
        ");
        $categories = $chartStmt->fetchAll();
        
        // 4. Fetch live/cached rates
        $rates = getExchangeRates();
        
        echo json_encode([
            'success' => true,
            'data' => [
                'transactions' => $transactions,
                'summary' => [
                    'total_income' => $total_income,
                    'total_expense' => $total_expense,
                    'balance' => $balance
                ],
                'chart' => $categories,
                'rates' => $rates
            ]
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}

/**
 * Handle POST: Create new transaction (income/expense)
 */
function handlePost($db) {
    try {
        $input = json_decode(file_get_contents('php://input'), true);
        
        // Validation
        if (empty($input['type']) || empty($input['category']) || !isset($input['amount']) || empty($input['currency']) || empty($input['transaction_date'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Lütfen tüm zorunlu alanları doldurun.']);
            return;
        }
        
        $type = $input['type'];
        $category = trim($input['category']);
        $amount = floatval($input['amount']);
        $currency = strtoupper(trim($input['currency']));
        $description = trim($input['description'] ?? '');
        $transaction_date = $input['transaction_date'];
        
        if (!in_array($type, ['income', 'expense'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Geçersiz işlem türü.']);
            return;
        }
        
        if (!in_array($currency, ['TRY', 'USD', 'EUR'])) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Geçersiz para birimi.']);
            return;
        }
        
        if ($amount <= 0) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Tutar 0\'dan büyük olmalıdır.']);
            return;
        }
        
        // Validate date calendar validity
        $d = DateTime::createFromFormat('Y-m-d', $transaction_date);
        if (!$d || $d->format('Y-m-d') !== $transaction_date) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'Geçersiz işlem tarihi.']);
            return;
        }
        
        // Fetch rates and convert currency
        $rates = getExchangeRates();
        $rate_used = $rates[$currency] ?? 1.0;
        $converted_amount_try = $amount * $rate_used;
        
        // Insert
        $stmt = $db->prepare("
            INSERT INTO transactions (type, category, amount, currency, converted_amount_try, rate_used, description, transaction_date)
            VALUES (:type, :category, :amount, :currency, :converted_amount_try, :rate_used, :description, :transaction_date)
        ");
        
        $stmt->execute([
            'type' => $type,
            'category' => $category,
            'amount' => $amount,
            'currency' => $currency,
            'converted_amount_try' => $converted_amount_try,
            'rate_used' => $rate_used,
            'description' => $description,
            'transaction_date' => $transaction_date
        ]);
        
        http_response_code(201);
        echo json_encode([
            'success' => true,
            'message' => 'İşlem başarıyla eklendi.',
            'data' => [
                'id' => $db->lastInsertId(),
                'converted_amount_try' => $converted_amount_try,
                'rate_used' => $rate_used
            ]
        ]);
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}

/**
 * Handle DELETE: Delete a transaction
 */
function handleDelete($db) {
    try {
        $id = $_GET['id'] ?? null;
        if (!$id) {
            http_response_code(400);
            echo json_encode(['success' => false, 'message' => 'İşlem ID gereklidir.']);
            return;
        }
        
        $stmt = $db->prepare("DELETE FROM transactions WHERE id = :id");
        $stmt->execute(['id' => $id]);
        
        if ($stmt->rowCount() > 0) {
            echo json_encode(['success' => true, 'message' => 'İşlem başarıyla silindi.']);
        } else {
            http_response_code(404);
            echo json_encode(['success' => false, 'message' => 'İşlem bulunamadı.']);
        }
    } catch (PDOException $e) {
        http_response_code(500);
        echo json_encode(['success' => false, 'message' => $e->getMessage()]);
    }
}
?>
