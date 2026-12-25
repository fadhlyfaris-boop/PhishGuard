"""Latih Naive Bayes untuk deteksi URL phishing, lalu ekspor ke extension/model.json.
Pakai: python train.py [dataset.csv]   (kolom: url,label)"""
import json, re, sys
from pathlib import Path
import pandas as pd
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.metrics import classification_report, confusion_matrix
from sklearn.model_selection import train_test_split
from sklearn.naive_bayes import MultinomialNB

HERE = Path(__file__).parent
SHORT = {"bit.ly", "tinyurl.com", "t.co", "goo.gl", "s.id", "is.gd", "cutt.ly"}
SUSP = "login|verify|verifikasi|secure|account|akun|update|confirm|bank|password|bonus|hadiah|gratis|klaim".split("|")

def tokenize(url):
    """HARUS sama persis dengan extension/features.js"""
    u = re.sub(r"^[a-z][a-z0-9+.\-]*://", "", url.strip().lower())
    u = re.sub(r"^www\.", "", u)
    cut = re.search(r"[/?#]", u)
    auth = u[:cut.start()] if cut else u  # path diabaikan, lihat README
    host = auth.split("@")[-1].split(":")[0]
    t = ["h:" + w for w in re.split(r"[^a-z0-9]+", host) if w]
    flags = {
        "F_IP": re.fullmatch(r"(\d{1,3}\.){3}\d{1,3}", host),
        "F_AT": "@" in auth,
        "F_LONG": len(host) > 30,
        "F_SUB": host.count(".") >= 3,
        "F_HYPHEN": "-" in host,
        "F_PUNY": "xn--" in host,
        "F_SHORT": host in SHORT,
        "F_SUSP": any(s in host for s in SUSP),
        "F_TLD": re.search(r"\.(tk|ml|ga|cf|gq|xyz|top|zip|click)$", host),
    }
    return t + [k for k, v in flags.items() if v]

def dedup(df, y):
    """Satu baris per domain, supaya domain yang sama tidak bocor ke data uji."""
    host = df["url"].astype(str).str.lower().str.replace(r"^[a-z]+://(www\.)?|[/?#].*$", "", regex=True)
    keep = ~host.duplicated()
    return df[keep], y[keep]

def main():
    src = sys.argv[1] if len(sys.argv) > 1 else HERE / "sample_urls.csv"
    df = pd.read_csv(src)
    df.columns = [c.lstrip("\ufeff").lower() for c in df.columns]
    df = df.dropna(subset=["url", "label"]).drop_duplicates("url")
    y = df["label"].astype(str).str.lower().isin(["bad", "phishing", "0"])  # PhiUSIIL: 0 = phishing, 1 = aman.astype(int)
    df, y = dedup(df, y)
    print("URL unik per domain:", len(df), "| phishing:", int(y.sum()))
    Xtr, Xte, ytr, yte = train_test_split(df["url"].astype(str), y, test_size=0.2,
                                          stratify=y, random_state=42)
    big = len(df) > 1000
    vec = CountVectorizer(analyzer=tokenize, min_df=5 if big else 1, max_features=30000)
    nb = MultinomialNB(alpha=1.0).fit(vec.fit_transform(Xtr), ytr)
    pred = nb.predict(vec.transform(Xte))
    print(confusion_matrix(yte, pred))
    print(classification_report(yte, pred, target_names=["aman", "phishing"], zero_division=0))
    ketat = nb.predict_proba(vec.transform(Xte))[:, 1] >= 0.8
    print("Pada ambang blokir 0.8:")
    print(confusion_matrix(yte, ketat))
    print(classification_report(yte, ketat, target_names=["aman", "phishing"], digits=3))
    model = {
        "prior": nb.class_log_prior_.tolist(),
        "vocab": {w: [round(float(nb.feature_log_prob_[0, i]), 4),
                      round(float(nb.feature_log_prob_[1, i]), 4)]
                  for w, i in vec.vocabulary_.items()},
    }
    (HERE.parent / "extension" / "model.json").write_text(json.dumps(model))
    print("model.json tersimpan, jumlah fitur:", len(model["vocab"]))

if __name__ == "__main__":
    main()
