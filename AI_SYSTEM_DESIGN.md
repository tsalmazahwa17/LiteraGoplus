# LiteraGo AI Buku - Sistem Rekomendasi Berbasis Deep Learning Lokal

Dokumen ini menjelaskan fitur AI rekomendasi buku yang ditambahkan ke LiteraGo untuk kebutuhan konversi mata kuliah Generative AI.

## Posisi fitur

Fitur utama berada di route:

```txt
/ai
```

Fitur ini bukan hanya filter kategori. Alurnya adalah:

```txt
Input user
→ ekstraksi fitur teks dan metadata buku
→ pembentukan training dataset
→ pelatihan neural network lokal
→ prediksi skor setiap buku
→ ranking rekomendasi
→ feedback loop dari klik, detail, wishlist, dan keranjang
```

## Komponen teknis

### 1. Feature extraction

File:

```txt
lib/ai-engine.js
```

Data buku diubah menjadi vektor numerik dari:

- token judul, penulis, penerbit, kategori, section, sinopsis, dan tag;
- kategori koleksi;
- tipe koleksi: buku, majalah, koran;
- section katalog;
- stok perpustakaan aktif;
- tahun terbit;
- jumlah halaman;
- biaya pinjam.

Input user juga diubah menjadi vektor dari:

- topik kebutuhan bacaan;
- tujuan membaca;
- level pengguna;
- gaya bacaan;
- tipe koleksi;
- kategori pilihan;
- catatan tambahan.

### 2. Dataset training

Dataset dibentuk dari tiga sumber:

1. **Katalog buku LiteraGo**  
   Setiap buku menjadi kandidat training sample.

2. **Histori interaksi pengguna**  
   Sistem mencatat event:
   - view;
   - click;
   - ai_open;
   - ai_recommend;
   - wishlist;
   - cart;
   - borrow.

3. **Cold-start controlled dataset**  
   Dataset awal 1.200 interaksi terkontrol dibuat dari katalog agar sistem tetap bisa dilatih walau user baru belum punya riwayat peminjaman. Ini bukan data real pengguna, tetapi seed dataset untuk kondisi cold-start.

Interaksi lokal disimpan di browser melalui:

```txt
lib/ai-interactions.js
```

Interaksi database disimpan ke Supabase melalui tabel:

```txt
public.ai_interactions
```

Skema tabel sudah dimasukkan ke:

```txt
database/literago.sql
```

### 3. Model deep learning

Model yang digunakan adalah multilayer perceptron sederhana yang ditulis manual di JavaScript agar dapat berjalan langsung di Vercel tanpa Python server.

Arsitektur:

```txt
Input layer: gabungan user vector + book vector
Hidden layer: ReLU
Output layer: Sigmoid
Loss: binary cross entropy
Optimizer: gradient descent manual
Output: probabilitas kecocokan buku terhadap user
```

Alasan tidak memakai TensorFlow/Python server: deployment Vercel untuk Next.js lebih stabil jika inference dan training ringan berjalan di JavaScript. Untuk kebutuhan akademik, yang penting bukan nama library, tetapi alur deep learningnya jelas: vektor → neural network → loss → epoch → prediksi.

### 4. Evaluasi model

Halaman `/ai` menampilkan:

- jumlah buku;
- total event aktif;
- event lokal;
- event Supabase;
- jumlah training sample;
- jumlah input features;
- final loss;
- final accuracy;
- training log per epoch.

Ini disediakan agar dosen bisa melihat bahwa sistem melakukan proses training, bukan sekadar menampilkan daftar statis.

### 5. Integrasi ke sistem lama

Fitur AI sudah terhubung dengan:

- data buku Supabase;
- perpustakaan aktif;
- stok buku;
- BookCard lama;
- wishlist;
- keranjang;
- halaman detail buku;
- histori klik dan aktivitas user.

Artinya hasil rekomendasi AI bisa langsung dipakai untuk alur peminjaman LiteraGo.

## Cara menjelaskan ke dosen

Kalimat yang aman:

> LiteraGo menambahkan modul AI Buku berupa neural recommendation system. Sistem menerima input kebutuhan user, membentuk vektor fitur dari input dan metadata buku, lalu melatih multilayer perceptron secara lokal. Model menghasilkan skor probabilitas kecocokan setiap buku dan mengurutkannya sebagai rekomendasi. Sistem juga memiliki feedback loop dari event pengguna seperti view, click, wishlist, dan cart sehingga rekomendasi dapat beradaptasi dengan perilaku pengguna.

Hindari klaim yang salah:

- Jangan bilang memakai ChatGPT atau Gemini, karena sistem ini tidak memakai LLM eksternal.
- Jangan bilang dataset cold-start adalah data user real.
- Jangan bilang model sudah production-grade skala besar.

Klaim yang tepat:

- deployable AI prototype;
- neural recommendation system;
- local deep learning model;
- behavior-aware recommendation;
- cold-start dataset plus real interaction logging.
