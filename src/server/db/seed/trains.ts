import type { TrainSchedule, TrainAvailability } from "@/types";

/**
 * Train inventory seed. NOTE: availability below is *indicative* —
 * it models what an IRCTC-style provider would return until a real
 * railway provider integration is connected (see
 * src/server/integrations/travel-providers/README notes in the repo docs).
 */

const cls = (
  code: string,
  name: string,
  fare: number,
  availability: TrainAvailability,
  seats: number,
) => ({ code, name, fare, availability, availableSeats: seats });

export function buildTrainSchedules(): TrainSchedule[] {
  const mk = (
    id: string,
    number: string,
    name: string,
    from: string,
    to: string,
    fromCode: string,
    toCode: string,
    dep: string,
    arr: string,
    durationMinutes: number,
    daysRunning: number[],
    classes: TrainSchedule["classes"],
    pantry: boolean,
    onTimeRating: number,
  ): TrainSchedule => ({
    id,
    number,
    name,
    from,
    to,
    fromCode,
    toCode,
    departureTime: dep,
    arrivalTime: arr,
    durationMinutes,
    daysRunning,
    classes,
    pantry,
    onTimeRating,
    indicative: true,
  });

  return [
    mk("tr_blr_chn_01", "12675", "Brindavan Express", "Bangalore", "Chennai", "SBC", "MAS", "07:50", "13:35", 345, [0, 1, 2, 3, 4, 5, 6], [cls("CC", "AC Chair Car", 705, "AVAILABLE", 42), cls("2S", "Second Sitting", 190, "AVAILABLE", 120)], true, 78),
    mk("tr_blr_chn_02", "12008", "Shatabdi Express", "Bangalore", "Chennai", "SBC", "MAS", "06:00", "11:00", 300, [0, 2, 4, 6], [cls("CC", "AC Chair Car", 950, "AVAILABLE", 35), cls("EC", "Executive Class", 1890, "RAC", 3)], true, 91),
    mk("tr_blr_mys_01", "12614", "Tipu Express", "Bangalore", "Mysore", "SBC", "MYS", "11:30", "14:15", 165, [0, 1, 2, 3, 4, 5, 6], [cls("CC", "AC Chair Car", 420, "AVAILABLE", 58), cls("2S", "Second Sitting", 120, "WAITLIST", 0)], false, 84),
    mk("tr_blr_hyd_01", "12786", "Kacheguda Express", "Bangalore", "Hyderabad", "SBC", "SC", "19:00", "07:45", 765, [1, 3, 5], [cls("3A", "AC 3 Tier", 1550, "RAC", 8), cls("SL", "Sleeper", 585, "AVAILABLE", 96), cls("2A", "AC 2 Tier", 2195, "WAITLIST", 0)], true, 72),
    mk("tr_mum_del_01", "12951", "Mumbai Rajdhani", "Mumbai", "Delhi", "CSMT", "NDLS", "17:00", "08:35", 935, [1, 2, 3, 4, 5, 6], [cls("3A", "AC 3 Tier", 2670, "AVAILABLE", 24), cls("2A", "AC 2 Tier", 3765, "AVAILABLE", 11), cls("1A", "First AC", 6310, "NOT_AVAILABLE", 0)], true, 95),
    mk("tr_mum_del_02", "12953", "August Kranti Rajdhani", "Mumbai", "Delhi", "BVI", "NDLS", "17:40", "09:55", 975, [0, 2, 4, 5, 6], [cls("3A", "AC 3 Tier", 2540, "RAC", 6), cls("2A", "AC 2 Tier", 3610, "AVAILABLE", 9)], true, 88),
    mk("tr_del_jai_01", "12958", "Ajmer Shatabdi", "Delhi", "Jaipur", "NDLS", "JP", "06:05", "11:30", 325, [0, 1, 2, 3, 4, 5], [cls("CC", "AC Chair Car", 915, "AVAILABLE", 62), cls("EC", "Executive Class", 1780, "AVAILABLE", 14)], true, 82),
    mk("tr_del_jai_02", "12991", "Jaipur Double Decker", "Delhi", "Jaipur", "NDLS", "JP", "17:55", "22:40", 285, [1, 2, 3, 4, 5, 6], [cls("AC", "AC Chair Car (DD)", 850, "AVAILABLE", 48)], false, 80),
    mk("tr_blr_goa_01", "17311", "Goa Express", "Bangalore", "Goa", "SBC", "MAO", "15:30", "04:20", 770, [1, 3, 5], [cls("3A", "AC 3 Tier", 1480, "WAITLIST", 0), cls("SL", "Sleeper", 545, "RAC", 4)], false, 65),
    mk("tr_mum_goa_01", "10103", "Mandovi Express", "Mumbai", "Goa", "CSMT", "MAO", "07:10", "19:15", 725, [0, 1, 2, 3, 4, 5, 6], [cls("3A", "AC 3 Tier", 1250, "AVAILABLE", 30), cls("SL", "Sleeper", 465, "AVAILABLE", 145), cls("2A", "AC 2 Tier", 1780, "AVAILABLE", 8)], true, 76),
    mk("tr_chn_mad_01", "12635", "Vaigai Express", "Chennai", "Madurai", "MAS", "MDU", "13:40", "21:20", 460, [0, 1, 2, 3, 4, 5, 6], [cls("CC", "AC Chair Car", 810, "AVAILABLE", 40), cls("2S", "Second Sitting", 215, "AVAILABLE", 88)], true, 85),
    mk("tr_del_how_01", "12302", "Howrah Rajdhani", "Delhi", "Kolkata", "NDLS", "HWH", "16:55", "09:55", 1020, [1, 2, 3, 4, 5, 6], [cls("3A", "AC 3 Tier", 2985, "AVAILABLE", 18), cls("2A", "AC 2 Tier", 4165, "RAC", 5), cls("1A", "First AC", 6975, "AVAILABLE", 4)], true, 93),
  ];
}

/** Intermediate route display for train detail pages. */
export const TRAIN_ROUTES: Record<string, { code: string; name: string; arrival: string; departure: string; km: number }[]> = {
  tr_blr_chn_01: [
    { code: "SBC", name: "KSR Bengaluru City Jn", arrival: "-", departure: "07:50", km: 0 },
    { code: "BWT", name: "Bangarapet", arrival: "08:42", departure: "08:44", km: 71 },
    { code: "JTJ", name: "Jolarpettai", arrival: "09:38", departure: "09:40", km: 148 },
    { code: "KPD", name: "Katpadi Jn", arrival: "10:30", departure: "10:32", km: 220 },
    { code: "AJJ", name: "Arakkonam Jn", arrival: "11:45", departure: "11:47", km: 309 },
    { code: "MAS", name: "MGR Chennai Central", arrival: "13:35", departure: "-", km: 362 },
  ],
  tr_mum_del_01: [
    { code: "CSMT", name: "Mumbai CSMT", arrival: "-", departure: "17:00", km: 0 },
    { code: "DR", name: "Dadar", arrival: "17:15", departure: "17:20", km: 9 },
    { code: "BSL", name: "Bhusaval Jn", arrival: "22:15", departure: "22:25", km: 422 },
    { code: "ET", name: "Itarsi Jn", arrival: "01:25", departure: "01:35", km: 732 },
    { code: "AGC", name: "Agra Cantt", arrival: "05:55", departure: "06:00", km: 1315 },
    { code: "NDLS", name: "New Delhi", arrival: "08:35", departure: "-", km: 1440 },
  ],
};
