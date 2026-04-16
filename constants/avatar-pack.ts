export type SkinTone    = "light" | "tan" | "brown" | "dark";
export type HairStyle   = "short_1" | "short_2" | "spiky_1" | "long_waves" | "ponytail" | "bob";
export type HairColor   = "black" | "brown" | "blonde" | "silver";
export type BeardStyle  = "none" | "short_1" | "full_1";
export type OutfitStyle = "starter" | "hunter" | "shadow" | "elegant" | "sporty" | "mystic";
export type FaceType    = "round_1" | "sharp_1" | "soft_1";
export type EyeColor    = "brown" | "blue" | "green" | "gray" | "hazel" | "amber";
export type AvatarGender = "male" | "female";

export type AvatarConfig = {
  skinTone:    SkinTone;
  faceType:    FaceType;
  hairStyle:   HairStyle;
  hairColor:   HairColor;
  beardStyle:  BeardStyle;
  outfitStyle: OutfitStyle;
  eyeColor:    EyeColor;
  gender:      AvatarGender;
};

export const skinToneColors: Record<SkinTone, string> = {
  light: "#f5c5a3", tan: "#e8a87c", brown: "#c07d44", dark: "#8b5a2b",
};
export const hairColorValues: Record<HairColor, string> = {
  black: "#1a1a2e", brown: "#6b3a2a", blonde: "#c9962a", silver: "#b8bcc8",
};
export const outfitColors: Record<OutfitStyle, string> = {
  starter: "#2d3748", hunter: "#1a3a5c", shadow: "#0d0820",
  elegant: "#4a2060", sporty: "#1a4a3a", mystic: "#1a1a4a",
};
export const eyeColorValues: Record<EyeColor, string> = {
  brown: "#5c3d1a", blue: "#2d6aa0", green: "#2d7a4a",
  gray: "#5c6878", hazel: "#7a5a2a", amber: "#b87820",
};

// Human-readable labels for UI
export const skinToneLabels:  Record<SkinTone,    string> = { light: "Light", tan: "Tan", brown: "Brown", dark: "Dark" };
export const hairColorLabels: Record<HairColor,   string> = { black: "Black", brown: "Brown", blonde: "Blonde", silver: "Silver" };
export const hairStyleLabels: Record<HairStyle,   string> = { short_1: "Clean Cut", short_2: "Undercut", spiky_1: "Spiky", long_waves: "Long Waves", ponytail: "Ponytail", bob: "Bob Cut" };
export const beardStyleLabels:Record<BeardStyle,  string> = { none: "None", short_1: "Goatee", full_1: "Full Beard" };
export const faceTypeLabels:  Record<FaceType,    string> = { round_1: "Round", sharp_1: "Sharp", soft_1: "Soft" };
export const outfitStyleLabels:Record<OutfitStyle,string> = { starter: "Starter", hunter: "Hunter", shadow: "Shadow", elegant: "Elegant", sporty: "Sporty", mystic: "Mystic" };
export const eyeColorLabels:  Record<EyeColor,    string> = { brown: "Brown", blue: "Blue", green: "Green", gray: "Gray", hazel: "Hazel", amber: "Amber" };
export const genderLabels:    Record<AvatarGender,string> = { male: "Male", female: "Female" };
