import sys, tempfile, unittest
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from check_site import check

URL = "http://localhost:4000"


class CheckSite(unittest.TestCase):
    def run_check(self, files):
        with tempfile.TemporaryDirectory() as d:
            for name, body in files.items():
                p = Path(d, name)
                p.parent.mkdir(parents=True, exist_ok=True)
                p.write_text(body)
            return [m.split(":")[0] for m in check(Path(d), URL)]

    def test_clean_site(self):
        self.assertEqual(self.run_check({
            "index.html": f'<a href="{URL}/cv/">CV</a><a href="https://github.com/x">x</a><img src="/a.png" alt="">',
            "cv/index.html": '<a href="../#top">up</a>', "a.png": "x"}), [])

    def test_broken_link_and_asset(self):
        self.assertEqual(self.run_check({"index.html": f'<a href="{URL}/nope/">n</a><script src="/gone.js"></script>'}), ["link", "link"])

    def test_image_without_alt(self):
        self.assertEqual(self.run_check({"index.html": '<img src="/a.png">', "a.png": "x"}), ["alt"])

    def test_private_files(self):
        for name in ["cv.pdf", "cv.tex", "notes/a.md", "scripts/a.py", "tests/a.py", "PRODUCT.md", "DESIGN.md", "CV_all/sign.jpeg"]:
            self.assertEqual(self.run_check({name: "x"}), ["private"], name)

    def test_phone_number(self):
        self.assertEqual(self.run_check({"index.html": "<p>+49 151 2345678</p>"}), ["phone"])
        self.assertEqual(self.run_check({"index.html": '<a href="tel:0151">call</a>'}), ["phone"])
        self.assertEqual(self.run_check({"index.html": "<p>250,000 images, 2025-2026</p>"}), [])

    def test_invalid_data_file(self):
        self.assertEqual(self.run_check({"assets/data/p/a.json": "{"}), ["json"])

    def test_heavy_project_assets(self):
        self.assertEqual(self.run_check({"assets/data/p/a.json": '"' + "x" * 310_000 + '"'}), ["weight"])


if __name__ == "__main__":
    unittest.main()
