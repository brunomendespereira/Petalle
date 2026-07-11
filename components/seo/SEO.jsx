import Head from 'next/head';
import { buildSeoTags } from '@/lib/seo';

const SITE_URL = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';

export default function SEO({ title, description, path = '/', noindex = false }) {
  const tags = buildSeoTags({ title, description, path, siteUrl: SITE_URL });

  return (
    <Head>
      <title>{tags.title}</title>
      <meta name="description" content={tags.description} />
      <link rel="canonical" href={tags.url} />
      {noindex && <meta name="robots" content="noindex, nofollow" />}

      <meta property="og:title" content={tags.title} />
      <meta property="og:description" content={tags.description} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content={tags.url} />
      <meta property="og:locale" content="pt_BR" />
    </Head>
  );
}
