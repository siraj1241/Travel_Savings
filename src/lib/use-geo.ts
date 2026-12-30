"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";
import { CITIES, STATIONS, AIRPORTS } from "@/constants/geo";

/**
 * Geo options for the search widgets — fetched from /api/v1/geo, which
 * derives them from the synced OPEN DATA inventory (real train stations,
 * real airports, real cities). The static constants act only as an
 * offline fallback while the first request is in flight.
 */

export interface GeoOptions {
  cities: string[];
  stationLabels: string[];
  stationCodes: string[];
  airportLabels: string[];
  airportCodes: string[];
}

interface GeoResponse {
  cities: string[];
  stations: { code: string; name: string; city: string }[];
  airports: { code: string; name: string; city: string }[];
}

export function useGeo(): GeoOptions {
  const { data } = useQuery({
    queryKey: ["geo"],
    queryFn: () => api.get<GeoResponse>("/geo"),
    staleTime: 60 * 60 * 1000, // locations change rarely
  });

  return {
    cities: data?.cities?.length ? data.cities : CITIES.map((c) => c.name),
    stationLabels: data?.stations?.length ? data.stations.map((s) => `${s.city} (${s.code})`) : STATIONS.map((s) => `${s.city} (${s.code})`),
    stationCodes: data?.stations?.length ? data.stations.map((s) => s.code) : STATIONS.map((s) => s.code),
    airportLabels: data?.airports?.length ? data.airports.map((a) => `${a.city} (${a.code})`) : AIRPORTS.map((a) => `${a.city} (${a.code})`),
    airportCodes: data?.airports?.length ? data.airports.map((a) => a.code) : AIRPORTS.map((a) => a.code),
  };
}
