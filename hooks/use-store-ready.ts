import { useEffect, useState } from "react";
import { useGameStore } from "../stores/game-store";

export function useStoreReady() {
  // A consistent first render also keeps Expo's static HTML and web hydration aligned.
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const stop = useGameStore.persist.onFinishHydration(() => setReady(true));
    setReady(useGameStore.persist.hasHydrated());
    return stop;
  }, []);
  return ready;
}
