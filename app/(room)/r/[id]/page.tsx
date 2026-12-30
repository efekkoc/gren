import type { Metadata } from "next";
import RollView from "@/components/RollView";
export const metadata: Metadata = { title: "Gren", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  return <RollView id={(await params).id} />;
}
