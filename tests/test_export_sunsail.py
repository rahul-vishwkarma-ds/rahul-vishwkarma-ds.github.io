import importlib.util, unittest
from pathlib import Path

try:
    import numpy as np
except ImportError:  # run with: uv run --with numpy python -m unittest discover -s tests
    np = None


def load():  # both export scripts are called export.py
    path = Path(__file__).resolve().parents[1] / "scripts" / "sunsail" / "export.py"
    spec = importlib.util.spec_from_file_location("export_sunsail", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@unittest.skipIf(np is None, "numpy not installed")
class ExportSunSail(unittest.TestCase):
    def setUp(self):
        self.export = load()

    def test_high_nodes_are_drawn_high(self):
        nodes = np.array([[0, 0, 0], [0, 0, 3.0]])  # in the mesh, z points down: the first node is 3 m higher
        flat, _ = self.export.project(nodes, np.array([[0, 0, 1]]))
        self.assertLess(flat[0, 1], flat[1, 1])  # y grows downwards on the screen
        self.assertAlmostEqual(flat[0, 0], flat[1, 0])

    def test_near_triangles_are_drawn_last(self):
        towards = np.array([np.cos(np.radians(-60)), np.sin(np.radians(-60)), 0])  # to the viewer
        triangle = np.array([[0, 0, 0], [1, 0, 0], [0, 1, 0.0]])
        nodes = np.vstack([triangle + 5 * towards, triangle, triangle - 5 * towards])
        _, order = self.export.project(nodes, np.array([[0, 1, 2], [3, 4, 5], [6, 7, 8]]))
        self.assertEqual(order.tolist(), [2, 1, 0])

    def test_thin_keeps_first_and_last_generation(self):
        steps, values = self.export.thin(list(range(100, 0, -1)), every=8)
        self.assertEqual((steps[0], values[0]), (0, 100))
        self.assertEqual((steps[-1], values[-1]), (99, 1))
        self.assertTrue(all(100 - s == v for s, v in zip(steps, values)))

    def test_unit_points_stay_in_their_interval(self):
        # 200 intervals of width 0.005: 0.049996 belongs to the one below 0.05
        self.assertEqual(self.export.unit(np.array([0.049996, 0.05, 0.99999])), [0.0499, 0.05, 0.9999])

    def test_density_histogram_has_area_one(self):
        edges = np.linspace(0, 10, 21)
        density = self.export.density(np.random.default_rng(0).uniform(1, 9, 500), edges)
        self.assertAlmostEqual(float((np.array(density) * np.diff(edges)).sum()), 1, places=3)

    def test_density_refuses_values_outside_the_axis(self):
        with self.assertRaises(ValueError):
            self.export.density(np.array([1.0, 11.0]), np.linspace(0, 10, 21))


if __name__ == "__main__":
    unittest.main()
