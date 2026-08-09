import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/landing/Hero";
import { ParaQuien } from "@/components/landing/ParaQuien";
import { ComoFunciona } from "@/components/landing/ComoFunciona";
import { Precios } from "@/components/landing/Precios";
import { CierreCta } from "@/components/landing/CierreCta";
// Prueba social: hueco previsto, desactivado hasta tener testimonios
// REALES. Para activarlo: rellena TESTIMONIALS en PruebaSocial.tsx y
// descomenta la importación y el <PruebaSocial /> de abajo.
// import { PruebaSocial } from "@/components/landing/PruebaSocial";

export default function LandingPage() {
  return (
    <>
      <Navbar />
      <main className="flex-1">
        <Hero />
        <ParaQuien />
        <ComoFunciona />
        <Precios />
        {/* <PruebaSocial /> */}
        <CierreCta />
      </main>
      <Footer />
    </>
  );
}
