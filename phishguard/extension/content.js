// Ambil isi email (Gmail), atau isi halaman untuk webmail lain
function extractEmail() {
  const open = [...document.querySelectorAll(".a3s")].filter(e => e.offsetParent).pop();
  const box = open?.closest(".adn") || document;
  const from = box.querySelector(".gD");
  const root = open || document.querySelector("[data-email-body]") || document.body;
  return {
    sender: from ? `${from.getAttribute("name")} <${from.getAttribute("email")}>`
                 : document.querySelector("[data-email-sender]")?.textContent || "(tidak terdeteksi)",
    subject: document.querySelector("h2.hP, [data-email-subject]")?.textContent || document.title,
    body: root.innerText,
    links: [...root.querySelectorAll("a[href^='http']")].map(a => ({ text: a.innerText.trim(), href: a.href }))
  };
}

chrome.runtime.onMessage.addListener((msg, _s, reply) => { if (msg.type === "extract") reply(extractEmail()); });

// Layer 1: tandai link mencurigakan dengan garis merah
let timer;
async function mark() {
  const as = [...document.querySelectorAll("a[href^='http']:not([data-pg])")].slice(0, 200);
  if (!as.length) return;
  as.forEach(a => a.dataset.pg = "1");
  const res = await chrome.runtime.sendMessage({ type: "scan", urls: as.map(a => a.href) });
  res.forEach((r, i) => {
    if (!r.block) return;
    as[i].style.outline = "2px solid #c62828";
    as[i].title = "PhishGuard: link terindikasi phishing";
  });
}
new MutationObserver(() => { clearTimeout(timer); timer = setTimeout(mark, 800); })
  .observe(document.body, { childList: true, subtree: true });
mark();
