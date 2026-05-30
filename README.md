# 💳 WalletFlow — Personal Finance & Live Exchange Analytics Dashboard

**WalletFlow** is a premium personal finance tracking and financial analytics web application designed with a cyber-dark, glassmorphic UI. 

This project integrates a **RESTful PHP API** with **PHP cURL** to fetch live currency exchange rates dynamically from an external API, performing automatic calculations to normalize multi-currency transactions (TRY, USD, EUR) to a single base currency (TRY). It visualizes financial distributions dynamically using **Chart.js**.

---

## ✨ Features

*   **cURL Third-Party API Integration:** Dynamically fetches live exchange rates from `ExchangeRate-API` using native PHP cURL with fallbacks.
*   **Interactive Visual Analytics:** Renders dynamic financial statistics (total balance, income, expenses) and a visual Doughnut chart representation of category distributions using **Chart.js**.
*   **Multi-Currency Support:** Allows users to record transactions in **Turkish Lira (TRY)**, **US Dollars (USD)**, or **Euros (EUR)**. The system automatically converts rates to TRY at the time of entry.
*   **Double-Layer Validation:** Implements strict date and calendar checks on the frontend (JavaScript) and backend (PHP) to prevent invalid date submissions (e.g., Feb 30th).
*   **Premium Visual Experience (UI/UX):** Deep neon glassmorphic design system utilizing Vanilla CSS, with custom animations, custom dropdowns, loading indicators, and toast alerts.
*   **Security Minded:** Uses PDO parameterized queries to prevent SQL Injection and escapes output to avoid XSS vulnerabilities.

---

## 📂 Project Architecture

```text
├── api/
│   └── transactions.php   # RESTful API Endpoint (fetches rates, handles GET/POST/DELETE)
├── assets/
│   ├── css/
│   │   └── style.css      # Premium Glassmorphism & Cyber-Dark CSS Styling
│   └── js/
│       └── app.js         # Client-side SPA, Form handling, and Chart.js animations
├── config/
│   └── db.php             # Database connection using PDO with central error handling
├── index.html             # High-fidelity dashboard structure (Semantic HTML5)
├── setup.php              # Automated database table setup & initial data seeding script
└── README.md              # Project documentation
```

---

## ⚙️ Installation & Setup

### 1. Requirements
*   PHP 8.x
*   MySQL Database Server (e.g. XAMPP, Laragon, or WampServer)
*   Active internet connection (recommended for live exchange rates, though fallback rates are hardcoded)

### 2. Database Initialization
1.  Make sure Apache and MySQL are running on your local server.
2.  Run the database setup script to automatically create the database `walletflow_db`, the `transactions` table, and seed initial demo transactions:
    *   *Via CLI:* `php setup.php` (inside `WalletFlow` folder)
    *   *Via Browser:* `http://localhost/WalletFlow/setup.php`

### 3. Running the Server
To run this project, start a PHP development server inside the `WalletFlow` directory:
```bash
php -S localhost:8000
```
Open your browser and navigate to `http://localhost:8000` to view the dashboard.

---

## 📡 REST API Specifications

The application uses `api/transactions.php` for all communications:

| HTTP Method | Endpoint | Action |
| :--- | :--- | :--- |
| **GET** | `/api/transactions.php` | Retrieves all transactions, overall totals, category distribution, and active rates. |
| **POST** | `/api/transactions.php` | Creates a new transaction. Normalizes currency rates on-the-fly via cURL. |
| **DELETE** | `/api/transactions.php?id=X` | Permanently deletes a transaction by ID. |

---

## 🔒 Security Practices

1.  **SQL Injection Prevention:** Uses strict PDO parameter binding for database insertion and deletion.
2.  **Cross-Site Scripting (XSS) Prevention:** Employs HTML sanitization on all user-supplied data prior to rendering in table records.
3.  **Calendar Data Sanitization:** Rigorous checks protect against incomplete or invalid dates (such as leap year discrepancies).
