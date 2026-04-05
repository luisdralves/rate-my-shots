import { VotingArena } from "@/components/voting-arena";
import { getIp } from "@/lib/get-ip";
import { generatePairing, getActivePairing } from "@/lib/pairing";

export default async function Home() {
  const ip = await getIp();
  const pairing = (await getActivePairing(ip)) ?? (await generatePairing(ip));

  if (!pairing) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <p className="text-muted text-lg">
          Not enough photos to start a tournament. Sync some assets first.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col flex-1 overflow-hidden">
      <VotingArena initialPairing={pairing} />
    </div>
  );
}
