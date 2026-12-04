import { PageHeader } from './Section';
import useDocumentTitle from '../../hooks/useDocumentTitle';
import { useOrg } from '../../context/SiteContext';

/** Shared layout for legal pages. Content must be reviewed by the NGO's legal adviser before launch. */
export default function LegalPage({ title, updated, sections }) {
  useDocumentTitle(title);
  const org = useOrg();
  return (
    <>
      <PageHeader eyebrow="Legal" title={title} subtitle={`Last updated ${updated}`} />
      <section className="section pt-4">
        <div className="container-page grid max-w-5xl gap-10 lg:grid-cols-4">
          <nav className="hidden lg:block" aria-label="On this page">
            <ul className="sticky top-28 space-y-2 text-sm">
              {sections.map((s, i) => (
                <li key={s.h}>
                  <a href={`#s${i}`} className="text-muted hover:text-navy">{s.h}</a>
                </li>
              ))}
            </ul>
          </nav>
          <article className="lg:col-span-3">
            {sections.map((s, i) => (
              <section key={s.h} id={`s${i}`} className="mb-10 scroll-mt-28">
                <h2 className="text-2xl font-semibold">{s.h}</h2>
                {s.p.map((para, k) => (
                  <p key={k} className="mt-4 leading-8 text-muted">{para.replaceAll('{org}', org.name).replaceAll('{email}', org.email || 'our contact email')}</p>
                ))}
              </section>
            ))}
          </article>
        </div>
      </section>
    </>
  );
}
