"""
algorithms/simulated_annealing.py
Implementasi Simulated Annealing lengkap dengan:
  - Suhu awal (T0), laju pendinginan (cooling rate α), suhu minimum
  - Probabilitas penerimaan Boltzmann: P = exp(ΔE / T)
  - Geometric cooling schedule: T(t+1) = T(t) × α
"""

import math, random
from .fitness import evaluate, coverage_percent, random_neighbor


def run(params: dict, demands: list) -> dict:
    """
    Jalankan Simulated Annealing.

    Parameters
    ----------
    params  : dict
    demands : list

    Returns
    -------
    dict — hasil lengkap termasuk riwayat suhu dan fitness
    """
    n_stations   = int(params.get("numStations", 5))
    T0           = float(params.get("T0", 1000.0))
    cooling_rate = float(params.get("coolingRate", 0.95))
    T_min        = float(params.get("Tmin", 5.0))
    step_size    = float(params.get("stepSize", 0.065))
    snap_every   = int(params.get("snapEvery", 20))

    # Inisialisasi solusi awal
    curr     = _random_stations(n_stations)
    curr_fit = evaluate(curr, demands)
    best     = [s.copy() for s in curr]
    best_fit = curr_fit

    T             = T0
    iteration     = 0
    history       = []        # fitness terbaik per iterasi
    temp_history  = []        # suhu per iterasi
    snapshots     = []
    log           = []
    accepted_worse = 0
    total_worse    = 0

    steps_per_temp = max(10, n_stations * 4)

    log.append(f"SA mulai: T0={T0}, α={cooling_rate}, Tmin={T_min}")

    while T > T_min:
        for _ in range(steps_per_temp):
            idx   = random.randrange(n_stations)
            ns    = random_neighbor(curr, idx, step_size)
            ns_fit = evaluate(ns, demands)
            delta  = ns_fit - curr_fit

            if delta > 0:
                curr, curr_fit = ns, ns_fit
            else:
                total_worse += 1
                prob = math.exp(delta / T)
                if random.random() < prob:
                    accepted_worse += 1
                    curr, curr_fit = ns, ns_fit

            if curr_fit > best_fit:
                best     = [s.copy() for s in curr]
                best_fit = curr_fit

            history.append(round(best_fit, 4))
            temp_history.append(round(T, 4))
            iteration += 1

            if iteration % snap_every == 0:
                snapshots.append([s.copy() for s in curr])

        T *= cooling_rate

    # Snapshot akhir = posisi terbaik
    snapshots.append([s.copy() for s in best])

    accept_rate = round(accepted_worse / total_worse * 100, 1) if total_worse else 0
    log.append(f"Suhu akhir: {T:.4f}")
    log.append(f"Accepted worse: {accepted_worse}/{total_worse} ({accept_rate}%)")
    log.append(f"Best fitness: {best_fit:.4f} | Coverage: {coverage_percent(best, demands)}%")

    return {
        "algorithm"     : "Simulated Annealing",
        "stations_best" : best,
        "fitness_best"  : round(best_fit, 4),
        "coverage"      : coverage_percent(best, demands),
        "iterations"    : iteration,
        "history"       : history,
        "temp_history"  : temp_history,
        "snapshots"     : snapshots,
        "final_temp"    : round(T, 4),
        "accepted_worse": accepted_worse,
        "accept_rate"   : accept_rate,
        "log"           : log,
    }


def _random_stations(n):
    return [{"x": 0.05 + random.random() * 0.90,
             "y": 0.05 + random.random() * 0.90} for _ in range(n)]
