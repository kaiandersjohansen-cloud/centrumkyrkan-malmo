import Header from "@/components/Header";
import InfoBanner from "@/components/InfoBanner";
import Hero from "@/components/Hero";
import BonuppmaningSection from "@/components/BonuppmaningSection";
import GudstjanstSection from "@/components/GudstjanstSection";
import AktuelltSection from "@/components/AktuelltSection";
import ReflektionSection from "@/components/ReflektionSection";
import VagenSection from "@/components/VagenSection";
import VerktygSection from "@/components/VerktygSection";
import LivsrytmSection from "@/components/LivsrytmSection";
import KalenderSection from "@/components/KalenderSection";
import BarnSection from "@/components/BarnSection";
import OmOssSection from "@/components/OmOssSection";
import MissionSection from "@/components/MissionSection";
import KontaktSection from "@/components/KontaktSection";
import MediaSection from "@/components/MediaSection";
import Footer from "@/components/Footer";
import { ADVENTSSPEL_PUFF_EXPIRES, ADVENTSSPEL_START, ADVENT_HERO_EXPIRES, JULFEST_ANMALAN_EXPIRES, PRAYER_RELAY_EXPIRES, isExpired } from "@/lib/dates";

// Bygg om startsidan var femte minut så att datumstyrda kort och banners
// visas och försvinner i tid, utan att någon behöver göra en ny publicering.
export const revalidate = 300;

export default function Home() {
  const showPrayerCampaign = !isExpired(PRAYER_RELAY_EXPIRES);
  const showAdvent = !isExpired(ADVENT_HERO_EXPIRES);
  const adventsspel = isExpired(ADVENTSSPEL_PUFF_EXPIRES) ? null : { startad: isExpired(ADVENTSSPEL_START) };

  const julfestAnmalan = !isExpired(JULFEST_ANMALAN_EXPIRES);

  return (
    <>
      <Header />
      <InfoBanner />
      <main id="main-content" style={{ scrollMarginTop: 88 }}>
        <Hero showPrayerCta={showPrayerCampaign} showAdvent={showAdvent} adventsspel={adventsspel} julfestAnmalan={julfestAnmalan} />
        {showPrayerCampaign && <BonuppmaningSection />}
        <GudstjanstSection />
        <AktuelltSection />
        <ReflektionSection />
        <VagenSection />
        <VerktygSection />
        <LivsrytmSection />
        <KalenderSection />
        <BarnSection />
        <MissionSection />
        <OmOssSection />
        <KontaktSection />
        <MediaSection />
      </main>
      <Footer />
    </>
  );
}
