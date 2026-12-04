"use client";

import React, { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ChaloRailLogo } from "@/components/brand/ChaloRailLogo";
import {
  clearDestinationIfOutside,
  hasActiveDestinationSnapshot,
  setRouteReverseExiting,
  triggerReverseFlightFromDestination,
} from "@/lib/searchTransition";

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const reverseTimerRef = useRef<number | null>(null);

  useEffect(() => {
    clearDestinationIfOutside(pathname);
  }, [pathname]);

  const handleLogoClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (pathname === "/" || !hasActiveDestinationSnapshot(pathname)) {
      return;
    }
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    e.preventDefault();
    router.prefetch("/");
    setRouteReverseExiting(true);
    if (reverseTimerRef.current !== null) {
      window.clearTimeout(reverseTimerRef.current);
    }
    reverseTimerRef.current = window.setTimeout(() => {
      triggerReverseFlightFromDestination();
      router.push("/");
    }, 150);
  };

  return (
    <header className="sticky top-0 z-40 w-full text-[#141414]">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between px-4 sm:px-6 lg:px-8">
        <Link href="/" onClick={handleLogoClick} className="focus:outline-none">
          <ChaloRailLogo size={30} showWordmark tone="light" />
        </Link>
      </div>
    </header>
  );
}
