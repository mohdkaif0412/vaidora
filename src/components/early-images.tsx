/**
 * Tells the browser about pictures that arrive later in the page. Written as raw HTML on purpose: React would
 * otherwise also preload them on every page that merely links here.
 */
export const EarlyImages = ({ src }: { src: string[] }) => (
  <div hidden dangerouslySetInnerHTML={{ __html: src.map((s) => `<link rel="preload" as="image" fetchpriority="high" href="${s}">`).join("") }} />
);
