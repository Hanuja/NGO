const COLORS = {
  green: 'bg-care-green/10 text-[#2E7D32]',
  orange: 'bg-care-orange/10 text-[#B25E00]',
  red: 'bg-care-red/10 text-[#C62828]',
  blue: 'bg-royal/10 text-royal',
  grey: 'bg-slate-100 text-slate-600',
  purple: 'bg-violet-100 text-violet-700',
};

const MAP = {
  successful: 'green', active: 'green', approved: 'green', published: 'green', replied: 'green', subscribed: 'green', sent: 'green', processed: 'green',
  pending: 'orange', paused: 'orange', processing: 'blue', new: 'blue', contacted: 'blue', logged: 'blue',
  failed: 'red', rejected: 'red', suspended: 'red',
  cancelled: 'grey', draft: 'grey', inactive: 'grey', archived: 'grey', read: 'grey', unsubscribed: 'grey',
  refunded: 'purple', partially_refunded: 'purple', completed: 'purple',
};

export default function StatusBadge({ status }) {
  if (!status) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${COLORS[MAP[status] || 'grey']}`}>
      <span className="h-1.5 w-1.5 rounded-full bg-current" />
      {String(status).replaceAll('_', ' ')}
    </span>
  );
}
