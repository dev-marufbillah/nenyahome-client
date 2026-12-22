import Hero from "@/components/Hero";
import IntroLoader from "@/components/IntroLoader";
import VirtualTour, { StaticStageList } from "@/components/VirtualTour";
import StoryBook, { StaticBookPages } from "@/components/StoryBook";
import ShelfGallery from "@/components/ShelfGallery";
import { FeaturedSection, HowItWorks, CategoriesSection, WhySection, Testimonials, PartnerCTA } from "@/components/HomeSections";
import { serverFetch, queryPropertiesLocal } from "@/lib/api";
import { categories, properties as seedProperties, siteContent as seedContent, testimonials, reviews as seedReviews, seedBookings, type PropertyRec, type SiteContent, type ReviewRec } from "@/lib/data";
import NumbersStrip, { type HomeStats } from "@/components/NumbersStrip";
import CategoryExplorer from "@/components/CategoryExplorer";
import Hotspot from "@/components/Hotspot";
import DayNightSlider from "@/components/DayNightSlider";
import LifeGallery from "@/components/LifeGallery";
import TrustMarquee from "@/components/TrustMarquee";
import TestimonialsCarousel from "@/components/TestimonialsCarousel";
import FaqAccordion from "@/components/FaqAccordion";
import PlanStaySection from "@/components/PlanStaySection";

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
  const [featured, all, serverContent, serverStats, serverReviews] = await Promise.all([
    serverFetch<PropertyRec[]>("/api/properties?featured=true&limit=3", featuredFallback),
    serverFetch<PropertyRec[]>("/api/properties?limit=24", seedProperties),
    serverFetch<SiteContent>("/api/site-content", seedContent),
    serverFetch<HomeStats>("/api/stats", statsFallback),
    serverFetch<ReviewRec[]>("/api/reviews", seedReviews),
  ]);
  // Shallow-merge over the seed defaults so new editable fields always exist
  // even before an older saved document is updated by the admin.
  const content: SiteContent = { ...seedContent, ...serverContent };
  const stats: HomeStats = { ...statsFallback, ...serverStats };
  const carouselReviews = (serverReviews?.length ? serverReviews : seedReviews).map((r) => {
    const prop = all.find((x) => x.id === r.propertyId) || seedProperties.find((x) => x.id === r.propertyId);
    return { ...r, propertyName: prop?.name || "NenyaHome stay", location: prop?.location || "" };
  });
  const counts: Record<string, number> = {};
  for (const p of all) counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
  const featuredProperty = seedProperties.find((p) => p.id === "p2") || featured[0] || seedProperties[0];
  const thumbs = seedProperties.slice(0, 4).map((p) => p.images[0]);

  return (
    <IntroLoader>
      <Hero image={content.heroImage} badgeCount={content.heroBadgeCount} stat={content.heroStat} featured={featuredProperty} thumbs={thumbs} video={content.heroVideo} captions={content.heroCaptions} />
      <NumbersStrip stats={stats} />
      <noscript><StaticStageList stages={content.tourStages} /></noscript>
      <VirtualTour stages={content.tourStages} />
      <FeaturedSection properties={featured} />
      <PlanStaySection photos={content.calendarPhotos} />
      <CategoryExplorer categories={categories} properties={all} />
      <HowItWorks />
      <noscript><StaticBookPages pages={content.bookPages} /></noscript>
      <StoryBook pages={content.bookPages} />
      <CategoriesSection categories={categories} counts={counts} />
      <ShelfGallery properties={all.filter((p) => p.isPublished)} />
      <Hotspot image={content.hotspotImage} pins={content.hotspotPins} />
      <DayNightSlider dayImage={content.dayNightImage} nightImage={content.dayNightImage} />
      <LifeGallery items={content.lifeGallery} />
      <TrustMarquee points={content.marqueePoints} />
      <WhySection />
      <TestimonialsCarousel reviews={carouselReviews} />
      <FaqAccordion items={content.faqItems} />
      <PartnerCTA />
    </IntroLoader>
  );
}
