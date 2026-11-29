import { ensureContent } from "@/lib/content/store";
import type { Metadata } from "next";
import { CityPage, cityMetadata } from "@/components/pages/city-page";
import { cities } from "@/content/cities";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;

export function generateStaticParams() {
  return cities.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return cityMetadata("en", slug);
}

export default async function Page({ params }: Props) {
  await ensureContent();
  const { slug } = await params;
  return <CityPage locale="en" slug={slug} />;
}
