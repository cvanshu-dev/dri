export const garmentCatalog = [
  { name: "Shirt", laundry: 35, dryCleaning: 100, pressing: 15 },
  { name: "T-shirt", laundry: 30, dryCleaning: 80, pressing: 12 },
  { name: "Trouser", laundry: 40, dryCleaning: 120, pressing: 20 },
  { name: "Jeans", laundry: 45, dryCleaning: 130, pressing: 20 },
  { name: "Kurta", laundry: 45, dryCleaning: 130, pressing: 25 },
  { name: " saree", laundry: 0, dryCleaning: 250, pressing: 100 },
  { name: "Suit (2-piece)", laundry: 0, dryCleaning: 450, pressing: 120 },
  { name: "Jacket", laundry: 0, dryCleaning: 250, pressing: 80 },
] as const;

export const serviceKeys = {
  "Everyday laundry": "laundry",
  "Dry cleaning": "dryCleaning",
  "Steam & press": "pressing",
} as const;

export type PricedService = keyof typeof serviceKeys;

export function priceFor(garment: string, service: string) {
  const item = garmentCatalog.find((entry) => entry.name.trim() === garment);
  if (!item || !(service in serviceKeys)) return null;
  const key = serviceKeys[service as PricedService];
  const price = item[key];
  return price > 0 ? price : null;
}
