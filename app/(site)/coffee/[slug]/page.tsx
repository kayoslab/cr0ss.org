import { SITE_AUTHOR } from '@/lib/constants';
import { Suspense } from 'react';
import { notFound } from 'next/navigation';
import { getAllCoffee, getCoffee } from '@/lib/contentful/api/coffee';
import { CoffeeProps } from '@/lib/contentful/api/props/coffee';
import { getAllCountries } from '@/lib/contentful/api/country';
import { CountryProps } from '@/lib/contentful/api/props/country';
import CoffeeDetail from '@/components/coffee/coffee-detail';
import type { Metadata } from 'next';
import { createCoffeeBreadcrumbJsonLd } from '@/lib/metadata';
import { Container } from '@/components/site/container';
import { Skeleton } from '@/components/site/skeleton';

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  // `await params` stays outside the try: during the PPR fallback prerender
  // it rejects with Next's interrupt signal, which must propagate rather
  // than be caught and logged as an error.
  const { slug } = await params;
  try {
    const coffee = (await getCoffee(slug).catch(
      () => null
    )) as CoffeeProps | null;
    if (!coffee) {
      return {
        title: 'Coffee Not Found',
        robots: { index: false, follow: false },
        description: 'The requested coffee could not be found',
      };
    }

    // Build rich description
    const descriptionParts = [
      `${coffee.name} from ${coffee.roaster}`,
      coffee.country?.name,
      coffee.region,
      coffee.process,
      coffee.variety,
    ].filter(Boolean);

    const description = descriptionParts.join(' • ');

    // Add tasting notes to description if available
    const tastingNotesText =
      coffee.tastingNotes && coffee.tastingNotes.length > 0
        ? ` Tasting notes: ${coffee.tastingNotes.slice(0, 3).join(', ')}`
        : '';

    const fullDescription = `${description}${tastingNotesText}`;

    // Build keywords
    const keywords = [
      'specialty coffee',
      coffee.roaster,
      coffee.country?.name,
      coffee.region,
      coffee.process,
      coffee.variety,
      ...(coffee.tastingNotes || []),
      coffee.decaffeinated ? 'decaf' : 'caffeinated',
    ].filter(Boolean) as string[];

    // Get optimized image URL
    const imageUrl = coffee.photo?.url
      ? coffee.photo.url.startsWith('http')
        ? coffee.photo.url
        : `https:${coffee.photo.url}`
      : null;

    // Build canonical URL
    const canonicalUrl = `https://cr0ss.org/coffee/${slug}`;

    return {
      title: `${coffee.name} | Coffee Collection`,
      description: fullDescription,
      keywords,
      authors: [{ name: SITE_AUTHOR }],
      openGraph: {
        type: 'article',
        title: `${coffee.name} - ${coffee.roaster}`,
        description: fullDescription,
        siteName: 'cr0ss.org',
        url: canonicalUrl,
        images: imageUrl
          ? [
              {
                url: imageUrl,
                width: 1200,
                height: 630,
                alt: coffee.photo?.title || coffee.name,
              },
            ]
          : [],
      },
      twitter: {
        card: 'summary_large_image',
        title: `${coffee.name} - ${coffee.roaster}`,
        description: fullDescription,
        images: imageUrl ? [imageUrl] : undefined,
      },
      alternates: {
        canonical: canonicalUrl,
      },
      robots: {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
        },
      },
    };
  } catch (error) {
    console.error('Error generating metadata:', error);
    return {
      title: 'Coffee Error',
      description: 'Error loading coffee details',
    };
  }
}

// At build time, fetch all slugs to build the coffee pages so they are static and cached
export async function generateStaticParams() {
  const allCoffees = await getAllCoffee(1, 100);
  return (allCoffees.items as unknown as CoffeeProps[]).map(
    (coffee: CoffeeProps) => ({
      slug: coffee.slug,
    })
  );
}

async function CoffeeDetailContent({ params }: Props) {
  const { slug } = await params;
  let coffee: CoffeeProps | null;
  let allCountriesData: CountryProps[] = [];
  try {
    coffee = (await getCoffee(slug)) as unknown as CoffeeProps | null;
    if (coffee) {
      allCountriesData = (await getAllCountries()) as unknown as CountryProps[];
    }
  } catch (error) {
    console.error('Error loading coffee content:', error);
    coffee = null;
  }
  // Outside the try so the not-found signal is not caught and logged.
  if (!coffee) notFound();

  // Find the origin country
  const originCountry = coffee.country?.sys?.id
    ? allCountriesData.find((c) => c.sys.id === coffee.country?.sys?.id) || null
    : null;

  // Build JSON-LD structured data
  const imageUrl = coffee.photo?.url
    ? coffee.photo.url.startsWith('http')
      ? coffee.photo.url
      : `https:${coffee.photo.url}`
    : null;

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: coffee.name,
    description: `${coffee.name} from ${coffee.roaster}${coffee.country ? `, ${coffee.country.name}` : ''}`,
    brand: {
      '@type': 'Brand',
      name: coffee.roaster,
    },
    ...(imageUrl && {
      image: imageUrl,
    }),
    ...(coffee.scaScore && {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: coffee.scaScore,
        bestRating: 100,
        worstRating: 0,
      },
    }),
    offers: {
      '@type': 'Offer',
      availability: 'https://schema.org/InStock',
      ...(coffee.url && {
        url: coffee.url,
      }),
    },
    additionalProperty: [
      ...(coffee.country
        ? [
            {
              '@type': 'PropertyValue',
              name: 'Origin Country',
              value: coffee.country.name,
            },
          ]
        : []),
      ...(coffee.region
        ? [
            {
              '@type': 'PropertyValue',
              name: 'Region',
              value: coffee.region,
            },
          ]
        : []),
      ...(coffee.process
        ? [
            {
              '@type': 'PropertyValue',
              name: 'Process',
              value: coffee.process,
            },
          ]
        : []),
      ...(coffee.variety
        ? [
            {
              '@type': 'PropertyValue',
              name: 'Variety',
              value: coffee.variety,
            },
          ]
        : []),
      ...(coffee.farmer
        ? [
            {
              '@type': 'PropertyValue',
              name: 'Farmer',
              value: coffee.farmer,
            },
          ]
        : []),
      ...(coffee.farm
        ? [
            {
              '@type': 'PropertyValue',
              name: 'Farm',
              value: coffee.farm,
            },
          ]
        : []),
    ],
  };

  const breadcrumbJsonLd = createCoffeeBreadcrumbJsonLd({
    slug,
    name: coffee.name,
  });

  return (
    <>
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <script
        type='application/ld+json'
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <CoffeeDetail coffee={coffee} originCountry={originCountry} />
    </>
  );
}

function ContentLoading() {
  return (
    <Container
      className='pt-8 pb-24 sm:pt-10'
      aria-busy='true'
      aria-label='Loading coffee'
    >
      <Skeleton className='h-5 w-32' />
      <Skeleton className='mt-6 h-10 w-2/3 sm:h-12' />
      <Skeleton className='mt-3 h-6 w-1/3' />
      <div className='mt-10 grid gap-8 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start'>
        <div className='space-y-10'>
          <div>
            <Skeleton className='h-8 w-24' />
            <Skeleton className='mt-4 aspect-[16/9] w-full rounded-2xl' />
          </div>
          <div>
            <Skeleton className='h-8 w-40' />
            <div className='mt-4 space-y-3'>
              {Array.from({ length: 4 }).map((_, i) => (
                <Skeleton key={i} className='h-5 w-full' />
              ))}
            </div>
          </div>
        </div>
        <div className='space-y-6'>
          <Skeleton className='aspect-[4/3] w-full rounded-2xl' />
          <div className='border-rule space-y-3 rounded-2xl border p-6'>
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className='h-5 w-full' />
            ))}
          </div>
        </div>
      </div>
    </Container>
  );
}

export default function CoffeeDetailPage({ params }: Props) {
  return (
    <Suspense fallback={<ContentLoading />}>
      <CoffeeDetailContent params={params} />
    </Suspense>
  );
}
