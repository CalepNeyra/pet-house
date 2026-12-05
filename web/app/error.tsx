"use client";

import { useRouter } from "next/navigation";
import { startTransition } from "react";
import { ErrorScreen } from "@/components/error-screen";

export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();
  return <ErrorScreen code={500} retry={() => startTransition(() => { router.refresh(); reset(); })} />;
}
