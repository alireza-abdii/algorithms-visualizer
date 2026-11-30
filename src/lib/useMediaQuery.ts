import { useEffect, useState } from "react";

/**
 * Subscribe safely to a CSS media query on the client without SSR mismatch.
 */
export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState<boolean>(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return false;
    }
    return window.matchMedia(query).matches;
  });

  useEffect(() => {
    if (
      typeof window === "undefined" ||
      typeof window.matchMedia !== "function"
    ) {
      return;
    }
    const mediaQueryList = window.matchMedia(query);
    setMatches(mediaQueryList.matches);

    const handleChange = (event: MediaQueryListEvent) => {
      setMatches(event.matches);
    };

    mediaQueryList.addEventListener("change", handleChange);
    return () => {
      mediaQueryList.removeEventListener("change", handleChange);
    };
  }, [query]);

  return matches;
}

/** True on phones narrow enough to switch drawers/tabs to compact mobile modes (< 640px). */
export function useIsMobile(): boolean {
  return useMediaQuery("(max-width: 639px)");
}

/** True below Tailwind md breakpoint (< 768px) where Stage/Code tabs switch neatly. */
export function useIsCompactViewport(): boolean {
  return useMediaQuery("(max-width: 767px)");
}

/** True on touch / coarse-pointer devices. */
export function useIsCoarsePointer(): boolean {
  return useMediaQuery("(pointer: coarse)");
}
