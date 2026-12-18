// ---------- State ----------
let balance = 240; // starting balance in pounds
let lastDeposit = 0;
let lastWithdraw = 0;
let mode = null; // "deposit" | "withdraw" | null
let entry = ""; // what the user is currently typing
let shown = balance; // the balance on screen (animates towards `balance`)
const txLog = []; // last few transactions

// ---------- Elements ----------
const $ = (id) => document.getElementById(id);
const outDeposit = $("out-deposit");
const outWithdraw = $("out-withdraw");
const outBalance = $("out-balance");
const status = $("status");
const logEl = $("log");

// ---------- Helpers ----------
const money = (n) => "£" + (Number.isInteger(n) ? n : n.toFixed(2));
const round2 = (n) => Math.round(n * 100) / 100;

function say(message, isError = false) {
  status.textContent = message;
  status.classList.toggle("error", isError);
}

function render() {
  // Show the number being typed in the active row, otherwise the last transaction
  outDeposit.textContent =
    mode === "deposit" ? "£" + (entry || "0") : money(lastDeposit);
  outWithdraw.textContent =
    mode === "withdraw" ? "£" + (entry || "0") : money(lastWithdraw);
  outBalance.textContent = money(shown);

  $("row-deposit").classList.toggle("active", mode === "deposit");
  $("row-withdraw").classList.toggle("active", mode === "withdraw");
  $("btn-deposit").setAttribute("aria-pressed", mode === "deposit");
  $("btn-withdraw").setAttribute("aria-pressed", mode === "withdraw");

  logEl.innerHTML = txLog.length
    ? txLog
        .map(
          (t) =>
            `<li><span>${t.kind === "deposit" ? "+" : "−"} ${t.kind}</span><span>${money(t.amount)}</span></li>`,
        )
        .join("")
    : "<li><span>No transactions yet</span></li>";
}

// Count the balance up or down to its new value
function animateBalance(to, cls) {
  const from = shown;
  outBalance.classList.remove("up", "down");
  void outBalance.offsetWidth; // restart the flash animation
  outBalance.classList.add(cls);
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
    shown = to;
    render();
    return;
  }
  const start = performance.now(),
    duration = 600;
  (function step(now) {
    const p = Math.min((now - start) / duration, 1);
    shown = p < 1 ? round2(from + (to - from) * (1 - Math.pow(1 - p, 3))) : to;
    render();
    if (p < 1) requestAnimationFrame(step);
  })(start);
}

// ---------- Actions ----------
function setMode(m) {
  mode = m;
  entry = "";
  say(
    m === "deposit"
      ? "Type an amount to deposit, then press Enter."
      : "Type an amount to withdraw, then press Enter.",
  );
  render();
}

function pressKey(k) {
  if (k === "#") return enter(); // like phone banking: # confirms
  if (!mode) return say("Choose Deposit or Withdraw first.", true);
  if (k === "." && entry.includes(".")) return;
  if (k === "." && entry === "") entry = "0"; // ".5" becomes "0.5"
  const [, decimals = ""] = (entry + k).split(".");
  if (decimals.length > 2) return; // pence only
  if (entry.length >= 9) return;
  entry += k;
  say("");
  render();
}

function clearEntry() {
  entry = "";
  say("Entry cleared.");
  render();
}

function cancel() {
  mode = null;
  entry = "";
  say("Cancelled. Choose Deposit or Withdraw.");
  render();
}

function enter() {
  if (!mode) return say("Choose Deposit or Withdraw first.", true);
  const amount = parseFloat(entry);
  if (!entry || isNaN(amount) || amount <= 0)
    return say("Type an amount first.", true);

  if (mode === "deposit") {
    balance = round2(balance + amount);
    lastDeposit = amount;
    say("Deposited " + money(amount) + ".");
  } else {
    if (amount > balance)
      return say(
        "Insufficient funds in you account. Your balance is " +
          money(balance) +
          ".",
        true,
      );
    balance = round2(balance - amount);
    lastWithdraw = amount;
    say("Withdrew " + money(amount) + ".");
  }
  txLog.unshift({ kind: mode, amount });
  txLog.length = Math.min(txLog.length, 3);
  animateBalance(balance, mode === "deposit" ? "up" : "down");
  entry = "";
  mode = null;
  render();
}

// ---------- Wiring ----------
$("btn-deposit").addEventListener("click", () => setMode("deposit"));
$("btn-withdraw").addEventListener("click", () => setMode("withdraw"));
$("btn-cancel").addEventListener("click", cancel);
$("btn-clear").addEventListener("click", clearEntry);
$("btn-enter").addEventListener("click", enter);
document
  .querySelectorAll("[data-key]")
  .forEach((b) => b.addEventListener("click", () => pressKey(b.dataset.key)));

// Keyboard support (this also gives you digits 7, 8 and 9)
document.addEventListener("keydown", (e) => {
  if (/^[0-9.]$/.test(e.key)) pressKey(e.key);
  else if (e.key === "Enter" || e.key === "#") {
    e.preventDefault();
    enter();
  } else if (e.key === "Escape") cancel();
  else if (e.key === "Backspace") {
    entry = entry.slice(0, -1);
    render();
  }
});

render();
