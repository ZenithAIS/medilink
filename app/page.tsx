import Hero from "./components/Hero";
import TrustBar from "./components/TrustBar";
import ProblemSolution from "./components/ProblemSolution";
import Products from "./components/Products";
import FeatureShowcase from "./components/FeatureShowcase";
import PricingSummary from "./components/PricingSummary";
import ProductVideo from "./components/ProductVideo";
import HowItWorks from "./components/HowItWorks";
import Stats from "./components/Stats";
import Commitments from "./components/Commitments";
import Faq from "./components/Faq";
import FinalCta from "./components/FinalCta";
import LatestPosts from "./components/LatestPosts";
import { jsonLdScriptProps } from "./lib/json-ld";
import { softwareSchema } from "./lib/software-schema";

export const revalidate = 300;

export default function Home() {
  return (
    <main>
      <script {...jsonLdScriptProps(softwareSchema)} />
      <Hero />
      <TrustBar />
      <ProductVideo />
      <ProblemSolution />
      <Products />
      <FeatureShowcase />
      <HowItWorks />
      <Stats />
      <PricingSummary />
      <Commitments />
      <LatestPosts />
      <Faq />
      <FinalCta />
    </main>
  );
}
