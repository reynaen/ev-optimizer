"""
algorithms/hill_climbing.py
Implementasi Hill Climbing dengan tiga varian:
  1. Simple HC       — bergerak ke tetangga pertama yang lebih baik
  2. Steepest Ascent — memilih tetangga terbaik dari semua kandidat
  3. Stochastic HC   — memilih acak dari tetangga yang lebih baik
Dilengkapi Random Restart untuk lolos dari local optima.
"""

import math, random
from .fitness import evaluate, coverage_percent, random_neighbor, all_neighbors


def run(params: dict, demands: list) -> dict:
    """
    Jalankan Hill Climbing dan kembalikan riwayat lengkap untuk visualisasi.

    Parameters
    ----------
    params  : dict  — parameter algoritma dari request
    demands : list  — daftar titik permintaan kota

    Returns
    -------
    dict  — stations_best, fitness_best, coverage, iterations, history,
            snapshots (list posisi stasiun per snapshot), log
    """
    n_stations  = int(params.get("numStations", 5))
    max_iter    = int(params.get("maxIter", 300))
    restarts    = int(params.get("restarts", 3))
    variant     = params.get("variant", "simple")        # simple / steepest / stochastic
    step_size   = float(params.get("stepSize", 0.055))
    snap_every  = int(params.get("snapEvery", 10))       # rekam snapshot setiap N iter

    history       = []   # fitness terbaik per iterasi (semua restart)
    snapshots     = []   # posisi stasiun pada setiap snapshot
    log           = []

    global_best      = None
    global_best_fit  = -math.inf
    total_iter       = 0

    for r in range(restarts):
        curr     = _random_stations(n_stations)
        curr_fit = evaluate(curr, demands)
        local_best     = [s.copy() for s in curr]
        local_best_fit = curr_fit

        log.append(f"Restart {r+1}/{restarts} — fitness awal: {curr_fit:.4f}")

        for i in range(max_iter):
            neighbors = all_neighbors(curr, n_stations, step_size, samples=5)
            evaluated = [(ns, evaluate(ns, demands)) for ns in neighbors]

            chosen = None
            if variant == "simple":
                for ns, nf in evaluated:
                    if nf > curr_fit:
                        chosen = (ns, nf); break
            elif variant == "steepest":
                best_nb = max(evaluated, key=lambda x: x[1])
                if best_nb[1] > curr_fit:
                    chosen = best_nb
            elif variant == "stochastic":
                better = [(ns, nf) for ns, nf in evaluated if nf > curr_fit]
                if better:
                    chosen = random.choice(better)

            if chosen:
                curr, curr_fit = chosen
                if curr_fit > local_best_fit:
                    local_best     = [s.copy() for s in curr]
                    local_best_fit = curr_fit

            history.append(local_best_fit)
            total_iter += 1

            if total_iter % snap_every == 0:
                snapshots.append([s.copy() for s in curr])

        if local_best_fit > global_best_fit:
            global_best     = [s.copy() for s in local_best]
            global_best_fit = local_best_fit
            log.append(f"  ✓ Restart {r+1} best: {global_best_fit:.4f}")

    # Simpan snapshot akhir (posisi terbaik)
    snapshots.append([s.copy() for s in global_best])
    log.append(f"Selesai — best fitness: {global_best_fit:.4f} | iterations: {total_iter}")

    return {
        "algorithm"     : "Hill Climbing",
        "variant"       : variant,
        "stations_best" : global_best,
        "fitness_best"  : round(global_best_fit, 4),
        "coverage"      : coverage_percent(global_best, demands),
        "iterations"    : total_iter,
        "history"       : history,
        "snapshots"     : snapshots,
        "log"           : log,
    }


# ── Helpers ──────────────────────────────────────────────────────────────────

def _random_stations(n):
    return [{"x": 0.05 + random.random() * 0.90,
             "y": 0.05 + random.random() * 0.90} for _ in range(n)]
