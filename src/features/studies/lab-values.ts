/**
 * Números escritos en un informe. Sigue las reglas de `app/core/lab_values.py` de PHR-Back, que
 * interpreta lo que leyó la IA. Acá se usan solo para lo que el usuario corrige o agrega.
 */

type DecimalMark = "." | ",";

const NUMBER = String.raw`\d+(?:[.,]\d+)*`;
const FLAG = String.raw`(?:\*+|[↑↓]|\b[HLAB]\b)`;
const VALUE = new RegExp(
  String.raw`^(?:${FLAG}\s*)*([+-]?${NUMBER})\s*%?\s*(?:\(?${FLAG}\)?\s*)*$`,
);
const RANGE = new RegExp(
  String.raw`(?<![\d.,])(${NUMBER})\s*(?:-|a|hasta|y)\s*(${NUMBER})(?![\d.,]*\d)`,
  "i",
);
const UPPER = new RegExp(
  String.raw`(?:<=?|≤|(?:hasta|menor(?:es)?(?: o igual)?(?: (?:de|a|que))?|inferior a|máx(?:imo)?\.?))\s*(${NUMBER})`,
  "i",
);
const LOWER = new RegExp(
  String.raw`(?:>=?|≥|(?:desde|mayor(?:es)?(?: o igual)?(?: (?:de|a|que))?|superior a|mín(?:imo)?\.?))\s*(${NUMBER})`,
  "i",
);
// "Mayor a 19 años", "18 a 60 años": dice para quién es la referencia, no es parte del rango.
const AGE = new RegExp(
  String.raw`(?:(?:>=?|<=?|≥|≤|\b(?:de|desde|hasta|entre|mayor(?:es)?|menor(?:es)?|o igual|a|que))\s*)*(?<![\d.,])${NUMBER}(?:\s*(?:-|a|y|hasta)\s*${NUMBER})?\s*(?:años?|mes(?:es)?|días?)\b`,
  "gi",
);
// Más cifras que estas pierden precisión, y no existen en un análisis.
const MAX_DIGITS = 15;

function clean(text: string): string {
  return text.replace(/[−–—]/g, "-").replace(/\s+/g, " ").trim();
}

/** Separador decimal que delata un número, o `null` si no dice nada (1234 o 1.234). */
function decimalMarkOf(token: string): DecimalMark | null {
  const marks = token.match(/[.,]/g) as DecimalMark[] | null;
  const [first] = marks ?? [];
  if (!marks || !first) return null;
  if (new Set(marks).size === 2) return marks.at(-1) ?? null; // 1.234,5: el último es el decimal
  if (marks.length > 1) return first === "." ? "," : "."; // 4.850.000: el que se repite separa miles
  const [whole = "", decimals = ""] = token.split(first);
  // 1,28 y 0.950 solo pueden ser decimales; 1.234 puede ser las dos cosas.
  return decimals.length !== 3 || whole.length > 3 || whole.startsWith("0") ? first : null;
}

/** Separador decimal que usa todo el informe. `null` si no hay pistas o se contradicen. */
export function detectDecimalMark(texts: (string | null)[]): DecimalMark | null {
  const marks = new Set(
    texts
      .flatMap((text) => text?.match(new RegExp(NUMBER, "g")) ?? [])
      .map(decimalMarkOf)
      .filter((mark) => mark !== null),
  );
  const [mark = null] = marks;
  return marks.size === 1 ? mark : null;
}

function toNumber(token: string, reportMark: DecimalMark | null): number | null {
  if (token.replace(/\D/g, "").length > MAX_DIGITS) return null;
  // Sin pistas vale lo habitual acá: la coma es decimal y el punto separa miles.
  const mark = decimalMarkOf(token) ?? reportMark ?? ",";
  const thousands = mark === "," ? "." : ",";
  return Number(token.replaceAll(thousands, "").replace(mark, "."));
}

/** "< 0,5" o "Negativo" no son un número, y no se inventa uno. */
export function parseValue(printed: string, reportMark: DecimalMark | null): number | null {
  const [, text] = VALUE.exec(clean(printed)) ?? [];
  if (!text) return null;
  const value = toNumber(text.replace(/^[+-]/, ""), reportMark);
  return value !== null && text.startsWith("-") ? -value : value;
}

/** "6.800" admite dos lecturas: conviene mostrar cuál se tomó. */
export function hasTwoReadings(printed: string): boolean {
  const [, text] = VALUE.exec(clean(printed)) ?? [];
  return !!text && /[.,]/.test(text) && decimalMarkOf(text) === null;
}

export type ReferenceRange = { low: number | null; high: number | null };

/**
 * Una referencia con varios rangos (por sexo o edad) no se interpreta: elegir sería adivinar.
 * Si hay uno solo, la edad que lo acompaña ("Mayor a 19 años: 40 - 130") no cuenta.
 */
export function parseReference(
  printed: string,
  unit: string,
  reportMark: DecimalMark | null,
): ReferenceRange {
  let text = clean(printed);
  // "4 - 10 10^3/µL": la unidad tiene números.
  if (clean(unit)) text = text.replaceAll(clean(unit), " ");
  text = text.replaceAll("%", " ").replace(AGE, " "); // "70% - 130%"
  const count = text.match(new RegExp(NUMBER, "g"))?.length ?? 0;
  const parse = (token: string | undefined) => (token ? toNumber(token, reportMark) : null);

  if (count === 2) {
    const [, first, second] = RANGE.exec(text) ?? [];
    const low = parse(first);
    const high = parse(second);
    if (low !== null && high !== null && low <= high) return { low, high };
  }
  if (count === 1) {
    const [, upper] = UPPER.exec(text) ?? [];
    if (upper) return { low: null, high: parse(upper) };
    const [, lower] = LOWER.exec(text) ?? [];
    if (lower) return { low: parse(lower), high: null };
  }
  return { low: null, high: null };
}

const numberFormat = new Intl.NumberFormat("es-AR", {
  useGrouping: false,
  maximumFractionDigits: 10,
});

/** Sin separador de miles, para que no quede ninguna duda: "6800" o "6,8". */
export function formatNumber(value: number): string {
  return numberFormat.format(value);
}
