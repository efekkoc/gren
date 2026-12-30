import Shell, { view } from "@/components/Shell";
export const viewport = { ...view, themeColor: "#000000" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return <Shell lang="en">{children}</Shell>;
}
