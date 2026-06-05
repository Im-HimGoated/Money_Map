const STORAGE_KEY = "money-map-state-v2";
const categories = ["Groceries", "Food out", "Transport", "Housing", "Health", "Shopping", "Other"];
const categoryColors = {
  Groceries: "var(--teal)",
  "Food out": "var(--coral)",
  Transport: "var(--gold)",
  Housing: "var(--green)",
  Health: "#2f77bd",
  Shopping: "var(--plum)",
  Other: "#7b8790",
};

const defaultState = {
  selectedMonth: monthKey(new Date()),
  monthlyBudget: 0,
  checkinDay: 0,
  spendingMode: "weekly",
  expenses: [],
  subscriptions: [],
  bills: [],
  savingsGoal: null,
};

let state = loadState();

const elements = {
  headerMonth: document.querySelector("#headerMonth"),
  currentMonthLabel: document.querySelector("#currentMonthLabel"),
  monthlyBudget: document.querySelector("#monthlyBudget"),
  checkinDay: document.querySelector("#checkinDay"),
  spendMetricLabel: document.querySelector("#spendMetricLabel"),
  spendMetric: document.querySelector("#spendMetric"),
  spendMetricNote: document.querySelector("#spendMetricNote"),
  subscriptionMetric: document.querySelector("#subscriptionMetric"),
  subscriptionNote: document.querySelector("#subscriptionNote"),
  billMetric: document.querySelector("#billMetric"),
  billNote: document.querySelector("#billNote"),
  savingsMetric: document.querySelector("#savingsMetric"),
  savingsNote: document.querySelector("#savingsNote"),
  spendDonut: document.querySelector("#spendDonut"),
  donutLabel: document.querySelector("#donutLabel"),
  donutCaption: document.querySelector("#donutCaption"),
  categoryBars: document.querySelector("#categoryBars"),
  expenseDate: document.querySelector("#expenseDate"),
  expenseAmount: document.querySelector("#expenseAmount"),
  expenseCategory: document.querySelector("#expenseCategory"),
  expenseNote: document.querySelector("#expenseNote"),
  expenseListTitle: document.querySelector("#expenseListTitle"),
  expenseList: document.querySelector("#expenseList"),
  subscriptionName: document.querySelector("#subscriptionName"),
  subscriptionAmount: document.querySelector("#subscriptionAmount"),
  subscriptionDay: document.querySelector("#subscriptionDay"),
  subscriptionList: document.querySelector("#subscriptionList"),
  billName: document.querySelector("#billName"),
  billAmount: document.querySelector("#billAmount"),
  billDueDate: document.querySelector("#billDueDate"),
  billList: document.querySelector("#billList"),
  goalName: document.querySelector("#goalName"),
  goalTarget: document.querySelector("#goalTarget"),
  goalSaved: document.querySelector("#goalSaved"),
  removeGoal: document.querySelector("#removeGoal"),
  goalDisplay: document.querySelector("#goalDisplay"),
  goalTitle: document.querySelector("#goalTitle"),
  goalPercent: document.querySelector("#goalPercent"),
  savingsProgress: document.querySelector("#savingsProgress"),
  savedLabel: document.querySelector("#savedLabel"),
  leftLabel: document.querySelector("#leftLabel"),
  toast: document.querySelector("#toast"),
};

function loadState() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    if (!saved || typeof saved !== "object") return { ...defaultState };
    return {
      ...defaultState,
      ...saved,
      expenses: Array.isArray(saved.expenses) ? saved.expenses : [],
      subscriptions: Array.isArray(saved.subscriptions) ? saved.subscriptions : [],
      bills: Array.isArray(saved.bills) ? saved.bills : [],
      savingsGoal: saved.savingsGoal || null,
    };
  } catch {
    return { ...defaultState };
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function render() {
  const selectedDate = dateFromMonthKey(state.selectedMonth);
  const monthExpenses = expensesForMonth();
  const visibleExpenses = getVisibleExpenses();
  const visibleTotal = sumBy(visibleExpenses, "amount");
  const monthTotal = sumBy(monthExpenses, "amount");
  const remainingBudget = state.monthlyBudget - monthTotal;

  elements.headerMonth.textContent = formatMonth(selectedDate);
  elements.currentMonthLabel.textContent = formatMonth(selectedDate);
  elements.monthlyBudget.value = state.monthlyBudget || "";
  elements.checkinDay.value = String(state.checkinDay);
  elements.expenseDate.value ||= todayIso();
  elements.billDueDate.value ||= todayIso();

  elements.spendMetricLabel.textContent =
    state.spendingMode === "daily" ? "Spending today" : "Spending this week";
  elements.spendMetric.textContent = formatMoney(visibleTotal);
  elements.spendMetricNote.textContent = getSpendNote(monthTotal, remainingBudget);

  renderSpending(visibleExpenses, visibleTotal);
  renderSubscriptions();
  renderBills();
  renderSavings();
  updateModeButtons();
}

function renderSpending(visibleExpenses, visibleTotal) {
  const categoryTotals = categories.reduce((totals, category) => {
    totals[category] = 0;
    return totals;
  }, {});

  visibleExpenses.forEach((expense) => {
    categoryTotals[expense.category] = (categoryTotals[expense.category] || 0) + expense.amount;
  });

  const budgetShare =
    state.spendingMode === "weekly" && state.monthlyBudget > 0 ? state.monthlyBudget / 4.345 : state.monthlyBudget;
  const percent = budgetShare > 0 ? Math.min((visibleTotal / budgetShare) * 100, 100) : visibleTotal > 0 ? 100 : 0;

  elements.donutLabel.textContent = formatMoney(visibleTotal);
  elements.donutCaption.textContent =
    visibleTotal > 0
      ? `${formatMoney(visibleTotal)} logged ${state.spendingMode === "daily" ? "today" : "this week"}`
      : `Nothing logged for this ${state.spendingMode === "daily" ? "day" : "week"}.`;
  elements.spendDonut.style.background = `
    radial-gradient(circle at center, var(--panel) 0 55%, transparent 56%),
    conic-gradient(${getDonutStops(categoryTotals, visibleTotal, percent)}, #e8eeee ${percent}% 100%)
  `;

  const largest = Math.max(...Object.values(categoryTotals), 1);
  elements.categoryBars.innerHTML = categories
    .map((category) => {
      const amount = categoryTotals[category] || 0;
      const width = Math.round((amount / largest) * 100);
      return `
        <div class="bar-row">
          <span>${category}</span>
          <div class="bar"><i style="width:${width}%; background:${categoryColors[category]}"></i></div>
          <strong>${formatMoney(amount)}</strong>
        </div>
      `;
    })
    .join("");

  elements.expenseListTitle.textContent = state.spendingMode === "daily" ? "Today" : "This week";
  elements.expenseList.innerHTML =
    visibleExpenses.length === 0
      ? emptyState("No expenses in this view yet.")
      : visibleExpenses
          .sort((a, b) => b.date.localeCompare(a.date))
          .map(
            (expense) => `
              <div class="list-item">
                <div>
                  <div class="item-title">
                    <strong>${escapeHtml(expense.category)}</strong>
                    <span class="item-amount">${formatMoney(expense.amount)}</span>
                  </div>
                  <div class="item-meta">
                    <span>${formatDate(expense.date)}</span>
                    ${expense.note ? `<span>${escapeHtml(expense.note)}</span>` : ""}
                  </div>
                </div>
                <div class="item-actions">
                  <button class="danger-button" type="button" data-delete-expense="${expense.id}">Delete</button>
                </div>
              </div>
            `,
          )
          .join("");
}

function renderSubscriptions() {
  const subscriptions = [...state.subscriptions].sort((a, b) => a.day - b.day || a.name.localeCompare(b.name));
  const today = new Date();
  const selectedIsCurrentMonth = monthKey(today) === state.selectedMonth;
  const currentDay = selectedIsCurrentMonth ? today.getDate() : 0;
  const remaining = subscriptions.filter((subscription) => subscription.day >= currentDay);
  const remainingTotal = sumBy(remaining, "amount");

  elements.subscriptionMetric.textContent = formatMoney(remainingTotal);
  elements.subscriptionNote.textContent =
    subscriptions.length === 0
      ? "No subscriptions added"
      : `${remaining.length} of ${subscriptions.length} charge${subscriptions.length === 1 ? "" : "s"} left`;

  elements.subscriptionList.innerHTML =
    subscriptions.length === 0
      ? emptyState("Add subscriptions here so different charge dates stop feeling random.")
      : subscriptions
          .map((subscription) => {
            const charged = subscription.day < currentDay;
            return `
              <div class="list-item ${charged ? "charged" : ""}">
                <div>
                  <div class="item-title">
                    <strong>${escapeHtml(subscription.name)}</strong>
                    <span class="item-amount">${formatMoney(subscription.amount)}</span>
                  </div>
                  <div class="item-meta">
                    <span>Charges ${formatChargeDay(subscription.day)}</span>
                    <span>${charged ? "Already charged this month" : "Still ahead this month"}</span>
                  </div>
                </div>
                <div class="item-actions">
                  <button class="danger-button" type="button" data-delete-subscription="${subscription.id}">Delete</button>
                </div>
              </div>
            `;
          })
          .join("");
}

function renderBills() {
  const bills = state.bills
    .filter((bill) => monthKey(new Date(`${bill.dueDate}T00:00:00`)) === state.selectedMonth)
    .sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  const paid = bills.filter((bill) => bill.paid).length;
  const unpaid = bills.length - paid;

  elements.billMetric.textContent = `${paid} of ${bills.length}`;
  elements.billNote.textContent =
    bills.length === 0 ? "No manual bills added" : unpaid === 0 ? "Everything is handled" : `${unpaid} still due`;

  elements.billList.innerHTML =
    bills.length === 0
      ? emptyState("Add manual bills and check them off after payment.")
      : bills
          .map(
            (bill) => `
              <div class="list-item bill-list-item ${bill.paid ? "bill-paid" : ""}">
                <label class="bill-check" aria-label="Mark ${escapeHtml(bill.name)} paid">
                  <input type="checkbox" ${bill.paid ? "checked" : ""} data-toggle-bill="${bill.id}" />
                </label>
                <div>
                  <div class="item-title">
                    <strong>${escapeHtml(bill.name)}</strong>
                    <span class="item-amount">${bill.amount > 0 ? formatMoney(bill.amount) : ""}</span>
                  </div>
                  <div class="item-meta">
                    <span>Due ${formatDate(bill.dueDate)}</span>
                    <span>${bill.paid ? "Paid" : "Needs payment"}</span>
                  </div>
                </div>
                <div class="item-actions">
                  <button class="danger-button" type="button" data-delete-bill="${bill.id}">Delete</button>
                </div>
              </div>
            `,
          )
          .join("");
}

function renderSavings() {
  const goal = state.savingsGoal;
  const hasGoal = Boolean(goal && goal.target > 0);

  elements.removeGoal.classList.toggle("hidden", !hasGoal);
  elements.goalDisplay.classList.toggle("hidden", !hasGoal);
  elements.goalName.value = goal?.name || "";
  elements.goalTarget.value = goal?.target || "";
  elements.goalSaved.value = goal?.saved || "";

  if (!hasGoal) {
    elements.savingsMetric.textContent = "$0";
    elements.savingsNote.textContent = "No savings goal active";
    elements.goalTitle.textContent = "Savings goal";
    elements.goalPercent.textContent = "0%";
    elements.savingsProgress.style.width = "0";
    elements.savedLabel.textContent = "$0 saved";
    elements.leftLabel.textContent = "$0 left";
    return;
  }

  const saved = Math.min(goal.saved, goal.target);
  const left = Math.max(goal.target - goal.saved, 0);
  const percent = Math.min(Math.round((saved / goal.target) * 100), 100);

  elements.savingsMetric.textContent = formatMoney(goal.saved);
  elements.savingsNote.textContent = `${percent}% of ${formatMoney(goal.target)}`;
  elements.goalTitle.textContent = goal.name || "Savings goal";
  elements.goalPercent.textContent = `${percent}%`;
  elements.savingsProgress.style.width = `${percent}%`;
  elements.savedLabel.textContent = `${formatMoney(goal.saved)} saved`;
  elements.leftLabel.textContent = `${formatMoney(left)} left`;
}

function getVisibleExpenses() {
  const monthExpenses = expensesForMonth();
  const today = todayIso();
  const [weekStart, weekEnd] = weekBounds(new Date(`${today}T00:00:00`), Number(state.checkinDay));

  if (state.spendingMode === "daily") {
    return monthExpenses.filter((expense) => expense.date === today);
  }

  return monthExpenses.filter((expense) => expense.date >= weekStart && expense.date <= weekEnd);
}

function expensesForMonth() {
  return state.expenses.filter((expense) => monthKey(new Date(`${expense.date}T00:00:00`)) === state.selectedMonth);
}

function getSpendNote(monthTotal, remainingBudget) {
  if (monthTotal === 0) return "No expenses logged yet";
  if (state.monthlyBudget <= 0) return `${formatMoney(monthTotal)} logged this month`;
  if (remainingBudget >= 0) return `${formatMoney(remainingBudget)} left this month`;
  return `${formatMoney(Math.abs(remainingBudget))} over this month`;
}

function getDonutStops(categoryTotals, visibleTotal, totalPercent) {
  if (visibleTotal <= 0) return "#e8eeee 0 100%";
  let start = 0;
  return Object.entries(categoryTotals)
    .filter(([, amount]) => amount > 0)
    .map(([category, amount]) => {
      const end = start + (amount / visibleTotal) * totalPercent;
      const stop = `${categoryColors[category] || "#7b8790"} ${start}% ${end}%`;
      start = end;
      return stop;
    })
    .join(", ");
}

function setMonth(offset) {
  const date = dateFromMonthKey(state.selectedMonth);
  date.setMonth(date.getMonth() + offset);
  state.selectedMonth = monthKey(date);
  saveState();
  render();
}

function updateModeButtons() {
  document.querySelectorAll("[data-mode]").forEach((button) => {
    button.classList.toggle("active", button.dataset.mode === state.spendingMode);
  });
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => elements.toast.classList.remove("show"), 2200);
}

function emptyState(message) {
  return `<div class="empty-state">${message}</div>`;
}

function createId() {
  return `${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function sumBy(items, key) {
  return items.reduce((sum, item) => sum + Number(item[key] || 0), 0);
}

function formatMoney(value) {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: value % 1 === 0 ? 0 : 2,
  }).format(Number(value || 0));
}

function formatMonth(date) {
  return new Intl.DateTimeFormat("en-US", { month: "long", year: "numeric" }).format(date);
}

function formatDate(isoDate) {
  return new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(new Date(`${isoDate}T00:00:00`));
}

function formatChargeDay(day) {
  const date = dateFromMonthKey(state.selectedMonth);
  date.setDate(Math.min(day, daysInMonth(date)));
  return formatDate(toIsoDate(date));
}

function monthKey(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function dateFromMonthKey(key) {
  const [year, month] = key.split("-").map(Number);
  return new Date(year, month - 1, 1);
}

function daysInMonth(date) {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
}

function todayIso() {
  return toIsoDate(new Date());
}

function toIsoDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function weekBounds(date, checkinDay) {
  const start = new Date(date);
  const day = start.getDay();
  const diff = (day - checkinDay + 7) % 7;
  start.setDate(start.getDate() - diff);
  const end = new Date(start);
  end.setDate(start.getDate() + 6);
  return [toIsoDate(start), toIsoDate(end)];
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => {
    const entities = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return entities[char];
  });
}

document.querySelector("#settingsForm").addEventListener("submit", (event) => {
  event.preventDefault();
  state.monthlyBudget = Math.max(Number(elements.monthlyBudget.value || 0), 0);
  state.checkinDay = Number(elements.checkinDay.value);
  saveState();
  render();
  showToast("Budget settings saved.");
});

document.querySelector("#previousMonth").addEventListener("click", () => setMonth(-1));
document.querySelector("#nextMonth").addEventListener("click", () => setMonth(1));

document.querySelectorAll("[data-mode]").forEach((button) => {
  button.addEventListener("click", () => {
    state.spendingMode = button.dataset.mode;
    saveState();
    render();
  });
});

document.querySelector("#expenseForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number(elements.expenseAmount.value);
  if (!amount || amount <= 0) {
    showToast("Enter an expense amount.");
    return;
  }

  state.expenses.push({
    id: createId(),
    date: elements.expenseDate.value || todayIso(),
    amount,
    category: elements.expenseCategory.value,
    note: elements.expenseNote.value.trim(),
  });
  saveState();
  event.target.reset();
  elements.expenseDate.value = todayIso();
  render();
  showToast("Expense added.");
});

document.querySelector("#subscriptionForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number(elements.subscriptionAmount.value);
  const day = Math.min(Math.max(Number(elements.subscriptionDay.value), 1), 31);
  if (!elements.subscriptionName.value.trim() || !amount || amount <= 0) {
    showToast("Add a subscription name and amount.");
    return;
  }

  state.subscriptions.push({
    id: createId(),
    name: elements.subscriptionName.value.trim(),
    amount,
    day,
  });
  saveState();
  event.target.reset();
  render();
  showToast("Subscription added.");
});

document.querySelector("#billForm").addEventListener("submit", (event) => {
  event.preventDefault();
  if (!elements.billName.value.trim() || !elements.billDueDate.value) {
    showToast("Add a bill name and due date.");
    return;
  }

  state.bills.push({
    id: createId(),
    name: elements.billName.value.trim(),
    amount: Number(elements.billAmount.value || 0),
    dueDate: elements.billDueDate.value,
    paid: false,
  });
  saveState();
  event.target.reset();
  elements.billDueDate.value = todayIso();
  render();
  showToast("Bill added.");
});

document.querySelector("#savingsForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const target = Number(elements.goalTarget.value);
  const saved = Number(elements.goalSaved.value || 0);
  if (!target || target <= 0) {
    showToast("Enter a target amount for the goal.");
    return;
  }

  state.savingsGoal = {
    name: elements.goalName.value.trim() || "Savings goal",
    target,
    saved: Math.max(saved, 0),
  };
  saveState();
  render();
  showToast("Savings goal saved.");
});

elements.removeGoal.addEventListener("click", () => {
  state.savingsGoal = null;
  saveState();
  render();
  showToast("Savings goal removed.");
});

document.addEventListener("click", (event) => {
  const expenseId = event.target.dataset.deleteExpense;
  const subscriptionId = event.target.dataset.deleteSubscription;
  const billId = event.target.dataset.deleteBill;

  if (expenseId) {
    state.expenses = state.expenses.filter((expense) => expense.id !== expenseId);
    saveState();
    render();
    showToast("Expense deleted.");
  }

  if (subscriptionId) {
    state.subscriptions = state.subscriptions.filter((subscription) => subscription.id !== subscriptionId);
    saveState();
    render();
    showToast("Subscription deleted.");
  }

  if (billId) {
    state.bills = state.bills.filter((bill) => bill.id !== billId);
    saveState();
    render();
    showToast("Bill deleted.");
  }
});

document.addEventListener("change", (event) => {
  const billId = event.target.dataset.toggleBill;
  if (!billId) return;

  state.bills = state.bills.map((bill) => (bill.id === billId ? { ...bill, paid: event.target.checked } : bill));
  saveState();
  render();
  showToast(event.target.checked ? "Bill marked paid." : "Bill moved back to due.");
});

document.querySelector("#clearExpenses").addEventListener("click", () => {
  const visibleIds = new Set(getVisibleExpenses().map((expense) => expense.id));
  if (visibleIds.size === 0) {
    showToast("There are no visible expenses to clear.");
    return;
  }

  state.expenses = state.expenses.filter((expense) => !visibleIds.has(expense.id));
  saveState();
  render();
  showToast("Visible expenses cleared.");
});

render();
