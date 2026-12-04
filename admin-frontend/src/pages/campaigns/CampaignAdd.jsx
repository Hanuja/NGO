import { useNavigate } from 'react-router-dom';
import Page from '../../components/common/Page';
import CampaignForm from '../../components/campaigns/CampaignForm';
import { campaignService } from '../../services/campaignService';
import { useToast } from '../../context/ToastContext';

export default function CampaignAdd() {
  const navigate = useNavigate();
  const notify = useToast();

  return (
    <Page title="Create new campaign" subtitle="Drafts stay hidden. Publishing makes the campaign appear on the donation page immediately.">
      <CampaignForm
        onSubmit={async (data) => {
          const res = await campaignService.create(data);
          notify(data.status === 'active' ? 'Campaign published. It is now live on the donation page.' : res.message);
          navigate('/admin/campaigns');
        }}
      />
    </Page>
  );
}
