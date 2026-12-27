import { Fragment } from "react";

/** Text from content/portfolio.ts. Parts in [square brackets] are still to be written and get the yellow marker. */
export default function Todo({ children }: { children: string }) {
  return children.split(/(\[[^\]]+\])/).map((part, i) => (part.startsWith("[") ? <mark key={i}>{part}</mark> : <Fragment key={i}>{part}</Fragment>));
}
