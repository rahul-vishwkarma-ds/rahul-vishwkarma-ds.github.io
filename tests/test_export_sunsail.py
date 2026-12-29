import importlib.util, unittest
from pathlib import Path

try:
    import numpy as np
    import scipy  # noqa: F401, used by the export
except ImportError:  # run with: uv run --with numpy --with scipy python -m unittest discover -s tests
    np = None


def load():  # both export scripts are called export.py
    path = Path(__file__).resolve().parents[1] / "scripts" / "sunsail" / "export.py"
    spec = importlib.util.spec_from_file_location("export_sunsail", path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


@unittest.skipIf(np is None, "numpy or scipy not installed")
class ExportSunSail(unittest.TestCase):
    def setUp(self):
        self.export = load()

    def test_nodes_stand_upright_around_the_middle(self):
        nodes = np.array([[0, 0, 0], [6, 2, 3.0]])  # in the mesh, z points down: the first node is 3 m higher
        self.assertEqual(self.export.upright(nodes), [[-3, -1, 1.5], [3, 1, -1.5]])

    def test_neighbour_distance_uses_every_dimension(self):
        # the first two points agree in two inputs and differ only in the third
        points = np.array([[0, 0, 0], [0, 0, 0.5], [0.3, 0, 0.5]])
        self.assertEqual(self.export.neighbour_distances(points).round(9).tolist(), [0.5, 0.3, 0.3])

    def test_neighbours_counts_every_point_and_marks_the_close_ones(self):
        points = np.random.default_rng(1).random((200, 6))
        shown = self.export.neighbours(points, 0.3)
        self.assertEqual(sum(shown["counts"]), 200)
        close = self.export.neighbour_distances(points) < 0.3
        self.assertEqual(shown["close"], "".join(str(int(c)) for c in close))
        below = [i for i, edge in enumerate(self.export.NEIGHBOUR_EDGES[1:]) if edge <= 0.3]
        self.assertEqual(sum(shown["counts"][i] for i in below), close.sum())  # the limit is an edge of a bar
        with self.assertRaises(ValueError):
            self.export.neighbours(np.zeros((3, 6)), 0.3)  # distance 0 is left of the axis

    def test_limit_is_the_last_bar_edge_below_the_distances_of_the_design(self):
        points = np.array([[0.1, 0, 0], [0.1, 0, 0.34], [0.1, 0.5, 0]])  # nearest neighbours: 0.34, 0.34, 0.5
        self.assertEqual(self.export.close_limit(points), 0.325)
        self.assertEqual(self.export.neighbours(points, 0.325)["close"], "000")

    def test_frames_follow_the_gain_from_first_to_last_generation(self):
        force = [100, 60, 50, 45, 44, 43, 42, 41, 40.5, 40]  # most of the gain is early
        frames = self.export.frame_generations(force, 5)
        self.assertEqual((frames[0], frames[-1]), (0, 9))
        self.assertEqual(frames, sorted(set(frames)))
        self.assertIn(1, frames)

    def test_matched_keeps_the_points_and_shortens_the_ways(self):
        before = np.array([[0, 0], [1, 1], [0.5, 0.5]])
        after = np.array([[0.9, 1], [0.5, 0.6], [0.1, 0]])
        order = self.export.matched(before, after)
        self.assertEqual(after[order].tolist(), [[0.1, 0], [0.9, 1], [0.5, 0.6]])

    def test_thousandths_stay_in_their_interval(self):
        # 200 intervals of width 0.005: 0.04999 belongs to the one below 0.05
        self.assertEqual(self.export.thousandths(np.array([0.04999, 0.05, 0.9999])), [49, 50, 999])

    def test_density_histogram_has_area_one(self):
        edges = np.linspace(0, 10, 21)
        density = self.export.density(np.random.default_rng(0).uniform(1, 9, 500), edges)
        self.assertAlmostEqual(float((np.array(density) * np.diff(edges)).sum()), 1, places=3)

    def test_density_refuses_values_outside_the_axis(self):
        with self.assertRaises(ValueError):
            self.export.density(np.array([1.0, 11.0]), np.linspace(0, 10, 21))


if __name__ == "__main__":
    unittest.main()
