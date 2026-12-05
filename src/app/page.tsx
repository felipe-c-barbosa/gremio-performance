import { HeaderHero } from "@/components/HeaderHero";
import { DashboardWorkspace } from "@/components/DashboardWorkspace";
import { loadSeasonsServer } from "@/lib/loadSeasons.server";

export default function Home() {
  const seasons = loadSeasonsServer();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
      <HeaderHero seasons={seasons} />
      <div className="mt-10 space-y-12">
        <DashboardWorkspace seasons={seasons} />
      </div>
    </div>
  );
}
