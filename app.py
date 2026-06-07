"""
app.py — Flask Backend
EV Charging Station Optimizer

Endpoint API:
  GET  /                       → Render halaman utama
  POST /api/city               → Generate kota baru
  POST /api/run/hc             → Jalankan Hill Climbing
  POST /api/run/sa             → Jalankan Simulated Annealing
  POST /api/run/ga             → Jalankan Genetic Algorithm
  POST /api/run/all            → Jalankan ketiga algoritma & bandingkan
"""

from flask import Flask, render_template, request, jsonify
import traceback

from algorithms import generate, run_hc, run_sa, run_ga

app = Flask(__name__)

# ── State kota (in-memory, per proses) ─────────────────────────────────────
# Untuk production multi-worker, gunakan Redis / database.
_city_demands: list = []


@app.route("/")
def index():
    return render_template("index.html")


# ── API: Generate kota ──────────────────────────────────────────────────────
@app.route("/api/city", methods=["POST"])
def api_city():
    global _city_demands
    data  = request.get_json(silent=True) or {}
    seed  = data.get("seed")          # None → benar-benar acak
    _city_demands = generate(seed=seed)
    return jsonify({
        "ok"     : True,
        "demands": _city_demands,
        "count"  : len(_city_demands),
    })


# ── API: Jalankan algoritma ─────────────────────────────────────────────────
@app.route("/api/run/<algo>", methods=["POST"])
def api_run(algo):
    global _city_demands

    # Buat kota jika belum ada
    if not _city_demands:
        _city_demands = generate()

    params = request.get_json(silent=True) or {}

    try:
        if algo == "hc":
            result = run_hc(params, _city_demands)
        elif algo == "sa":
            result = run_sa(params, _city_demands)
        elif algo == "ga":
            result = run_ga(params, _city_demands)
        elif algo == "all":
            # Jalankan semua algoritma berurutan
            result = {
                "hc": run_hc(params.get("hc", {}), _city_demands),
                "sa": run_sa(params.get("sa", {}), _city_demands),
                "ga": run_ga(params.get("ga", {}), _city_demands),
            }
        else:
            return jsonify({"ok": False, "error": f"Unknown algorithm: {algo}"}), 400

        return jsonify({"ok": True, "result": result, "demands": _city_demands})

    except Exception as e:
        traceback.print_exc()
        return jsonify({"ok": False, "error": str(e)}), 500


# ── Health check ────────────────────────────────────────────────────────────
@app.route("/api/health")
def health():
    return jsonify({"status": "ok", "city_loaded": len(_city_demands) > 0})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
