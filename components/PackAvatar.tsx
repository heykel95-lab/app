import React, { memo } from "react";
import SvgAvatar from "./SvgAvatar";
import { AvatarConfig } from "../constants/avatar-pack";
import { useGameStore } from "../stores/game-store";

type Props = {
  avatar: AvatarConfig;
  size?: number;
  showAura?: boolean;
  playerClass?: string;
  cheer?: boolean;
  reactOnTap?: boolean;
};

/** The avatar portrait; its background colour follows the player's class. */
function PackAvatarBase({ avatar, size = 160, showAura = true, playerClass: classProp, cheer, reactOnTap }: Props) {
  const storeClass = useGameStore((s) => s.playerClass);
  return <SvgAvatar avatar={avatar} size={size} playerClass={classProp ?? storeClass} showAura={showAura} cheer={cheer} reactOnTap={reactOnTap} />;
}

export default memo(PackAvatarBase);
