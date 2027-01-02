import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  CATEGORY_IMAGES,
  KURTI_IMAGE,
  PRODUCT_VARIANT_IMAGES,
  SAREE_360_IMAGES,
  PDF_CATALOG,
  resolveProductDefaultImage,
} from '../data/pdfCatalog';
import { getInventoryGroupForProduct, INVENTORY_GROUPS } from './inventoryCategories';

test('all referenced catalog and variant studio images exist on disk', () => {
  const urls = new Set<string>([
    ...Object.values(CATEGORY_IMAGES),
    ...Object.values(PRODUCT_VARIANT_IMAGES),
    ...Object.values(SAREE_360_IMAGES),
    KURTI_IMAGE,
  ]);
  for (const url of urls) {
    const abs = path.join(process.cwd(), url.replace(/^\//, ''));
    assert.equal(fs.existsSync(abs), true, `Missing image asset on disk: ${url}`);
  }

  for (const color of ['blue', 'maroon', 'emerald'] as const) {
    const set = new Set([
      SAREE_360_IMAGES[`${color}Front`],
      SAREE_360_IMAGES[`${color}Right`],
      SAREE_360_IMAGES[`${color}Back`],
      SAREE_360_IMAGES[`${color}Left`],
    ]);
    assert.equal(set.size, 4, `Expected 4 distinct 360° angles for ${color} sarees`);
  }
});

test('innerwear products map to dedicated bra, slip, and essentials photos', () => {
  assert.equal(
    resolveProductDefaultImage('SPORTS BRA 85', 'essentials', '5316'),
    PRODUCT_VARIANT_IMAGES.innerwearBra
  );
  assert.equal(
    resolveProductDefaultImage('PRINCY BRA 90', 'essentials', '5311'),
    PRODUCT_VARIANT_IMAGES.innerwearBra
  );
  assert.equal(
    resolveProductDefaultImage('JOSHIL SLIP 80', 'essentials', '5321'),
    PRODUCT_VARIANT_IMAGES.innerwearSlip
  );
  assert.equal(
    resolveProductDefaultImage('ROSE SLIP 95', 'essentials', '5342'),
    PRODUCT_VARIANT_IMAGES.innerwearSlip
  );
  assert.equal(
    resolveProductDefaultImage('JOSHIL PANTIES80', 'essentials', '5327'),
    CATEGORY_IMAGES.essentials
  );
});

test('sarees and lehengas resolve color keywords and distribute variant images', () => {
  assert.equal(
    resolveProductDefaultImage('RED GULAB', 'designer-sarees', '5027'),
    PRODUCT_VARIANT_IMAGES.silkMaroon
  );
  assert.equal(
    resolveProductDefaultImage('HARIYALI', 'designer-sarees', '5033'),
    PRODUCT_VARIANT_IMAGES.silkEmerald
  );
  assert.equal(
    resolveProductDefaultImage('Sky blue dot sarees', 'designer-sarees', '5388'),
    PRODUCT_VARIANT_IMAGES.silkRoyalBlue
  );
  assert.equal(
    resolveProductDefaultImage('Bridal Mayil Pattu', 'silk-pattu', '5426'),
    PRODUCT_VARIANT_IMAGES.silkMaroon
  );

  const lehengaImages = new Set([
    resolveProductDefaultImage('LEGHANGA', 'lehengas-ethnic', '5304'),
    resolveProductDefaultImage('LEGHANGA', 'lehengas-ethnic', '5306'),
    resolveProductDefaultImage('LEGHANGA', 'lehengas-ethnic', '5307'),
  ]);
  assert.ok(lehengaImages.size >= 2, 'Expected multiple lehenga variant photos across SKUs');
});

test('every catalog product has valid bundled image, color variants, and preserved stock sum', () => {
  assert.ok(PDF_CATALOG.length > 400);
  const validAssets = new Set<string>([
    ...Object.values(CATEGORY_IMAGES),
    ...Object.values(PRODUCT_VARIANT_IMAGES),
    KURTI_IMAGE,
  ]);

  for (const product of PDF_CATALOG) {
    assert.ok(
      product.imageUrl && product.imageUrl.startsWith('/src/assets/images/'),
      `Missing bundled imageUrl for ${product.barcode}`
    );
    assert.ok(validAssets.has(product.imageUrl), `Unknown imageUrl for ${product.barcode}: ${product.imageUrl}`);

    const variants = product.colorVariants ?? [];
    assert.ok(variants.length >= 2, `Expected >=2 colorVariants for ${product.barcode} (${product.name})`);

    const sumQty = variants.reduce((acc, v) => acc + v.stockQty, 0);
    assert.equal(
      sumQty,
      product.stockQty,
      `Variant stock sum (${sumQty}) must equal product.stockQty (${product.stockQty}) for ${product.barcode}`
    );

    assert.equal(
      variants[0].imageUrl,
      product.imageUrl,
      `Primary swatch image should match product.imageUrl for ${product.barcode}`
    );
    if (product.stockQty > 0) {
      assert.equal(
        variants[0].available,
        true,
        `Primary swatch should be available when stockQty > 0 for ${product.barcode}`
      );
      assert.ok(
        variants[0].stockQty > 0,
        `Primary swatch should have positive stock when stockQty > 0 for ${product.barcode}`
      );
    }

    for (const v of variants) {
      assert.ok(v.name.trim().length > 0, `Blank swatch name on ${product.barcode}`);
      assert.ok(/^#[0-9A-Fa-f]{6}$/.test(v.hex), `Invalid hex ${v.hex} on ${product.barcode}`);
      assert.ok(v.imageUrl && validAssets.has(v.imageUrl), `Invalid variant image on ${product.barcode}: ${v.imageUrl}`);
      assert.equal(v.available, v.stockQty > 0, `Availability mismatch on ${product.barcode} (${v.name})`);
    }
  }
});

test('all 8 inventory groups have distinct studio product photos and color variants', () => {
  const expectedGroups = INVENTORY_GROUPS.map((g) => g.id).filter((id) => id !== 'all');
  const imagesByGroup = new Map<string, Set<string>>();
  const countsByGroup = new Map<string, number>();

  for (const id of expectedGroups) {
    imagesByGroup.set(id, new Set<string>());
    countsByGroup.set(id, 0);
  }

  for (const product of PDF_CATALOG) {
    const groupId = getInventoryGroupForProduct(product);
    countsByGroup.set(groupId, (countsByGroup.get(groupId) || 0) + 1);
    const bucket = imagesByGroup.get(groupId)!;
    if (product.imageUrl) bucket.add(product.imageUrl);
    for (const v of product.colorVariants ?? []) {
      if (v.imageUrl) bucket.add(v.imageUrl);
    }
  }

  for (const groupId of expectedGroups) {
    const count = countsByGroup.get(groupId) || 0;
    const uniqueImgs = imagesByGroup.get(groupId)?.size || 0;
    assert.ok(count >= 1, `Expected products in group ${groupId}`);
    assert.ok(
      uniqueImgs >= 2,
      `Expected >=2 distinct images in group ${groupId}, found ${uniqueImgs}`
    );
  }
});
