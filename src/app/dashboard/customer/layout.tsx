import DashboardShell from "@/components/dashboard/DashboardShell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <DashboardShell role="customer">{children}</DashboardShell>;
}
