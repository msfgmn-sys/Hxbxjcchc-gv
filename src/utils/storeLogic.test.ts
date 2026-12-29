import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeNextDailyClaim,
  filterStoreApps,
  formatDownloads,
  formatPriceLabel,
  getPointsTier,
  isAdminEmail,
  validateAppSubmission,
} from './storeLogic';
import type { StoreApp } from '../types/store';

test('daily reward continues streak when claimed yesterday and blocks same-day repeat', () => {
  const today = new Date('2026-12-29T10:00:00');
  const blocked = computeNextDailyClaim(3, '2026-12-29', today);
  assert.equal(blocked, null);

  const continued = computeNextDailyClaim(2, '2026-12-28', today);
  assert.ok(continued);
  assert.equal(continued.nextStreak, 3);
  assert.equal(continued.reward, 20);
  assert.equal(continued.todayKey, '2026-12-29');

  const reset = computeNextDailyClaim(5, '2026-12-20', today);
  assert.ok(reset);
  assert.equal(reset.nextStreak, 1);
  assert.equal(reset.reward, 10);
});

test('points tier calculation matches thresholds', () => {
  assert.equal(getPointsTier(0).name, 'برونزي');
  assert.equal(getPointsTier(250).name, 'فضي');
  assert.equal(getPointsTier(750).name, 'ذهبي');
  assert.equal(getPointsTier(1200).name, 'بلاتيني');
  assert.equal(getPointsTier(1200).nextAt, null);
});

test('admin email matching is case-insensitive and trimmed', () => {
  assert.equal(isAdminEmail('mohamedhossamm41@gmail.com'), true);
  assert.equal(isAdminEmail('  MohamedHossamm41@Gmail.com '), true);
  assert.equal(isAdminEmail('other@example.com'), false);
});

test('app submission validation catches missing and out-of-range fields', () => {
  const base = {
    name: 'تطبيق تجريبي',
    shortDescription: 'وصف مختصر واضح للتطبيق',
    description: 'هذا وصف كامل وتفصيلي لمزايا التطبيق وخصائصه المتعددة.',
    category: 'tools' as const,
    appType: 'app' as const,
    version: '1.0.0',
    size: '24 MB',
    fileName: 'app.apk',
    downloadUrl: 'https://example.com/app.apk',
    pricingType: 'points' as const,
    pointsCost: 80,
    priceAmount: 0,
    iconUrl: '',
    bannerUrl: '',
    screenshots: [],
  };

  assert.equal(validateAppSubmission(base), null);
  assert.ok(validateAppSubmission({ ...base, name: 'أ' }));
  assert.ok(validateAppSubmission({ ...base, pointsCost: 0 }));
  assert.ok(validateAppSubmission({ ...base, pricingType: 'paid', priceAmount: 0 }));
});

test('filterStoreApps hides pending apps by default and filters by type/pricing/search', () => {
  const sample: StoreApp[] = [
    {
      id: 'a1',
      name: 'صقر الواحة',
      shortDescription: 'لعبة مغامرات سريعة',
      description: 'مغامرة شيقة في عالم الواحة.',
      category: 'games',
      appType: 'game',
      developerId: 'dev1',
      developerName: 'أستوديو الواحة',
      iconUrl: '',
      bannerUrl: '',
      screenshots: [],
      version: '1.0',
      size: '120 MB',
      fileName: 'falcon.apk',
      downloadUrl: '',
      pricingType: 'points',
      pointsCost: 90,
      priceAmount: 0,
      status: 'approved',
      featured: true,
      downloadsCount: 1500000,
      ratingAvg: 4.8,
      ratingCount: 300,
      adminNote: '',
    },
    {
      id: 'a2',
      name: 'تطبيق قيد المراجعة',
      shortDescription: 'قيد المراجعة الآن',
      description: 'هذا التطبيق لم تتم الموافقة عليه بعد.',
      category: 'tools',
      appType: 'app',
      developerId: 'dev1',
      developerName: 'مطور جديد',
      iconUrl: '',
      bannerUrl: '',
      screenshots: [],
      version: '1.0',
      size: '10 MB',
      fileName: 'tool.apk',
      downloadUrl: '',
      pricingType: 'free',
      pointsCost: 0,
      priceAmount: 0,
      status: 'pending',
      featured: false,
      downloadsCount: 0,
      ratingAvg: 0,
      ratingCount: 0,
      adminNote: '',
    },
  ];

  assert.equal(filterStoreApps(sample, {}).length, 1);
  assert.equal(filterStoreApps(sample, { pricing: 'points' }).length, 1);
  assert.equal(filterStoreApps(sample, { search: 'صقر' }).length, 1);
  assert.equal(filterStoreApps(sample, { pricing: 'free' }).length, 0);
  assert.equal(formatPriceLabel(sample[0]), '90 نقطة');
  assert.equal(formatDownloads(1500000), '+1.5 مليون');
});
