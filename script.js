// Utility: Format Currency to IDR
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('id-ID', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: 0
    }).format(amount);
};

// Utility: Format Date
const formatDate = (dateString) => {
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
};

// State Management
let transactions = JSON.parse(localStorage.getItem('transactions')) || [];
let budgets = JSON.parse(localStorage.getItem('budgets')) || {};
let userName = localStorage.getItem('userName') || 'User';

// DOM Elements
const views = document.querySelectorAll('.view');
const navLinks = document.querySelectorAll('.nav-links li');
const pageTitle = document.getElementById('pageTitle');
const userNameDisplay = document.getElementById('userNameDisplay');

// Dashboard Elements
const balanceEl = document.getElementById('totalBalance');
const incomeEl = document.getElementById('totalIncome');
const expenseEl = document.getElementById('totalExpense');
const recentListEl = document.getElementById('recentList');

// Transaction Elements
const transactionForm = document.getElementById('transactionForm');
const fullTransactionListEl = document.getElementById('fullTransactionList');

// Budget Elements
const budgetForm = document.getElementById('budgetForm');
const budgetListEl = document.getElementById('budgetList');

// Settings Elements
const profileForm = document.getElementById('profileForm');
const settingNameInput = document.getElementById('settingName');

// --- NAVIGATION & VIEW SWITCHING ---
const navigateTo = (targetId) => {
    // Update Active Nav Link
    navLinks.forEach(link => {
        if (link.dataset.target === targetId) {
            link.classList.add('active');
        } else {
            link.classList.remove('active');
        }
    });

    // Update Active View
    views.forEach(view => {
        view.classList.remove('active');
        if (view.id === `view-${targetId}`) {
            view.classList.add('active');
        }
    });

    // Update Page Title
    const titles = {
        'dashboard': 'Dashboard',
        'transactions': 'Riwayat Transaksi',
        'budget': 'Anggaran Bulanan',
        'settings': 'Pengaturan'
    };
    pageTitle.textContent = titles[targetId];

    // Refresh Data for specific views if needed
    if (targetId === 'transactions') renderFullTransactions();
    if (targetId === 'budget') renderBudgets();
};

// Event Listeners for Nav
navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
        e.preventDefault();
        const target = link.dataset.target;
        navigateTo(target);
    });
});


// --- DATA LOGIC ---

// 1. Transactions
const saveTransaction = (e) => {
    e.preventDefault();
    const type = document.querySelector('input[name="type"]:checked').value;
    const description = document.getElementById('description').value;
    const amount = +document.getElementById('amount').value;
    const date = document.getElementById('date').value;
    const category = document.getElementById('category').value;

    if (!description || !amount || !date) return alert('Lengkapi data!');

    const transaction = {
        id: Date.now(),
        type,
        description,
        amount,
        date,
        category
    };

    transactions.push(transaction);
    localStorage.setItem('transactions', JSON.stringify(transactions));

    // Reset Form
    transactionForm.reset();
    document.getElementById('date').value = date; // keep date
    document.getElementById('type-income').checked = true;

    // Refresh
    initDashboard();
    alert('Transaksi berhasil disimpan!');
};

const deleteTransaction = (id) => {
    if (!confirm('Hapus transaksi ini?')) return;
    transactions = transactions.filter(t => t.id !== id);
    localStorage.setItem('transactions', JSON.stringify(transactions));
    initDashboard();
    renderFullTransactions(); // Refresh if in full list
};

// 2. Budgets
const saveBudget = (e) => {
    e.preventDefault();
    const category = document.getElementById('budgetCategory').value;
    const limit = +document.getElementById('budgetLimit').value;

    budgets[category] = limit;
    localStorage.setItem('budgets', JSON.stringify(budgets));

    budgetForm.reset();
    renderBudgets();
    alert(`Anggaran ${category} berhasil diatur!`);
};

// Render Functions
const renderTransactionItem = (t) => {
    const sign = t.type === 'income' ? '+' : '-';
    // Mapping icons manually or reused from previous object
    const icons = {
        gaji: 'fa-money-bill-wave', bonus: 'fa-gift', investasi: 'fa-chart-line',
        makanan: 'fa-utensils', transport: 'fa-car', belanja: 'fa-bag-shopping',
        tagihan: 'fa-file-invoice-dollar', hiburan: 'fa-film', kesehatan: 'fa-heart-pulse', lainnya: 'fa-box'
    };
    const iconClass = icons[t.category] || 'fa-box';

    return `
        <div class="transaction-item">
            <div class="t-left">
                <div class="t-icon ${t.type}">
                    <i class="fa-solid ${iconClass}"></i>
                </div>
                <div class="t-details">
                    <h4>${t.description}</h4>
                    <p style="text-transform: capitalize;">${t.category}</p>
                </div>
            </div>
            <div class="t-right">
                <div class="t-amount ${t.type}">${sign} ${formatCurrency(t.amount)}</div>
                <div class="t-date">${formatDate(t.date)}</div>
            </div>
            <button class="delete-btn" onclick="deleteTransaction(${t.id})"><i class="fa-solid fa-trash"></i></button>
        </div>
    `;
};

const initDashboard = () => {
    // Calc Totals
    const income = transactions.filter(t => t.type === 'income').reduce((sum, t) => sum + t.amount, 0);
    const expense = transactions.filter(t => t.type === 'expense').reduce((sum, t) => sum + t.amount, 0);
    const balance = income - expense;

    balanceEl.textContent = formatCurrency(balance);
    incomeEl.textContent = formatCurrency(income);
    expenseEl.textContent = formatCurrency(expense);

    // Recent List (Last 5)
    const sorted = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    recentListEl.innerHTML = sorted.slice(0, 5).map(renderTransactionItem).join('') || '<div class="empty-state"><p>Belum ada data</p></div>';
};

const renderFullTransactions = () => {
    const sorted = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    fullTransactionListEl.innerHTML = sorted.map(renderTransactionItem).join('') || '<div class="empty-state"><p>Belum ada data</p></div>';
};

const renderBudgets = () => {
    budgetListEl.innerHTML = '';
    const categories = Object.keys(budgets);

    if (categories.length === 0) {
        budgetListEl.innerHTML = '<div class="empty-state"><p>Belum ada anggaran diatur</p></div>';
        return;
    }

    categories.forEach(cat => {
        const limit = budgets[cat];
        // Calculate usage for this category (Expense only)
        const usage = transactions
            .filter(t => t.type === 'expense' && t.category === cat)
            .reduce((sum, t) => sum + t.amount, 0);

        const percentage = Math.min((usage / limit) * 100, 100);
        let colorClass = '';
        if (percentage >= 100) colorClass = 'danger';
        else if (percentage >= 75) colorClass = 'warning';

        const html = `
            <div class="budget-item">
                <div class="budget-header">
                    <h4 style="text-transform: capitalize;">${cat}</h4>
                    <span class="budget-info">${formatCurrency(usage)} / ${formatCurrency(limit)}</span>
                </div>
                <div class="progress-bg">
                    <div class="progress-bar ${colorClass}" style="width: ${percentage}%"></div>
                </div>
                <p style="font-size: 0.8rem; margin-top: 0.5rem; color: var(--text-muted)">
                    Terpakai ${Math.round(percentage)}%
                </p>
            </div>
        `;
        budgetListEl.innerHTML += html;
    });
};

// 3. Settings
const saveProfile = (e) => {
    e.preventDefault();
    const name = settingNameInput.value;
    if (name) {
        userName = name;
        localStorage.setItem('userName', userName);
        updateUserDisplay();
        alert('Profil diperbarui!');
    }
};

const updateUserDisplay = () => {
    userNameDisplay.textContent = userName;
    settingNameInput.value = userName;
};

// Clear Data
document.getElementById('clearData').addEventListener('click', () => {
    if (confirm('PERINGATAN: Semua data transaksi dan anggaran akan dihapus permanen. Lanjutkan?')) {
        localStorage.clear();
        location.reload();
    }
});

// Initialization
transactionForm.addEventListener('submit', saveTransaction);
budgetForm.addEventListener('submit', saveBudget);
profileForm.addEventListener('submit', saveProfile);
document.getElementById('date').valueAsDate = new Date();

// Init App
updateUserDisplay();
initDashboard();

// Expose navigateTo globally for onclick handlers in HTML
window.navigateTo = navigateTo;
window.deleteTransaction = deleteTransaction;
