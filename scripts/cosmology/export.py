"""Turn the cosmology project's evaluated runs into the data for its page.

    PYTHON scripts/cosmology/export.py PROJECT_DIR

PROJECT_DIR is the Estimating-Cosmological-Parameters folder; it is only read. PYTHON needs the
packages of that project (bayesflow 2.0.5, camb, pyyaml, matplotlib). Writes
assets/data/cosmological-parameters/{demo,diagnostics}.json and the static figure shown to
visitors without JavaScript, and prints the numbers used in the page. CAMB runs only for spectra
that are not in demo.json yet.
"""
import argparse
import json
import pickle
import sys
from functools import partial
from multiprocessing import get_context
from pathlib import Path

import numpy as np

RUN = "experiments/02_affine_vs_spline_bf205/r01_affine"  # the run behind the demo and the figures
# prior ranges: configs/prior.yaml
PARAMS = [
    {"key": "H0", "name": "Hubble constant", "symbol": "H₀", "min": 30, "max": 100, "digits": 1},
    {"key": "Omega_m", "name": "Matter density", "symbol": "Ωₘ", "min": 0.1, "max": 0.6, "digits": 3},
    {"key": "n_s", "name": "Spectral index", "symbol": "nₛ", "min": 0.8, "max": 1.5, "digits": 3},
]
KEYS = [p["key"] for p in PARAMS]
BINS = 80  # over the prior range
MARGIN = 8  # extra bins on each side: the flow can put draws outside the prior


def rounded(values, places):
    return np.round(np.asarray(values, dtype=float), places).tolist()


def histogram(samples, low, high):
    """[first non-empty bin, counts]; bin 0 starts at the lower end of the prior, bins below it are negative."""
    bins = np.floor((samples - low) / (high - low) * BINS).astype(int)
    bins = np.clip(bins, -MARGIN, BINS + MARGIN - 1)
    return [int(bins.min()), np.bincount(bins - bins.min()).tolist()]


def correlations(samples, truth):
    mean = samples.mean(axis=1)
    return [np.corrcoef(mean[:, j], truth[:, j])[0, 1] for j in range(len(PARAMS))]


def rank_difference(samples, truth, z):
    """ECDF of each truth's fractional rank among its posterior samples, minus the diagonal."""
    ranks = (samples < truth[:, None, :]).mean(axis=1)
    return [(ranks[:, j][None, :] <= z[:, None]).mean(axis=1) - z for j in range(len(PARAMS))]


def build(samples, truth, spectra, history, bands, clean, cases=30, seed=7):
    """(demo, diagnostics) for the page.

    samples (tests, draws, 3), truth (tests, 3), spectra (tests, 256);
    bands: (z, low, high) of the ECDF; clean: function from thetas (cases, 3) to noise-free spectra.
    """
    mean = samples.mean(axis=1)
    low, high = np.quantile(samples, [0.05, 0.95], axis=1)
    chosen = np.random.default_rng(seed).choice(len(truth), size=cases, replace=False)
    demo = {
        "k": {"log10min": -4, "log10max": 1, "n": spectra.shape[1]},
        "params": PARAMS,
        "bins": BINS,
        "margin": MARGIN,
        "cases": [{
            "spectrum": rounded(spectra[i], 2),
            "clean": rounded(curve, 2),
            "truth": rounded(truth[i], 4),
            "mean": rounded(mean[i], 4),
            "lo": rounded(low[i], 4),
            "hi": rounded(high[i], 4),
            "hist": [histogram(samples[i, :, j], p["min"], p["max"]) for j, p in enumerate(PARAMS)],
        } for i, curve in zip(chosen, clean(truth[chosen]))],
    }

    z = np.linspace(0, 1, 101)
    band_z, band_low, band_high = bands
    diagnostics = {
        "params": PARAMS,
        "recovery": {
            "truth": [rounded(truth[:, j], 3) for j in range(3)],
            "mean": [rounded(mean[:, j], 3) for j in range(3)],
            "r": rounded(correlations(samples, truth), 4),
        },
        "calibration": {
            "z": rounded(z, 2),
            "diff": [rounded(d, 4) for d in rank_difference(samples, truth, z)],
            "low": rounded(np.interp(z, band_z, band_low) - z, 4),
            "high": rounded(np.interp(z, band_z, band_high) - z, 4),
        },
        "loss": {"train": rounded(history["loss"], 3), "val": rounded(history["val_loss"], 3)},
    }
    return demo, diagnostics


def clean_spectrum(project, theta):
    """Noise-free log10 P(k) from the project's own simulator."""
    sys.path.insert(0, str(project / "src"))
    from cosmo_abi.simulator import PowerSpectrumSimulator
    return PowerSpectrumSimulator.from_yaml().clean_spectrum(dict(zip(KEYS, map(float, theta))))


def clean_spectra(project, known, thetas):
    """known: {rounded theta: curve} of an earlier export, used if it has every case."""
    keys = [tuple(rounded(t, 4)) for t in thetas]
    if all(key in known for key in keys):
        return np.array([known[key] for key in keys])
    with get_context("spawn").Pool(3) as pool:
        return np.array(pool.map(partial(clean_spectrum, project), thetas))


def read_split(project, name):
    with open(project / f"data/original/{name}_data.pkl", "rb") as file:
        data = pickle.load(file)
    return np.concatenate([data[k] for k in KEYS], axis=1), data["log_P_k_noisy"][..., 0]


def read_draws(run):
    draws = np.load(run / "evaluation/posterior_draws.npz")
    return np.concatenate([draws[k] for k in KEYS], axis=-1).astype(float)


def static_figure(diagnostics, path):
    """Parameter recovery as a small PNG, for visitors without JavaScript."""
    import matplotlib
    matplotlib.use("Agg")
    from matplotlib import pyplot as plt

    rec = diagnostics["recovery"]
    fig, axes = plt.subplots(1, 3, figsize=(8, 2.8), dpi=110)
    for j, (ax, p) in enumerate(zip(axes, diagnostics["params"])):
        ax.scatter(rec["truth"][j], rec["mean"][j], s=3, alpha=0.4, color="#2a78d6", linewidths=0)
        ax.plot([p["min"], p["max"]], [p["min"], p["max"]], color="#555", linewidth=0.8, linestyle="--")
        ax.set_title(f"{p['symbol']}   r = {rec['r'][j]:.3f}", fontsize=10)
        ax.set_xlabel("Ground truth", fontsize=8)
        ax.tick_params(labelsize=7)
    axes[0].set_ylabel("Estimate", fontsize=8)
    fig.tight_layout()
    path.parent.mkdir(parents=True, exist_ok=True)
    fig.savefig(path)
    plt.close(fig)


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("project", type=Path)
    project = parser.parse_args().project.resolve()
    sys.dont_write_bytecode = True  # the project folder is read only

    import os
    os.environ.update(KERAS_BACKEND="tensorflow", PYTHONDONTWRITEBYTECODE="1", OMP_NUM_THREADS="1")
    from bayesflow.utils.ecdf import simultaneous_ecdf_bands

    run = project / RUN
    site = Path(__file__).resolve().parents[2]
    out = site / "assets/data/cosmological-parameters"
    old = json.loads((out / "demo.json").read_text()) if (out / "demo.json").exists() else {"cases": []}
    known = {tuple(c["truth"]): c["clean"] for c in old["cases"]}
    truth, spectra = read_split(project, "test")
    samples = read_draws(run)
    np.random.seed(0)
    _, *bands = simultaneous_ecdf_bands(len(truth))
    demo, diagnostics = build(
        samples=samples, truth=truth, spectra=spectra,
        history=json.loads((run / "history.json").read_text()),
        bands=bands, clean=partial(clean_spectra, project, known))

    out.mkdir(parents=True, exist_ok=True)
    for name, data in (("demo", demo), ("diagnostics", diagnostics)):
        (out / f"{name}.json").write_text(json.dumps(data, separators=(",", ":"), ensure_ascii=False))
    static_figure(diagnostics, site / "images/projects/cosmological-parameters/recovery.png")

    residual = np.array([np.subtract(c["spectrum"], c["clean"]) for c in demo["cases"]])
    print(f"noise in the shown spectra: mean {residual.mean():+.3f}, sd {residual.std():.3f} (0 and 0.2 expected)")
    calibration = diagnostics["calibration"]
    outside = [int(((np.array(d) < calibration["low"]) | (np.array(d) > calibration["high"])).sum()) for d in calibration["diff"]]
    low, high = np.quantile(samples, [0.05, 0.95], axis=1)
    metrics = json.loads((run / "evaluation/metrics.json").read_text())
    print("r", rounded(correlations(samples, truth), 3),
          *(f"| {name} {rounded(list(metrics[name].values()), 3)}" for name in ("nrmse", "calibration_error", "contraction")),
          "| 90% interval coverage", rounded(((truth >= low) & (truth <= high)).mean(axis=0), 3),
          "| points outside the 95% band (of 101):", outside)


if __name__ == "__main__":
    main()
