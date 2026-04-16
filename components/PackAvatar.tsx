/**
 * PackAvatar — renders SVG avatar with aura behind it (not overlapping body).
 * Aura color driven by auraLevel (activity-based), not class.
 */
import React, { memo, useEffect, useRef } from "react";
import { Animated, Easing, View } from "react-native";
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

function PackAvatarBase({ avatar, size = 160, showAura = true, playerClass: classProp }: Props) {
  const storeClass  = useGameStore((s) => s.playerClass);
  const auraLevel   = useGameStore((s) => s.auraLevel ?? 0);
  const playerClass = classProp ?? storeClass;

  const height = size * (280 / 200);

  // Get aura color from level
  const lvlColors = AURA_LEVEL_COLORS[Math.min(auraLevel, 5)];
  const auraColor = lvlColors.primary;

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
