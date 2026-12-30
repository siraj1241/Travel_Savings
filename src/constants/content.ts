/** Marketing + guide content for the home page, help centre and AI fallback. */

export interface DestinationGuide {
  city: string;
  state: string;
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
    tagline: "The Scotland of India",
    description: "Misty coffee estates, waterfalls and homestay comfort in the Western Ghats.",
    bestSeason: "October to March",
    budgetPerDay: 2500,
    highlights: ["Abbey Falls", "Dubare Elephant Camp", "Raja's Seat sunset", "Coffee estate walks"],
    itinerary: [
      { day: 1, title: "Madikeri immersion", details: "Reach by noon, visit Raja's Seat for sunset, dinner at a Coorg-style pork curry kitchen." },
      { day: 2, title: "Coffee & falls", details: "Morning at Abbey Falls, afternoon at a coffee plantation tour, evening at Omkareshwar Temple." },
      { day: 3, title: "River & return", details: "Dubare Elephant Camp early morning, river rafting if season permits, depart after lunch." },
    ],
  },
  {
    city: "Goa",
    state: "Goa",
    tagline: "Susegad by the sea",
    description: "Beach shacks, Portuguese lanes and the best seafood sunsets on the west coast.",
    bestSeason: "November to February",
    budgetPerDay: 3000,
    highlights: ["Palolem & Baga beaches", "Old Goa churches", "Dudhsagar Falls day trip", "Saturday Night Market"],
    itinerary: [
      { day: 1, title: "North Goa beaches", details: "Check in, sunset at Baga, dinner at a beach shack with live music." },
      { day: 2, title: "Old Goa & Panjim", details: "Basilica of Bom Jesus, Fontainhas Latin quarter, Mandovi river cruise." },
      { day: 3, title: "South Goa unwind", details: "Palolem morning swim, spice plantation lunch, evening departure." },
    ],
  },
  {
    city: "Jaipur",
    state: "Rajasthan",
    tagline: "The Pink City",
    description: "Forts, palaces and bazaars — Rajasthan's royal capital in warm terracotta.",
    bestSeason: "October to March",
    budgetPerDay: 2800,
    highlights: ["Amber Fort", "Hawa Mahal", "City Palace", "Chokhi Dhani village fair"],
    itinerary: [
      { day: 1, title: "Old city charm", details: "Hawa Mahal, City Palace and Jantar Mantar, lassi at Lassiwala." },
      { day: 2, title: "Amber Fort day", details: "Morning Amber Fort with light-and-sound show, Jal Mahal photo stop, Chokhi Dhani dinner." },
      { day: 3, title: "Bazaars & return", details: "Johari and Bapu bazaar shopping, depart by afternoon train or cab." },
    ],
  },
  {
    city: "Pondicherry",
    state: "Puducherry",
    tagline: "The French Riviera of the East",
    description: "White Town lanes, Auroville calm and cycling promenades by the Bay of Bengal.",
    bestSeason: "October to March",
    budgetPerDay: 2200,
    highlights: ["Promenade Beach", "Auroville Matrimandir", "Paradise Beach", "Café hopping in White Town"],
    itinerary: [
      { day: 1, title: "White Town wander", details: "Cycle the promenade, café-hopping, sunset at the lighthouse." },
      { day: 2, title: "Auroville & beaches", details: "Auroville Matrimandir viewing, Paradise Beach boat ride, dinner at a French bistro." },
      { day: 3, title: "Slow morning", details: "Yoga by the sea, breakfast at Baker Street, depart via ECR." },
    ],
  },
  {
    city: "Mysore",
    state: "Karnataka",
    tagline: "City of Palaces",
    description: "Amba Vilas palace, Devaraja market and Chamundi Hill sunrise.",
    bestSeason: "October to March",
    budgetPerDay: 1800,
    highlights: ["Mysore Palace illumination", "Chamundi Hills", "Brindavan Gardens", "Silk & sandalwood bazaars"],
    itinerary: [
      { day: 1, title: "Palace day", details: "Mysore Palace, Jaganmohan art gallery, evening illumination (Sundays)." },
      { day: 2, title: "Hills & gardens", details: "Chamundi Hill sunrise, Nandi statue, Brindavan Gardens musical fountains." },
      { day: 3, title: "Market & return", details: "Devaraja market spices, Mysore Pak tasting, return by express highway bus." },
    ],
  },
  {
    city: "Ooty",
    state: "Tamil Nadu",
    tagline: "Queen of the Nilgiris",
    description: "Nilgiri Mountain Railway, botanical gardens and tea-estate air.",
    bestSeason: "April to June, September to November",
    budgetPerDay: 2000,
    highlights: ["Nilgiri Mountain Railway", "Botanical Gardens", "Doddabetta Peak", "Tea museum"],
    itinerary: [
      { day: 1, title: "Arrival & lake", details: "Ooty Lake boating, evening on Commercial Road." },
      { day: 2, title: "Gardens & railway", details: "Botanical Gardens morning, heritage toy-train ride to Coonoor." },
      { day: 3, title: "Peak & return", details: "Doddabetta viewpoint, tea factory tour, descend via ghat road." },
    ],
  },
];

export interface PopularRoute {
  from: string;
  to: string;
  mode: "BUS" | "TRAIN" | "FLIGHT" | "RIDE";
  priceFrom: number;
  frequency: string;
}

export const POPULAR_ROUTES: Record<"BUS" | "TRAIN" | "FLIGHT", PopularRoute[]> = {
  BUS: [
    { from: "Bangalore", to: "Chennai", mode: "BUS", priceFrom: 750, frequency: "180+ buses daily" },
    { from: "Bangalore", to: "Hyderabad", mode: "BUS", priceFrom: 1150, frequency: "90+ buses daily" },
    { from: "Mumbai", to: "Pune", mode: "BUS", priceFrom: 479, frequency: "220+ buses daily" },
    { from: "Delhi", to: "Jaipur", mode: "BUS", priceFrom: 649, frequency: "140+ buses daily" },
    { from: "Mumbai", to: "Goa", mode: "BUS", priceFrom: 1299, frequency: "45+ buses daily" },
    { from: "Bangalore", to: "Coorg", mode: "BUS", priceFrom: 850, frequency: "60+ buses daily" },
  ],
  TRAIN: [
    { from: "Bangalore", to: "Chennai", mode: "TRAIN", priceFrom: 190, frequency: "Shatabdi, Brindavan & more" },
    { from: "Mumbai", to: "Delhi", mode: "TRAIN", priceFrom: 1380, frequency: "Rajdhani daily" },
    { from: "Delhi", to: "Jaipur", mode: "TRAIN", priceFrom: 850, frequency: "Shatabdi + Double Decker" },
    { from: "Mumbai", to: "Goa", mode: "TRAIN", priceFrom: 465, frequency: "Mandovi daily" },
    { from: "Delhi", to: "Kolkata", mode: "TRAIN", priceFrom: 2985, frequency: "Howrah Rajdhani" },
    { from: "Bangalore", to: "Mysore", mode: "TRAIN", priceFrom: 120, frequency: "Every 2 hours" },
  ],
  FLIGHT: [
    { from: "Bangalore", to: "Delhi", mode: "FLIGHT", priceFrom: 5390, frequency: "40+ flights daily" },
    { from: "Bangalore", to: "Chennai", mode: "FLIGHT", priceFrom: 2590, frequency: "25+ flights daily" },
    { from: "Mumbai", to: "Delhi", mode: "FLIGHT", priceFrom: 4890, frequency: "70+ flights daily" },
    { from: "Bangalore", to: "Goa", mode: "FLIGHT", priceFrom: 3190, frequency: "15+ flights daily" },
    { from: "Delhi", to: "Jaipur", mode: "FLIGHT", priceFrom: 2190, frequency: "20+ flights daily" },
    { from: "Bangalore", to: "Mumbai", mode: "FLIGHT", priceFrom: 4290, frequency: "50+ flights daily" },
  ],
};

export interface TravelPackage {
  id: string;
  title: string;
  destination: string;
  nights: number;
  days: number;
  price: number;
  originalPrice: number;
  rating: number;
  includes: string[];
  tag?: string;
}

export const TRAVEL_PACKAGES: TravelPackage[] = [
  {
    id: "pkg_coorg_3n",
    title: "Coorg Coffee Estate Retreat",
    destination: "Coorg",
    nights: 3,
    days: 4,
    price: 12499,
    originalPrice: 15999,
    rating: 4.7,
    includes: ["Homestay with estate views", "Daily breakfast & dinner", "Abbey Falls & Dubare tour", "Airport transfers"],
    tag: "Bestseller",
  },
  {
    id: "pkg_goa_3n",
    title: "Goa Beach Bliss",
    destination: "Goa",
    nights: 3,
    days: 4,
    price: 18499,
    originalPrice: 22999,
    rating: 4.5,
    includes: ["4★ beach resort in Calangute", "Daily breakfast", "Dudhsagar Falls trip", "Sunset cruise"],
    tag: "Trending",
  },
  {
    id: "pkg_jaipur_2n",
    title: "Jaipur Royal Heritage",
    destination: "Jaipur",
    nights: 2,
    days: 3,
    price: 9999,
    originalPrice: 12499,
    rating: 4.6,
    includes: ["Heritage haveli stay", "Amber Fort guided tour", "Chokhi Dhani dinner", "Station pickup"],
  },
  {
    id: "pkg_pdy_2n",
    title: "Pondicherry French Quarter Escape",
    destination: "Pondicherry",
    nights: 2,
    days: 3,
    price: 8499,
    originalPrice: 10999,
    rating: 4.4,
    includes: ["White Town boutique stay", "Auroville day pass", "Promenade cycling tour", "Beachside breakfasts"],
    tag: "Weekend pick",
  },
];

export interface Testimonial {
  name: string;
  city: string;
  text: string;
  rating: number;
}

export const TESTIMONIALS: Testimonial[] = [
  { name: "Ananya R.", city: "Bangalore", text: "Booked a Volvo to Chennai in under a minute and the seat map was spot-on. The carpool ride back was half the price of the bus — and more fun.", rating: 5 },
  { name: "Manish G.", city: "Delhi", text: "The AI assistant planned my entire 3-day Jaipur trip — train timings, itinerary, budget. Everything it showed matched what I actually paid.", rating: 5 },
  { name: "Fatima S.", city: "Mumbai", text: "Published my daily office ride on Monday and had confirmed passengers the same evening. Zero commission means the price stays mine.", rating: 4 },
  { name: "Rohan P.", city: "Pune", text: "Cancelled a flight booking within an hour; refund was marked processed instantly and hit my account in 4 days. Transparent charges.", rating: 4 },
  { name: "Deepa K.", city: "Chennai", text: "Train availability being clearly labelled 'indicative' built instant trust. No fake confirmations, exactly what a booking app should do.", rating: 5 },
  { name: "Vikram T.", city: "Hyderabad", text: "The driver ratings and verified badges on carpool rides make it feel safe. My driver had 200+ completed rides and reviews to prove it.", rating: 5 },
];

export interface Faq {
  q: string;
  a: string;
  category: string;
}

export const FAQS: Faq[] = [
  { q: "How do I book a bus ticket on TravelSaver?", a: "Pick the Bus tab on the home search widget, enter your route and date, compare operators, choose seats on the live seat map, add passenger details and pay. Your e-ticket is available instantly under My Bookings.", category: "Booking" },
  { q: "Is train availability on TravelSaver confirmed?", a: "No — train availability and fares are indicative until a railway provider confirms them at charting. We clearly label indicative data on every train result. Your booking shows CNF/RAC/WL status honestly.", category: "Trains" },
  { q: "How does carpool seat booking work?", a: "Search rides by route and date, pick one after checking driver ratings and vehicle details, then request seats. Rides with Instant Booking confirm immediately; others wait for driver approval (usually under 2 hours).", category: "Carpooling" },
  { q: "What commission does TravelSaver take from drivers?", a: "Zero. When you publish a carpool ride you keep 100% of the seat price. We believe fair rides make a fair community.", category: "Carpooling" },
  { q: "What is the cancellation and refund policy?", a: "Buses/trains/flights: 90% refund 48h+ before departure, 75% within 12–48h, 50% within 12h, no refund inside 2h. Carpool bookings cancelled by the driver are refunded 100%. Refunds arrive in 5–7 business days.", category: "Cancellations" },
  { q: "Is the AI travel assistant connected to real inventory?", a: "Yes. The assistant only quotes prices, seats and availability fetched live from our bus, train, flight and carpool inventory. It never invents confirmations or fares.", category: "AI Assistant" },
  { q: "How do I publish my own car ride?", a: "Go to Rides → Publish a ride and complete the 5-step wizard: route, schedule & vehicle, seats & price, preferences, review. Your phone number must be verified first — it takes 30 seconds.", category: "Carpooling" },
  { q: "Can I chat with my driver before the ride?", a: "Yes. Every accepted ride booking opens an in-app chat thread with the driver so you can coordinate pickup details without sharing phone numbers.", category: "Carpooling" },
  { q: "What payment methods are supported?", a: "UPI, cards, netbanking and wallets through our payment gateway. All payments are verified by server-side signature checks before a booking is ever marked confirmed.", category: "Payments" },
  { q: "Do I need to verify my phone number?", a: "Phone verification is required before publishing rides or booking carpool seats — it keeps the community accountable. Email verification unlocks booking notifications.", category: "Account" },
];

export const WHY_US = [
  {
    title: "All travel modes, one app",
    description: "Buses, trains, flights and verified carpools — compare every option on one screen with live prices.",
    icon: "Layers",
  },
  {
    title: "Zero-commission carpooling",
    description: "Drivers keep 100% of the seat price. Fair rides, transparent pricing, no hidden platform fees.",
    icon: "PiggyBank",
  },
  {
    title: "AI that never lies",
    description: "Our assistant quotes only live inventory — no invented fares, no fake availability, no false confirmations.",
    icon: "Sparkles",
  },
  {
    title: "Refunds without the runaround",
    description: "Transparent tiered cancellation charges with automatic refunds tracked to your bank in 5–7 days.",
    icon: "ShieldCheck",
  },
];

export const HELP_TOPICS = [
  { title: "Booking & payments", articles: ["How seat selection works", "Payment methods & security", "Applying saved travellers", "Understanding fare breakdowns"] },
  { title: "Cancellations & refunds", articles: ["Cancellation charges by mode", "Refund timelines", "Driver-cancelled rides", "Failed payments"] },
  { title: "Carpooling", articles: ["Publishing your first ride", "Instant vs approved booking", "Driver ratings & reviews", "Safety guidelines"] },
  { title: "Account & security", articles: ["Verifying email & phone", "Changing your password", "Session management", "Deleting your account"] },
];
