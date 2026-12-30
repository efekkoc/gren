import Shell, { meta, view } from "@/components/Shell";
export const metadata = meta("tr");
export const viewport = view;
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell lang="tr">{children}</Shell>;
}
