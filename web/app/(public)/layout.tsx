import { PublicHeader } from "@/components/brand";
import { BookingAuthProvider } from "@/components/booking-auth-modal";
import { ServiceCatalogProvider } from "@/components/catalog";
import { PublicFooter } from "@/components/public-footer";
import { PublicMotion } from "@/components/public-motion";
import "./public.css";

export default function PublicLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <ServiceCatalogProvider>
      <div className="public-site">
        <BookingAuthProvider>
          <PublicHeader />
          <PublicMotion />
          {children}
          <PublicFooter />
        </BookingAuthProvider>
      </div>
    </ServiceCatalogProvider>
  );
}
