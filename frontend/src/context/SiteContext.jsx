import { createContext, useContext, useEffect, useState } from 'react';
import { siteService } from '../services/contactService';
import { BRAND_NAME, BRAND_TAGLINE } from '../constants';

const SiteContext = createContext({ settings: {}, loading: true });

/** Loads public organisation settings (name, contact details, social links) once. */
export function SiteProvider({ children }) {
  const [state, setState] = useState({ settings: {}, loading: true, error: null });

  useEffect(() => {
    siteService
      .settings()
      .then((res) => setState({ settings: res.data || {}, loading: false, error: null }))
      .catch((error) => setState({ settings: {}, loading: false, error }));
  }, []);

  return <SiteContext.Provider value={state}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);

export const useOrg = () => {
  const { settings } = useSite();
  return {
    ...(settings.org_profile || {}),
    // Brand name and tagline are fixed by the website branding, not the stored org profile.
    name: BRAND_NAME,
    tagline: BRAND_TAGLINE,
    social: settings.social_links || {},
  };
};
