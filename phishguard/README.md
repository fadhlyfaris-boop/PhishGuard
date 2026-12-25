# PhishGuard: deteksi dan blokir phishing (Chrome/Edge)

## Arsitektur
- **Layer 1:** Multinomial Naive Bayes atas token nama domain + fitur (IP, `@`, TLD, kata mencurigakan, dll). Dilatih di Python, diekspor ke `model.json`, dijalankan langsung di ekstensi (tanpa server).
- **Layer 2:** Gemini menganalisis pengirim, subjek, isi, dan link email. Jika vonisnya phishing, link berbahaya ikut diblokir.
- **Blokir:** link terindikasi dialihkan ke halaman peringatan, lalu ke halaman utama (Google).

## Melatih model
    cd ml
    pip install -r requirements.txt
    python train.py nama_dataset.csv

Dataset: **PhiUSIIL Phishing URL** (`0` = phishing, `1` = aman). Jalankan `python train.py PhiUSIIL_Phishing_URL_Dataset.csv`.

Di dataset ini semua URL aman berupa halaman depan tanpa path, sehingga path diabaikan agar model tidak menganggap setiap URL ber-path sebagai phishing.


## Memasang ekstensi
1. Buka `chrome://extensions` atau `edge://extensions`, aktifkan Developer mode.
2. **Load unpacked**, pilih folder `extension`.
3. Buat API key di Google AI Studio, simpan lewat popup.

## Uji coba
    cd test
    python -m http.server 8000

Buka http://localhost:8000/email-uji.html, klik **Analisis email ini**, lalu klik link di email.
Di Gmail: buka satu email, muat ulang halaman jika ekstensi baru dipasang, lalu klik tombol yang sama.

## Keterbatasan
- Domain `.co.id` cenderung mendapat skor tinggi (mis. bca.co.id), jadi beberapa situs populer dimasukkan ke daftar `TRUSTED` di `background.js`.
- Hasil evaluasi ada di `ml/hasil_evaluasi.txt`. Dataset tidak ikut di repository; unduh dari Kaggle.
- Layer 1 hanya melihat domain; phishing di path pada domain yang sah tidak terdeteksi.
- Isi email dikirim ke Google saat dianalisis; pakai email uji, bukan email rahasia.
- API key disimpan di browser; jangan tulis di kode atau di-commit.
- Layer 1 bisa salah blokir; matikan lewat centang di popup.
- Pemblokiran lewat `webNavigation` bisa terlambat sepersekian detik (request mungkin sudah terkirim).
- Pembacaan email bergantung pada struktur HTML Gmail; webmail lain dibaca dari seluruh halaman.
