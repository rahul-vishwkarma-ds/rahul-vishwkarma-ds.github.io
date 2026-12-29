"""Turn the sun sail project's simulations and models into the data for its page.

    PROJECT_DIR/.venv/bin/python scripts/sunsail/export.py PROJECT_DIR

PROJECT_DIR is the Surrogate-Modeling folder; it is only read. Its environment has the package
sunsail_uq and Kratos. Writes assets/data/sun-sail-surrogate/{design,demo,models}.json and the static
figure shown to visitors without JavaScript, and prints the numbers used in the page. Takes about 40 s.

Only the budget of the case study is used: 200 simulated points, 160 for training and 40 for testing.
The symbols and units are those of the report and the lecture notes.
"""
import argparse
import json
import os
import sys
from pathlib import Path

import numpy as np

EXPERIMENT = "experiments/01_surrogate_comparison"
MODELS = {"gpr": "r05_gpr_ard", "polynomial": "r02_polynomial", "svr": "r04_svr_standardized"}
# name in the data and symbol, shown name, unit, factor from the project's units (kPa), digits
INPUTS = [
    ("f_mem", "Snow load", "kPa", 1, 2),
    ("sigma_mem", "Membrane pre-stress", "MPa", 1e-3, 2),
    ("E_mem", "Young's modulus", "GPa", 1e-6, 2),
    ("nu_mem", "Poisson's ratio", "", 1, 3),
    ("sigma_edg", "Edge cable pre-stress", "MPa", 1e-3, 0),
    ("sigma_sup", "Support cable pre-stress", "MPa", 1e-3, 0),
]
SHOWN = ["f_mem", "sigma_mem", "sigma_edg"]  # the three axes of the cube: the inputs that matter most
SIZES = [10, 20, 50, 100, 200]  # designs to show; the project has 200 points, the budget
FRAMES = 18
NEIGHBOUR_EDGES = np.round(np.arange(0.05, 1.2001, 0.025), 3)


def rounded(values, places):
    return np.round(np.asarray(values, dtype=float), places).tolist()


def symbol(name):
    return name.replace("sigma", "σ").replace("nu", "ν")


def thousandths(values):
    """Coordinates in the unit cube as whole thousandths, cut off: rounding could move a point into the next interval."""
    return np.floor(np.asarray(values) * 1000 + 1e-6).astype(int).tolist()


def upright(nodes):
    """Mesh nodes (z pointing down) in m with z pointing up, around the middle of the structure."""
    points = np.asarray(nodes) * [1, 1, -1]
    return rounded(points - (points.min(axis=0) + points.max(axis=0)) / 2, 3)


def neighbour_distances(points):
    """Distance from every point to its nearest neighbour, in all dimensions."""
    distances = np.linalg.norm(points[:, None] - points[None], axis=2)
    np.fill_diagonal(distances, np.inf)
    return distances.min(axis=1)


def close_limit(points):
    """The largest edge of a bar that is below every distance to the nearest neighbour in this design."""
    return float(NEIGHBOUR_EDGES[NEIGHBOUR_EDGES <= neighbour_distances(points).min()].max())


def neighbours(points, close):
    """The points with a neighbour nearer than `close` are marked."""
    distances = neighbour_distances(points)
    counts, _ = np.histogram(distances, bins=NEIGHBOUR_EDGES)
    if counts.sum() != len(points):
        raise ValueError("distances outside the axis")
    return {"counts": counts.tolist(), "median": round(float(np.median(distances)), 3),
            "close": "".join(str(int(d < close)) for d in distances)}


def frame_generations(force, count):
    """Generations to show, from the first to the last, with about the same gain between two of them."""
    force = np.asarray(force, dtype=float)
    levels = np.linspace(force[0], force[-1], count)
    return sorted({0, len(force) - 1, *(int(np.argmax(force <= level)) for level in levels[1:-1])})


def matched(before, after):
    """Order of the points `after` in which each one continues the nearest point `before`. The points of a
    design have no names, so any order shows the same design; this one gives the shortest ways."""
    from scipy.optimize import linear_sum_assignment

    distances = ((before[:, None] - after[None]) ** 2).sum(axis=2)
    return linear_sum_assignment(distances)[1]


def optimize(design, points, inputs, seed):
    """The project's optimized_lhs again, but with the best design of every generation."""
    from scipy.stats import qmc

    cfg, rng = design.DesignConfig.from_yaml(), np.random.default_rng(seed)
    sampler = qmc.LatinHypercube(inputs, rng=rng)
    population = design._sorted([sampler.random(points) for _ in range(cfg.population)])
    best = [population[0]]
    force = [design.force_criterion(best[0])]
    while len(force) <= cfg.max_generations and not design._has_converged(force, len(force), cfg):
        population = design._sorted(design._next_generation(population, rng, cfg))
        best.append(population[0].copy())
        force.append(design.force_criterion(best[-1]))
    return best, force


def thin(history, every):
    """(generations, values): every n-th generation and the last one."""
    steps = sorted({*range(0, len(history), every), len(history) - 1})
    return steps, [history[i] for i in steps]


def density(values, edges):
    counts, _ = np.histogram(values, bins=edges)
    if counts.sum() != len(values):
        raise ValueError("values outside the axis")
    return rounded(counts / len(values) / np.diff(edges), 9)


def design_data(random, best, force, force_criterion):
    """One size. random: points (n, 6); best, force: the best Latin hypercube of every generation and its force."""
    axes = [[i[0] for i in INPUTS].index(name) for name in SHOWN]
    close = close_limit(best[-1])

    def shown(points, value):
        return {"force": round(value, 1), "u": [thousandths(points[:, j]) for j in axes], **neighbours(points, close)}

    frames, before = [], None
    for generation in frame_generations(force, FRAMES):
        points = best[generation]
        if before is not None:
            points = points[matched(before[:, axes], points[:, axes])]
        frames.append({"generation": generation, **shown(points, force[generation])})
        before = points
    steps, values = thin(force, every=max(1, len(force) // 125))
    return {"points": len(random), "close": close, "random": shown(random, force_criterion(random)), "frames": frames,
            "history": {"generation": steps, "force": [round(v, 1) for v in values]}}


def input_data(project_inputs):
    """Every input with its density on a grid from the 0.05% to the 99.95% quantile."""
    result = []
    for name, label, unit, factor, digits in INPUTS:
        variable = project_inputs[name]
        low, high = variable.quantile(np.array([0.0005, 0.9995]))
        curve = variable.density(np.linspace(low, high, 80))
        result.append({"name": label, "symbol": symbol(name), "unit": unit, "digits": digits, "distribution": variable.distribution,
                       "min": round(low * factor, 5), "max": round(high * factor, 5), "density": rounded(curve / curve.max(), 3)})
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("project", type=Path)
    folder = parser.parse_args().project.resolve()
    sys.dont_write_bytecode = True  # the project folder is read only
    site = Path(__file__).resolve().parents[2]
    os.chdir(folder)

    from scipy import stats
    from sunsail_uq import design as project_design
    from sunsail_uq.datasets import OUTPUT, load_points, load_simulated, split
    from sunsail_uq.experiments import Run
    from sunsail_uq.inputs import INPUT_NAMES, load_inputs, to_physical
    from sunsail_uq.simulator import SunSailSimulator, load_mesh
    from sunsail_uq.surrogates import predict
    from sunsail_uq.uncertainty import fit_distributions

    inputs, names = load_inputs(), list(INPUT_NAMES)
    assert names == [i[0] for i in INPUTS]

    # design of experiments: the project's design again, from its seed, with its history
    data = load_simulated("data/sim/design_200")
    training, test = split(data, 0.2, 42)
    best, force = optimize(project_design, 200, 6, seed=1)
    assert np.allclose(to_physical(inputs, best[-1])[names], data[names], rtol=1e-9), "not the design of the project"
    sizes = []
    for n in SIZES:
        run = (best, force) if n == 200 else optimize(project_design, n, 6, seed=1)
        sizes.append(design_data(project_design.random_points(n, 6, seed=1), *run, project_design.force_criterion))
    design = {"sizes": sizes, "neighbour_edges": NEIGHBOUR_EDGES.tolist(), "axes": [symbol(name) for name in SHOWN]}

    # residuals of the three models on the training and the test points
    runs = {key: Run(f"{EXPERIMENT}/{run}").load_model() for key, run in MODELS.items()}
    models = {}
    for key, model in runs.items():
        models[key] = {}
        for name, rows in (("training", training), ("test", test)):
            predicted = predict(model, rows)
            models[key][name] = {"predicted": rounded(predicted, 0), "residual": rounded(rows[OUTPUT].to_numpy() - predicted, 1)}

    # the 40 test points
    simulator, mesh = SunSailSimulator(), load_mesh()
    predicted = {key: predict(model, test) for key, model in runs.items()}
    sd = predict(runs["gpr"], test, return_std=True)[1]
    cases = []
    for i in range(len(test)):
        stress, stored = simulator.simulate(test.iloc[i]).principal_stresses[:, 0], test[OUTPUT].iloc[i]
        assert abs(stress.max() - stored) < 0.5, "the simulator does not give the stored stress"
        cases.append({
            "inputs": [round(float(test[name].iloc[i]) * factor, digits + 2) for name, _, _, factor, digits in INPUTS],
            "stress": np.round(stress / 10).astype(int).tolist(),  # in 10 kPa, for the colours
            "largest": int(stress.argmax()), "simulated": round(float(stored), 1),
            "predicted": {key: round(float(p[i]), 1) for key, p in predicted.items()},
            "sd": round(float(sd[i]), 2)})  # the Gaussian process gives a normal distribution

    # Monte Carlo: 10,000 random inputs through the Gaussian process, and the two distributions of the report
    response = predict(runs["gpr"], load_points("data/sim/monte_carlo_10k"))
    edges, grid = np.arange(3400, 8301, 100), np.linspace(3400, 8300, 99)
    fits = fit_distributions(response)
    curves = {name: rounded(family.pdf(grid, *fits.loc[name, "parameters"]), 9)
              for name, family in (("lognormal", stats.lognorm), ("gamma", stats.gamma))}
    demo = {
        "inputs": input_data(inputs), "cases": cases,
        "sail": {"nodes": upright(mesh.nodes), "membrane": mesh.membrane.tolist(), "edge": mesh.edge.tolist(),
                 "support": mesh.support.tolist(), "strut": mesh.strut.tolist()},
        "response": {"edges": edges.tolist(), "density": density(response, edges),
                     "quantiles": rounded(np.quantile(response, [0.025, 0.5, 0.975]), 0),
                     "grid": rounded(grid, 0), "curves": curves}}

    out = site / "assets/data/sun-sail-surrogate"
    out.mkdir(parents=True, exist_ok=True)
    for name, content in (("design", design), ("demo", demo), ("models", models)):
        (out / f"{name}.json").write_text(json.dumps(content, separators=(",", ":"), ensure_ascii=False))
    static_figure(models, site / "images/projects/sun-sail-surrogate/residuals.png")

    for size in design["sizes"]:
        three = (size["random"], size["frames"][0], size["frames"][-1])
        print(f"{size['points']} points, limit {size['close']}: random, first, last: force", [d["force"] for d in three], "median",
              [d["median"] for d in three], "marked", [d["close"].count("1") for d in three], "generations", three[2]["generation"])
    for key, parts in models.items():
        stored = json.loads(Path(f"{EXPERIMENT}/{MODELS[key]}/evaluation/metrics.json").read_text())
        mse = {name: np.mean(np.square(part["residual"])) for name, part in parts.items()}
        print(key, {name: f"MSE {v:.0f}, RMSE {np.sqrt(v):.1f}" for name, v in mse.items()},
              "| project:", {name: round(stored[name]["mse"]) for name in mse if name in stored})
    print("largest error in the cases", max(abs(c["predicted"][k] - c["simulated"]) for c in cases for k in MODELS))
    print("response: mean %.0f, sd %.0f" % (response.mean(), response.std(ddof=1)), "quantiles", demo["response"]["quantiles"])
    print("AIC", fits["aic"].round(1).to_dict())


def static_figure(models, path):
    """Residuals of the three models as a small PNG, for visitors without JavaScript."""
    import matplotlib
    matplotlib.use("Agg")
    from matplotlib import pyplot as plt

    titles = {"gpr": "Gaussian process", "polynomial": "Polynomial", "svr": "Support vector regression"}
    fig, axes = plt.subplots(1, 3, figsize=(8, 2.8), dpi=95, sharey=True)
    for ax, (key, title) in zip(axes, titles.items()):
        for name, color in (("training", "#2a78d6"), ("test", "#d03b3b")):
            ax.scatter(models[key][name]["predicted"], models[key][name]["residual"], s=6, alpha=0.7, color=color, linewidths=0, label=name)
        ax.axhline(0, color="#555", linewidth=0.8)
        ax.set_title(title, fontsize=10)
        ax.set_xlabel(r"$\hat\sigma_{mem,max}$ (kPa)", fontsize=8)
        ax.tick_params(labelsize=7)
    axes[0].set_ylabel("residual (kPa)", fontsize=8)
    axes[0].legend(fontsize=7)
    fig.tight_layout()
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path)
    plt.close(fig)


if __name__ == "__main__":
    main()
