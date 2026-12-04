import { useNavigate, useParams } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import Page from '../../components/common/Page';
import Button from '../../components/common/Button';
import CampaignForm from '../../components/campaigns/CampaignForm';
import useFetch from '../../hooks/useFetch';
import { campaignService } from '../../services/campaignService';
import { useToast } from '../../context/ToastContext';

export default function CampaignEdit() {
  const { id } = useParams();
  const navigate = useNavigate();
  const notify = useToast();
  const { data, loading, error, reload } = useFetch(() => campaignService.get(id), [id]);

  return (
    <Page title="Edit campaign" subtitle={data?.title}>
      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="h-6 w-6 animate-spin text-navy" /></div>
      ) : error ? (
        <div className="card p-10 text-center">
          <p className="text-muted">{error.message}</p>
          <div className="mt-4 flex justify-center gap-3">
            <Button variant="secondary" onClick={reload}>Try again</Button>
            <Button to="/admin/campaigns">Back to campaigns</Button>
          </div>
        </div>
      ) : (
        <CampaignForm
          key={data.id}
          initial={data}
          isEdit
          hasDonations={Number(data.donation_count) > 0}
          onSubmit={async (values) => {
            const res = await campaignService.update(data.id, values);
            notify(res.message);
            navigate('/admin/campaigns');
          }}
        />
      )}
    </Page>
  );
}
