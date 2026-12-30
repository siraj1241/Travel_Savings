import type { BusSchedule } from "@/types";

/**
 * Bus inventory seed — operators, coaches and daily recurring schedules.
 * Seat occupancy per departure is materialized deterministically in the
 * repository (see bus repository), so availability is always realistic
 * and consistent for a given date.
 */

const op = (id: string, name: string, rating: number, ratingCount: number) => ({
  id,
  name,
  rating,
  ratingCount,
});

export function buildBusSchedules(): BusSchedule[] {
  const operators = [
    op("op_vrl", "VRL Travels", 4.4, 12480),
    op("op_srs", "SRS Travels", 4.1, 8934),
    op("op_orange", "Orange Tours & Travels", 4.3, 15602),
    op("op_zing", "Zingbus Plus", 4.2, 7410),
    op("op_neeta", "Neeta Tours", 3.9, 5123),
    op("op_intrcity", "IntrCity SmartBus", 4.5, 20876),
    op("op_ksrtc", "KSRTC Airavat", 4.0, 32105),
  ];

  const raw: Array<{
    id: string;
    operator: string;
    busType: string;
    from: string;
    to: string;
    dep: string;
    arr: string;
    fare: number;
    totalSeats: number;
    amenities: string[];
    liveTracking?: boolean;
  }> = [
    { id: "bs_blr_chn_01", operator: "op_vrl", busType: "AC Sleeper (2+1)", from: "Bangalore", to: "Chennai", dep: "22:30", arr: "05:45", fare: 899, totalSeats: 36, amenities: ["Live tracking", "Charging point", "Blanket", "Water bottle"], liveTracking: true },
    { id: "bs_blr_chn_02", operator: "op_orange", busType: "AC Seater / Sleeper", from: "Bangalore", to: "Chennai", dep: "23:15", arr: "06:30", fare: 799, totalSeats: 40, amenities: ["Charging point", "Reading light", "Water bottle"], liveTracking: true },
    { id: "bs_blr_chn_03", operator: "op_ksrtc", busType: "Volvo AC Seater (2+2)", from: "Bangalore", to: "Chennai", dep: "07:00", arr: "14:00", fare: 750, totalSeats: 44, amenities: ["Charging point", "Snacks"] },
    { id: "bs_blr_hyd_01", operator: "op_vrl", busType: "AC Sleeper (2+1)", from: "Bangalore", to: "Hyderabad", dep: "21:45", arr: "07:30", fare: 1150, totalSeats: 36, amenities: ["Live tracking", "Blanket", "Charging point", "Emergency exit"], liveTracking: true },
    { id: "bs_blr_mys_01", operator: "op_ksrtc", busType: "Non-AC Seater (3+2)", from: "Bangalore", to: "Mysore", dep: "08:30", arr: "12:00", fare: 310, totalSeats: 50, amenities: ["Newspaper"] },
    { id: "bs_blr_goa_01", operator: "op_srs", busType: "AC Seater / Sleeper", from: "Bangalore", to: "Goa", dep: "20:00", arr: "08:15", fare: 1299, totalSeats: 40, amenities: ["Charging point", "Blanket", "Water bottle", "Live tracking"], liveTracking: true },
    { id: "bs_mum_pun_01", operator: "op_neeta", busType: "Volvo AC Seater (2+2)", from: "Mumbai", to: "Pune", dep: "07:30", arr: "11:30", fare: 550, totalSeats: 44, amenities: ["Charging point", "Snacks", "Water bottle"], liveTracking: true },
    { id: "bs_mum_pun_02", operator: "op_zing", busType: "AC Seater (2+2)", from: "Mumbai", to: "Pune", dep: "16:00", arr: "20:15", fare: 479, totalSeats: 40, amenities: ["Charging point", "Water bottle"] },
    { id: "bs_mum_goa_01", operator: "op_intrcity", busType: "Scania AC Sleeper", from: "Mumbai", to: "Goa", dep: "21:30", arr: "08:00", fare: 1399, totalSeats: 32, amenities: ["Live tracking", "Blanket", "Charging point", "Personal reading light"], liveTracking: true },
    { id: "bs_del_jai_01", operator: "op_zing", busType: "AC Seater / Sleeper", from: "Delhi", to: "Jaipur", dep: "22:00", arr: "04:30", fare: 649, totalSeats: 40, amenities: ["Charging point", "Water bottle", "Blanket"] },
    { id: "bs_del_jai_02", operator: "op_srs", busType: "Volvo AC Seater", from: "Delhi", to: "Jaipur", dep: "06:30", arr: "12:45", fare: 699, totalSeats: 44, amenities: ["Charging point", "Snacks"] },
    { id: "bs_chn_mad_01", operator: "op_orange", busType: "AC Seater (2+2)", from: "Chennai", to: "Madurai", dep: "22:45", arr: "06:15", fare: 780, totalSeats: 40, amenities: ["Charging point", "Blanket"] },
    { id: "bs_blr_tpty_01", operator: "op_ksrtc", busType: "Non-AC Seater (2+2)", from: "Bangalore", to: "Tirupati", dep: "06:00", arr: "12:30", fare: 399, totalSeats: 46, amenities: ["Water bottle"] },
    { id: "bs_hyd_vja_01", operator: "op_intrcity", busType: "AC Seater (2+2)", from: "Hyderabad", to: "Vijayawada", dep: "09:15", arr: "15:45", fare: 689, totalSeats: 40, amenities: ["Charging point", "Snacks"], liveTracking: true },
    { id: "bs_blr_coo_01", operator: "op_vrl", busType: "AC Seater / Sleeper", from: "Bangalore", to: "Coorg", dep: "22:00", arr: "06:00", fare: 850, totalSeats: 36, amenities: ["Charging point", "Blanket", "Live tracking"], liveTracking: true },
    { id: "bs_mum_ahm_01", operator: "op_neeta", busType: "AC Sleeper (2+1)", from: "Mumbai", to: "Ahmedabad", dep: "23:00", arr: "07:00", fare: 999, totalSeats: 32, amenities: ["Blanket", "Charging point"] },
  ];

  return raw.map((r) => {
    const opInfo = operators.find((o) => o.id === r.operator)!;
    const [dh, dm] = r.dep.split(":").map(Number);
    const [ah, am] = r.arr.split(":").map(Number);
    let duration = ah * 60 + am - (dh * 60 + dm);
    if (duration < 0) duration += 1440;
    return {
      id: r.id,
      operator: opInfo,
      busType: r.busType,
      busClass: r.busType.includes("Non-AC") ? "NON_AC" : r.busType.includes("Sleeper") ? "SLEEPER" : "SEATER",
      from: r.from,
      to: r.to,
      departureTime: r.dep,
      arrivalTime: r.arr,
      durationMinutes: duration,
      fare: r.fare,
      seatsAvailable: r.totalSeats,
      totalSeats: r.totalSeats,
      amenities: r.amenities,
      liveTracking: Boolean(r.liveTracking),
      cancellationPolicy: "Free cancellation up to 24h before departure",
    } satisfies BusSchedule;
  });
}

export const BUS_BOARDING_POINTS: Record<string, { name: string; address: string }[]> = {
  bs_blr_chn_01: [
    { name: "Madiwala Checkpost", address: "Hosur Rd, near Total Mall, Madiwala" },
    { name: "Kalasipalyam", address: "Kalasipalyam main bus stand, Old Bangalore" },
    { name: "Electronic City", address: "Neeladri Road, Phase 1, Electronic City" },
  ],
  bs_blr_chn_02: [
    { name: "Silk Board", address: "Central Silk Board junction, BTM Layout" },
    { name: "Hebbal", address: "Hebbal flyover, Bellary Road" },
  ],
};

export const BUS_DROPPING_POINTS: Record<string, { name: string; address: string }[]> = {
  bs_blr_chn_01: [
    { name: "Koyambedu", address: "CMBT, Koyambedu Omni bus terminus" },
    { name: "Guindy", address: "Guindy bus stop, GST Road" },
  ],
  bs_blr_chn_02: [
    { name: "Perungalathur", address: "GST Road, Perungalathur" },
    { name: "Tambaram", address: "Tambaram SAN, GST Road" },
  ],
};
