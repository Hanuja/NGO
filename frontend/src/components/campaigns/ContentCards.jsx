import { Link } from 'react-router-dom';
import { ArrowRight, Calendar, MapPin, Quote } from 'lucide-react';
import SmartImage from '../common/SmartImage';
import { formatDate, truncate } from '../../utils/format';
import { iconFor } from '../../constants';

export function ProgramCard({ program, index = 0 }) {
  const Icon = iconFor(program.icon);
  return (
    <article className="card group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-card">
      <SmartImage src={program.image_url} alt={program.title} className="h-48" seed={index} icon={Icon} />
      <div className="relative flex flex-1 flex-col p-6 pt-9">
        <span className="absolute -top-7 left-6 flex h-14 w-14 items-center justify-center rounded-2xl bg-white text-navy shadow-card ring-1 ring-navy-100">
          <Icon className="h-6 w-6" />
        </span>
        {program.category_name && (
          <span className="chip mb-3 w-fit" style={program.category_color ? { color: program.category_color } : undefined}>
            {program.category_name}
          </span>
        )}
        <h3 className="text-xl font-semibold">{program.title}</h3>
        <p className="mt-3 flex-1 text-sm leading-6 text-muted">{truncate(program.summary, 140)}</p>
        <Link to={`/programs/${program.slug}`} className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-navy hover:gap-2.5 transition-all">
          Learn more <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

export function NewsCard({ article, index = 0 }) {
  return (
    <article className="card group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-card">
      <Link to={`/news/${article.slug}`} tabIndex={-1} aria-hidden="true">
        <SmartImage src={article.image_url} alt={article.title} className="h-48" seed={index + 1} />
      </Link>
      <div className="flex flex-1 flex-col p-6">
        <div className="flex items-center gap-3 text-xs text-muted">
          {article.category && <span className="chip">{article.category}</span>}
          <span className="flex items-center gap-1">
            <Calendar className="h-3.5 w-3.5" /> {formatDate(article.published_at)}
          </span>
        </div>
        <h3 className="mt-4 text-lg font-semibold leading-snug">
          <Link to={`/news/${article.slug}`} className="hover:text-navy">
            {article.title}
          </Link>
        </h3>
        <p className="mt-3 flex-1 text-sm leading-6 text-muted">{truncate(article.excerpt, 130)}</p>
        <Link to={`/news/${article.slug}`} className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-navy">
          Read article <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </article>
  );
}

export function StoryCard({ story, index = 0, onOpen }) {
  return (
    <article className="card group flex h-full flex-col overflow-hidden transition duration-300 hover:-translate-y-1 hover:shadow-card">
      <SmartImage src={story.image_url} alt={story.title} className="h-56" seed={index + 2}>
        <div className="absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
        {story.program_title && <span className="chip absolute left-4 top-4 bg-white/95">{story.program_title}</span>}
        {story.location && (
          <span className="absolute bottom-4 left-4 flex items-center gap-1 text-xs font-medium text-white">
            <MapPin className="h-3.5 w-3.5" /> {story.location}
          </span>
        )}
      </SmartImage>
      <div className="flex flex-1 flex-col p-6">
        <Quote className="h-6 w-6 text-care-gold" />
        <h3 className="mt-3 text-lg font-semibold leading-snug">{story.title}</h3>
        <p className="mt-3 flex-1 text-sm leading-6 text-muted">{truncate(story.summary, 150)}</p>
        {onOpen && (
          <button onClick={() => onOpen(story)} className="mt-5 inline-flex items-center gap-1.5 self-start text-sm font-semibold text-navy">
            Read story <ArrowRight className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );
}
