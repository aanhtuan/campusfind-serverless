export const themeStorageKey = "campusfind-theme";

// Run when the document head is parsed, before the saved palette is painted.
export const themeStartupScript = `
try {
  if (localStorage.getItem(${JSON.stringify(themeStorageKey)}) === "light") {
    document.documentElement.dataset.theme = "light";
  }
} catch {}
`;
