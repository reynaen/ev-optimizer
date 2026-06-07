"""
algorithms/fitness.py
Fungsi evaluasi (fitness / objective function) untuk penempatan charging station.

Fitness = coverage berbobot − penalti overlap
"""

import math, random

COVERAGE_RADIUS    = 0.12   # radius coverage dalam koordinat relatif 0–1
OVERLAP_THRESHOLD  = 0.09   # jarak minimum antar stasiun sebelum kena penalti
OVERLAP_PENALTY    = 6.0    # besar penalti per unit overlap


def evaluate(stations: list, demands: list) -> float:
    """
    Hitung nilai fitness dari konfigurasi stasiun terhadap titik permintaan.

    Parameters
    ----------
    stations : list[dict]  — daftar {"x": float, "y": float}
    demands  : list[dict]  — daftar {"x", "y", "weight", "type"}

    Returns
    -------
    float — nilai fitness (≥ 0, semakin tinggi semakin baik)
    """
    if not stations or not demands:
        return 0.0

    score = 0.0

    # 1. Coverage berbobot
    for d in demands:
        min_dist = min(
            math.sqrt((d["x"] - s["x"]) ** 2 + (d["y"] - s["y"]) ** 2)
            for s in stations
        )
        ratio     = min_dist / COVERAGE_RADIUS
        coverage  = max(0.0, 1.0 - ratio)
        score    += coverage * d.get("weight", 1.0)

    # 2. Penalti overlap antar stasiun
    n = len(stations)
    for i in range(n):
        for j in range(i + 1, n):
            dx   = stations[i]["x"] - stations[j]["x"]
            dy   = stations[i]["y"] - stations[j]["y"]
            dist = math.sqrt(dx * dx + dy * dy)
            if dist < OVERLAP_THRESHOLD:
                score -= (OVERLAP_THRESHOLD - dist) * OVERLAP_PENALTY

    return max(0.0, score)


def coverage_percent(stations: list, demands: list) -> int:
    """Persentase titik permintaan dalam radius hard coverage."""
    if not stations or not demands:
        return 0
    covered = sum(
        1 for d in demands
        if any(
            math.sqrt((d["x"] - s["x"]) ** 2 + (d["y"] - s["y"]) ** 2) <= COVERAGE_RADIUS
            for s in stations
        )
    )
    return round(covered / len(demands) * 100)


def random_neighbor(stations: list, idx: int, step_size: float) -> list:
    """Geser satu stasiun ke arah acak, kembalikan daftar stasiun baru."""
    angle = random.random() * 2 * math.pi
    step  = (0.3 + random.random() * 0.7) * step_size
    result = [s.copy() for s in stations]
    result[idx] = {
        "x": max(0.01, min(0.99, stations[idx]["x"] + math.cos(angle) * step)),
        "y": max(0.01, min(0.99, stations[idx]["y"] + math.sin(angle) * step)),
    }
    return result


def all_neighbors(stations: list, n: int, step_size: float, samples: int = 5) -> list:
    """Hasilkan semua tetangga: samples × n tetangga total."""
    neighbors = []
    for i in range(n):
        for _ in range(samples):
            neighbors.append(random_neighbor(stations, i, step_size))
    return neighbors
