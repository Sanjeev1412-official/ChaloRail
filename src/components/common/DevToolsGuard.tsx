"use client";

import { useEffect } from "react";

/**
 * Blocks browser context menu and common developer-tool / view-source shortcuts
 * and silences console inspection helpers in production builds.
 */
export function DevToolsGuard() {
  useEffect(() => {
    const blockContextMenu = (e: MouseEvent) => {
      e.preventDefault();
    };

    const blockDevToolsKeys = (e: KeyboardEvent) => {
      const key = e.key.toUpperCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      if (e.key === "F12") {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // Windows/Linux: Ctrl+Shift+I/J/C/K, macOS: Cmd+Opt+I/J/C/K
      if (
        ((e.ctrlKey && e.shiftKey) || (e.metaKey && e.altKey)) &&
        ["I", "J", "C", "K"].includes(key)
      ) {
        e.preventDefault();
        e.stopPropagation();
        return;
      }

      // View source (Ctrl/Cmd+U) or Save page (Ctrl/Cmd+S)
      if (ctrlOrMeta && !e.shiftKey && ["U", "S"].includes(key)) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("contextmenu", blockContextMenu, { capture: true });
    window.addEventListener("keydown", blockDevToolsKeys, { capture: true });

    if (process.env.NODE_ENV === "production") {
      const noop = () => {};
      try {
        console.log = noop;
        console.info = noop;
        console.debug = noop;
        console.warn = noop;
        console.table = noop;
      } catch {
        // Ignore read-only console environments
      }
    }

    return () => {
      document.removeEventListener("contextmenu", blockContextMenu, {
        capture: true,
      });
      window.removeEventListener("keydown", blockDevToolsKeys, { capture: true });
    };
  }, []);

  return null;
}
