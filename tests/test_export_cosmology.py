import json, sys, tempfile, unittest
from pathlib import Path

try:
    import numpy as np
except ImportError:  # run with: uv run --with numpy python -m unittest discover -s tests
    np = None

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts" / "cosmology"))

LOW, HIGH = [30, 0.1, 0.8], [100, 0.6, 1.5]


def fake_inputs(tests=50, draws=200):
    """Posteriors that are known: draws are spread evenly around mean_i."""
    rng = np.random.default_rng(0)
    truth = rng.uniform(LOW, HIGH, size=(tests, 3))
    mean = truth + rng.normal(0, [1.0, 0.01, 0.01], size=(tests, 3))
    offsets = np.linspace(-1, 1, draws)[None, :, None] * np.array([2.0, 0.02, 0.02])
    z = np.linspace(0, 1, 1000)
    return {
        "samples": mean[:, None, :] + offsets, "truth": truth,
        "spectra": rng.normal(2.7, 1.4, size=(tests, 256)),
        "history": {"loss": list(range(200)), "val_loss": list(range(1, 201))},
        "bands": (z, np.clip(z - 0.05, 0, 1), np.clip(z + 0.05, 0, 1)),
    }, mean


@unittest.skipIf(np is None, "numpy not installed")
class ExportCosmology(unittest.TestCase):
    def setUp(self):
        from export import build
        self.inputs, self.mean = fake_inputs()
        self.truth = self.inputs["truth"]
        # a "simulator" whose curve names the parameters it was called with
        clean = lambda thetas: np.array([np.full(256, t[0]) for t in thetas])
        demo, diag = build(**self.inputs, clean=clean, cases=8)
        self.demo, self.diag = json.loads(json.dumps(demo)), json.loads(json.dumps(diag))

    def test_cases_are_real_test_rows(self):
        self.assertEqual(len(self.demo["cases"]), 8)
        rows = [int(np.argmin(np.abs(self.truth[:, 0] - c["truth"][0]))) for c in self.demo["cases"]]
        self.assertEqual(len(set(rows)), 8)
        for row, case in zip(rows, self.demo["cases"]):
            np.testing.assert_allclose(case["truth"], self.truth[row], atol=1e-3)
            np.testing.assert_allclose(case["mean"], self.mean[row], atol=1e-3)
            np.testing.assert_allclose(case["spectrum"], self.inputs["spectra"][row], atol=0.006)

    def test_clean_curve_belongs_to_the_parameters_of_its_case(self):
        for case in self.demo["cases"]:
            self.assertEqual(len(case["clean"]), 256)
            self.assertAlmostEqual(case["clean"][0], case["truth"][0], places=1)

    def test_prior_is_given_by_its_range_only(self):
        self.assertNotIn("prior", self.demo)
        self.assertEqual([(p["min"], p["max"]) for p in self.demo["params"]], list(zip(LOW, HIGH)))

    def test_histograms_keep_every_draw_and_interval_brackets_the_mean(self):
        for case in self.demo["cases"]:
            for i, (start, counts) in enumerate(case["hist"]):
                self.assertEqual(sum(counts), 200)
                self.assertTrue(-self.demo["margin"] <= start and start + len(counts) <= self.demo["bins"] + self.demo["margin"])
                self.assertLess(case["lo"][i], case["mean"][i])
                self.assertLess(case["mean"][i], case["hi"][i])

    def test_draws_outside_the_prior_are_not_piled_up_at_its_edge(self):
        from export import histogram
        # one draw just below 0, one in the first bin, one just above 1 (80 bins over 0 to 1)
        self.assertEqual(histogram(np.array([-0.001, 0.001, 1.001]), 0, 1), [-1, [1, 1] + [0] * 79 + [1]])

    def test_calibration_difference_is_ecdf_of_ranks_minus_diagonal(self):
        cal = self.diag["calibration"]
        self.assertEqual(len(cal["z"]), 101)
        offsets = np.linspace(-1, 1, 200) * 2.0
        ranks = ((self.mean[:, :1] + offsets) < self.truth[:, :1]).mean(axis=1)
        self.assertAlmostEqual(cal["diff"][0][50], (ranks <= 0.5).mean() - 0.5, places=3)
        self.assertAlmostEqual(cal["low"][50], -0.05, places=2)
        self.assertAlmostEqual(cal["high"][50], 0.05, places=2)

    def test_recovery_and_loss(self):
        recovery = self.diag["recovery"]
        self.assertEqual(len(recovery["truth"][0]), 50)
        expected = np.corrcoef(self.mean[:, 1], self.truth[:, 1])[0, 1]
        self.assertAlmostEqual(recovery["r"][1], expected, places=3)
        self.assertEqual(self.diag["loss"]["val"][-1], 200)


if __name__ == "__main__":
    unittest.main()
