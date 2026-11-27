import { LazyMotion, MotionConfig } from 'framer-motion'
import { InquiryProvider } from './state/InquiryContext.tsx'
import Nav from './components/Nav.tsx'
import Hero from './components/Hero.tsx'
import Services from './components/Services.tsx'
import PhotoBand from './components/PhotoBand.tsx'
import Rentals from './components/Rentals.tsx'
import HowItWorks from './components/HowItWorks.tsx'
import Events from './components/Events.tsx'
import Weddings from './components/Weddings.tsx'
import PastWork from './components/PastWork.tsx'
import Inquiry from './components/Inquiry.tsx'
import Footer from './components/Footer.tsx'
import FloatingWhatsApp from './components/FloatingWhatsApp.tsx'

const loadMotion = () => import('./motionFeatures.ts').then((m) => m.default)

export default function App() {
  return (
    <LazyMotion features={loadMotion} strict>
      <MotionConfig reducedMotion="user">
        <InquiryProvider>
          <a
            href="#main"
            className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-gold focus:px-4 focus:py-2 focus:text-black"
          >
            Skip to content
          </a>
          <Nav />
          <main id="main" tabIndex={-1} className="outline-none">
            <Hero />
            <Services />
            <PhotoBand />
            <Rentals />
            <HowItWorks />
            <Events />
            <Weddings />
            <PastWork />
            <Inquiry />
          </main>
          <Footer />
          <FloatingWhatsApp />
        </InquiryProvider>
      </MotionConfig>
    </LazyMotion>
  )
}
