/**
 * WalletFlow Core Javascript Application
 * Handles State, API requests, Chart.js Visualizations, and Form validation
 */

// Categories Definition
const categories = {
    expense: [
        { id: 'Market', name: 'Market Alışverişi', icon: 'fa-cart-shopping', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)' },
        { id: 'Kira', name: 'Kira / Ev Gideri', icon: 'fa-house-chimney', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)' },
        { id: 'Fatura', name: 'Faturalar', icon: 'fa-file-invoice-dollar', color: '#EF4444', bg: 'rgba(239, 68, 68, 0.12)' },
        { id: 'Ulasim', name: 'Ulaşım / Araç', icon: 'fa-car', color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)' },
        { id: 'Eglence', name: 'Eğlence / Sosyal', icon: 'fa-gamepad', color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.12)' },
        { id: 'Saglik', name: 'Sağlık / Medikal', icon: 'fa-heart-pulse', color: '#EC4899', bg: 'rgba(236, 72, 153, 0.12)' },
        { id: 'Egitim', name: 'Eğitim / Kurs', icon: 'fa-graduation-cap', color: '#06B6D4', bg: 'rgba(6, 182, 212, 0.12)' },
        { id: 'Diger', name: 'Diğer Giderler', icon: 'fa-tags', color: '#64748B', bg: 'rgba(100, 116, 139, 0.12)' }
    ],
    income: [
        { id: 'Maas', name: 'Aylık Maaş', icon: 'fa-briefcase', color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)' },
        { id: 'Freelance', name: 'Freelance Proje', icon: 'fa-code', color: '#6366F1', bg: 'rgba(99, 102, 241, 0.12)' },
        { id: 'Yatirim', name: 'Yatırım Geliri', icon: 'fa-chart-line', color: '#8B5CF6', bg: 'rgba(139, 92, 246, 0.12)' },
        { id: 'Satis', name: 'Satış / Ticaret', icon: 'fa-basket-shopping', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)' },
        { id: 'Diger', name: 'Diğer Gelirler', icon: 'fa-hand-holding-dollar', color: '#64748B', bg: 'rgba(100, 116, 139, 0.12)' }
    ]
};

// Global Chart Instance
let expenseChartInstance = null;

// DOM Elements
const elements = {
    usdRate: document.getElementById('usdRate'),
    eurRate: document.getElementById('eurRate'),
    
    totalBalance: document.getElementById('totalBalance'),
    totalIncome: document.getElementById('totalIncome'),
    totalExpense: document.getElementById('totalExpense'),
    
    transactionForm: document.getElementById('transactionForm'),
    typeExpenseBtn: document.getElementById('typeExpenseBtn'),
    typeIncomeBtn: document.getElementById('typeIncomeBtn'),
    categoryInput: document.getElementById('categoryInput'),
    currencyInput: document.getElementById('currencyInput'),
    amountInput: document.getElementById('amountInput'),
    dateInput: document.getElementById('dateInput'),
    descInput: document.getElementById('descInput'),
    
    chartEmptyMessage: document.getElementById('chartEmptyMessage'),
    expenseChart: document.getElementById('expenseChart'),
    
    transactionTableBody: document.getElementById('transactionTableBody'),
    transactionBadge: document.getElementById('transactionBadge'),
    toastContainer: document.getElementById('toastContainer')
};

// --- INITIALIZATION ---
document.addEventListener('DOMContentLoaded', () => {
    initApp();
});

function initApp() {
    // Set default date to today
    const today = new Date().toISOString().split('T')[0];
    elements.dateInput.value = today;

    // Load initial categories
    updateCategoryDropdown('expense');

    // Fetch initial dashboard data
    fetchDashboardData();

    // Event Listeners
    elements.typeExpenseBtn.addEventListener('click', () => setType('expense'));
    elements.typeIncomeBtn.addEventListener('click', () => setType('income'));
    elements.transactionForm.addEventListener('submit', handleFormSubmit);
}

// --- TYPE SWITCHER LOGIC ---
function setType(type) {
    if (type === 'expense') {
        elements.typeExpenseBtn.classList.add('active');
        elements.typeIncomeBtn.classList.remove('active');
        elements.typeExpenseBtn.querySelector('input').checked = true;
    } else {
        elements.typeIncomeBtn.classList.add('active');
        elements.typeExpenseBtn.classList.remove('active');
        elements.typeIncomeBtn.querySelector('input').checked = true;
    }
    updateCategoryDropdown(type);
}

function updateCategoryDropdown(type) {
    elements.categoryInput.innerHTML = '<option value="" disabled selected>Kategori Seçin</option>';
    categories[type].forEach(cat => {
        const option = document.createElement('option');
        option.value = cat.name; // Use human-readable name to store in DB
        option.textContent = cat.name;
        elements.categoryInput.appendChild(option);
    });
}

// --- TOAST NOTIFICATIONS ---
function showToast(message, type = 'success') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    
    let iconClass = 'fa-circle-check';
    if (type === 'error') iconClass = 'fa-circle-xmark';
    
    toast.innerHTML = `
        <i class="fa-solid ${iconClass} toast-icon"></i>
        <span>${message}</span>
    `;
    
    elements.toastContainer.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'toastSlideOut 0.3s ease-in forwards';
        toast.addEventListener('animationend', () => {
            toast.remove();
        });
    }, 3000);
}

// --- DATA FETCHING & API SYNC ---
const API_URL = 'api/transactions.php';

async function fetchDashboardData() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) throw new Error('HTTP network error');
        
        const result = await response.json();
        
        if (result.success) {
            updateSummaryCards(result.data.summary);
            updateRatesDisplay(result.data.rates);
            renderTransactionsTable(result.data.transactions);
            renderChart(result.data.chart);
        } else {
            showToast('Veriler yüklenirken hata oluştu: ' + result.message, 'error');
        }
    } catch (error) {
        console.error('Fetch error:', error);
        showToast('Finans sunucusuyla iletişim kurulamadı.', 'error');
    }
}

async function handleFormSubmit(e) {
    e.preventDefault();
    
    const type = document.querySelector('input[name="type"]:checked').value;
    const category = elements.categoryInput.value;
    const amount = parseFloat(elements.amountInput.value);
    const currency = elements.currencyInput.value;
    const transaction_date = elements.dateInput.value;
    const description = elements.descInput.value.trim();
    
    // UI Validation
    if (!category) {
        showToast('Lütfen bir kategori seçin.', 'error');
        return;
    }
    if (isNaN(amount) || amount <= 0) {
        showToast('Lütfen 0\'dan büyük geçerli bir tutar girin.', 'error');
        return;
    }
    
    // Calendar validity check (prevent invalid date submission on client side)
    if (transaction_date) {
        const dateParts = transaction_date.split('-');
        if (dateParts.length === 3) {
            const year = parseInt(dateParts[0], 10);
            const month = parseInt(dateParts[1], 10) - 1;
            const day = parseInt(dateParts[2], 10);
            
            const d = new Date(year, month, day);
            if (d.getFullYear() !== year || d.getMonth() !== month || d.getDate() !== day) {
                showToast('Lütfen geçerli bir takvim günü seçin.', 'error');
                return;
            }
        } else {
            showToast('Tarih formatı geçersiz.', 'error');
            return;
        }
    }
    
    const payload = { type, category, amount, currency, transaction_date, description };
    
    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(payload)
        });
        
        const result = await response.json();
        
        if (result.success) {
            showToast('İşlem başarıyla eklendi.', 'success');
            elements.amountInput.value = '';
            elements.descInput.value = '';
            // Reset date to today
            elements.dateInput.value = new Date().toISOString().split('T')[0];
            fetchDashboardData();
        } else {
            showToast(result.message || 'Kayıt başarısız.', 'error');
        }
    } catch (error) {
        console.error('Post error:', error);
        showToast('Kayıt oluşturulurken bir hata oluştu.', 'error');
    }
}

async function deleteTransaction(id) {
    if (!confirm('Bu hesap hareketini kalıcı olarak silmek istediğinizden emin misiniz?')) {
        return;
    }
    
    try {
        const response = await fetch(`${API_URL}?id=${id}`, {
            method: 'DELETE'
        });
        const result = await response.json();
        
        if (result.success) {
            showToast('Hesap hareketi silindi.', 'success');
            fetchDashboardData();
        } else {
            showToast(result.message || 'Silme işlemi başarısız.', 'error');
        }
    } catch (error) {
        console.error('Delete error:', error);
        showToast('İşlem silinirken bir hata oluştu.', 'error');
    }
}

// --- UI UPDATERS ---

function updateSummaryCards(summary) {
    elements.totalIncome.textContent = formatCurrency(summary.total_income) + ' ₺';
    elements.totalExpense.textContent = formatCurrency(summary.total_expense) + ' ₺';
    
    const balance = summary.balance;
    elements.totalBalance.textContent = formatCurrency(balance) + ' ₺';
    
    // Balance visual feedback
    const balanceCard = document.querySelector('.balance-card');
    if (balance < 0) {
        balanceCard.style.borderColor = 'rgba(239, 68, 68, 0.2)';
    } else {
        balanceCard.style.borderColor = 'var(--border-color)';
    }
}

function updateRatesDisplay(rates) {
    if (rates.USD) elements.usdRate.textContent = formatCurrency(rates.USD) + ' ₺';
    if (rates.EUR) elements.eurRate.textContent = formatCurrency(rates.EUR) + ' ₺';
}

function renderTransactionsTable(transactions) {
    elements.transactionTableBody.innerHTML = '';
    elements.transactionBadge.textContent = `${transactions.length} İşlem`;
    
    if (transactions.length === 0) {
        elements.transactionTableBody.innerHTML = `
            <tr>
                <td colspan="6" class="table-empty">
                    <i class="fa-solid fa-receipt"></i>
                    Henüz hiçbir hesap hareketi bulunmuyor.
                </td>
            </tr>
        `;
        return;
    }
    
    transactions.forEach(t => {
        const row = document.createElement('tr');
        
        // Find category styling info
        const catInfo = findCategoryInfo(t.category, t.type);
        const amountSign = t.type === 'income' ? '+' : '-';
        const amountClass = t.type === 'income' ? 'income' : 'expense';
        
        // Format Currency Symbols
        let currencySymbol = '₺';
        if (t.currency === 'USD') currencySymbol = '$';
        if (t.currency === 'EUR') currencySymbol = '€';
        
        // Format Date
        const dateObj = new Date(t.transaction_date);
        const formattedDate = dateObj.toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' });
        
        row.innerHTML = `
            <td>
                <div class="table-category-cell">
                    <div class="category-icon" style="background-color: ${catInfo.bg}; color: ${catInfo.color};">
                        <i class="fa-solid ${catInfo.icon}"></i>
                    </div>
                    <span>${escapeHTML(t.category)}</span>
                </div>
            </td>
            <td>${escapeHTML(t.description || '-')}</td>
            <td>${formattedDate}</td>
            <td class="text-right amount-cell ${amountClass}">${amountSign}${formatCurrency(t.amount)} ${currencySymbol}</td>
            <td class="text-right converted-amount">${formatCurrency(t.converted_amount_try)} ₺</td>
            <td class="text-center">
                <button class="delete-btn" onclick="deleteTransaction(${t.id})" title="Sil">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </td>
        `;
        elements.transactionTableBody.appendChild(row);
    });
}

// --- CHART.JS CONFIGURATION ---
function renderChart(chartData) {
    if (expenseChartInstance) {
        expenseChartInstance.destroy();
        expenseChartInstance = null;
    }
    
    if (!chartData || chartData.length === 0) {
        elements.expenseChart.style.display = 'none';
        elements.chartEmptyMessage.style.display = 'flex';
        return;
    }
    
    elements.expenseChart.style.display = 'block';
    elements.chartEmptyMessage.style.display = 'none';
    
    const labels = chartData.map(c => c.category);
    const dataValues = chartData.map(c => parseFloat(c.total));
    
    // Match colors dynamically with our categories colors
    const backgroundColors = chartData.map(c => {
        const cat = findCategoryInfo(c.category, 'expense');
        return cat.color;
    });
    
    const ctx = elements.expenseChart.getContext('2d');
    
    expenseChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: dataValues,
                backgroundColor: backgroundColors,
                borderWidth: 1,
                borderColor: 'rgba(10, 13, 26, 0.8)',
                hoverOffset: 4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'right',
                    labels: {
                        color: '#94A3B8',
                        font: {
                            family: 'Plus Jakarta Sans',
                            size: 11,
                            weight: '500'
                        },
                        boxWidth: 12,
                        padding: 10
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const value = context.raw;
                            return ` ${context.label}: ${formatCurrency(value)} ₺`;
                        }
                    }
                }
            },
            cutout: '65%'
        }
    });
}

// --- UTILITY FUNCTIONS ---

function findCategoryInfo(categoryName, type) {
    const list = categories[type] || [];
    const found = list.find(c => c.name === categoryName);
    if (found) return found;
    
    // Default fallback if not found
    return {
        icon: type === 'income' ? 'fa-hand-holding-dollar' : 'fa-tags',
        color: '#64748B',
        bg: 'rgba(100, 116, 139, 0.12)'
    };
}

function formatCurrency(num) {
    return parseFloat(num).toLocaleString('tr-TR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function escapeHTML(str) {
    return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#039;');
}
