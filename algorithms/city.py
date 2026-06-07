"""
algorithms/city.py
Generator kota virtual untuk simulasi penempatan charging station EV.
Menghasilkan 100 titik permintaan dalam klaster realistis.
"""

import random, math

DEMAND_TYPES = {
    "residential": {"label": "Permukiman",    "weight": 1.0, "count": 60, "color": "#3B8BD4"},
    "office":      {"label": "Perkantoran",   "weight": 1.5, "count": 25, "color": "#EF9F27"},
    "mall":        {"label": "Mall/Komersil", "weight": 2.0, "count": 15, "color": "#D4537E"},
}

CLUSTER_CENTERS = [
    {"x": 0.12, "y": 0.18}, {"x": 0.45, "y": 0.12}, {"x": 0.80, "y": 0.20},
    {"x": 0.18, "y": 0.55}, {"x": 0.50, "y": 0.48}, {"x": 0.78, "y": 0.58},
    {"x": 0.30, "y": 0.82}, {"x": 0.62, "y": 0.78}, {"x": 0.88, "y": 0.85},
    {"x": 0.05, "y": 0.90},
]


def generate(seed: int = None) -> list:
    """
    Buat daftar titik permintaan kota.

    Parameters
    ----------
    seed : int, optional — seed acak untuk reproduksi

    Returns
    -------
    list[dict] — daftar {"id", "x", "y", "type", "weight", "color"}
    """
    if seed is not None:
        random.seed(seed)

    demands = []

    for dtype, cfg in DEMAND_TYPES.items():
        spread = 0.14 if dtype == "residential" else 0.10 if dtype == "office" else 0.07

        for _ in range(cfg["count"]):
            # Mall cenderung di klaster tengah (indeks 3–6)
            if dtype == "mall":
                cluster = CLUSTER_CENTERS[3 + random.randrange(4)]
            else:
                cluster = random.choice(CLUSTER_CENTERS)

            angle = random.random() * 2 * math.pi
            r     = math.sqrt(random.random()) * spread   # distribusi lebih padat di tengah

            demands.append({
                "id"    : len(demands),
                "x"     : max(0.02, min(0.98, cluster["x"] + math.cos(angle) * r)),
                "y"     : max(0.02, min(0.98, cluster["y"] + math.sin(angle) * r)),
                "type"  : dtype,
                "weight": cfg["weight"],
                "color" : cfg["color"],
            })

    random.shuffle(demands)
    return demands
