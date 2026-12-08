import FlowSection from "@/components/home/FlowSection";
import Hero from "@/components/home/Hero";
import MapSection from "@/components/home/MapSection";
import OfficialsSection from "@/components/home/OfficialsSection";
import ProfileSection from "@/components/home/ProfileSection";
import StatsStrip from "@/components/home/StatsStrip";
import { getPublicStats } from "@/lib/data/public";

export const dynamic = "force-dynamic";

/** Urutan bagian beranda. Untuk memindah bagian, cukup pindahkan barisnya. */
export default async function Beranda() {
  const stats = await getPublicStats();

  return (
    <>
      <Hero />
      <StatsStrip stats={stats} />
      <ProfileSection />
      <MapSection />
      <OfficialsSection />
      <FlowSection />
    </>
  );
}
