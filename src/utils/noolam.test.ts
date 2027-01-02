import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildBridalSarees,
  buildPickSilkCards,
  buildRackItems,
  buildSixMoods,
  buildStyledLooks,
  computeBundleTotals,
  computeDiscountPercent,
} from '../components/noolam/noolamData';
import { PDF_CATALOG } from '../data/pdfCatalog';

test('computeBundleTotals calculates exact 10% bundle discount accurately', () => {
  const res = computeBundleTotals([{ price: 3200 }, { price: 800 }, { price: 1000 }], 0.1);
  assert.equal(res.rawTotal, 5000);
  assert.equal(res.discountAmount, 500);
  assert.equal(res.bundleTotal, 4500);
});

test('computeDiscountPercent handles MRP edge cases cleanly', () => {
  assert.equal(computeDiscountPercent(850, 1000), 15);
  assert.equal(computeDiscountPercent(1000, 1000), 0);
  assert.equal(computeDiscountPercent(1200, 1000), 0);
  assert.equal(computeDiscountPercent(500, undefined), 0);
});

test('NOOLAM showcase builders map live DEVITEX catalog cleanly without empty data', () => {
  const moods = buildSixMoods(PDF_CATALOG);
  assert.equal(moods.length, 6);
  assert.ok(moods.every((m) => Boolean(m.imageUrl) && m.count > 0));

  const looks = buildStyledLooks(PDF_CATALOG);
  assert.equal(looks.length, 8);
  assert.ok(looks.every((l) => l.pieces.length >= 4 && Boolean(l.modelImage)));

  const cards = buildPickSilkCards(PDF_CATALOG);
  assert.equal(cards.length, 7);
  assert.ok(cards.every((c) => c.price > 0 && Boolean(c.product.id)));

  const rack = buildRackItems(PDF_CATALOG);
  assert.ok(rack.length >= 12);
  assert.ok(rack.every((r) => Boolean(r.frontImage) && Boolean(r.backImage)));

  const bridal = buildBridalSarees(PDF_CATALOG);
  assert.equal(bridal.length, 7);
  assert.ok(bridal.every((b) => Boolean(b.imageUrl) && b.product.price > 0));
});
