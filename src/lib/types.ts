export type Rok = '2007' | '2025';

/** [poziom, tekst]: 0 = akapit, 1 = punkt, 2 = podpunkt. */
export type Punkt = [number, string];

export interface Opis {
  n: string;
  ob: Punkt[];
  no: Punkt[];
}

/** [kod docelowy, 1 gdy domyślny wg GUS, zakres]. Domyślny jest zawsze pierwszy. */
export type Przejscie = [string, 0 | 1, Punkt[]];

export interface Dane {
  k07: Record<string, Opis>;
  k25: Record<string, Opis>;
  /** Nazwy działów, grup i klas z więcej niż jedną podklasą. */
  n07: Record<string, string>;
  n25: Record<string, string>;
  p07: Record<string, Przejscie[]>;
  p25: Record<string, Przejscie[]>;
  uwagi25: Record<string, string>;
}

export interface Pozycja {
  k: string;
  n: string;
}

export type Poziom = 'dział' | 'grupa' | 'klasa' | 'podklasa';

/** Odpowiednik działu, grupy lub klasy razem z podklasami, które do niego przechodzą. */
export interface CelPoziomu {
  k: string;
  n: string;
  z: { k: string; n: string; do: string[] }[];
}

/** Pozycja odczytana z wklejonego tekstu. */
export interface Wpis {
  kod: string;
  /** Rok rozpoznany po nazwie albo dlatego, że kod jest tylko w jednej klasyfikacji. */
  rok: Rok | null;
  znany: boolean;
  wykreslony: 'nie' | 'tak' | 'sprawdź';
}
