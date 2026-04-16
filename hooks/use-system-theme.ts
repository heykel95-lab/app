import { getSystemTheme } from "../constants/system-theme";
import { useGameStore } from "../stores/game-store";

export function useSystemTheme() {
  const appTheme = useGameStore((state) => state.appTheme);
  return getSystemTheme(appTheme);
}
