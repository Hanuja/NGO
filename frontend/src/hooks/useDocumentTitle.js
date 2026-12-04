import { useEffect } from 'react';
import { BRAND_NAME, BRAND_TAGLINE } from '../constants';

export default function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · ${BRAND_NAME}` : `${BRAND_NAME} — ${BRAND_TAGLINE}`;
  }, [title]);
}
