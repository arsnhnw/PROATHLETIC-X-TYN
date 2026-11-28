/** A CSS-module class map. Shared behaviour components receive the brand's own styles. */
export type Styles = Readonly<Record<string, string>>;

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");
