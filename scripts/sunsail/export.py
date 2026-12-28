"""Turn the sun sail project's simulations and models into the data for its page.

    PROJECT_DIR/.venv/bin/python scripts/sunsail/export.py PROJECT_DIR

PROJECT_DIR is the Surrogate-Modeling folder; it is only read. Its environment has the package
sunsail_uq and Kratos. Writes assets/data/sun-sail-surrogate/{design,demo,models}.json and the static
figure shown to visitors without JavaScript, and prints the numbers used in the page. Takes about 40 s.
"""
import argparse
import json
import os
import sys
from pathlib import Path

import numpy as np

EXPERIMENT = "experiments/01_surrogate_comparison"
MODELS = {"gpr": "r03_gpr", "polynomial": "r02_polynomial", "svr": "r01_svr"}
# name in the data, shown name, unit, factor from the project's units (kPa), digits
INPUTS = [
    ("f_mem", "Snow load", "kPa", 1, 2),
    ("sigma_mem", "Membrane pre-stress", "MPa", 1e-3, 2),
    ("E_mem", "Young's modulus", "MPa", 1e-3, 0),
    ("nu_mem", "Poisson's ratio", "", 1, 3),
    ("sigma_edg", "Edge cable pre-stress", "MPa", 1e-3, 0),
    ("sigma_sup", "Support cable pre-stress", "MPa", 1e-3, 0),
]
CASES, CASE_SEED = 30, 7
ELEVATION, AZIMUTH = np.radians(22), np.radians(-60)  # the view of the project's own figure


def rounded(values, places):
    return np.round(np.asarray(values, dtype=float), places).tolist()


def unit(values):
    """Coordinates in the unit cube, cut to 4 decimals: rounding could move a point into the next interval."""
    return rounded(np.floor(np.asarray(values) * 1e4 + 1e-6) / 1e4, 4)


def project(nodes, triangles):
    """Mesh nodes (z pointing down) seen from the front: screen coordinates (n, 2) in m with y pointing
    down, and the order of the triangles from back to front."""
    points = nodes * [1, 1, -1]
    right = np.array([-np.sin(AZIMUTH), np.cos(AZIMUTH), 0])
    towards = np.array([np.cos(ELEVATION) * np.cos(AZIMUTH), np.cos(ELEVATION) * np.sin(AZIMUTH), np.sin(ELEVATION)])
    up = np.cross(towards, right)
    depth = (points @ towards)[triangles].mean(axis=1)
    return np.column_stack([points @ right, -(points @ up)]), np.argsort(depth, kind="stable")


def thin(history, every):
    """(generations, values): every n-th generation and the last one."""
    steps = sorted({*range(0, len(history), every), len(history) - 1})
    return steps, [history[i] for i in steps]


def density(values, edges):
    counts, _ = np.histogram(values, bins=edges)
    if counts.sum() != len(values):
        raise ValueError("values outside the axis")
    return rounded(counts / len(values) / np.diff(edges), 9)


def design_data(project_inputs, points, training_rows, designs, history):
    """designs: {name: (unit points (200, 6), force)}; points: the simulated table."""
    steps, values = thin(history, every=8)
    pair = [INPUTS[0], INPUTS[1]]  # the two inputs that matter most
    return {
        "designs": [{"key": key, "force": round(force), "u": [unit(u[:, j]) for j in (0, 1)]}
                    for key, (u, force) in designs.items()],
        "history": {"generation": steps, "force": [round(v) for v in values]},
        "points": [rounded(points[name] * factor, digits + 1) for name, _, _, factor, digits in pair],
        "training": [int(i in training_rows) for i in points.index],
        "inputs": input_data(project_inputs)[:2],
    }


def input_data(project_inputs):
    """Every input with its density on a grid from the 0.05% to the 99.95% quantile."""
    result = []
    for name, label, unit, factor, digits in INPUTS:
        variable = project_inputs[name]
        low, high = variable.quantile(np.array([0.0005, 0.9995]))
        curve = variable.density(np.linspace(low, high, 80))
        result.append({"name": label, "unit": unit, "digits": digits, "distribution": variable.distribution,
                       "min": round(low * factor, 5), "max": round(high * factor, 5), "density": rounded(curve / curve.max(), 3)})
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("project", type=Path)
    folder = parser.parse_args().project.resolve()
    sys.dont_write_bytecode = True  # the project folder is read only
    site = Path(__file__).resolve().parents[2]
    os.chdir(folder)

    from sunsail_uq.datasets import OUTPUT, load_points, load_simulated, split
    from sunsail_uq.design import force_criterion, optimized_lhs, random_points
    from sunsail_uq.experiments import Run
    from sunsail_uq.inputs import INPUT_NAMES, load_inputs, to_physical
    from sunsail_uq.simulator import SunSailSimulator, load_mesh
    from sunsail_uq.surrogates import predict
    from scipy.stats import qmc

    inputs, names = load_inputs(), list(INPUT_NAMES)
    assert names == [i[0] for i in INPUTS]

    # design of experiments: the project's design again, from its seed, with its history
    data = load_simulated("data/sim/design_200")
    training, test = split(data, 0.2, 42)
    best, history = optimized_lhs(200, 6, seed=1)
    assert np.allclose(to_physical(inputs, best)[names], data[names], rtol=1e-9), "not the design of the project"
    designs = {"random": random_points(200, 6, seed=1), "lhs": qmc.LatinHypercube(6, rng=1).random(200), "optimized": best}
    designs = {key: (u, force_criterion(u)) for key, u in designs.items()}
    design = design_data(inputs, data, set(training.index), designs, history)

    # the three models on the 1,000 simulated check points
    check = load_simulated("data/sim/monte_carlo_10k")
    simulated = check[OUTPUT].to_numpy()
    runs = {key: Run(f"{EXPERIMENT}/{run}").load_model() for key, run in MODELS.items()}
    predicted = {key: predict(model, check) for key, model in runs.items()}
    sd = predict(runs["gpr"], check, return_std=True)[1]
    inside = ((check[names] >= training[names].min()) & (check[names] <= training[names].max())).all(axis=1).to_numpy()
    models = {"simulated": rounded(simulated, 0), "inside": inside.astype(int).tolist(),
              "errors": {key: rounded(simulated - p, 1) for key, p in predicted.items()}}

    # 30 of the check points, simulated again for the stress in every element
    simulator, mesh = SunSailSimulator(), load_mesh()
    flat, order = project(mesh.nodes, mesh.membrane)
    cases = []
    for i in np.random.default_rng(CASE_SEED).choice(len(check), CASES, replace=False):
        stress = simulator.simulate(check.iloc[i]).principal_stresses[:, 0]
        assert abs(stress.max() - simulated[i]) < 0.01, "the simulator does not give the stored stress"
        cases.append({
            "inputs": [round(float(check[name].iloc[i]) * factor, digits + 2) for name, _, _, factor, digits in INPUTS],
            "stress": rounded(stress[order], 0), "simulated": round(simulated[i], 1),
            "predicted": {key: round(float(p[i]), 1) for key, p in predicted.items()},
            "interval": rounded(predicted["gpr"][i] + 1.96 * sd[i] * np.array([-1, 1]), 1)})
    all_predicted = predict(runs["gpr"], load_points("data/sim/monte_carlo_10k"))
    fine, coarse = np.arange(3400, 8301, 100), np.arange(3400, 8401, 200)
    demo = {
        "inputs": input_data(inputs), "cases": cases,
        "sail": {"nodes": rounded(flat, 3), "membrane": mesh.membrane[order].tolist(), "edge": mesh.edge.tolist(),
                 "support": mesh.support.tolist(), "strut": mesh.strut.tolist()},
        "distribution": {"predicted": {"edges": fine.tolist(), "density": density(all_predicted, fine)},
                         "simulated": {"edges": coarse.tolist(), "density": density(simulated, coarse)},
                         "quantiles": rounded(np.quantile(all_predicted, [0.025, 0.5, 0.975]), 0)}}

    out = site / "assets/data/sun-sail-surrogate"
    out.mkdir(parents=True, exist_ok=True)
    for name, content in (("design", design), ("demo", demo), ("models", models)):
        (out / f"{name}.json").write_text(json.dumps(content, separators=(",", ":"), ensure_ascii=False))
    static_figure(models, site / "images/projects/sun-sail-surrogate/errors.png")

    print("force", {key: round(force) for key, (_, force) in designs.items()}, "| generations", len(history) - 1)
    for key, p in predicted.items():
        stored = json.loads(Path(f"{EXPERIMENT}/{MODELS[key]}/evaluation/metrics.json").read_text())["check"]["mse"]
        error = simulated - p
        print(f"{key}: MSE {np.mean(error ** 2):.1f} (project: {stored:.1f}), RMSE {np.sqrt(np.mean(error ** 2)):.1f}, largest error {np.abs(error).max():.0f}")
    print("inside the training range", int(inside.sum()), "of", len(inside), "| 95% interval of the stress",
          rounded(np.quantile(all_predicted, [0.025, 0.975]), 0), "| in the shown cases, outside:",
          sum(not inside[i] for i in np.random.default_rng(CASE_SEED).choice(len(check), CASES, replace=False)))


def static_figure(models, path):
    """Errors of the three models as a small PNG, for visitors without JavaScript."""
    import matplotlib
    matplotlib.use("Agg")
    from matplotlib import pyplot as plt

    titles = {"gpr": "Gaussian process", "polynomial": "Polynomial", "svr": "Support vector regression"}
    simulated, inside = np.array(models["simulated"]), np.array(models["inside"], dtype=bool)
    fig, axes = plt.subplots(1, 3, figsize=(8, 2.8), dpi=110, sharey=True)
    for ax, (key, title) in zip(axes, titles.items()):
        error = np.array(models["errors"][key])
        for rows, color in ((inside, "#2a78d6"), (~inside, "#eb6834")):
            ax.scatter(simulated[rows], error[rows], s=3, alpha=0.5, color=color, linewidths=0)
        ax.axhline(0, color="#555", linewidth=0.8)
        ax.set_title(title, fontsize=10)
        ax.set_xlabel("simulated stress (kPa)", fontsize=8)
        ax.tick_params(labelsize=7)
    axes[0].set_ylabel("simulated − predicted (kPa)", fontsize=8)
    fig.tight_layout()
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path)
    plt.close(fig)


if __name__ == "__main__":
    main()
