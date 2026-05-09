const formatMoney = (value) =>
  new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(value);

let weeklySpend = 326;
const weeklyBudget = 400;
const savingsGoal = 1200;

const weeklySpendEl = document.querySelector("#weeklySpend");
const weeklyRemaining = document.querySelector("#weeklyRemaining");
const donutLabel = document.querySelector("#donutLabel");
const spendDonut = document.querySelector("#spendDonut");
const billCount = document.querySelector("#billCount");
const billStatus = document.querySelector("#billStatus");
const toast = document.querySelector("#toast");

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timer);
  showToast.timer = window.setTimeout(() => toast.classList.remove("show"), 2200);
}

function updateSpending() {
  const percent = Math.min((weeklySpend / weeklyBudget) * 100, 100);
  weeklySpendEl.textContent = formatMoney(weeklySpend);
  const remaining = weeklyBudget - weeklySpend;
  weeklyRemaining.textContent =
    remaining >= 0
      ? `${formatMoney(remaining)} left before Sunday`
      : `${formatMoney(Math.abs(remaining))} over this week`;
  donutLabel.textContent = formatMoney(weeklySpend);
  spendDonut.style.background = `
    radial-gradient(circle at center, var(--panel) 0 55%, transparent 56%),
    conic-gradient(var(--teal) 0 ${Math.min(percent, 48)}%, var(--coral) ${Math.min(percent, 48)}% ${Math.min(percent, 74)}%, var(--gold) ${Math.min(percent, 74)}% ${percent}%, #e8eeee ${percent}% 100%)
  `;
}

function updateBills() {
  const bills = [...document.querySelectorAll("[data-bill]")];
  const paid = bills.filter((bill) => bill.checked).length;
  billCount.textContent = `${paid} of ${bills.length}`;
  billStatus.textContent =
    paid === bills.length ? "Everything is handled" : `${bills.length - paid} still due this month`;

  bills.forEach((bill) => {
    bill.closest(".bill-row").classList.toggle("paid", bill.checked);
  });
}

document.querySelector("#expenseForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const amount = Number(document.querySelector("#expenseAmount").value);
  const category = document.querySelector("#expenseCategory").value;

  if (!amount || amount < 1) {
    showToast("Enter an amount to log.");
    return;
  }

  weeklySpend += amount;
  updateSpending();
  showToast(`${formatMoney(amount)} added to ${category}.`);
});

document.querySelectorAll("[data-bill]").forEach((bill) => {
  bill.addEventListener("change", () => {
    updateBills();
    showToast(bill.checked ? "Bill marked paid." : "Bill moved back to due.");
  });
});

document.querySelector("#savingsRange").addEventListener("input", (event) => {
  const saved = Number(event.target.value);
  const percent = Math.round((saved / savingsGoal) * 100);
  const left = savingsGoal - saved;

  document.querySelector("#savedAmount").textContent = formatMoney(saved);
  document.querySelector("#savedPercent").textContent = `${percent}% of ${formatMoney(savingsGoal)}`;
  document.querySelector("#savedLabel").textContent = `${formatMoney(saved)} saved`;
  document.querySelector(".progress-labels span:last-child").textContent = `${formatMoney(left)} left`;
  document.querySelector("#savingsProgress").style.width = `${percent}%`;
});

document.querySelector("#showUpcoming").addEventListener("click", () => {
  const current = document.querySelector(".timeline-item.highlight");
  if (current) current.classList.remove("highlight");

  const upcoming = [...document.querySelectorAll(".timeline-item.upcoming")];
  const next = upcoming[0];
  next.classList.add("highlight");
  showToast("Amazon Prime is the next subscription charge.");
});

document.querySelector("#completeCheckin").addEventListener("click", () => {
  showToast("Weekly check-in marked done.");
});

document.querySelector("#reviewWeek").addEventListener("click", () => {
  document.querySelector("#weekly-log").scrollIntoView({ behavior: "smooth", block: "start" });
});

updateSpending();
updateBills();
