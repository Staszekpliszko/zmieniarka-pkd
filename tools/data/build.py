"""Buduje data/pkd.json z PDF-ów GUS (patrz fetch.py).

Powiązania pochodzą z sekcji IV (2007→2025) i V (2025→2007) dokumentu PKD 2025,
opisy z wyjaśnień do obu klasyfikacji. Osobny plik kluczy służy tylko do kontroli.
"""
import collections
import json
import pathlib
import re
import sys

import pdfplumber

sys.stdout.reconfigure(encoding="utf-8")
ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = ROOT / "data" / "source"
KOD = re.compile(r"\d\d\.\d\d\.[A-Z]")
PUNKT = re.compile(r"^(?:[-–—−]\s+|[-–—−](?=[a-ząćęłńóśźż])|[\uf000-\uf0ff]\s*)")
PODPUNKT = re.compile(r"^[•o▪]\s+")


# GUS pisze też „Podlasa ta”, „Podkasa ta” i samo „Podklasa nie obejmuje”.
WSTEP = re.compile(r"^Pod\w+( ta)? .{0,25}\bobejmuje|^Pod\w+ ta\b")
WSTEP_NIE = re.compile(r"^Pod\w+( ta)?\b.{0,25}\bnie obejmuje")


def sklej(a: str, b: str) -> str:
    """Łączy zawinięte linie; dywiz na końcu linii należy do słowa złożonego."""
    if not a:
        return b
    if re.search(r"\w[-/]$", a) and not re.match(r"(i|lub|oraz)\b", b):
        return a + b
    return a + " " + b


def czysc(t: str) -> str:
    return re.sub(r"\s[-–—]$", "", re.sub(r"\s+", " ", t).strip())


def punkty(linie: list[tuple[str, float]]) -> list[list]:
    """Linie → [[poziom, tekst]]; 0 = akapit, 1 = punkt, 2 = podpunkt."""
    wyn: list[list] = []
    baza = min((x for t, x in linie if PUNKT.match(t)), default=0)
    for t, x in linie:
        if m := PUNKT.match(t):
            wyn.append([2 if x > baza + 8 else 1, t[m.end():]])
        elif m := PODPUNKT.match(t):
            wyn.append([2, t[m.end():]])
        elif wyn and wyn[-1][0] and wyn[-1][1].endswith(".") and re.match(r"[A-ZŻŹĆŚŁÓ][a-ząćęłńóśźż]", t):
            wyn.append([0, t])  # nowy akapit po zakończonym punkcie
        elif wyn and not WSTEP.match(t):
            wyn[-1][1] = sklej(wyn[-1][1], t)
        else:
            wyn.append([0, t])
    return [[p, czysc(t)] for p, t in wyn if czysc(t)]


def wyjasnienia(plik: str, stopka: str) -> dict:
    """Pogrubiona linia z kodem podklasy otwiera wpis, inne pogrubienie go zamyka."""
    surowe: dict = {}
    with pdfplumber.open(SRC / plik) as pdf:
        akt, naglowek, start = None, False, False
        for pg in pdf.pages:
            linie = pg.extract_text_lines(return_chars=True)
            if not start:
                start = any(l["text"].startswith(stopka) for l in linie[:2])
            if not start:
                continue
            if any("Klucze przejścia (powiązań) PKD" in l["text"] for l in linie[:2]):
                break
            for l in linie:
                t = l["text"].strip()
                if l["top"] < 60 or re.fullmatch(r"\d{1,3}", t) and l["top"] > 760:
                    continue
                gruby = "Bold" in l["chars"][0]["fontname"]
                if gruby:
                    if m := re.match(r"(\d ?\d\.\d\d\.[A-Z])\s*(.*)", t):
                        akt, naglowek = m[1].replace(" ", ""), True
                        surowe[akt] = {"n": m[2], "l": []}
                    elif naglowek and akt and l["x0"] > 100:
                        surowe[akt]["n"] = sklej(surowe[akt]["n"], t)
                    else:
                        akt = None
                elif akt:
                    naglowek = False
                    surowe[akt]["l"].append((t, l["x0"]))
    wyn = {}
    for kod, w in surowe.items():
        ob, no, cel = [], [], None
        cel = ob
        for t, x in w["l"]:
            if WSTEP_NIE.match(t):
                cel = no
            elif WSTEP.match(t):
                cel = ob
            cel.append((t, x))
        wyn[kod] = {"n": czysc(w["n"]), "ob": punkty(ob), "no": punkty(no)}
    return wyn


def sekcje(plik: str = "pkd2025.pdf") -> tuple[dict, dict]:
    """Sekcje IV i V: {(z, do): {zak, ile, dom, nz, str}}.

    Wiersz przecięty końcem strony ma dalszy ciąg w wierszu bez kodów na następnej stronie.
    """
    kier = {"IV": collections.OrderedDict(), "V": collections.OrderedDict()}
    ost, ktora = None, None
    with pdfplumber.open(SRC / plik) as pdf:
        for nr, pg in enumerate(pdf.pages, 1):
            glowa = (pg.extract_text() or "")[:500]
            if m := re.search(r"Klucze przejścia \(powiązań\) PKD (2007|2025)\s*-\s*PKD", glowa, re.I):
                nowa = "IV" if m[1] == "2007" else "V"
                if nowa != ktora:
                    ost, ktora = None, nowa
            if not ktora:
                continue
            baza = kier[ktora]
            for tab in pg.extract_tables():
                for r in tab:
                    if len(r) != 15:
                        continue
                    z, nz, do, nd, zak, ile, dom = ((r[i] or "").strip() for i in (0, 3, 6, 9, 12, 13, 14))
                    if z.startswith("*") and not do or zak == "Zakres" or "Symbol" in (r[1] or "") or nz == "Nazwa grupowania":
                        continue  # nagłówek tabeli
                    if not z and not do:
                        if ost and (nz or nd or zak):
                            ost["nz"] += "\n" + nz
                            ost["zak"] += "\n" + zak
                        continue
                    if not (KOD.fullmatch(z) and KOD.fullmatch(do)):
                        ost = None  # sekcja, dział albo kod bez powiązania
                        if KOD.search(z) or KOD.search(do):
                            print(f"UWAGA strona {nr}: niepełny wiersz {z!r} {do!r}")
                        continue
                    if (z, do) in baza:
                        raise SystemExit(f"strona {nr}: powtórzone powiązanie {z} {do}")
                    ost = baza[z, do] = {"zak": zak, "ile": ile, "dom": dom, "nz": nz, "str": nr}
    return kier["IV"], kier["V"]


def klucze() -> dict:
    """Osobny plik kluczy, do kontroli. Wiersz przecięty stroną nie ma kodu 2007 – zostaje None."""
    wyn: dict = {}
    grupa = 0
    with pdfplumber.open(SRC / "klucze.pdf") as pdf:
        start = False
        for nr, pg in enumerate(pdf.pages, 1):
            start = start or "Nazwa PKD 2025" in (pg.extract_text() or "")
            if not start:
                continue
            for tab in pg.find_tables():
                for wiersz, r in zip(tab.rows, tab.extract()):
                    if len(r) != 6 or not KOD.fullmatch((r[2] or "").strip()):
                        continue
                    if wiersz.cells[0] is not None:
                        grupa += 1
                        m = KOD.search(r[0] or "")
                        wyn[grupa] = {"kod": m[0] if m else None, "str": nr, "do": []}
                    wyn[grupa]["do"].append([r[2].strip(), int(re.findall(r"\d+", r[4])[-1]), "TAK" in (r[5] or "")])
    return wyn


def zakres(t: str) -> list[list]:
    return punkty([(l.strip(), 0) for l in t.split("\n") if l.strip()])


def wyciagnij() -> dict:
    """Odczyt PDF-ów trwa kilka minut, więc wynik surowy jest odkładany obok nich."""
    return {
        "k07": wyjasnienia("pkd2007.pdf", "Wyjaśnienia PKD-2007"),
        "k25": wyjasnienia("pkd2025.pdf", "Wyjaśnienia do PKD 2025"),
        **{nazwa: [[z, d, w] for (z, d), w in s.items()] for nazwa, s in zip(("iv", "v"), sekcje())},
        "klucze": list(klucze().values()),
    }


def przejscia(wiersze: list) -> dict:
    """{kod: [[kod docelowy, czy domyślny, zakres]]}, domyślny pierwszy."""
    wyn: dict = {}
    for z, do, w in wiersze:
        wyn.setdefault(z, []).append([do, 1 if w["dom"] else 0, zakres(w["zak"])])
    for lista in wyn.values():
        lista.sort(key=lambda c: (-c[1], c[0]))
    return dict(sorted(wyn.items()))


def main() -> None:
    surowe = wyciagnij()
    (SRC / "surowe.json").write_text(json.dumps(surowe, ensure_ascii=False), encoding="utf-8")
    zloz(surowe)


def zloz(surowe: dict) -> None:
    popr = json.loads((ROOT / "tools" / "data" / "overrides.json").read_text(encoding="utf-8"))
    k07, k25 = surowe["k07"], surowe["k25"]
    for kod in popr["usun07"]:
        k07.pop(kod, None)
    for kod, w in popr["opisy07"].items():
        k07[kod] = {"n": w["n"], "ob": w["ob"], "no": w["no"]}
    odw = popr["odwolania07"]
    for kod, nowy in odw["na"].items():
        for p in k07[kod]["no"]:
            p[1] = p[1].replace(odw["z"], nowy)
    wynik = {
        "k07": dict(sorted(k07.items())), "k25": dict(sorted(k25.items())),
        "p07": przejscia(surowe["iv"]), "p25": przejscia(surowe["v"]),
        "uwagi25": popr["uwagi25"],
    }
    (ROOT / "data" / "pkd.json").write_text(
        json.dumps(wynik, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")
    print({k: len(w) for k, w in wynik.items()})


if __name__ == "__main__":
    main()
