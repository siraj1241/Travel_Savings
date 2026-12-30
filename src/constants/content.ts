/** Marketing + guide content for the home page, help centre and AI fallback.
 * Copy and imagery follow the Meel reference design: the five destination
 * cards and three packages use the provided photographs, and the language
 * matches the reference ("The full price first", indicative availability…). */

export interface DestinationGuide {
  city: string;
  state: string;
  image: string;
  tagline: string;
  description: string;
  bestSeason: string;
  budgetPerDay: number;
  highlights: string[];
  itinerary: { day: number; title: string; details: string }[];
}

export const DESTINATION_GUIDES: DestinationGuide[] = [
  {
    city: "Coorg",
    state: "Karnataka",
    image: "/images/coorg.jpg",
    tagline: "Coffee estates and cool mornings",
    description: "Misty plantations, waterfalls and homestay comfort in the Western Ghats — a weekend that resets you.",
    bestSeason: "October to March",
    budgetPerDay: 2300,
    highlights: ["Abbey Falls", "Dubare Elephant Camp", "Raja's Seat sunset", "Coffee estate walks"],
    itinerary: [
      { day: 1, title: "Madikeri immersion", details: "Reach by noon, visit Raja's Seat for sunset, dinner at a Coorg-style kitchen." },
      { day: 2, title: "Coffee & falls", details: "Morning at Abbey Falls, afternoon on a coffee plantation tour, evening at Omkareshwar Temple." },
      { day: 3, title: "River & return", details: "Dubare Elephant Camp early morning, river rafting if season permits, depart after lunch." },
    ],
  },
  {
    city: "Goa",
    state: "Goa",
    image: "/images/goa.jpg",
    tagline: "Quiet southern beaches",
    description: "Slow mornings on Palolem, Portuguese lanes in Fontainhas and the best seafood sunsets on the west coast.",
    bestSeason: "November to February",
    budgetPerDay: 3000,
    highlights: ["Palolem & Agonda beaches", "Old Goa churches", "Dudhsagar Falls day trip", "Saturday Night Market"],
    itinerary: [
      { day: 1, title: "South Goa settle-in", details: "Check in near Palolem, long beach walk, shack dinner with your feet in the sand." },
      { day: 2, title: "Old Goa & Panjim", details: "Basilica of Bom Jesus, Fontainhas Latin quarter, Mandovi river cruise." },
      { day: 3, title: "Spice & depart", details: "Spice plantation lunch, last swim, evening flight or bus home." },
    ],
  },
  {
    city: "Jaipur",
    state: "Rajasthan",
    image: "/images/jaipur.jpg",
    tagline: "Forts, bazaars, block prints",
    description: "Amber's ramparts at sunrise, Johari bazaar block prints by afternoon — Rajasthan's royal capital in terracotta.",
    bestSeason: "October to March",
    budgetPerDay: 2800,
    highlights: ["Amber Fort", "Hawa Mahal", "City Palace", "Chokhi Dhani village fair"],
    itinerary: [
      { day: 1, title: "Old city charm", details: "Hawa Mahal, City Palace and Jantar Mantar, lassi at Lassiwala." },
      { day: 2, title: "Amber Fort day", details: "Morning Amber Fort with the light-and-sound show, Jal Mahal photo stop, Chokhi Dhani dinner." },
      { day: 3, title: "Bazaars & return", details: "Johari and Bapu bazaar shopping, depart by afternoon train." },
    ],
  },
  {
    city: "Kochi",
    state: "Kerala",
    image: "/images/kochi.jpg",
    tagline: "Backwaters and spice streets",
    description: "Chinese fishing nets at Fort Kochi, Mattancherry's spice lanes and a houseboat drift through the backwaters.",
    bestSeason: "October to March",
    budgetPerDay: 2600,
    highlights: ["Fort Kochi & Chinese nets", "Mattancherry Palace", "Backwater houseboat day", "Kathakali evening"],
    itinerary: [
      { day: 1, title: "Fort Kochi on foot", details: "Chinese fishing nets, St. Francis Church, café crawl along the harbour." },
      { day: 2, title: "Backwaters day", details: "Houseboat or shikara through Alleppey's canals, seafood lunch on board." },
      { day: 3, title: "Spice streets", details: "Mattancherry Palace, spice market shopping, Kathakali show before departure." },
    ],
  },
  {
    city: "Manali",
    state: "Himachal Pradesh",
    image: "/images/manali.jpg",
    tagline: "Snow line and pine forests",
    description: "Deodar forests, Old Manali cafés and the first snow of the season under Rohtang's shoulder.",
    bestSeason: "March to June, December to February",
    budgetPerDay: 2400,
    highlights: ["Old Manali cafés", "Solang Valley", "Hadimba Temple", "Riverside walks on the Beas"],
    itinerary: [
      { day: 1, title: "Mall & old town", details: "Settle in, walk Mall Road, dinner at an Old Manali café by the river." },
      { day: 2, title: "Solang day trip", details: "Solang Valley for paragliding or snow play, hot springs at Vashisht on return." },
      { day: 3, title: "Temples & return", details: "Hadimba Temple in the morning, pine forest walk, overnight bus home." },
    ],
  },
];

export interface TravelPackage {
  id: string;
  title: string;
  destination: string;
  image: string;
  nights: number;
  days: number;
  price: number;
  originalPrice?: number;
  rating: number;
  includes: string[];
  tag?: string;
}

export const TRAVEL_PACKAGES: TravelPackage[] = [
  {
    id: "pkg_coorg_3d",
    title: "Coorg coffee weekend",
    destination: "Coorg",
    image: "/images/coorg.jpg",
    nights: 2,
    days: 3,
    price: 6900,
    rating: 4.8,
    includes: ["Estate homestay with breakfast", "Abbey Falls & Dubare tour", "Raja's Seat sunset drive", "Bengaluru Volvo transfers"],
    tag: "Weekend pick",
  },
  {
    id: "pkg_goa_5d",
    title: "South Goa slow week",
    destination: "Goa",
    image: "/images/goa.jpg",
    nights: 4,
    days: 5,
    price: 18400,
    rating: 4.7,
    includes: ["Beach hut near Palolem", "Daily breakfast", "Old Goa heritage walk", "Sunset cruise on the Mandovi"],
    tag: "Most loved",
  },
  {
    id: "pkg_jaipur_4d",
    title: "Jaipur by rail",
    destination: "Jaipur",
    image: "/images/jaipur.jpg",
    nights: 3,
    days: 4,
    price: 11200,
    rating: 4.6,
    includes: ["Heritage haveli stay", "Amber Fort guided tour", "Block-print workshop", "Rail station pickup"],
  },
];

export interface Testimonial {
  name: string;
  city: string;
  text: string;
  rating: number;
}

export const TESTIMONIALS: Testimonial[] = [
  { name: "Sneha P.", city: "Bengaluru", text: "The full price is right there on the results screen — taxes, fees, everything. I stopped screenshotting other apps to compare.", rating: 5 },
  { name: "Vikram R.", city: "Delhi", text: "Cancelled a train booking from the app in two taps and watched the refund status move from requested to credited. No support calls.", rating: 5 },
  { name: "Anita D.", city: "Mumbai", text: "Shared a ride to Coorg with a driver who had 140 reviews. The chat before the trip made it feel safe, and the price was fair for both of us.", rating: 4 },
];

export interface Faq {
  q: string;
  a: string;
  category: string;
}

export const FAQS: Faq[] = [
  {
    q: "How do I cancel a booking?",
    a: "Open My bookings, pick the trip and tap Cancel. Bus, train and flight refunds follow the published tiers — 90% when you cancel 48 hours or more before departure, 75% within 12–48 hours, 50% within 12 hours. Carpool rides cancelled by the driver are always refunded 100%.",
    category: "Cancellations",
  },
  {
    q: "When will my refund arrive?",
    a: "Refunds are marked processed immediately after cancellation and typically reach your original payment method in 5–7 business days. You can track each stage — requested, processed, credited — under Payments in your dashboard.",
    category: "Refunds",
  },
  {
    q: "What does 'indicative availability' mean?",
    a: "Train and some flight seats are shown as indicative until the operator confirms them at charting. We label these results clearly instead of showing fake green ticks, and your booking status updates honestly to confirmed, RAC or waitlisted.",
    category: "Trains",
  },
  {
    q: "How does ride sharing work?",
    a: "Search car rides by route and date, compare drivers by rating, vehicle and price, then request seats. Instant-booking rides confirm immediately; others send a request the driver usually answers within two hours. Payment and chat happen inside the app.",
    category: "Carpooling",
  },
  {
    q: "How do drivers set their price?",
    a: "Drivers set their own fair seat price and keep every rupee of it — meel takes 0% commission on rides. The price you see on the card is the price you pay; platform costs are never quietly added at checkout.",
    category: "Carpooling",
  },
  {
    q: "Is the AI assistant connected to real inventory?",
    a: "Yes. Ask Meel quotes only fares, seats and availability fetched live from the same bus, train, flight and carpool inventory as the search pages. It never invents confirmations or prices, and it understands plain, broken English.",
    category: "AI Assistant",
  },
];

export const WHY_US = [
  {
    title: "The full price first",
    description: "Taxes, fees and charges are on the results card — not smuggled into the last screen.",
    icon: "Layers",
  },
  {
    title: "Honest availability",
    description: "Indicative seats are labelled indicative. No fake green ticks, no invented confirmations.",
    icon: "ShieldCheck",
  },
  {
    title: "Drivers you can judge",
    description: "Ratings, completed rides and reviews on every carpool driver before you request a seat.",
    icon: "Star",
  },
  {
    title: "Refunds you can see",
    description: "Track every refund from requested to credited, with the tier you were charged spelled out.",
    icon: "PiggyBank",
  },
];

export const HELP_TOPICS = [
  { title: "Booking & payments", articles: ["How seat selection works", "Payment methods & security", "Applying saved travellers", "Understanding fare breakdowns"] },
  { title: "Cancellations & refunds", articles: ["Cancellation charges by mode", "Refund timelines", "Driver-cancelled rides", "Failed payments"] },
  { title: "Carpooling", articles: ["Publishing your first ride", "Instant vs approved booking", "Driver ratings & reviews", "Safety guidelines"] },
  { title: "Account & security", articles: ["Verifying email & phone", "Passkeys, app lock & Face ID", "Session management", "Deleting your account"] },
];
