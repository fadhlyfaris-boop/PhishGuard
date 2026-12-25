const $ = id => document.getElementById(id);
chrome.storage.local.get(["enabled", "apiKey"]).then(s => {
  $("enabled").checked = s.enabled !== false;
  $("key").value = s.apiKey || "";
});
$("enabled").onchange = e => chrome.storage.local.set({ enabled: e.target.checked });
$("save").onclick = async () => {
  await chrome.storage.local.set({ apiKey: $("key").value.trim() });
  show("API key tersimpan.");
};
function show(text, cls = "") { $("out").className = cls; $("out").textContent = text; }

$("run").onclick = async () => {
  show("Menganalisis...");
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    const email = await chrome.tabs.sendMessage(tab.id, { type: "extract" });
    const r = await chrome.runtime.sendMessage({ type: "analyze", email });
    if (r.error) return show(r.error);
    const links = r.links.map(l => `• ${l.url} (${Math.round(l.skor_naive_bayes * 100)}%)`).join("\n");
    show(`Hasil: ${r.verdict.toUpperCase()} (risiko ${r.risiko}/100)\nPengirim: ${email.sender}\n\n` +
         r.alasan.map(a => "- " + a).join("\n") + `\n\nSkor link (Layer 1):\n${links || "tidak ada link"}`, r.verdict);
    $("out").style.whiteSpace = "pre-wrap";
  } catch (e) { show("Gagal: " + e.message + ". Muat ulang halaman email lalu coba lagi."); }
};
