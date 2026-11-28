/** Apartado de un documento legal (políticas y términos). */
export type PolicySection = {
  readonly id: string;
  readonly title: string;
  readonly paragraphs?: readonly string[];
  readonly items?: readonly string[];
  readonly after?: readonly string[];
  readonly subsections?: readonly PolicySection[];
};
