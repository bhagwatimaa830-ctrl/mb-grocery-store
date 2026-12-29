const COLLAGE_STORAGE_KEY = "mb_category_collage_v1";

export type CategoryCollageSlots = [string, string, string, string];
export type CategoryCollageMap = Record<string, CategoryCollageSlots>;

export function readCategoryCollages(): CategoryCollageMap {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(COLLAGE_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: CategoryCollageMap = {};
    for (const [key, val] of Object.entries(parsed)) {
      if (Array.isArray(val)) {
        clean[key] = [
          String(val[0] ?? ""),
          String(val[1] ?? ""),
          String(val[2] ?? ""),
          String(val[3] ?? ""),
        ];
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function writeCategoryCollage(categoryId: string, slots: CategoryCollageSlots) {
  if (typeof window === "undefined" || !categoryId) return;
  const current = readCategoryCollages();
  current[categoryId] = slots;
  window.localStorage.setItem(COLLAGE_STORAGE_KEY, JSON.stringify(current));
  window.dispatchEvent(new Event("mb-category-collage-updated"));
}