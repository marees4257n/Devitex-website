import assert from 'node:assert/strict';
import test from 'node:test';
import {
  computeInventoryGroupSummaries,
  getInventoryGroupForProduct,
} from './inventoryCategories.ts';
import type { Product } from '../types.ts';

function makeProduct(partial: Partial<Product> & Pick<Product, 'barcode' | 'name' | 'category'>): Product {
  return {
    id: `prod_${partial.barcode}`,
    price: 500,
    mrp: 600,
    stockQty: 10,
    unit: 'unit',
    description: '',
    featured: false,
    active: true,
    ...partial,
  };
}

test('groups sarees, tops, kurtis, blouses, innerwear accurately', () => {
  assert.equal(getInventoryGroupForProduct({ name: 'JAPAN SILK', category: 'silk-pattu' }), 'saree');
  assert.equal(getInventoryGroupForProduct({ name: 'FANCY COTTON', category: 'cotton-poonam' }), 'saree');
  assert.equal(getInventoryGroupForProduct({ name: 'SHILPKALA', category: 'designer-sarees' }), 'saree');
  assert.equal(getInventoryGroupForProduct({ name: 'WESTERN TOPS', category: 'western-wear' }), 'top');
  assert.equal(getInventoryGroupForProduct({ name: 'Fancy kurties NFAdi 07-24', category: 'western-wear' }), 'kurti');
  assert.equal(getInventoryGroupForProduct({ name: 'SILK WORK BLOUSE', category: 'blouses-linings' }), 'blouse');
  assert.equal(getInventoryGroupForProduct({ name: 'PRINCY BRA 80', category: 'essentials' }), 'innerwear');
  assert.equal(getInventoryGroupForProduct({ name: 'LEGHANGA', category: 'lehengas-ethnic' }), 'lehenga');
  assert.equal(getInventoryGroupForProduct({ name: 'SILVER NIGHTY', category: 'nightwear-lounge' }), 'nightwear');
  assert.equal(getInventoryGroupForProduct({ name: 'Dupatta GSMS', category: 'bottoms-dupattas' }), 'bottoms');
});

test('computes per-category totals and stock alerts accurately', () => {
  const items: Product[] = [
    makeProduct({ barcode: '1', name: 'GANGA PATTU', category: 'silk-pattu', price: 600, stockQty: 4 }),
    makeProduct({ barcode: '2', name: 'WESTERN TOP', category: 'western-wear', price: 300, stockQty: 0 }),
    makeProduct({ barcode: '3', name: 'Cotton Kurti', category: 'western-wear', price: 400, stockQty: 8 }),
    makeProduct({ barcode: '4', name: 'ROSE SLIP', category: 'essentials', price: 120, stockQty: 10 }),
  ];
  const summaries = computeInventoryGroupSummaries(items);
  const byId = new Map(summaries.map((s) => [s.id, s]));

  assert.equal(byId.get('all')?.skuCount, 4);
  assert.equal(byId.get('all')?.totalUnits, 22);
  assert.equal(byId.get('all')?.lowStockCount, 1);
  assert.equal(byId.get('all')?.outOfStockCount, 1);
  assert.equal(byId.get('saree')?.skuCount, 1);
  assert.equal(byId.get('top')?.skuCount, 1);
  assert.equal(byId.get('kurti')?.skuCount, 1);
  assert.equal(byId.get('innerwear')?.stockValue, 1200);
});
