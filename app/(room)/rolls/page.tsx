import type { Metadata } from "next";
import Rolls from "@/components/Rolls";
export const metadata: Metadata = { title: "Gren", robots: { index: false } };
export default function Page() { return <Rolls />; }
