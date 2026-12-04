import Page from '../../components/common/Page';
import ResourceManager from '../../components/common/ResourceManager';
import StatusBadge from '../../components/common/StatusBadge';
import TitleCell from '../../components/programs/TitleCell';
import { newsService } from '../../services/crudService';
import { formatDate } from '../../utils/format';

const STATUS = [{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }];

const FIELDS = [
  { name: 'title', label: 'Headline', required: true, full: true },
  { name: 'status', label: 'Status', type: 'select', required: true, options: STATUS },
  { name: 'published_at', label: 'Publish date', type: 'datetime', hint: 'Blank = now when published. Future dates are scheduled.' },
  { name: 'category', label: 'Category' },
  { name: 'author', label: 'Author' },
  { name: 'excerpt', label: 'Excerpt', type: 'textarea', rows: 2 },
  { name: 'content', label: 'Article', type: 'textarea', rows: 10, hint: 'Plain text. Leave a blank line between paragraphs.' },
  { name: 'image_url', label: 'Cover image', type: 'image', uploadType: 'news' },
  { name: 'slug', label: 'URL slug', hint: 'Leave blank to generate automatically.' },
  { name: 'is_featured', label: 'Featured', type: 'checkbox' },
];

const COLUMNS = [
  { key: 'title', header: 'Article', render: (r) => <TitleCell image={r.image_url} title={r.title} subtitle={r.excerpt} featured={r.is_featured} /> },
  { key: 'category', header: 'Category' },
  { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  { key: 'published_at', header: 'Published', render: (r) => formatDate(r.published_at) || '—' },
];

export default function NewsList() {
  return (
    <Page title="News" subtitle="Announcements and field updates.">
      <ResourceManager service={newsService} noun="article" columns={COLUMNS} fields={FIELDS} statusOptions={STATUS} defaults={{ status: 'draft', author: 'OUR PEOPLE Team' }} />
    </Page>
  );
}
