import Hero from "@/components/Hero";
import IntroLoader from "@/components/IntroLoader";
import { StaticStageList } from "@/components/VirtualTour";
import VideoTour from "@/components/VideoTour";
import StoryBook, { StaticBookPages } from "@/components/StoryBook";
import ShelfGallery from "@/components/ShelfGallery";
import { FeaturedSection, HowItWorks, CategoriesSection, WhySection, Testimonials, PartnerCTA } from "@/components/HomeSections";
import { serverFetch, queryPropertiesLocal } from "@/lib/api";
import { categories, properties as seedProperties, siteContent as seedContent, testimonials, type PropertyRec, type SiteContent } from "@/lib/data";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featuredFallback = queryPropertiesLocal({ featured: "true", limit: "3" }).data;
  const [featured, all, content] = await Promise.all([
    serverFetch<PropertyRec[]>("/api/properties?featured=true&limit=3", featuredFallback),
    serverFetch<PropertyRec[]>("/api/properties?limit=24", seedProperties),
    serverFetch<SiteContent>("/api/site-content", seedContent),
  ]);
  const counts: Record<string, number> = {};
  for (const p of all) counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
  const featuredProperty = seedProperties.find((p) => p.id === "p2") || featured[0] || seedProperties[0];
  const thumbs = seedProperties.slice(0, 4).map((p) => p.images[0]);

  return (
    <IntroLoader>
      <Hero image={content.heroImage} badgeCount={content.heroBadgeCount} stat={content.heroStat} featured={featuredProperty} thumbs={thumbs} />
      <noscript><StaticStageList stages={content.tourStages} /></noscript>
      <VideoTour stages={content.tourStages} />
      <FeaturedSection properties={featured} />
      <HowItWorks />
      <noscript><StaticBookPages pages={content.bookPages} /></noscript>
      <StoryBook pages={content.bookPages} />
      <CategoriesSection categories={categories} counts={counts} />
      <ShelfGallery properties={all.filter((p) => p.isPublished)} />
      <WhySection />
      <Testimonials reviews={testimonials} />
      <PartnerCTA />
    </IntroLoader>
  );
}
