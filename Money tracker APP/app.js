const STORAGE_KEYS = {
  userName: 'fluxledger_username',
  transactions: 'fluxledger_transactions',
  theme: 'fluxledger_theme'
};

const CATEGORY_OPTIONS = [
  'Food',
  'Travel',
  'Shopping',
  'Bills',
  'Health',
  'Entertainment',
  'Education',
  'Salary',
  'Freelance',
  'Investment',
  'Other'
];

const state = {
  userName: localStorage.getItem(STORAGE_KEYS.userName) || '',
  transactions: JSON.parse(localStorage.getItem(STORAGE_KEYS.transactions) || '[]'),
  theme: localStorage.getItem(STORAGE_KEYS.theme) || 'dark',
  filters: {
    search: '',
    type: 'all',
    category: 'all',
    month: getCurrentMonthValue()
  },
  charts: {
    category: null,
    monthly: null
  }
};

const elements = {
  preloader: document.getElementById('preloader'),
  welcomeScreen: document.getElementById('welcomeScreen'),
  dashboard: document.getElementById('dashboard'),
  welcomeForm: document.getElementById('welcomeForm'),
  userNameInput: document.getElementById('userNameInput'),
  welcomeMessage: document.getElementById('welcomeMessage'),
  resetNameBtn: document.getElementById('resetNameBtn'),
  themeToggle: document.getElementById('themeToggle'),
  exportBtn: document.getElementById('exportBtn'),
  openModalBtn: document.getElementById('openModalBtn'),
  transactionModal: document.getElementById('transactionModal'),
  modalBackdrop: document.getElementById('modalBackdrop'),
  closeModalBtn: document.getElementById('closeModalBtn'),
  transactionForm: document.getElementById('transactionForm'),
  transactionId: document.getElementById('transactionId'),
  transactionType: document.getElementById('transactionType'),
  transactionTitle: document.getElementById('transactionTitle'),
  transactionAmount: document.getElementById('transactionAmount'),
  transactionCategory: document.getElementById('transactionCategory'),
  transactionDate: document.getElementById('transactionDate'),
  transactionList: document.getElementById('transactionList'),
  historySummary: document.getElementById('historySummary'),
  monthlySummary: document.getElementById('monthlySummary'),
  balanceAmount: document.getElementById('balanceAmount'),
  incomeAmount: document.getElementById('incomeAmount'),
  expenseAmount: document.getElementById('expenseAmount'),
  monthAmount: document.getElementById('monthAmount'),
  searchInput: document.getElementById('searchInput'),
  typeFilter: document.getElementById('typeFilter'),
  categoryFilter: document.getElementById('categoryFilter'),
  monthFilter: document.getElementById('monthFilter'),
  toastStack: document.getElementById('toastStack'),
  transactionTemplate: document.getElementById('transactionItemTemplate')
};

window.addEventListener('load', () => {
  setTimeout(() => elements.preloader.classList.add('hidden'), 700);
});

document.documentElement.setAttribute('data-theme', state.theme);

elements.monthFilter.value = state.filters.month;
elements.transactionDate.value = getTodayDate();
populateCategoryFilter();
init();

function init() {
  bindEvents();
  updateThemeButton();
  toggleAppView();
  renderAll();
}

function bindEvents() {
  elements.welcomeForm.addEventListener('submit', handleWelcomeSubmit);
  elements.resetNameBtn.addEventListener('click', resetUserName);
  elements.themeToggle.addEventListener('click', toggleTheme);
  elements.exportBtn.addEventListener('click', exportTransactions);
  elements.openModalBtn.addEventListener('click', () => openModal());
  elements.closeModalBtn.addEventListener('click', closeModal);
  elements.modalBackdrop.addEventListener('click', closeModal);
  elements.transactionForm.addEventListener('submit', handleTransactionSubmit);
  elements.searchInput.addEventListener('input', handleFilterChange);
  elements.typeFilter.addEventListener('change', handleFilterChange);
  elements.categoryFilter.addEventListener('change', handleFilterChange);
  elements.monthFilter.addEventListener('change', handleFilterChange);

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && !elements.transactionModal.classList.contains('hidden')) {
      closeModal();
    }
  });
}

function handleWelcomeSubmit(event) {
  event.preventDefault();
  const value = elements.userNameInput.value.trim();

  if (!value) {
    showToast('Please enter your name.', 'error');
    return;
  }

  state.userName = value;
  localStorage.setItem(STORAGE_KEYS.userName, value);
  toggleAppView();
  renderWelcomeMessage();
  showToast(`Welcome, ${value}!`, 'success');
}

function resetUserName() {
  localStorage.removeItem(STORAGE_KEYS.userName);
  state.userName = '';
  elements.userNameInput.value = '';
  toggleAppView();
  showToast('Name cleared. You can enter a new one.', 'success');
}

function toggleAppView() {
  const hasUser = Boolean(state.userName);
  elements.welcomeScreen.classList.toggle('hidden', hasUser);
  elements.dashboard.classList.toggle('hidden', !hasUser);
  renderWelcomeMessage();
}

function renderWelcomeMessage() {
  elements.welcomeMessage.textContent = state.userName
    ? `Welcome back, ${state.userName}`
    : 'Welcome back';
}

function handleTransactionSubmit(event) {
  event.preventDefault();

  const payload = {
    id: elements.transactionId.value || crypto.randomUUID(),
    type: elements.transactionType.value,
    title: elements.transactionTitle.value.trim(),
    amount: Number(elements.transactionAmount.value),
    category: elements.transactionCategory.value,
    date: elements.transactionDate.value
  };

  if (!payload.title || !payload.date || !payload.amount || payload.amount <= 0) {
    showToast('Please fill all fields with valid values.', 'error');
    return;
  }

  const editingIndex = state.transactions.findIndex((item) => item.id === payload.id);

  if (editingIndex >= 0) {
    state.transactions[editingIndex] = payload;
    showToast('Transaction updated successfully.', 'success');
  } else {
    state.transactions.unshift(payload);
    showToast('Transaction added successfully.', 'success');
  }

  saveTransactions();
  closeModal();
  renderAll();
}

function openModal(transaction = null) {
  if (transaction) {
    elements.transactionId.value = transaction.id;
    elements.transactionType.value = transaction.type;
    elements.transactionTitle.value = transaction.title;
    elements.transactionAmount.value = transaction.amount;
    elements.transactionCategory.value = transaction.category;
    elements.transactionDate.value = transaction.date;
    document.getElementById('modalTitle').textContent = 'Edit Transaction';
  } else {
    elements.transactionForm.reset();
    elements.transactionId.value = '';
    elements.transactionType.value = 'expense';
    elements.transactionCategory.value = 'Food';
    elements.transactionDate.value = getTodayDate();
    document.getElementById('modalTitle').textContent = 'Add Transaction';
  }

  elements.transactionModal.classList.remove('hidden');
  elements.transactionModal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('modal-open');
  elements.transactionTitle.focus();
}

function closeModal() {
  elements.transactionModal.classList.add('hidden');
  elements.transactionModal.setAttribute('aria-hidden', 'true');
  document.body.classList.remove('modal-open');
}

function handleFilterChange() {
  state.filters.search = elements.searchInput.value.trim().toLowerCase();
  state.filters.type = elements.typeFilter.value;
  state.filters.category = elements.categoryFilter.value;
  state.filters.month = elements.monthFilter.value;
  renderAll();
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEYS.transactions, JSON.stringify(state.transactions));
}

function renderAll() {
  const filtered = getFilteredTransactions();
  renderCounters();
  renderTransactionList(filtered);
  renderMonthlySummary(filtered);
  renderCharts();
}

function getFilteredTransactions() {
  return [...state.transactions]
    .filter((item) => {
      const matchesSearch = item.title.toLowerCase().includes(state.filters.search);
      const matchesType = state.filters.type === 'all' || item.type === state.filters.type;
      const matchesCategory = state.filters.category === 'all' || item.category === state.filters.category;
      const matchesMonth = !state.filters.month || item.date.startsWith(state.filters.month);
      return matchesSearch && matchesType && matchesCategory && matchesMonth;
    })
    .sort((a, b) => new Date(b.date) - new Date(a.date));
}

function renderTransactionList(transactions) {
  elements.transactionList.innerHTML = '';

  if (!transactions.length) {
    elements.transactionList.innerHTML = '<div class="empty-state">No transactions found for the selected filters.</div>';
    elements.historySummary.textContent = '0 records found.';
    return;
  }

  elements.historySummary.textContent = `${transactions.length} transaction${transactions.length > 1 ? 's' : ''} found.`;

  transactions.forEach((transaction) => {
    const fragment = elements.transactionTemplate.content.cloneNode(true);
    const item = fragment.querySelector('.transaction-item');
    const badge = fragment.querySelector('.transaction-item__badge');
    const title = fragment.querySelector('.transaction-item__title');
    const details = fragment.querySelector('.transaction-item__details');
    const amount = fragment.querySelector('.transaction-item__amount');
    const editBtn = fragment.querySelector('.edit-btn');
    const deleteBtn = fragment.querySelector('.delete-btn');

    title.textContent = transaction.title;
    details.textContent = `${transaction.category} • ${formatDate(transaction.date)} • ${capitalize(transaction.type)}`;
    amount.textContent = `${transaction.type === 'income' ? '+' : '-'}${formatCurrency(transaction.amount)}`;
    amount.style.color = transaction.type === 'income' ? 'var(--success)' : 'var(--danger)';
    badge.style.background = transaction.type === 'income'
      ? 'linear-gradient(180deg, var(--success), var(--primary-2))'
      : 'linear-gradient(180deg, var(--danger), #ffad7c)';

    editBtn.addEventListener('click', () => openModal(transaction));
    deleteBtn.addEventListener('click', () => deleteTransaction(transaction.id));

    item.dataset.id = transaction.id;
    elements.transactionList.appendChild(fragment);
  });
}

function deleteTransaction(id) {
  state.transactions = state.transactions.filter((item) => item.id !== id);
  saveTransactions();
  renderAll();
  showToast('Transaction deleted.', 'success');
}

function renderCounters() {
  const allIncome = state.transactions
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);

  const allExpenses = state.transactions
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0);

  const selectedMonthTransactions = state.transactions.filter((item) => item.date.startsWith(state.filters.month));
  const selectedMonthIncome = selectedMonthTransactions
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);
  const selectedMonthExpenses = selectedMonthTransactions
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0);

  animateNumber(elements.balanceAmount, allIncome - allExpenses);
  animateNumber(elements.incomeAmount, allIncome);
  animateNumber(elements.expenseAmount, allExpenses);
  animateNumber(elements.monthAmount, selectedMonthIncome - selectedMonthExpenses);
}

function renderMonthlySummary(filteredTransactions) {
  const income = filteredTransactions
    .filter((item) => item.type === 'income')
    .reduce((sum, item) => sum + item.amount, 0);
  const expenses = filteredTransactions
    .filter((item) => item.type === 'expense')
    .reduce((sum, item) => sum + item.amount, 0);

  const categories = filteredTransactions
    .filter((item) => item.type === 'expense')
    .reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + item.amount;
      return acc;
    }, {});

  const topCategory = Object.entries(categories).sort((a, b) => b[1] - a[1])[0];

  const rows = [
    ['Income', formatCurrency(income)],
    ['Expenses', formatCurrency(expenses)],
    ['Net', formatCurrency(income - expenses)],
    ['Top Category', topCategory ? `${topCategory[0]} (${formatCurrency(topCategory[1])})` : 'N/A']
  ];

  elements.monthlySummary.innerHTML = rows
    .map(
      ([label, value]) => `
        <div class="summary-row">
          <span>${label}</span>
          <strong>${value}</strong>
        </div>
      `
    )
    .join('');
}

function renderCharts() {
  renderCategoryChart();
  renderMonthlyChart();
}

function renderCategoryChart() {
  const selectedMonthExpenses = state.transactions
    .filter((item) => item.type === 'expense' && item.date.startsWith(state.filters.month))
    .reduce((acc, item) => {
      acc[item.category] = (acc[item.category] || 0) + item.amount;
      return acc;
    }, {});

  const labels = Object.keys(selectedMonthExpenses);
  const data = Object.values(selectedMonthExpenses);

  if (state.charts.category) {
    state.charts.category.destroy();
  }

  state.charts.category = new Chart(document.getElementById('categoryChart'), {
    type: 'pie',
    data: {
      labels: labels.length ? labels : ['No Data'],
      datasets: [
        {
          data: data.length ? data : [1],
          backgroundColor: labels.length
            ? ['#7c9cff', '#65e6c8', '#ff7f99', '#ffb86b', '#a98dff', '#6fd0ff', '#88f2b7']
            : ['rgba(148, 162, 200, 0.5)'],
          borderWidth: 0
        }
      ]
    },
    options: {
      responsive: true,
      animation: { duration: 900 },
      plugins: {
        legend: {
          labels: {
            color: getComputedStyle(document.documentElement).getPropertyValue('--text').trim()
          }
        }
      }
    }
  });
}

function renderMonthlyChart() {
  const expenseMap = {};

  state.transactions.forEach((item) => {
    if (item.type !== 'expense') return;
    const month = item.date.slice(0, 7);
    expenseMap[month] = (expenseMap[month] || 0) + item.amount;
  });

  const months = Object.keys(expenseMap).sort();
  const values = months.map((month) => expenseMap[month]);

  if (state.charts.monthly) {
    state.charts.monthly.destroy();
  }

  state.charts.monthly = new Chart(document.getElementById('monthlyChart'), {
    type: 'bar',
    data: {
      labels: months.length ? months : [state.filters.month],
      datasets: [
        {
          label: 'Expenses',
          data: values.length ? values : [0],
          backgroundColor: '#7c9cff',
          borderRadius: 14,
          maxBarThickness: 36
        }
      ]
    },
    options: {
      responsive: true,
      animation: { duration: 1000 },
      scales: {
        x: {
          ticks: {
            color: getComputedStyle(document.documentElement).getPropertyValue('--muted').trim()
          },
          grid: { display: false }
        },
        y: {
          ticks: {
            color: getComputedStyle(document.documentElement).getPropertyValue('--muted').trim(),
            callback: (value) => `৳${value}`
          },
          grid: { color: 'rgba(148, 162, 200, 0.12)' }
        }
      },
      plugins: {
        legend: {
          labels: {
            color: getComputedStyle(document.documentElement).getPropertyValue('--text').trim()
          }
        }
      }
    }
  });
}

function animateNumber(element, value) {
  const start = Number(element.dataset.value || 0);
  const duration = 650;
  const startTime = performance.now();

  function tick(now) {
    const progress = Math.min((now - startTime) / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = start + (value - start) * eased;
    element.textContent = formatCurrency(current);

    if (progress < 1) {
      requestAnimationFrame(tick);
    } else {
      element.dataset.value = String(value);
      element.textContent = formatCurrency(value);
    }
  }

  requestAnimationFrame(tick);
}

function toggleTheme() {
  state.theme = state.theme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', state.theme);
  localStorage.setItem(STORAGE_KEYS.theme, state.theme);
  updateThemeButton();
  renderCharts();
}

function updateThemeButton() {
  elements.themeToggle.textContent = state.theme === 'dark' ? '◐' : '☀';
}

function exportTransactions() {
  const blob = new Blob([JSON.stringify(state.transactions, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'fluxledger-transactions.json';
  link.click();
  URL.revokeObjectURL(url);
  showToast('Transactions exported as JSON.', 'success');
}

function populateCategoryFilter() {
  CATEGORY_OPTIONS.forEach((category) => {
    const option = document.createElement('option');
    option.value = category;
    option.textContent = category;
    elements.categoryFilter.appendChild(option);
  });
}

function showToast(message, type = 'success') {
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.textContent = message;
  elements.toastStack.appendChild(toast);
  setTimeout(() => toast.remove(), 3600);
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-BD', {
    style: 'currency',
    currency: 'BDT',
    maximumFractionDigits: 2
  }).format(value || 0);
}

function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
}

function getTodayDate() {
  return new Date().toISOString().split('T')[0];
}

function getCurrentMonthValue() {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

function capitalize(value) {
  return value.charAt(0).toUpperCase() + value.slice(1);
}