const p = new URLSearchParams(location.search);
document.getElementById("url").textContent = p.get("url");
document.getElementById("info").textContent = p.get("layer") === "2"
  ? "Terdeteksi oleh Layer 2 (Gemini)."
  : `Terdeteksi oleh Layer 1 (Naive Bayes), skor ${Math.round(p.get("score") * 100)}%.`;
let n = 5;
const t = setInterval(() => {
  document.getElementById("sec").textContent = --n;
  if (n <= 0) { clearInterval(t); location.replace("https://www.google.com/"); }
}, 1000);
