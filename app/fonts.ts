/**
 * Fonts are self-hosted from Fontsource npm packages (no network access needed
 * at build time). Each brand imports only its own families; these CSS
 * variables point at the family names.
 */
import "@fontsource-variable/inter/wght.css";
import "@/styles/shared/fonts.css";

const v = (variable: string) => ({ variable });
export const tynDisplay = v("");
export const tynBody = v("");
export const tynSerif = v("");
export const paDisplay = v("");
export const paBody = v("");
export const platformBody = v("");
