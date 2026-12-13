"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { themeStorageKey } from "@/lib/theme";

function getTheme() {
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function getDefaultTheme() {
  return "dark" as const;
}

function subscribe(onChange: () => void) {
  const root = document.documentElement;
  const observer = new MutationObserver(onChange);
  observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  const syncStorage = (event: StorageEvent) => {
    if (event.key === themeStorageKey || event.key === null) {
      root.dataset.theme = event.newValue === "light" ? "light" : "dark";
    }
  };
  window.addEventListener("storage", syncStorage);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", syncStorage);
  };
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, getTheme, getDefaultTheme);
  const Icon = theme === "dark" ? Sun : Moon;
  const label = theme === "dark" ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối";
  return (
    <Button
      type="button"
      variant="outline"
      size="icon"
      aria-label={label}
      title={label}
      onClick={() => {
        const next = getTheme() === "dark" ? "light" : "dark";
        document.documentElement.dataset.theme = next;
        try { window.localStorage.setItem(themeStorageKey, next); } catch { /* The current page can still switch. */ }
      }}
    >
      <Icon aria-hidden="true" />
    </Button>
  );
}
