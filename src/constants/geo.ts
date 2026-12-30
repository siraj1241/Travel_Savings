/** Shared geography reference data — used by search widgets and the server seed. */

export interface City {
  name: string;
  state: string;
  code: string;
}

export const CITIES: City[] = [
  { name: "Bangalore", state: "Karnataka", code: "BLR" },
  { name: "Chennai", state: "Tamil Nadu", code: "MAA" },
  { name: "Hyderabad", state: "Telangana", code: "HYD" },
  { name: "Mumbai", state: "Maharashtra", code: "BOM" },
  { name: "Pune", state: "Maharashtra", code: "PNQ" },
  { name: "Delhi", state: "Delhi", code: "DEL" },
  { name: "Jaipur", state: "Rajasthan", code: "JAI" },
  { name: "Goa", state: "Goa", code: "GOI" },
  { name: "Coorg", state: "Karnataka", code: "COD" },
  { name: "Mysore", state: "Karnataka", code: "MYS" },
  { name: "Kochi", state: "Kerala", code: "COK" },
  { name: "Kolkata", state: "West Bengal", code: "CCU" },
  { name: "Ahmedabad", state: "Gujarat", code: "AMD" },
  { name: "Udaipur", state: "Rajasthan", code: "UDR" },
  { name: "Ooty", state: "Tamil Nadu", code: "OTY" },
  { name: "Tirupati", state: "Andhra Pradesh", code: "TPTY" },
  { name: "Vijayawada", state: "Andhra Pradesh", code: "VGA" },
  { name: "Madurai", state: "Tamil Nadu", code: "IXM" },
  { name: "Pondicherry", state: "Puducherry", code: "PDY" },
  { name: "Visakhapatnam", state: "Andhra Pradesh", code: "VTZ" },
  { name: "Lucknow", state: "Uttar Pradesh", code: "LKO" },
  { name: "Varanasi", state: "Uttar Pradesh", code: "VNS" },
  { name: "Indore", state: "Madhya Pradesh", code: "IDR" },
  { name: "Nagpur", state: "Maharashtra", code: "NAG" },
];

export interface Station {
  code: string;
  name: string;
  city: string;
}

export const STATIONS: Station[] = [
  { code: "SBC", name: "KSR Bengaluru City Jn", city: "Bangalore" },
  { code: "MAS", name: "MGR Chennai Central", city: "Chennai" },
  { code: "CSMT", name: "Mumbai CSMT", city: "Mumbai" },
  { code: "LTT", name: "Lokmanya Tilak Terminus", city: "Mumbai" },
  { code: "NDLS", name: "New Delhi", city: "Delhi" },
  { code: "SC", name: "Secunderabad Jn", city: "Hyderabad" },
  { code: "PUNE", name: "Pune Jn", city: "Pune" },
  { code: "JP", name: "Jaipur Jn", city: "Jaipur" },
  { code: "MAO", name: "Madgaon Jn", city: "Goa" },
  { code: "MYS", name: "Mysore Jn", city: "Mysore" },
  { code: "ERS", name: "Ernakulam Jn", city: "Kochi" },
  { code: "HWH", name: "Howrah Jn", city: "Kolkata" },
  { code: "ADI", name: "Ahmedabad Jn", city: "Ahmedabad" },
  { code: "LKO", name: "Lucknow Charbagh", city: "Lucknow" },
  { code: "BVI", name: "Borivali", city: "Mumbai" },
];

export interface Airport {
  code: string;
  name: string;
  city: string;
}

export const AIRPORTS: Airport[] = [
  { code: "BLR", name: "Kempegowda International", city: "Bangalore" },
  { code: "MAA", name: "Chennai International", city: "Chennai" },
  { code: "BOM", name: "Chhatrapati Shivaji Maharaj Intl", city: "Mumbai" },
  { code: "DEL", name: "Indira Gandhi International", city: "Delhi" },
  { code: "HYD", name: "Rajiv Gandhi International", city: "Hyderabad" },
  { code: "PNQ", name: "Pune International", city: "Pune" },
  { code: "GOI", name: "Dabolim / Manohar Intl", city: "Goa" },
  { code: "CCU", name: "Netaji Subhas Chandra Bose Intl", city: "Kolkata" },
  { code: "AMD", name: "Sardar Vallabhbhai Patel Intl", city: "Ahmedabad" },
  { code: "JAI", name: "Jaipur International", city: "Jaipur" },
  { code: "COK", name: "Cochin International", city: "Kochi" },
  { code: "IXB", name: "Bagdogra International", city: "Darjeeling" },
];

export const CITY_NAMES = CITIES.map((c) => c.name);
export const STATION_CODES = STATIONS.map((s) => s.code);
export const AIRPORT_CODES = AIRPORTS.map((a) => a.code);

export function cityByCode(code: string): string | undefined {
  return CITIES.find((c) => c.code === code)?.name;
}
export function stationByCode(code: string): Station | undefined {
  return STATIONS.find((s) => s.code === code);
}
export function airportByCode(code: string): Airport | undefined {
  return AIRPORTS.find((a) => a.code === code);
}
