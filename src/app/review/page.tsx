import type { Metadata } from "next";
import Review from "./Review";

export const metadata: Metadata = { title: "Note review", robots: { index: false, follow: false }, referrer: "no-referrer" };

export default function Page() {
  return <Review />;
}
