# ⚡ EV Charging Station Optimizer

> Simulasi Optimasi Lokasi Charging Station Kendaraan Listrik  
> **Backend: Python + Flask | Frontend: Vanilla JS + HTML5 Canvas**

[![Python](https://img.shields.io/badge/Python-3.10+-blue?style=flat-square&logo=python)](https://python.org)
[![Flask](https://img.shields.io/badge/Flask-3.0-lightgrey?style=flat-square&logo=flask)](https://flask.palletsprojects.com)

---

## 📋 Deskripsi

Proyek ini mengimplementasikan tiga algoritma optimasi untuk menempatkan charging station EV secara optimal dalam kota virtual. Seluruh komputasi algoritma dijalankan di **backend Python (Flask)**, hasilnya dikirim ke frontend via REST API, lalu divisualisasikan dengan **HTML5 Canvas**.

---

## 🗂️ Struktur Proyek

```
ev-optimizer/
├── app.py                        ← Flask app & REST API endpoints
├── requirements.txt
├── Procfile                      ← Deploy Railway/Render
├── algorithms/
│   ├── __init__.py
│   ├── city.py                   ← Generator kota virtual
│   ├── fitness.py                ← Fungsi evaluasi fitness
│   ├── hill_climbing.py          ← HC (Simple/Steepest/Stochastic + restart)
│   ├── simulated_annealing.py    ← SA + Boltzmann + cooling schedule
│   └── genetic.py                ← GA (tournament, crossover, mutasi, elitisme)
├── templates/
│   └── index.html                ← Jinja2 template (UI lengkap)
└── static/
    ├── css/style.css             ← Stylesheet (dark mode support)
    ├── js/
    │   ├── renderer.js           ← Canvas rendering (peta, grafik)
    │   └── app.js                ← Frontend controller + API calls
    └── img/favicon.svg
```

---

## 🚀 Cara Menjalankan Lokal

```bash
# 1. Clone
git clone https://github.com/reynaen/ev-optimizer.git
cd ev-optimizer

# 2. Virtual environment
python -m venv venv
venv\Scripts\activate          

# 3. Install dependencies
pip install -r requirements.txt

# 4. Jalankan Flask
python app.py

# Akses: http://localhost:5000
```

---

## 🌐 API Endpoints

| Method | Endpoint | Deskripsi |
|--------|----------|-----------|
| `GET`  | `/` | Halaman utama |
| `POST` | `/api/city` | Generate kota baru |
| `POST` | `/api/run/hc` | Hill Climbing |
| `POST` | `/api/run/sa` | Simulated Annealing |
| `POST` | `/api/run/ga` | Genetic Algorithm |
| `POST` | `/api/run/all` | Bandingkan semua |

### Contoh Request `/api/run/hc`
```json
{
  "numStations": 5,
  "maxIter": 300,
  "restarts": 3,
  "variant": "steepest"
}
```

### Contoh Response
```json
{
  "ok": true,
  "result": {
    "algorithm": "Hill Climbing",
    "fitness_best": 68.42,
    "coverage": 74,
    "iterations": 900,
    "history": [...],
    "stations_best": [{"x": 0.23, "y": 0.45}, ...]
  }
}
```

---

## 🚀 Deploy ke Railway

```bash
# 1. Push ke GitHub
git init && git add . && git commit -m "init"
git remote add origin https://github.com/reynaen/ev-optimizer.git
git push -u origin main

# 2. Buka railway.app → New Project → Deploy from GitHub
# 3. Pilih repo ini → Railway otomatis detect Procfile
# 4. Tambahkan custom domain: namaproject.my.id
```

---

## 🧠 Algoritma

### ⛰️ Hill Climbing
- **Simple**: gerak ke tetangga pertama yang lebih baik  
- **Steepest Ascent**: pilih tetangga terbaik dari semua kandidat  
- **Stochastic**: pilih acak dari tetangga yang lebih baik  
- **Random Restart**: ulang dari posisi acak untuk lolos local optima

### 🌡️ Simulated Annealing
```
P(accept) = exp(ΔE / T)   ← probabilitas Boltzmann
T(t+1)    = T(t) × α      ← geometric cooling
```

### 🧬 Genetic Algorithm
| Komponen | Implementasi |
|----------|-------------|
| Kromosom | Array koordinat `{x, y}` tiap stasiun |
| Seleksi  | Tournament Selection (k=3) |
| Crossover | Single-point |
| Mutasi   | Gaussian perturbation |
| Elitisme | Top-2 dipertahankan |

---

## 🛠️ Teknologi

- **Backend**: Python 3.10+, Flask 3.0, Gunicorn
- **Frontend**: Vanilla JavaScript ES6+, HTML5 Canvas API, CSS3
- **Deploy**: Railway / Render
- **Domain**: `.my.id` custom domain

---

## 👤 Author

**[Reyna Noernaila]** — NIM: [301240033] 
Mata Kuliah Kecerdasan Buatan
