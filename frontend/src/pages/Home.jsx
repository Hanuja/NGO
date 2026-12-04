import { useEffect } from 'react';
import Hero from '../components/home/Hero';
import { FeaturedCampaigns, ImpactStats, Intro, StoriesSection, Testimonials, VolunteerCTA } from '../components/home/HomeSections';
import Newsletter from '../components/home/Newsletter';
import ProgramsSection from '../components/home/ProgramsSection';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { siteService } from '../services/contactService';
import { campaignService } from '../services/campaignService';
import { impactService } from '../services/newsService';
import { useOrg } from '../context/SiteContext';

export default function Home() {
  useDocumentTitle('');
  const org = useOrg();
  const stats = useFetch(() => siteService.stats(), []);

  // Live donor counter: refresh public stats every 30s so verified donations update counts automatically.
  useEffect(() => {
    const t = setInterval(() => stats.reload(), 30000);
    return () => clearInterval(t);
  }, [stats.reload]);
  const campaigns = useFetch(() => campaignService.list({ status: 'active', per_page: 3 }), []);
  const stories = useFetch(() => impactService.list({ per_page: 3 }), []);
  const testimonials = useFetch(() => impactService.testimonials(), []);

  return (
    <>
      <Hero stats={stats.data} />
      <Intro org={org} />
      <ImpactStats stats={stats.data} loading={stats.loading} />
      <ProgramsSection />
      <FeaturedCampaigns state={campaigns} />
      <VolunteerCTA />
      <StoriesSection state={stories} />
      <Testimonials state={testimonials} />
      <Newsletter />
    </>
  );
}
