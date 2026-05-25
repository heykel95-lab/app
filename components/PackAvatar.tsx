/**
 * PackAvatar — renders SVG avatar with aura behind it (not overlapping body).
 * Aura color driven by auraLevel (activity-based), not class.
 */
import React, { memo } from "react";
import { View } from "react-native";
import SvgAvatar from "./SvgAvatar";
import AuraFlame, { AURA_LEVEL_COLORS } from "./AuraFlame";
import { AvatarConfig } from "../constants/avatar-pack";
import { useGameStore } from "../stores/game-store";

type Props = {
  avatar: AvatarConfig;
  size?: number;
  showAura?: boolean;
  playerClass?: string;
};

const CLASS_AURA_COLORS: Record<string, string> = {
  Unawakened: "#67e8f9",
  Warrior: "#f87171",
  Sage: "#60a5fa",
  Ranger: "#67e8f9",
  Guardian: "#4ade80",
  Shadow: "#a78bfa",
};

function PackAvatarBase({ avatar, size = 160, showAura = true, playerClass: classProp }: Props) {
  const storeClass  = useGameStore((s) => s.playerClass);
  const auraLevel   = useGameStore((s) => s.auraLevel ?? 0);
  const playerClass = classProp ?? storeClass;

  const height = size * (280 / 200);

  // The class sets the hue; aura level still controls intensity and motion.
  const lvlColors = AURA_LEVEL_COLORS[Math.min(auraLevel, 5)];
  const auraColor = CLASS_AURA_COLORS[playerClass] ?? lvlColors.primary;

  return (
    <View style={{ width: size, height }}>
      {/* Aura renders FIRST (behind avatar) */}
      {showAura && (
        <AuraFlame color={auraColor} size={size} height={height} auraLevel={auraLevel} />
      )}
      {/* Avatar on top */}
      <SvgAvatar
        avatar={avatar}
        size={size}
        playerClass={playerClass}
        showAura={showAura}
      />
    </View>
  );
}

export default memo(PackAvatarBase);
