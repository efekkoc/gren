import Shell, { meta, view } from "@/components/Shell";
export const metadata = meta("en");
export const viewport = view;
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell lang="en">{children}</Shell>;
}
