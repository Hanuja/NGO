import { Compass, Home, Heart } from 'lucide-react';
import { PageHeader } from '../components/common/Section';
import Button from '../components/common/Button';
import useDocumentTitle from '../hooks/useDocumentTitle';

export default function NotFound() {
  useDocumentTitle('Page not found');
  return (
    <>
      <PageHeader eyebrow="404" title="We couldn’t find that page" subtitle="The page may have moved, or the link may be incorrect." />
      <section className="section pt-4">
        <div className="container-page flex flex-col items-center text-center">
          <Compass className="h-16 w-16 text-royal" strokeWidth={1.4} />
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button to="/" icon={Home}>Go home</Button>
            <Button to="/donate" variant="gold" icon={Heart}>Donate</Button>
            <Button to="/contact" variant="outline">Contact us</Button>
          </div>
        </div>
      </section>
    </>
  );
}
