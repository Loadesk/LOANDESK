export const GUJARAT_CITIES = [
  "Adipur",
  "Ahmedabad",
  "Amreli",
  "Anand",
  "Anjar",
  "Ankleshwar",
  "Aravalli",
  "Bagasara",
  "Balasinor",
  "Bardoli",
  "Bavla",
  "Bharuch",
  "Bhavnagar",
  "Bhuj",
  "Bilimora",
  "Borsad",
  "Botad",
  "Chaklasi",
  "Chhota Udepur",
  "Chotila",
  "Dabhoi",
  "Dahod",
  "Dakor",
  "Deesa",
  "Dehgam",
  "Devbhoomi Dwarka",
  "Dhandhuka",
  "Dhanera",
  "Dholka",
  "Dhoraji",
  "Dhrangadhra",
  "Dhrol",
  "Dwarka",
  "Gandevi",
  "Gandhidham",
  "Gandhinagar",
  "Gariadhar",
  "Gir Somnath",
  "Godhra",
  "Gondal",
  "Halol",
  "Halvad",
  "Himmatnagar",
  "Idar",
  "Jafrabad",
  "Jamjodhpur",
  "Jamkhambhalia",
  "Jamnagar",
  "Jasdan",
  "Jetpur",
  "Junagadh",
  "Kadi",
  "Kalavad",
  "Kalol",
  "Kapadvanj",
  "Karjan",
  "Keshod",
  "Khambhat",
  "Kheda",
  "Khedbrahma",
  "Kodinar",
  "Kutiyana",
  "Lathi",
  "Limbdi",
  "Lunawada",
  "Mahemdavad",
  "Mahuva",
  "Manavadar",
  "Mandvi",
  "Mangrol",
  "Mansa",
  "Mehsana",
  "Modasa",
  "Morbi",
  "Mundra",
  "Nadiad",
  "Navsari",
  "Okha",
  "Padra",
  "Palanpur",
  "Palitana",
  "Pardi",
  "Patan",
  "Petlad",
  "Porbandar",
  "Prantij",
  "Radhanpur",
  "Rajkot",
  "Rajpipla",
  "Rajula",
  "Ranavav",
  "Rapar",
  "Sabarkantha",
  "Salaya",
  "Sanand",
  "Savarkundla",
  "Savli",
  "Shapar",
  "Sidhpur",
  "Sihor",
  "Sojitra",
  "Somnath",
  "Songadh",
  "Surendranagar",
  "Talaja",
  "Tankara",
  "Thangadh",
  "Tharad",
  "Umbergaon",
  "Umreth",
  "Una",
  "Unjha",
  "Upleta",
  "Vadnagar",
  "Vadodara",
  "Vallabh Vidyanagar",
  "Valsad",
  "Vapi",
  "Veraval",
  "Vijapur",
  "Viramgam",
  "Visnagar",
  "Vyara",
  "Wadhwan",
  "Wankaner",
] as const;

export const EXTRA_METRO_CITIES = ["Mumbai", "Pune"] as const;

export const COVERAGE_RANGE_OPTIONS = [
  "",
  "Near 25 KM",
  "Near 50 KM",
  "Near 75 KM",
  "Near 100 KM",
  "Near 150 KM",
  "Up to 50 KM",
  "Up to 75 KM",
  "Up to 100 KM",
] as const;

const GUJARAT_CITY_LOWER_SET = new Set<string>(
  GUJARAT_CITIES.map((c) => c.toLowerCase())
);

export function isGujaratCity(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  if (!normalized) return false;
  return GUJARAT_CITY_LOWER_SET.has(normalized);
}

const RANGE_SUFFIX_REGEX =
  /\s+(?:near|up\s*to|upto|within|around|range)\s+\d+(?:\.\d+)?\s*km$/i;

export function extractCoverageBaseCity(entry: string): string {
  return entry.trim().replace(RANGE_SUFFIX_REGEX, "").trim();
}

export function extractCoverageRange(entry: string): string {
  const match = entry.trim().match(RANGE_SUFFIX_REGEX);
  return match ? match[0].trim() : "";
}

export function formatCoverageEntry(city: string, range: string): string {
  const cleanCity = city.trim();
  const cleanRange = range.trim();
  if (!cleanCity) return "";
  return cleanRange ? `${cleanCity} ${cleanRange}` : cleanCity;
}

export function parseCoverageAreas(raw: string): string[] {
  if (!raw || !raw.trim()) return [];
  const parts = raw
    .split(/[,/]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const seen = new Set<string>();
  const unique: string[] = [];
  for (const p of parts) {
    const key = p.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      unique.push(p);
    }
  }
  return unique;
}

export function joinCoverageAreas(items: string[]): string {
  return items
    .map((s) => s.trim())
    .filter(Boolean)
    .join(", ");
}

export function upsertCoverageArea(
  existing: string[],
  city: string,
  range: string
): string[] {
  const cleanCity = city.trim();
  if (!cleanCity) return existing;
  const formatted = formatCoverageEntry(cleanCity, range);
  const targetBase = cleanCity.toLowerCase();

  // If selecting a specific city while Pan India or All Gujarat is alone, replace only if user explicitly clears;
  // otherwise update an existing matching city's range or append it cleanly.
  const idx = existing.findIndex(
    (item) => extractCoverageBaseCity(item).toLowerCase() === targetBase
  );
  if (idx >= 0) {
    const next = [...existing];
    next[idx] = formatted;
    return next;
  }
  return [...existing, formatted];
}
