import Hero from "@/components/Hero";
import IntroLoader from "@/components/IntroLoader";
import VirtualTour, { StaticStageList } from "@/components/VirtualTour";
import StoryBook, { StaticBookPages } from "@/components/StoryBook";
import ShelfGallery from "@/components/ShelfGallery";
import { FeaturedSection, HowItWorks, CategoriesSection, WhySection, Testimonials, PartnerCTA } from "@/components/HomeSections";
import { serverFetch, queryPropertiesLocal } from "@/lib/api";
import { categories, properties as seedProperties, siteContent as seedContent, testimonials, reviews as seedReviews, seedBookings, type PropertyRec, type SiteContent } from "@/lib/data";
import NumbersStrip, { type HomeStats } from "@/components/NumbersStrip";
import CategoryExplorer from "@/components/CategoryExplorer";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const featuredFallback = queryPropertiesLocal({ featured: "true", limit: "3" }).data;
  const statsFallback: HomeStats = {
    properties: seedProperties.filter((p) => p.isPublished && !p.isArchived).length,
    completedStays: seedBookings.filter((b) => b.status === "completed").length,
    partners: new Set(seedProperties.map((p) => p.managerId)).size,
    avgRating: seedReviews.length ? Math.round((seedReviews.reduce((a, r) => a + r.rating, 0) / seedReviews.length) * 10) / 10 : 0,
    reviewCount: seedReviews.length,
  };
  const [featured, all, serverContent, serverStats] = await Promise.all([
    serverFetch<PropertyRec[]>("/api/properties?featured=true&limit=3", featuredFallback),
    serverFetch<PropertyRec[]>("/api/properties?limit=24", seedProperties),
    serverFetch<SiteContent>("/api/site-content", seedContent),
    serverFetch<HomeStats>("/api/stats", statsFallback),
  ]);
  // Shallow-merge over the seed defaults so new editable fields always exist
  // even before an older saved document is updated by the admin.
  const content: SiteContent = { ...seedContent, ...serverContent };
  const stats: HomeStats = { ...statsFallback, ...serverStats };
  const counts: Record<string, number> = {};
  for (const p of all) counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
  const featuredProperty = seedProperties.find((p) => p.id === "p2") || featured[0] || seedProperties[0];
  const thumbs = seedProperties.slice(0, 4).map((p) => p.images[0]);

  return (
    <IntroLoader>
      <Hero image={content.heroImage} badgeCount={content.heroBadgeCount} stat={content.heroStat} featured={featuredProperty} thumbs={thumbs} />
      <NumbersStrip stats={stats} />
      <noscript><StaticStageList stages={content.tourStages} /></noscript>
      <VirtualTour stages={content.tourStages} />
      <FeaturedSection properties={featured} />
      <CategoryExplorer categories={categories} properties={all} />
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
