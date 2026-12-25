import { Suspense } from "react";
import { AdminNav } from "@/components/admin/nav";
import { Wordmark } from "@/components/brand/logo";
import { Button } from "@/components/ui/button";
import { ROLE_LABEL, requireStaff, type StaffRole } from "@/lib/auth";
import { signOut } from "@/lib/auth-actions";
import Loading from "./loading";

const SHOP: StaffRole[] = ["owner", "pharmacist", "staff"];
const NAV: { href: string; label: string; roles?: StaffRole[] }[] = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/prescriptions", label: "Prescriptions", roles: ["owner", "pharmacist"] },
  { href: "/admin/products", label: "Products", roles: SHOP },
  { href: "/admin/inventory", label: "Inventory", roles: SHOP },
  { href: "/admin/customers", label: "Customers", roles: SHOP },
  { href: "/admin/manage/categories", label: "Categories", roles: SHOP },
  { href: "/admin/manage/brands", label: "Brands", roles: SHOP },
  { href: "/admin/manage/coupons", label: "Coupons", roles: ["owner", "staff"] },
  { href: "/admin/manage/pincodes", label: "Delivery areas", roles: ["owner", "staff"] },
  { href: "/admin/manage/banners", label: "Banners", roles: ["owner", "staff"] },
  { href: "/admin/manage/faqs", label: "FAQ", roles: ["owner", "staff"] },
  { href: "/admin/reports", label: "Reports", roles: ["owner", "pharmacist"] },
  { href: "/admin/staff", label: "Staff", roles: ["owner"] },
  { href: "/admin/audit", label: "Audit log", roles: ["owner"] },
  { href: "/admin/settings", label: "Store details", roles: ["owner"] },
  { href: "/admin/profile", label: "Your password" },
];

export default function PanelLayout({ children }: LayoutProps<"/admin">) {
  return <Suspense fallback={<Loading />}><Panel>{children}</Panel></Suspense>;
}

async function Panel({ children }: { children: React.ReactNode }) {
  const staff = await requireStaff();
  const items = NAV.filter((n) => !n.roles || n.roles.includes(staff.role)).map(({ href, label }) => ({ href, label }));
  return (
    <div className="min-h-dvh lg:grid print:block lg:grid-cols-[248px_1fr]">
      <aside className="print:hidden border-b border-mist bg-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:border-r lg:border-b-0">
        <div className="flex items-center justify-between px-5 py-4 lg:py-6">
          <Wordmark />
          <form action={signOut} className="lg:hidden">
            <input type="hidden" name="area" value="admin" />
            <Button type="submit" variant="quiet">Sign out</Button>
          </form>
        </div>
        <div className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto lg:pb-4"><AdminNav items={items} /></div>
        <div className="hidden gap-1 border-t border-mist p-5 lg:grid">
          <p className="font-semibold">{staff.display_name}</p>
          <p className="text-sm text-ink-soft">{ROLE_LABEL[staff.role]}</p>
          <form action={signOut}>
            <input type="hidden" name="area" value="admin" />
            <Button type="submit" variant="quiet" className="-ml-3">Sign out</Button>
          </form>
        </div>
      </aside>
      <main className="min-w-0 px-5 py-8 sm:px-8 lg:px-10 lg:py-10 print:p-0">{children}</main>
    </div>
  );
}
