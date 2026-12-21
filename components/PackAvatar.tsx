import React, { memo } from "react";
import SvgAvatar from "./SvgAvatar";
import { AvatarConfig } from "../constants/avatar-pack";
import { useGameStore } from "../stores/game-store";

type Props = {
  avatar: AvatarConfig;
  size?: number;
  showAura?: boolean;
  playerClass?: string;
};

/** The avatar portrait; its background colour follows the player's class. */
function PackAvatarBase({ avatar, size = 160, showAura = true, playerClass: classProp }: Props) {
  const storeClass = useGameStore((s) => s.playerClass);
  return <SvgAvatar avatar={avatar} size={size} playerClass={classProp ?? storeClass} showAura={showAura} />;
}

export default memo(PackAvatarBase);
