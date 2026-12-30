import type { FlightSchedule } from "@/types";

/**
 * Flight inventory seed — modelled on a GDS-style provider response
 * until a real flight provider (Amadeus/Travelsky-style) is connected.
 * Fares include a base + tax split; seat maps exist where airlines
 * support seat selection.
 */

const airline = (name: string, code: string, seatSelection: boolean) => ({
  name,
  code,
  seatSelectionSupported: seatSelection,
  baggage: { cabin: "7 kg", checkIn: "15 kg" },
});

export function buildFlightSchedules(): FlightSchedule[] {
  const indigo = airline("IndiGo", "6E", true);
  const vistara = airline("Vistara", "UK", true);
  const airindia = airline("Air India", "AI", true);
  const spicejet = airline("SpiceJet", "SG", false);
  const akasa = airline("Akasa Air", "QP", true);

  const mk = (
    id: string,
    al: ReturnType<typeof airline>,
    flightNumber: string,
    from: string,
    to: string,
    fromCode: string,
    toCode: string,
    departure: string,
    arrival: string,
    durationMinutes: number,
    stops: number,
    via: string | null,
    economyBase: number,
    seatsLeft: number,
    businessBase?: number,
  ): FlightSchedule => ({
    id,
    airline: al.name,
    airlineCode: al.code,
    flightNumber,
    from,
    to,
    fromCode,
    toCode,
    departureTime: departure,
    arrivalTime: arrival,
    durationMinutes,
    stops,
    via,
    cabinClasses: businessBase ? ["ECONOMY", "PREMIUM_ECONOMY", "BUSINESS"] : ["ECONOMY", "PREMIUM_ECONOMY"],
    fare: {
      ECONOMY: {
        base: economyBase,
        taxes: Math.round(economyBase * 0.18),
        total: economyBase + Math.round(economyBase * 0.18),
        seatsLeft,
      },
      ...(businessBase
        ? {
            PREMIUM_ECONOMY: {
              base: Math.round(economyBase * 1.4),
              taxes: Math.round(economyBase * 1.4 * 0.18),
              total: Math.round(economyBase * 1.4 * 1.18),
              seatsLeft: Math.max(seatsLeft - 8, 2),
            },
            BUSINESS: {
              base: businessBase,
              taxes: Math.round(businessBase * 0.18),
              total: businessBase + Math.round(businessBase * 0.18),
              seatsLeft: 4,
            },
          }
        : {
            PREMIUM_ECONOMY: {
              base: Math.round(economyBase * 1.4),
              taxes: Math.round(economyBase * 1.4 * 0.18),
              total: Math.round(economyBase * 1.4 * 1.18),
              seatsLeft: Math.max(seatsLeft - 6, 2),
            },
          }),
    },
    seatsAvailable: seatsLeft > 0,
    baggage: al.baggage,
    seatSelectionSupported: al.seatSelectionSupported,
  });

  return [
    mk("fl_blr_maa_01", indigo, "6E-218", "Bangalore", "Chennai", "BLR", "MAA", "06:05", "07:20", 75, 0, null, 2890, 9),
    mk("fl_blr_maa_02", airindia, "AI-804", "Bangalore", "Chennai", "BLR", "MAA", "15:45", "17:05", 80, 0, null, 3450, 6, 12500),
    mk("fl_blr_maa_03", spicejet, "SG-3412", "Bangalore", "Chennai", "BLR", "MAA", "21:10", "22:35", 85, 0, null, 2590, 4),
    mk("fl_blr_del_01", vistara, "UK-906", "Bangalore", "Delhi", "BLR", "DEL", "08:40", "11:35", 175, 0, null, 6490, 3, 18900),
    mk("fl_blr_del_02", indigo, "6E-6012", "Bangalore", "Delhi", "BLR", "DEL", "13:25", "16:20", 175, 0, null, 5890, 7),
    mk("fl_blr_del_03", akasa, "QP-1108", "Bangalore", "Delhi", "BLR", "DEL", "19:50", "22:45", 175, 0, null, 5390, 5),
    mk("fl_blr_bom_01", indigo, "6E-5532", "Bangalore", "Mumbai", "BLR", "BOM", "09:15", "11:10", 115, 0, null, 4290, 8),
    mk("fl_blr_bom_02", vistara, "UK-844", "Bangalore", "Mumbai", "BLR", "BOM", "18:05", "19:55", 110, 0, null, 4990, 4, 15200),
    mk("fl_blr_goi_01", indigo, "6E-6347", "Bangalore", "Goa", "BLR", "GOI", "11:40", "12:55", 75, 0, null, 3190, 12),
    mk("fl_blr_goi_02", spicejet, "SG-822", "Bangalore", "Goa", "BLR", "GOI", "07:05", "08:20", 75, 0, null, 3490, 5),
    mk("fl_bom_del_01", vistara, "UK-936", "Mumbai", "Delhi", "BOM", "DEL", "07:25", "09:35", 130, 0, null, 5990, 2, 17400),
    mk("fl_bom_del_02", indigo, "6E-515", "Mumbai", "Delhi", "BOM", "DEL", "17:20", "19:30", 130, 0, null, 4890, 9),
    mk("fl_del_jai_01", indigo, "6E-7123", "Delhi", "Jaipur", "DEL", "JAI", "10:30", "11:25", 55, 0, null, 2190, 14),
    mk("fl_del_jai_02", airindia, "AI-471", "Delhi", "Jaipur", "DEL", "JAI", "16:45", "17:40", 55, 0, null, 2690, 7, 9800),
    mk("fl_bom_goi_01", indigo, "6E-6281", "Mumbai", "Goa", "BOM", "GOI", "13:50", "15:05", 75, 0, null, 2890, 11),
    mk("fl_blr_hyd_01", akasa, "QP-1488", "Bangalore", "Hyderabad", "BLR", "HYD", "14:30", "15:50", 80, 0, null, 3290, 9),
    mk("fl_del_ccu_01", indigo, "6E-2716", "Delhi", "Kolkata", "DEL", "CCU", "20:10", "22:25", 135, 0, null, 5450, 6),
    mk("fl_blr_cok_01", airindia, "AI-588", "Bangalore", "Kochi", "BLR", "COK", "16:40", "17:55", 75, 0, null, 3250, 10),
  ];
}
