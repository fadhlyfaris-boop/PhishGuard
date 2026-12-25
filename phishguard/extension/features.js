// HARUS sama persis dengan tokenize() di ml/train.py
const SHORT = new Set(["bit.ly","tinyurl.com","t.co","goo.gl","s.id","is.gd","cutt.ly"]);
const SUSP = "login|verify|verifikasi|secure|account|akun|update|confirm|bank|password|bonus|hadiah|gratis|klaim".split("|");

export function tokenize(url) {
  const u = url.trim().toLowerCase().replace(/^[a-z][a-z0-9+.\-]*:\/\//, "").replace(/^www\./, "");
  const i = u.search(/[/?#]/);
  const auth = i < 0 ? u : u.slice(0, i);
  const host = auth.split("@").pop().split(":")[0];
  const words = (s, p) => s.split(/[^a-z0-9]+/).filter(Boolean).map(w => p + w);
  const flags = {
    F_IP: /^(\d{1,3}\.){3}\d{1,3}$/.test(host),
    F_AT: auth.includes("@"),
    F_LONG: host.length > 30,
    F_SUB: host.split(".").length >= 4,
    F_HYPHEN: host.includes("-"),
    F_PUNY: host.includes("xn--"),
    F_SHORT: SHORT.has(host),
    F_SUSP: SUSP.some(s => host.includes(s)),
    F_TLD: /\.(tk|ml|ga|cf|gq|xyz|top|zip|click)$/.test(host),
  };
  return [...words(host, "h:"), ...Object.keys(flags).filter(k => flags[k])];
}

export function predict(model, url) {
  let [a, b] = model.prior;
  for (const t of tokenize(url)) {
    if (!Object.hasOwn(model.vocab, t)) continue;
    a += model.vocab[t][0];
    b += model.vocab[t][1];
  }
  return 1 / (1 + Math.exp(a - b)); // probabilitas phishing
}
