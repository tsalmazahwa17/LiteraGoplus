# Panduan Deploy LiteraGo AI ke GitHub dan Vercel

## 1. Upload ke GitHub

Jalankan dari folder project:

```bash
git init
git add .
git commit -m "add ai book recommendation system"
git branch -M main
git remote add origin https://github.com/USERNAME/NAMA-REPO.git
git push -u origin main
```

## 2. Buat project Vercel

1. Masuk ke Vercel.
2. Pilih **Add New Project**.
3. Import repository GitHub.
4. Framework akan otomatis terbaca sebagai **Next.js**.
5. Build command biarkan default:

```bash
npm run build
```

6. Output directory biarkan default.

## 3. Environment Variables

Tambahkan environment variables berikut di Vercel:

```env
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your-publishable-key
```

## 4. Database Supabase

Jalankan SQL berikut melalui Supabase SQL Editor:

```txt
database/literago.sql
```

File ini sudah berisi:

- tabel books;
- tabel libraries;
- tabel library_books;
- tabel profiles;
- tabel wishlist;
- tabel cart_items;
- tabel borrowings;
- tabel notifications;
- tabel checkout_sessions;
- tabel ai_interactions;
- RLS policies;
- seed data koleksi dan perpustakaan.

## 5. Redirect URL Supabase

Tambahkan URL berikut di Supabase Auth Redirect URLs:

```txt
https://domain-vercel-kamu.vercel.app/auth/callback
https://domain-vercel-kamu.vercel.app/reset-password
```

Untuk lokal:

```txt
http://localhost:3000/auth/callback
http://localhost:3000/reset-password
```

## 6. Cek setelah deploy

Buka route berikut:

```txt
/
/home
/ai
/kategori
/cart
```

Di `/ai`, klik **Latih Model & Rekomendasikan**. Jika metrics seperti training sample, final loss, dan accuracy muncul, modul AI sudah berjalan.
