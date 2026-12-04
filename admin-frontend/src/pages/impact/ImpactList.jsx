import { useState } from 'react';
import Page from '../../components/common/Page';
import ResourceManager from '../../components/common/ResourceManager';
import StatusBadge from '../../components/common/StatusBadge';
import TitleCell from '../../components/programs/TitleCell';
import useFetch from '../../hooks/useFetch';
import { impactService, programService, testimonialService } from '../../services/crudService';

const STATUS = [{ value: 'draft', label: 'Draft' }, { value: 'published', label: 'Published' }];

export default function ImpactList() {
  const [tab, setTab] = useState('stories');
  const programs = useFetch(() => programService.list({ per_page: 100 }), []);

  const storyFields = [
    { name: 'title', label: 'Title', required: true, full: true },
    { name: 'status', label: 'Status', type: 'select', required: true, options: STATUS },
    { name: 'program_id', label: 'Program', type: 'select', placeholder: 'None', options: (programs.data || []).map((p) => ({ value: p.id, label: p.title })) },
    { name: 'beneficiary_name', label: 'Person / group', hint: 'Publish names only with documented consent.' },
    { name: 'location', label: 'Location' },
    { name: 'summary', label: 'Summary', type: 'textarea', rows: 2 },
    { name: 'content', label: 'Story', type: 'textarea', rows: 8 },
    { name: 'image_url', label: 'Photo', type: 'image', uploadType: 'impact' },
    { name: 'published_at', label: 'Publish date', type: 'datetime' },
    { name: 'is_featured', label: 'Featured', type: 'checkbox' },
  ];
  const storyColumns = [
    { key: 'title', header: 'Story', render: (r) => <TitleCell image={r.image_url} title={r.title} subtitle={r.summary} featured={r.is_featured} /> },
    { key: 'program_title', header: 'Program' },
    { key: 'location', header: 'Location' },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const quoteFields = [
    { name: 'name', label: 'Name', required: true },
    { name: 'role', label: 'Role' },
    { name: 'quote', label: 'Quote', type: 'textarea', rows: 4, required: true },
    { name: 'rating', label: 'Rating (1–5)', type: 'number', min: 1 },
    { name: 'sort_order', label: 'Display order', type: 'number' },
    { name: 'status', label: 'Status', type: 'select', required: true, options: STATUS },
    { name: 'avatar_url', label: 'Photo', type: 'image', uploadType: 'testimonials' },
  ];
  const quoteColumns = [
    { key: 'name', header: 'Person', render: (r) => <TitleCell image={r.avatar_url} title={r.name} subtitle={r.role} /> },
    { key: 'quote', header: 'Quote', render: (r) => <p className="line-clamp-2 max-w-lg text-muted">{r.quote}</p> },
    { key: 'status', header: 'Status', render: (r) => <StatusBadge status={r.status} /> },
  ];

  const tabCls = (t) => `rounded-xl px-4 py-2 text-sm font-semibold ${tab === t ? 'bg-navy text-white' : 'text-navy hover:bg-white'}`;

  return (
    <Page title="Impact Stories" subtitle="Stories and testimonials shown on the public website.">
      <div className="mb-4 flex gap-2" role="tablist">
        <button role="tab" aria-selected={tab === 'stories'} className={tabCls('stories')} onClick={() => setTab('stories')}>Stories</button>
        <button role="tab" aria-selected={tab === 'testimonials'} className={tabCls('testimonials')} onClick={() => setTab('testimonials')}>Testimonials</button>
      </div>
      {tab === 'stories' ? (
        <ResourceManager key="stories" service={impactService} noun="story" columns={storyColumns} fields={storyFields} statusOptions={STATUS} defaults={{ status: 'draft' }} />
      ) : (
        <ResourceManager key="testimonials" service={testimonialService} noun="testimonial" columns={quoteColumns} fields={quoteFields} statusOptions={STATUS} titleKey="name" defaults={{ status: 'published', rating: 5, sort_order: 0 }} />
      )}
    </Page>
  );
}
