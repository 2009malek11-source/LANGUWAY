/* LANGUWAY MAIN – configuration. Public values only. NEVER put a service_role key here.
   While "enabled" is false nothing is sent anywhere and sign-in is honestly shown as "not connected". */
window.LW_CONFIG = {
  enabled: true,         /* set to true only when url + anonKey below are the official central project values */
  url: 'https://vswynduzyaepnapyflfm.supabase.co',               /* https://<ref>.supabase.co */
  anonKey: 'sb_publishable_cAtfUYyFhQy9uc5BNVxV_Q_P8lz5Pxt',           /* public anon / publishable key */
  google: false,         /* set true ONLY after the Google provider is enabled in Supabase (Client ID + Secret are entered in the dashboard, never here) */
  siteId: 'main',
  supportEmail: 'a.20.09.m.lw@gmail.com',
  base: 'https://2009malek11-source.github.io',
  sites: {               /* official links (as provided by the owner) */
    english:   'https://2009malek11-source.github.io/Languway-English/',
    german:    'https://2009malek11-source.github.io/Languway-German/',
    spanish:   'https://2009malek11-source.github.io/LanguWay-Spanish/',
    translate: 'https://2009malek11-source.github.io/Languway-Translator/'
  }
};
