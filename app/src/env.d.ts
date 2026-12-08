/** The data files of each folder and their sizes in bytes, read when the site is built. */
declare const __DATA_FILES__: Record<string, { name: string; bytes: number }[]>;

/** The departures from FaIR of planetshift.config.json, read when the site is built. */
declare const __PLANETSHIFT_DEPARTURES__: import('./configSchema').Departures;

/** The Methodology's search index in one language, built from its markdown with the site. */
declare module 'virtual:methodology-search-*' {
  const index: import('./methodology/matching').SearchIndex;
  export default index;
}
