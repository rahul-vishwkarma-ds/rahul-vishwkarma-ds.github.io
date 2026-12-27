#!/usr/bin/env python3
"""Checks on the built site: python3 scripts/check_site.py _site --url http://localhost:4000"""
import argparse
import json
import re
import sys
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit

PRIVATE_SUFFIXES = {".pdf", ".tex"}
PRIVATE_FOLDERS = {"notes", "scripts", "tests", "CV_all"}
PRIVATE_NAMES = {"PRODUCT.md", "DESIGN.md"}
WEIGHT_LIMIT = 300_000  # bytes of data and images per project
PHONE = re.compile(r"\+\d{1,3}[\s().-]*\d(?:[\s().-]*\d){6,}")


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.text, self.missing_alt = [], [], []
        self._skip = 0

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        if tag in ("script", "style"):
            self._skip += 1
        for name in ("href", "src"):
            if attrs.get(name):
                self.links.append(attrs[name].strip())
        if tag == "img" and "alt" not in attrs:
            self.missing_alt.append(attrs.get("src", "?"))
        if tag == "meta" and attrs.get("content"):
            self.text.append(attrs["content"])

    def handle_endtag(self, tag):
        if tag in ("script", "style") and self._skip:
            self._skip -= 1

    def handle_data(self, data):
        if not self._skip:
            self.text.append(data)


def exists(site_dir, path):
    target = site_dir / path.lstrip("/")
    if target.is_dir():
        target = target / "index.html"
    return target.is_file() or target.with_name(target.name + ".html").is_file()


def check_page(site_dir, file, site_url):
    name = file.relative_to(site_dir).as_posix()
    page = Page()
    page.feed(file.read_text(errors="replace"))
    site = urlsplit(site_url)
    problems = [f"alt: {name}: image without alt text: {src}" for src in page.missing_alt]
    if PHONE.search(" ".join(page.text)):
        problems.append(f"phone: {name}: looks like a phone number")
    for link in page.links:
        if link.lower().startswith("tel:"):
            problems.append(f"phone: {name}: telephone link")
            continue
        url = urlsplit(urljoin(f"{site_url.rstrip('/')}/{name}", link))
        if url.scheme not in ("http", "https") or url.netloc != site.netloc:
            continue
        path = unquote(url.path).removeprefix(site.path.rstrip("/"))
        if not exists(site_dir, path):
            problems.append(f"link: {name}: nothing at {link}")
    return problems


def check(site_dir: Path, site_url: str) -> list[str]:
    problems, weights = [], {}
    for file in sorted(p for p in site_dir.rglob("*") if p.is_file()):
        rel = file.relative_to(site_dir)
        name, parts = rel.as_posix(), rel.parts
        if file.suffix.lower() in PRIVATE_SUFFIXES or parts[0] in PRIVATE_FOLDERS or file.name in PRIVATE_NAMES:
            problems.append(f"private: {name} must not be published")
            continue
        if len(parts) > 3 and parts[:2] in (("assets", "data"), ("images", "projects")):
            weights[parts[2]] = weights.get(parts[2], 0) + file.stat().st_size
        if file.suffix == ".html":
            problems += check_page(site_dir, file, site_url)
        elif file.suffix == ".json" and parts[:2] == ("assets", "data"):
            try:
                json.loads(file.read_text())
            except ValueError as err:
                problems.append(f"json: {name}: {err}")
    problems += [f"weight: {project}: {size} bytes of data and images, limit {WEIGHT_LIMIT}"
                 for project, size in sorted(weights.items()) if size > WEIGHT_LIMIT]
    return problems


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("site_dir", type=Path)
    parser.add_argument("--url", default="http://localhost:4000")
    args = parser.parse_args()
    if not (args.site_dir / "index.html").is_file():
        sys.exit(f"{args.site_dir}: no index.html; build the site first")
    problems = check(args.site_dir, args.url)
    print("\n".join(problems) or "no problems")
    sys.exit(1 if problems else 0)


if __name__ == "__main__":
    main()
