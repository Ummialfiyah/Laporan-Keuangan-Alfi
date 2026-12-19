# Keuangan Alfi

Aplikasi pencatatan **Laporan Keuangan Pribadi** milik Alfi: mencatat alur dana masuk, pengeluaran harian, rencana pembelian, wishlist, dana tabungan, hingga menyusun rekap laporan siap cetak.

Dibangun dengan **Next.js 16 (App Router)**, **React 19**, **TypeScript**, dan **Tailwind CSS 4**. Tidak memerlukan database maupun backend — seluruh data disimpan di `localStorage` perangkat sehingga semua fitur dapat dicoba langsung.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

Buka [http://localhost:3000](http://localhost:3000) di browser.

> Gunakan `localhost` (bukan `127.0.0.1`) saat pengembangan agar seluruh interaksi client-side berjalan normal.

### Akses lewat jaringan (LAN / perangkat lain)

Server pengembangan sudah mendengarkan di semua antarmuka (`0.0.0.0:3000`), jadi perangkat lain di jaringan yang sama bisa membuka:

```
http://<IP-komputer-ini>:3000
```

IP yang diizinkan sebagai origin pengembangan diatur di `allowedDevOrigins` pada `next.config.ts` (saat ini `192.168.1.98`, `192.168.1.*`, `169.254.83.107`, `localhost`, `127.0.0.1`). Jika IP komputermu berubah, tambahkan IP baru ke daftar tersebut lalu mulai ulang `npm run dev`. Pada Windows, pastikan juga firewall mengizinkan Node.js/port 3000 untuk jaringan privat.

Perintah lain:

```bash
npm run build   # build static export ke folder out/
npm run lint    # cek aturan ESLint
npx serve out   # pratinjau hasil build statis di lokal (opsional)
```

## Deploy ke GitHub Pages

Proyek ini sudah disiapkan untuk **GitHub Pages** (static export + GitHub Actions):

1. Push kode ke repo GitHub dengan branch `main`.
2. Buka **Settings → Pages** di repo, lalu pilih **Source: GitHub Actions**.
3. Workflow `.github/workflows/deploy-pages.yml` otomatis menjalankan `npm ci` dan `npm run build`, lalu mempublikasikan folder `out/` setiap kali ada push ke `main` (bisa juga dipicu manual lewat tab **Actions**).
4. Situs tersedia di `https://<username>.github.io/<nama-repo>/`.

`next.config.ts` memakai `output: "export"` dan `basePath` yang diambil dari output `configure-pages` (`PAGES_BASE_PATH`), sehingga aset dan tautan otomatis menyesuaikan nama repo. Repo harus **publik** agar GitHub Pages gratis; seluruh data aplikasi tetap berjalan di `localStorage` perangkat pengunjung tanpa backend.

## Halaman & fitur

| Rute | Halaman | Fitur utama |
| --- | --- | --- |
| `/` | Beranda | Enam kartu menu interaktif (efek hover mengikuti kursor) menuju tiap fitur |
| `/input-koin` | Input Alur Dana | Form dana masuk (keterangan, kategori, tanggal, nominal dengan format rupiah otomatis dan pilihan cepat, metode penerimaan, catatan), validasi, ringkasan hari ini & target pemasukan bulanan, riwayat dana masuk dengan hapus + konfirmasi |
| `/mobil-amanat` | Input Penggunaan Dana | Form pengeluaran harian (kategori berikon, tanggal, nominal, metode pembayaran, catatan), ringkasan pengeluaran hari ini, progres anggaran bulanan, riwayat pengeluaran dengan hapus + konfirmasi |
| `/perolehan-koin` | Rencana Pembelian | Kartu rencana dengan progres dana terkumpul, tambah rencana, tambah dana/setoran, ubah status (Direncanakan/Dicicil/Terealisasi/Ditunda), filter status & kategori, pencarian, hapus |
| `/naja-media` | Wishlist-ku | Katalog barang impian dengan sampul kategori, status (Diinginkan/Dipesan/Sudah Dibeli), prioritas, estimasi harga, filter status/kategori, pencarian, pengurutan, muat lebih banyak, tambah & hapus item |
| `/rekap-penggunaan-mobil` | Dana Tabungan | Kartu tujuan tabungan dengan progres saldo, tambah tujuan, setor dana, filter progres & kategori, hapus |
| `/laporan-perolehan-koin` | Rekap Laporan | Filter periode, jenis transaksi, dan kategori; opsi rincian transaksi; pratinjau dokumen laporan siap cetak (ringkasan, kategori pengeluaran/pemasukan, rincian transaksi, posisi dana tabungan, tanda tangan); cetak (`window.print()`) dan unduh CSV |
| `/admin` | Panel Admin | Login demo, dasbor ringkasan (pemasukan & pengeluaran bulan ini, arus kas bersih, total tabungan), aksi cepat ke semua modul, transaksi & rencana terbaru, reset data demo, keluar |

Modul **Alur Dana** (`Input Alur Dana` ↔ `Input Penggunaan Dana`), **Rencana** (`Rencana Pembelian` ↔ `Wishlist-ku`), dan **Tabungan** (`Dana Tabungan` ↔ `Rekap Laporan`) dihubungkan oleh tab modul di bagian atas halaman. Semua data yang ditambahkan di satu halaman langsung tercermin di halaman lain, termasuk di Rekap Laporan dan Panel Admin.

## Akun admin demo

- **Username:** `Alfiyah`
- **Password:** `alfi08`

Pada halaman login tersedia tombol **Isi kredensial demo** untuk mengisi otomatis. Sesi admin juga disimpan di perangkat.

## Penyimpanan data (tanpa database)

- Data transaksi (`flows`), rencana pembelian (`plans`), wishlist (`wishlists`), dan dana tabungan (`savings`) disimpan di `localStorage` dengan kunci `keuangan-alfi-data-v1` dan diinisialisasi dengan data contoh.
- Status login admin disimpan di `keuangan-alfi-admin-v1`.
- Gunakan tombol **Reset Data Demo** di Panel Admin untuk mengembalikan data ke contoh awal.

## Struktur proyek

```
src/
  app/                       # Rute App Router (/, input-koin, mobil-amanat, perolehan-koin,
                             # naja-media, rekap-penggunaan-mobil, laporan-perolehan-koin, admin)
    globals.css              # Design system, animasi, dan gaya cetak laporan
  components/
    home/                    # Tampilan beranda
    input-koin/              # Input Alur Dana (dana masuk)
    mobil-amanat/            # Input Penggunaan Dana (pengeluaran)
    perolehan-koin/          # Rencana Pembelian
    naja-media/              # Wishlist-ku
    rekap-mobil/             # Dana Tabungan
    laporan-koin/            # Rekap Laporan siap cetak
    admin/                   # Login & dasbor admin
    ui/                      # Komponen bersama (header, footer, modal, tombol, dsb.)
  lib/
    store.tsx                # Context data, toast, dan autentikasi (localStorage)
    data.ts                  # Data contoh & konstanta kategori
    types.ts                 # Tipe data
    format.ts                # Utilitas format tanggal, rupiah, dan nomor
    cn.ts                    # Penggabung kelas Tailwind
public/images/               # Ikon aplikasi
```
