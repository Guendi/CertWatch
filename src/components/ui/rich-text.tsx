import { Fragment, type ReactNode } from "react";
import { splitPlaceholders } from "@/lib/i18n/translate";

export interface RichTextProps {
  /** Translated text whose remaining `{name}` placeholders are replaced by elements. */
  text: string;
  /** Elements per placeholder, e.g. `<code>` or `<strong>`. */
  values: Record<string, ReactNode>;
}

/**
 * Inserts elements into a translated sentence. Each language thus decides for itself where, say, a
 * highlighted name appears, instead of sentence fragments being assembled in the markup.
 */
export function RichText({ text, values }: RichTextProps) {
  return splitPlaceholders(text).map((part, index) => (
    <Fragment key={index}>
      {typeof part === "string" ? part : (values[part.placeholder] ?? `{${part.placeholder}}`)}
    </Fragment>
  ));
}
