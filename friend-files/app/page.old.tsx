import ResponsiveHeroBanner from "@/components/ui/responsive-hero-banner";

export default function Home() {
  return (
    <ResponsiveHeroBanner
      badgeLabel="NASA SPACE APPS 2026"
      badgeText="Built for autonomous crew health support"
      navLinks={[]}
      title="Health intelligence"
      titleLine2="beyond Earth"
      description="AstraPulse helps astronauts recognize cardiovascular changes, understand shifts from their personal baseline, and take informed action when Earth is hours away."
      primaryButtonText=""
      primaryButtonHref="/dashboard"
      secondaryButtonText="Overview"
      secondaryButtonHref="#overview"
      showHeroActions={true}
    />
  );
}
