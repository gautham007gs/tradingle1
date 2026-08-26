"use client";

import dynamic from "next/dynamic";

const AppAdmin = dynamic(() => import("@/AppAdmin"), { ssr: false });

export default function AdminCatchAll() {
  return <AppAdmin />;
}
