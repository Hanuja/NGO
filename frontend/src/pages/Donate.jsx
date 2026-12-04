import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import Button from '../components/common/Button';
import Loader, { CardSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/States';
import DonationCampaignCard from '../components/donation/DonationCampaignCard';
import DonationForm from '../components/donation/DonationForm';
import DonationHero from '../components/donation/DonationHero';
import useFetch from '../hooks/useFetch';
import useDocumentTitle from '../hooks/useDocumentTitle';
import { campaignService } from '../services/campaignService';
import { donationService } from '../services/donationService';

export default function Donate() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const campaignId = params.get('campaign');
  const cause = params.get('cause');
  const checkoutMode = Boolean(campaignId || cause);
  const camps = useFetch(() => campaignService.list({ status: 'active', per_page: 50 }), []);
  const config = useFetch(() => donationService.config(), []);
  const categories = useFetch(() => campaignService.categories(), []);
  const campaignCards = camps.data || [];
  const selectedCampaign = campaignId ? campaignCards.find((campaign) => String(campaign.id) === campaignId) : null;
  const target = campaignId ? `campaign:${campaignId}` : `cause:${cause || 'general-fund'}`;

  useDocumentTitle(selectedCampaign?.title ? `Donate to ${selectedCampaign.title}` : 'Donate');

  useEffect(() => {
    if (!checkoutMode || camps.loading || config.loading || categories.loading) return;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.getElementById('donation-checkout')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  }, [checkoutMode, target, camps.loading, config.loading, categories.loading]);

  const changeTarget = (nextTarget) => {
    if (!nextTarget) {
      navigate('/donate', { replace: true, preventScrollReset: true });
      return;
    }
    const [kind, value] = nextTarget.split(':');
    const query = kind === 'campaign' ? `campaign=${encodeURIComponent(value)}` : `cause=${encodeURIComponent(value)}`;
    navigate(`/donate?${query}`, { replace: true, preventScrollReset: true });
  };

  const donateTo = (campaign) => changeTarget(`campaign:${campaign.id}`);
  const checkoutLoading = camps.loading || config.loading || categories.loading;
  const checkoutError = camps.error || config.error || categories.error;
  const campaignMissing = Boolean(campaignId && !camps.loading && !selectedCampaign);
  const causeMissing = Boolean(cause && !categories.loading && !categories.data?.some((category) => category.slug === cause));

  return (
    <>
      <DonationHero />
      {checkoutMode ? (
        <section className="section bg-white pt-0" aria-label="Donation checkout">
          <div className="container-page">
            {checkoutLoading ? (
              <Loader label="Preparing your secure checkout…" />
            ) : checkoutError ? (
              <ErrorState error={checkoutError} title="We could not prepare checkout" onRetry={() => { camps.reload(); config.reload(); categories.reload(); }} />
            ) : campaignMissing || causeMissing ? (
              <EmptyState
                title="This donation is no longer available"
                message="The campaign or cause may have ended. Please choose an active campaign instead."
                action={<Button to="/donate" icon={ShieldCheck}>Browse active campaigns</Button>}
              />
            ) : (
              <DonationForm config={config.data} categories={categories.data || []} campaigns={campaignCards} target={target} onTargetChange={changeTarget} />
            )}
          </div>
        </section>
      ) : (
        <section id="donate-campaigns" className="section scroll-mt-24 bg-white pt-0" aria-labelledby="donation-campaigns-heading">
          <div className="container-page">
            <div className="mb-10 max-w-2xl">
              <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#0B1F3A]">Donation campaigns</span>
              <h2 id="donation-campaigns-heading" className="mt-3 font-serif text-3xl font-semibold leading-tight text-[#0B1F3A] sm:text-4xl">
                Choose a cause close to your heart.
              </h2>
              <div className="mt-5 h-1 w-16 rounded-full bg-[#0B1F3A]" />
              <p className="mt-5 text-base leading-7 text-[#0B1F3A]/70">
                Every campaign below is live and its progress is updated from verified donations only.
              </p>
            </div>

            {camps.loading ? (
              <CardSkeleton count={3} />
            ) : camps.error ? (
              <ErrorState error={camps.error} onRetry={camps.reload} />
            ) : campaignCards.length ? (
              <>
                <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {campaignCards.map((campaign, index) => (
                    <DonationCampaignCard key={campaign.id} campaign={campaign} index={index} onDonate={donateTo} />
                  ))}
                </div>
                <p className="mt-6 flex items-center gap-2 text-xs text-[#0B1F3A]/70">
                  <ShieldCheck className="h-4 w-4 text-[#0B1F3A]" aria-hidden="true" />
                  Amounts raised include successful, gateway-verified payments only.
                </p>
              </>
            ) : (
              <EmptyState title="No active campaigns yet" message="Please check back soon or contact us to support our general work." action={<Button to="/contact" variant="outline">Contact us</Button>} />
            )}
          </div>
        </section>
      )}
    </>
  );
}
