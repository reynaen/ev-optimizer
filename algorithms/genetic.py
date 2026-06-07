"""
algorithms/genetic.py
Implementasi Genetic Algorithm dengan komponen lengkap:
  - Representasi kromosom: array koordinat stasiun
  - Fungsi fitness dari fitness.py
  - Seleksi: Tournament Selection (ukuran 3)
  - Crossover: Single-point crossover
  - Mutasi: Gaussian perturbation
  - Elitisme: top-k individu dipertahankan tiap generasi
"""

import math, random
from .fitness import evaluate, coverage_percent


def run(params: dict, demands: list) -> dict:
    """
    Jalankan Genetic Algorithm.

    Parameters
    ----------
    params  : dict
    demands : list

    Returns
    -------
    dict — hasil lengkap termasuk riwayat generasi
    """
    n_stations      = int(params.get("numStations", 5))
    pop_size        = int(params.get("populationSize", 30))
    max_gen         = int(params.get("maxGenerations", 80))
    crossover_prob  = float(params.get("crossoverProb", 0.80))
    mutation_prob   = float(params.get("mutationProb", 0.10))
    mutation_str    = float(params.get("mutationStrength", 0.06))
    elite_count     = int(params.get("eliteCount", 2))
    tournament_size = int(params.get("tournamentSize", 3))
    snap_every      = int(params.get("snapEvery", 5))

    # Inisialisasi populasi
    population = [_make_individual(n_stations) for _ in range(pop_size)]
    _evaluate_all(population, demands)
    population.sort(key=lambda ind: ind["fitness"], reverse=True)

    best_ind = {
        "genes"  : [g.copy() for g in population[0]["genes"]],
        "fitness": population[0]["fitness"],
    }

    history   = []   # fitness terbaik per generasi
    gen_best  = []
    gen_avg   = []
    snapshots = []
    log       = []

    log.append(f"GA mulai: pop={pop_size}, gen={max_gen}, cx={crossover_prob}, mut={mutation_prob}")

    for gen in range(1, max_gen + 1):
        new_pop = []

        # 1. Elitisme
        elites = [
            {"genes": [g.copy() for g in ind["genes"]], "fitness": ind["fitness"]}
            for ind in population[:elite_count]
        ]
        new_pop.extend(elites)

        # 2. Seleksi → Crossover → Mutasi
        while len(new_pop) < pop_size:
            p1 = _tournament_select(population, tournament_size)
            p2 = _tournament_select(population, tournament_size)
            child = _crossover(p1, p2, crossover_prob, n_stations)
            _mutate(child, mutation_prob, mutation_str)
            new_pop.append(child)

        # 3. Evaluasi & urutkan
        _evaluate_all(new_pop, demands)
        new_pop.sort(key=lambda ind: ind["fitness"], reverse=True)
        population = new_pop

        if population[0]["fitness"] > best_ind["fitness"]:
            best_ind = {
                "genes"  : [g.copy() for g in population[0]["genes"]],
                "fitness": population[0]["fitness"],
            }
            log.append(f"  Gen {gen}: new best = {best_ind['fitness']:.4f}")

        avg_fit = sum(ind["fitness"] for ind in population) / pop_size
        history.append(round(best_ind["fitness"], 4))
        gen_best.append(round(best_ind["fitness"], 4))
        gen_avg.append(round(avg_fit, 4))

        if gen % snap_every == 0:
            snapshots.append([g.copy() for g in population[0]["genes"]])

    snapshots.append([g.copy() for g in best_ind["genes"]])
    log.append(f"Selesai — best fitness: {best_ind['fitness']:.4f} | Coverage: {coverage_percent(best_ind['genes'], demands)}%")

    return {
        "algorithm"     : "Genetic Algorithm",
        "stations_best" : best_ind["genes"],
        "fitness_best"  : round(best_ind["fitness"], 4),
        "coverage"      : coverage_percent(best_ind["genes"], demands),
        "iterations"    : max_gen,
        "history"       : history,
        "gen_best"      : gen_best,
        "gen_avg"       : gen_avg,
        "snapshots"     : snapshots,
        "log"           : log,
    }


# ── Helpers ──────────────────────────────────────────────────────────────────

def _make_individual(n):
    genes = [{"x": 0.05 + random.random() * 0.90,
              "y": 0.05 + random.random() * 0.90} for _ in range(n)]
    return {"genes": genes, "fitness": 0.0}


def _evaluate_all(population, demands):
    for ind in population:
        ind["fitness"] = evaluate(ind["genes"], demands)


def _tournament_select(population, k):
    candidates = random.sample(population, min(k, len(population)))
    return max(candidates, key=lambda ind: ind["fitness"])


def _crossover(p1, p2, prob, n):
    if random.random() > prob:
        return {"genes": [g.copy() for g in p1["genes"]], "fitness": 0.0}
    point = random.randint(1, n - 1)
    genes = [g.copy() for g in p1["genes"][:point]] + \
            [g.copy() for g in p2["genes"][point:]]
    return {"genes": genes, "fitness": 0.0}


def _gaussian(mean, std):
    # Box-Muller transform
    u1, u2 = random.random(), random.random()
    z = math.sqrt(-2 * math.log(max(u1, 1e-10))) * math.cos(2 * math.pi * u2)
    return mean + z * std


def _mutate(individual, prob, strength):
    individual["genes"] = [
        {
            "x": max(0.01, min(0.99, _gaussian(g["x"], strength))),
            "y": max(0.01, min(0.99, _gaussian(g["y"], strength))),
        }
        if random.random() < prob else g.copy()
        for g in individual["genes"]
    ]
    individual["fitness"] = 0.0
