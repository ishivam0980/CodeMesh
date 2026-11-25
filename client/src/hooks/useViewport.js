import { useState, useEffect } from "react";

const getViewportState = () => {
  if (typeof window === "undefined") {
    return {
      width: 1280,
      isCompact: false,
      isMobile: false,
      isTablet: false,
      isLargeDesktop: false,
      isTouch: false,
    };
  }
  const width = window.innerWidth;
  const isTouch =
    window.matchMedia?.("(pointer: coarse)")?.matches ||
    "ontouchstart" in window;

  return {
    width,
    isCompact: width < 640,
    isMobile: width < 768,
    isTablet: width >= 768 && width < 1024,
    isLargeDesktop: width >= 1440,
    isTouch,
  };
};

/**
 * Tracks responsive viewport breakpoints and coarse-pointer state across the workspace.
 */
export const useViewport = () => {
  const [viewport, setViewport] = useState(getViewportState);

  useEffect(() => {
    const handleResize = () => setViewport(getViewportState());
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  return viewport;
};

export default useViewport;
