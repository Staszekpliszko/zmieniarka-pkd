"""Kontroluje data/pkd.json względem źródeł i zapisuje data/raport.md. Błąd = kod wyjścia 1."""
import json
import pathlib
import re
import sys

sys.stdout.reconfigure(encoding="utf-8")
ROOT = pathlib.Path(__file__).resolve().parents[2]
d = json.loads((ROOT / "data" / "pkd.json").read_text(encoding="utf-8"))
s = json.loads((ROOT / "data" / "source" / "surowe.json").read_text(encoding="utf-8"))
popr = json.loads((ROOT / "tools" / "data" / "overrides.json").read_text(encoding="utf-8"))
wyniki: list[tuple[bool, str, str]] = []


def test(nazwa: str, zle, info: str = "") -> None:
    wyniki.append((not zle, nazwa, info if not zle else str(list(zle)[:10])))


norm = lambda t: re.sub(r"\W+", "", t).lower()
k07, k25, p07, p25 = d["k07"], d["k25"], d["p07"], d["p25"]
test("656 kodów PKD 2007 (liczba podawana przez GUS)", [] if len(k07) == 656 else [len(k07)])
test("728 kodów PKD 2025 (liczba podawana przez GUS)", [] if len(k25) == 728 else [len(k25)])
test("Każdy kod PKD 2007 ma odpowiednik", set(k07) ^ set(p07))
test("Każdy kod PKD 2025 ma odpowiednik, poza opisanymi wyjątkami", (set(k25) ^ set(p25)) ^ set(d["uwagi25"]), "wyjątek: " + ", ".join(d["uwagi25"]))
for nazwa, sek, p in (("2007→2025", s["iv"], p07), ("2025→2007", s["v"], p25)):
    test(f"{nazwa}: liczba odpowiedników równa liczbie podanej przez GUS", {z for z, _, w in sek if w["ile"] != str(len(p[z]))}, f"{len(sek)} powiązań")
    test(f"{nazwa}: przy podziale dokładnie jeden kod domyślny", [z for z, c in p.items() if sum(x[1] for x in c) != (len(c) > 1)], f"{sum(len(c) > 1 for c in p.values())} podziałów")
    puste = {(z, x[0]) for z, c in p.items() for x in c if not x[2]}
    test(f"{nazwa}: zakres pusty tylko tam, gdzie pusty jest w PDF", puste ^ {(z, x) for z, x, w in sek if not w["zak"].strip()}, f"{len(puste)} bez zakresu")
a = {(z, x[0]) for z, c in p07.items() for x in c}
b = {(x[0], z) for z, c in p25.items() for x in c}
test("Oba kierunki są lustrzane", a ^ b)

URWANE = re.compile(r"([:(—-]|\b(i|w|z|lub|oraz|do|na|dla|o))$")  # sam przecinek na końcu zdarza się w oryginale
test("Żaden zakres nie urywa się w pół zdania", [(z, x[0]) for p in (p07, p25) for z, c in p.items() for x in c if x[2] and URWANE.search(x[2][-1][1])])
test("Żaden opis nie urywa się w pół zdania", [(x, l[-1][1][-50:]) for k in (k07, k25) for x, w in k.items() for l in (w["ob"], w["no"]) if l and URWANE.search(l[-1][1])])

# Osobny plik kluczy: ta sama kolejność wierszy, więc porównujemy ciągi.
A = [(z, x, int(w["ile"]), bool(w["dom"])) for z, x, w in s["iv"]]
B = [tuple(x) for k in s["klucze"] for x in k["do"]]
rozne = {z for (z, x, n, t), (y, m, u) in zip(A, B) if (x, n) != (y, m) or (n > 1 and t != u)}
if len(A) != len(B):
    rozne.add("inna liczba wierszy")
test("Zgodność z osobnym plikiem kluczy GUS, poza opisanymi rozbieżnościami", rozne ^ set(popr["rozbieznosciKluczy"]), "rozbieżność: " + ", ".join(popr["rozbieznosciKluczy"]))

roznice = []
for rok, k, sek, pole in (("2007", k07, s["iv"], "nz"), ("2025", k25, s["v"], "nz")):
    test(f"PKD {rok}: każdy kod ma nazwę", [x for x, w in k.items() if len(w["n"]) < 5])
    nazwy: dict = {}
    for z, _, w in sek:
        nazwy.setdefault(z, []).append(w[pole])
    # nazwa w tabeli bywa ucięta końcem strony, więc wystarczy zgodny początek
    roznice += [(rok, x, k[x]["n"], n[0].replace("\n", " ")) for x, n in nazwy.items()
                if not any(norm(k[x]["n"]).startswith(norm(m)) and norm(m) for m in n)]
teksty = [(x, p[1]) for k in (k07, k25) for x, w in k.items() for p in [[0, w["n"]], *w["ob"], *w["no"]]]
teksty += [(z, t[1]) for p in (p07, p25) for z, c in p.items() for x in c for t in x[2]]
test("Brak śmieci po odczycie PDF", [(x, t[:40]) for x, t in teksty if re.search(r"[\uf000-\uf8ff\ufffd]|\(cid:|Wyjaśnienia (do )?PKD|Dziennik Ustaw", t)], f"{len(teksty)} tekstów")
test("Wyłączenia nie trafiły do części „Obejmuje”", [(x, p[1][:60]) for k in (k07, k25) for x, w in k.items() for p in w["ob"] if re.search(r"(^|\. )Pod\w+( ta)? .{0,25}\bnie obejmuje", p[1])])

# Działy, grupy i klasy
n07, n25 = d["n07"], d["n25"]
lit = lambda t: norm(t).translate(str.maketrans("ąćęłńóśźż", "acelnoszz"))
rozn = []
for rok, k, n, p, sch, dz in (("2007", k07, n07, p07, s["s07"], s["dz07"]), ("2025", k25, n25, p25, s["s25"], s["dz25"])):
    klasy = [x[:5] for x in k]
    chce = {x[:2] for x in k} | {x[:4] for x in k} | {x for x in klasy if klasy.count(x) > 1}
    test(f"PKD {rok}: komplet nazw działów, grup i klas", chce ^ set(n), f"{len(n)} nazw")
    test(f"PKD {rok}: schemat ma te same podklasy co opisy", {x for x in sch if len(x) == 7} ^ set(k) ^ (set(popr["usun07"]) | set(popr["opisy07"]) if rok == "2007" else set()), "93.29.A i 93.29.B doszły w 2020 r." if rok == "2007" else "")
    test(f"PKD {rok}: nazwy działów, grup i klas nie są ucięte", [(x, w) for x, w in n.items() if len(w) < 5 or URWANE.search(w)])
    policz = {}
    for x, c in p.items():
        policz.setdefault(x[:2], set()).update(y[0][:2] for y in c)
    test(f"PKD {rok}: przejścia działów wyliczone z podklas zgodne z tabelą GUS", [x for x in set(policz) | set(dz) if policz.get(x) != set(dz.get(x, {}).get("do", []))], f"{len(dz)} działów")
    test(f"PKD {rok}: liczba odpowiedników działu zgodna z podaną przez GUS", [x for x, w in dz.items() if w["ile"] != str(len(set(w["do"])))])
    rozn += [(rok, x, n[x], w["nz"]) for x, w in dz.items() if norm(n[x]) != norm(w["nz"])]
    rozn += [(rok, x, sch[x], w["n"]) for x, w in k.items() if x in sch and lit(sch[x]) != lit(w["n"])]
bez = {rok: [x for x, w in k.items() if not w["ob"] and not w["no"]] for rok, k in (("2007", k07), ("2025", k25))}

ok = all(w[0] for w in wyniki)
L = ["# Raport z danych PKD", "", "Plik tworzy `tools/data/check.py`.", "", "## Kontrole", ""]
L += [f"- {'PASS' if w[0] else 'FAIL'} — {w[1]}" + (f" ({w[2]})" if w[2] else "") for w in wyniki]
L += ["", "## Poprawki i wyjątki", ""]
L += [f"- `{x}` (PKD 2007): opis z {w['zrodlo']}" for x, w in popr["opisy07"].items()]
L += [f"- `{x}` (PKD 2007): {w}" for x, w in popr["usun07"].items()]
L += [f"- `{x}` (PKD 2007): poprawiona literówka w nazwie ze schematu GUS" for x in popr["nazwy07"]]
L += [f"- odwołania do `{popr['odwolania07']['z']}` w opisach {', '.join(popr['odwolania07']['na'])}: {popr['odwolania07']['zrodlo']}"]
L += [f"- `{x}` (PKD 2025): {w}" for x, w in popr["uwagi25"].items()]
L += [f"- `{x}`: {w}" for x, w in popr["rozbieznosciKluczy"].items()]
L += ["", "## Nazwy różniące się między opisem a tabelą kluczy", "", "Program pokazuje nazwę z opisu.", ""]
L += [f"- `{x}` PKD {r}: „{m}” / w tabeli „{n}”" for r, x, m, n in roznice] or ["- brak"]
L += ["", "## Nazwy w schemacie różniące się od tabeli kluczy (działy) lub opisów (podklasy)", ""]
L += [f"- `{x}` PKD {r}: „{m}” / „{o}”" for r, x, m, o in rozn] or ["- brak"]
L += ["", "## Kody bez opisu w źródle GUS", "", "GUS podaje dla nich tylko nazwę.", ""]
L += [f"- PKD {r} ({len(x)}): {', '.join(x)}" for r, x in bez.items()]
(ROOT / "data" / "raport.md").write_text("\n".join(L) + "\n", encoding="utf-8")
print("\n".join(L))
sys.exit(0 if ok else 1)
