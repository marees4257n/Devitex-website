import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatPromoScheduleLabel,
  fromDateTimeLocalInput,
  getPromoSlideStatus,
  isPromoSlideLive,
  toDateTimeLocalInput,
} from './promoSchedule';

test('getPromoSlideStatus evaluates hidden, scheduled, live, and expired windows', () => {
  const now = Date.parse('2026-12-31T10:00:00.000Z');
  assert.equal(getPromoSlideStatus({ active: false }, now), 'hidden');
  assert.equal(getPromoSlideStatus({ active: true }, now), 'live');
  assert.equal(
    getPromoSlideStatus(
      { active: true, startAt: '2027-01-02T00:00:00.000Z' },
      now
    ),
    'scheduled'
  );
  assert.equal(
    getPromoSlideStatus(
      {
        active: true,
        startAt: '2026-12-30T00:00:00.000Z',
        endAt: '2027-01-02T00:00:00.000Z',
      },
      now
    ),
    'live'
  );
  assert.equal(
    getPromoSlideStatus(
      {
        active: true,
        startAt: '2026-12-20T00:00:00.000Z',
        endAt: '2026-12-30T00:00:00.000Z',
      },
      now
    ),
    'expired'
  );
  assert.equal(
    isPromoSlideLive({ active: true, startAt: '2027-01-02T00:00:00.000Z' }, now),
    false
  );
  assert.equal(
    isPromoSlideLive({ active: true, startAt: '2026-12-30T00:00:00.000Z' }, now),
    true
  );
});

test('datetime-local conversions and schedule label formatting', () => {
  const local = '2027-01-02T14:30';
  const iso = fromDateTimeLocalInput(local);
  assert.ok(iso.endsWith('Z'));
  assert.equal(toDateTimeLocalInput(iso), local);
  assert.equal(fromDateTimeLocalInput(''), '');
  assert.equal(toDateTimeLocalInput('invalid'), '');
  assert.ok(formatPromoScheduleLabel({ startAt: iso }).startsWith('Starts '));
  assert.ok(formatPromoScheduleLabel({ endAt: iso }).startsWith('Ends '));
  assert.ok(formatPromoScheduleLabel({ startAt: iso, endAt: iso }).includes(' → '));
  assert.equal(formatPromoScheduleLabel({}), '');
});
