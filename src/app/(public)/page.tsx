import { Hero } from "@/components/home/hero";
import { PopularRoutes, PopularDestinations, FeaturedRides } from "@/components/home/popular-sections";
import { WhyUs, Packages, Testimonials, FaqSection } from "@/components/home/trust-sections";

/** Home — assembled in the reference order: hero + search, destinations,
 * popular routes, car rides, packages, why meel, testimonials, FAQ. */
export default function HomePage() {
  return (
    <>
      <Hero />
      <PopularDestinations />
      <PopularRoutes />
      <FeaturedRides />
      <Packages />
      <WhyUs />
      <Testimonials />
      <FaqSection />
    </>
  );
}
