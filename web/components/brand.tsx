import Image from "next/image";
import Link from "next/link";
import { PublicNavigation } from "@/components/public-navigation";

export function Brand({ footer = false }: { footer?: boolean }) {
  return (
    <Link href="/" className="brand" aria-label="Pet House, inicio">
      <Image
        src="/logo-pet-house.png"
        alt=""
        width={2172}
        height={724}
        sizes="(max-width: 760px) 146px, 176px"
        loading={footer ? "lazy" : "eager"}
        className="brand-logo"
      />
    </Link>
  );
}

export function PublicHeader() {
  return (
    <header className="public-header">
      <div className="site-width header-inner">
        <Brand />
        <PublicNavigation />
      </div>
    </header>
  );
}
