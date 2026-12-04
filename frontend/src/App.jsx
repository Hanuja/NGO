import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import MainLayout from './layouts/MainLayout';
import Home from './pages/Home';
import About from './pages/About';
import Programs from './pages/Programs';
import ProgramDetails from './pages/ProgramDetails';
import Campaigns from './pages/Campaigns';
import CampaignDetails from './pages/CampaignDetails';
import CampaignHistory from './pages/CampaignHistory';
import Donate from './pages/Donate';
import PremiumCheckout from './components/checkout/PremiumCheckout';
import DemoCheckout from './pages/DemoCheckout';
import PaymentOtp from './pages/PaymentOtp';
import Receipt from './pages/Receipt';
import DemoStatus from './pages/DemoStatus';
import Volunteer from './pages/Volunteer';
import Impact from './pages/Impact';
import News from './pages/News';
import NewsDetails from './pages/NewsDetails';
import Contact from './pages/Contact';
import DonationSuccess from './pages/DonationSuccess';
import DonationFailed from './pages/DonationFailed';
import PrivacyPolicy from './pages/PrivacyPolicy';
import Terms from './pages/Terms';
import NotFound from './pages/NotFound';
import CurrencyConverter from './pages/CurrencyConverter';

function DonationRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/donate${search}`} replace />;
}

export default function App() {
  return (
    <Routes>
      <Route element={<MainLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/programs" element={<Programs />} />
        <Route path="/programs/:id" element={<ProgramDetails />} />
        <Route path="/campaigns" element={<Campaigns />} />
        <Route path="/campaign/:id" element={<CampaignDetails />} />
        <Route path="/campaign/:id/history" element={<CampaignHistory />} />
        <Route path="/donate" element={<Donate />} />
        <Route path="/checkout" element={<PremiumCheckout />} />
        <Route path="/checkout-demo" element={<DemoCheckout />} />
        <Route path="/payment-otp" element={<PaymentOtp />} />
        <Route path="/receipt" element={<Receipt />} />
        <Route path="/demo-status" element={<DemoStatus />} />
        {/* The navbar links to /donation; keep it pointing at the donation page. */}
        <Route path="/donation" element={<DonationRedirect />} />
        <Route path="/volunteer" element={<Volunteer />} />
        <Route path="/impact" element={<Impact />} />
        <Route path="/news" element={<News />} />
        <Route path="/news/:slug" element={<NewsDetails />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/donation-success" element={<DonationSuccess />} />
        <Route path="/donation-failed" element={<DonationFailed />} />
        <Route path="/privacy-policy" element={<PrivacyPolicy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/currency-converter" element={<CurrencyConverter />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  );
}
