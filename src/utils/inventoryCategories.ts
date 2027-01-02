import type { Product } from '../types';

export type InventoryGroupId =
  | 'all'
  | 'saree'
  | 'blouse'
  | 'top'
  | 'kurti'
  | 'lehenga'
  | 'nightwear'
  | 'bottoms'
  | 'innerwear';

export interface InventoryGroupMeta {
  id: InventoryGroupId;
  label: string;
  shortLabel: string;
}

export const INVENTORY_GROUPS: InventoryGroupMeta[] = [
  { id: 'all', label: 'All Categories', shortLabel: 'All' },
  { id: 'saree', label: 'Sarees', shortLabel: 'Saree' },
  { id: 'top', label: 'Tops & Western', shortLabel: 'Top' },
  { id: 'kurti', label: 'Kurta / Kurti', shortLabel: 'Kurta/Kurti' },
  { id: 'blouse', label: 'Blouses & Linings', shortLabel: 'Blouse' },
  { id: 'innerwear', label: 'Innerwear & Care', shortLabel: 'Innerwear' },
  { id: 'lehenga', label: 'Lehengas & Sets', shortLabel: 'Lehenga' },
  { id: 'nightwear', label: 'Nightwear & Sal', shortLabel: 'Nightwear' },
  { id: 'bottoms', label: 'Bottoms & Dupattas', shortLabel: 'Bottoms' },
];

export function isKurtaKurtiName(name: string): boolean {
  const n = name.toUpperCase();
  return n.includes('KURTI') || n.includes('KURTA');
}

export function getInventoryGroupForProduct(product: Pick<Product, 'name' | 'category'>): Exclude<InventoryGroupId, 'all'> {
  if (isKurtaKurtiName(product.name)) return 'kurti';
  switch (product.category) {
    case 'silk-pattu':
    case 'cotton-poonam':
    case 'designer-sarees':
      return 'saree';
    case 'western-wear':
      return 'top';
    case 'blouses-linings':
      return 'blouse';
    case 'essentials':
      return 'innerwear';
    case 'lehengas-ethnic':
      return 'lehenga';
    case 'nightwear-lounge':
      return 'nightwear';
    case 'bottoms-dupattas':
      return 'bottoms';
  }
}

export interface InventoryGroupSummary {
  id: InventoryGroupId;
  label: string;
  shortLabel: string;
  skuCount: number;
  totalUnits: number;
  lowStockCount: number;
  outOfStockCount: number;
  stockValue: number;
}

export function computeInventoryGroupSummaries(products: Product[]): InventoryGroupSummary[] {
  const bucket = new Map<InventoryGroupId, InventoryGroupSummary>();
  for (const g of INVENTORY_GROUPS) {
    bucket.set(g.id, {
      id: g.id,
      label: g.label,
      shortLabel: g.shortLabel,
      skuCount: 0,
      totalUnits: 0,
      lowStockCount: 0,
      outOfStockCount: 0,
      stockValue: 0,
    });
  }

  for (const p of products) {
    const groupId = getInventoryGroupForProduct(p);
    for (const key of ['all', groupId] as const) {
      const s = bucket.get(key)!;
      s.skuCount += 1;
      s.totalUnits += p.stockQty;
      s.stockValue += p.stockQty * p.price;
      if (p.stockQty === 0) s.outOfStockCount += 1;
      else if (p.stockQty <= 5) s.lowStockCount += 1;
    }
  }

  return INVENTORY_GROUPS.map((g) => bucket.get(g.id)!);
}
