"""Pobiera źródłowe PDF-y GUS do data/source i zapisuje ich sumy SHA-256.

Plik już pobrany nie jest ściągany ponownie; żeby go odświeżyć, usuń go z data/source.
"""
import hashlib
import json
import pathlib
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parents[2]
OUT = ROOT / "data" / "source"
PLIKI = {
    "pkd2025.pdf": "https://klasyfikacje.stat.gov.pl/static/pkd_25/pdf/KlasyfikacjaPKD2025.pdf",
    "klucze.pdf": "https://bip.stat.gov.pl/download/gfx/bip/pl/defaultstronaopisowa/1843/1/1/klucze_powiazan_pkd_2007_pkd_2025_-01.2025.pdf",
    "pkd2007.pdf": "https://klasyfikacje.stat.gov.pl/static/pkd_07/pdf/3_PKD-2007-wyjasnienia-tekst_ujednolicony_zm2017.pdf",
    "schemat2007.pdf": "https://klasyfikacje.stat.gov.pl/static/pkd_07/pdf/2_PKD-2007-schemat-tekst_ujednolicony_zm2017.pdf",
}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    zrodla = []
    for nazwa, url in PLIKI.items():
        cel = OUT / nazwa
        if cel.exists():
            dane = cel.read_bytes()
        else:
            req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(req, timeout=120) as r:
                dane = r.read()
        if not dane.startswith(b"%PDF"):
            raise SystemExit(f"{url}: to nie jest PDF")
        cel.write_bytes(dane)
        zrodla.append({"plik": nazwa, "url": url, "sha256": hashlib.sha256(dane).hexdigest()})
        print(nazwa, len(dane))
    (ROOT / "data" / "zrodla.json").write_text(
        json.dumps(zrodla, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
