/** Raw values of the URL parameters as Next.js passes them to pages. */
export type SearchParams = Record<string, string | string[] | undefined>;

/** Props of a page that evaluates URL parameters; Next.js provides them asynchronously. */
export interface SearchParamsPageProps {
  searchParams: Promise<SearchParams>;
}
