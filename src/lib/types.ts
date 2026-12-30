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
  p07: Record<string, Przejscie[]>;
  p25: Record<string, Przejscie[]>;
  uwagi25: Record<string, string>;
}

export interface Pozycja {
  k: string;
  n: string;
}
