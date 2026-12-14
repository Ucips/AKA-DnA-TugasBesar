# Merge Sort Sekuens DNA & Protein (Top-Down vs Bottom-Up)

Aplikasi web lokal untuk mengimplementasikan dan membandingkan **Merge Sort Rekursif (Top-Down)** dan **Merge Sort Iteratif (Bottom-Up)** dalam mengurutkan data sekuens DNA/protein berdasarkan panjang sekuens.

## Menjalankan Aplikasi Web Lokal

Pastikan Python 3 tersedia, lalu jalankan perintah berikut dari direktori proyek:

```powershell
python server.py
```

Setelah server berjalan, buka browser ke:

`http://127.0.0.1:8000`

## Fitur Utama

- **Dataset Lokal Otomatis**: Memuat `data/chimpanzee.txt` (1.682 sekuens DNA dengan label kelas `0–6`) secara langsung melalui API lokal `/api/dataset`.
- **Mendukung DNA, RNA, dan Protein**: Mendukung unggah berkas `.txt`, `.tsv`, `.csv`, `.fasta`/`.fa`, serta input sekuens manual dengan deteksi otomatis tipe sekuens (`DNA`, `RNA`, atau `Protein`).
- **Perbandingan Top-Down vs Bottom-Up**:
  - Mengukur waktu eksekusi (`ms`), jumlah perbandingan panjang, jumlah penulisan array, jumlah operasi *merge*, kedalaman *call stack* rekursif, dan jumlah *pass* iteratif.
  - Memverifikasi kestabilan (*stability*) dan kesamaan hasil kedua algoritma.
- **Benchmark Skalabilitas ($N$)**: Grafik interaktif $T(n)$ dan $C(n)$ terhadap referensi $n \log_2 n$.
- **Visualisasi Langkah demi Langkah**: Simulasi visual proses pemecahan (*split*) dan penggabungan (*merge*) kedua varian Merge Sort.
- **Inspektor & Ekspor**: Pencarian motif, pratinjau komposisi basa/residu, dan ekspor hasil terurut ke TSV, CSV, atau JSON.

## Menjalankan Pengujian

```powershell
python -m unittest discover -s tests -v
```
