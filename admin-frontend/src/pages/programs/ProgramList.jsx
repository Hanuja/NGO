import Page from '../../components/common/Page';
import ResourceManager from '../../components/common/ResourceManager';
import StatusBadge from '../../components/common/StatusBadge';
import TitleCell from '../../components/programs/TitleCell';
import useFetch from '../../hooks/useFetch';
import { categoryService, programService } from '../../services/crudService';

const STATUS = [{ value: 'active', label: 'Active' }, { value: 'inactive', label: 'Inactive (hidden)' }];
const ICONS = ['GraduationCap', 'HeartPulse', 'Wheat', 'LifeBuoy', 'Sprout', 'HandHeart', 'ShieldCheck', 'Users', 'Globe2', 'Heart'];

export default function ProgramList() {
  const categories = useFetch(() => categoryService.list({ per_page: 50 }), []);

  const fields = [
    { name: 'title', label: 'Title', required: true, full: true },
    { name: 'status', label: 'Status', type: 'select', required: true, options: STATUS },
    { name: 'category_id', label: 'Cause', type: 'select', placeholder: 'No category', options: (categories.data || []).map((c) => ({ value: c.id, label: c.name })) },
    { name: 'summary', label: 'Short summary', type: 'textarea', rows: 2 },
    { name: 'description', label: 'Description', type: 'textarea', rows: 7, hint: 'Leave a blank line between paragraphs.' },
    { name: 'image_url', label: 'Image', type: 'image', uploadType: 'programs' },
    { name: 'icon', label: 'Icon', type: 'select', placeholder: 'Default', options: ICONS.map((i) => ({ value: i, label: i })) },
    { name: 'location', label: 'Location' },
    { name: 'beneficiaries_count', label: 'People reached', type: 'number', min: 0, hint: 'Only enter verified figures. Leave blank to hide.' },
    { name: 'sort_order', label: 'Display order', type: 'number' },
    { name: 'slug', label: 'URL slug', hint: 'Leave blank to generate automatically.' },
    { name: 'is_featured', label: 'Featured', type: 'checkbox' },
  ];

  const columns = [
    { key: 'title', header: 'Program', render: (r) => <TitleCell image={r.image_url} title={r.title} subtitle={r.summary} featured={r.is_featured} /> },
    { key: 'category_name', header: 'Cause' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
    { key: 'sort_order', header: 'Order', className: 'text-right' },
  ];

  return (
    <Page title="Programs" subtitle="Long-term programmes shown on the public website.">
      <ResourceManager service={programService} noun="program" columns={columns} fields={fields} statusOptions={STATUS} defaults={{ status: 'active', sort_order: 0 }} />
    </Page>
  );
}
