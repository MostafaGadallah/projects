import { toTimelineItems, withTimeline, mapDeliveryResponse } from './statusHistory';

describe('toTimelineItems', () => {
  it('maps Prisma status-history rows to timeline items', () => {
    const rows = [
      {
        id: 'h1',
        deliveryId: 'd1',
        previousStatus: null,
        newStatus: 'PENDING',
        changedById: 'u1',
        note: 'Delivery request created',
        createdAt: '2026-12-17T09:15:00.000Z',
        changedBy: { name: 'Dina Sherif' },
      },
      {
        id: 'h2',
        previousStatus: 'PENDING',
        newStatus: 'CONFIRMED',
        note: null,
        createdAt: '2026-12-17T10:00:00.000Z',
        changedBy: null,
      },
    ];

    expect(toTimelineItems(rows)).toEqual([
      {
        status: 'PENDING',
        timestamp: '2026-12-17T09:15:00.000Z',
        note: 'Delivery request created',
        actor: 'Dina Sherif',
      },
      {
        status: 'CONFIRMED',
        timestamp: '2026-12-17T10:00:00.000Z',
        note: null,
        actor: null,
      },
    ]);
  });

  it('returns an empty list for a missing or malformed history', () => {
    expect(toTimelineItems(undefined)).toEqual([]);
    expect(toTimelineItems(null)).toEqual([]);
    expect(toTimelineItems({})).toEqual([]);
  });

  it('drops rows that carry no status or no timestamp instead of rendering blanks', () => {
    const rows = [
      { newStatus: null, createdAt: '2026-12-17T09:15:00.000Z' },
      { newStatus: 'IN_TRANSIT' },
      { newStatus: 'DELIVERED', createdAt: '2026-12-17T12:00:00.000Z' },
    ];

    expect(toTimelineItems(rows).map((item) => item.status)).toEqual(['DELIVERED']);
  });
});

describe('withTimeline', () => {
  it('adds a mapped timeline and keeps the original rows', () => {
    const delivery = {
      id: 'd1',
      status: 'IN_TRANSIT',
      statusHistory: [{ newStatus: 'IN_TRANSIT', createdAt: '2026-12-17T12:00:00.000Z' }],
    };

    const mapped = withTimeline(delivery);

    expect(mapped.timeline).toEqual([
      { status: 'IN_TRANSIT', timestamp: '2026-12-17T12:00:00.000Z', note: null, actor: null },
    ]);
    expect(mapped.statusHistory).toBe(delivery.statusHistory);
  });
});

describe('mapDeliveryResponse', () => {
  it('maps a single delivery inside an API envelope', () => {
    const payload = {
      success: true,
      data: {
        id: 'd1',
        status: 'DELIVERED',
        statusHistory: [{ newStatus: 'DELIVERED', createdAt: '2026-12-17T12:00:00.000Z' }],
      },
    };

    const mapped = mapDeliveryResponse(payload);

    expect(mapped.data.timeline).toHaveLength(1);
    expect(mapped.data.timeline[0].status).toBe('DELIVERED');
  });

  it('leaves list responses untouched', () => {
    const payload = { success: true, data: [{ id: 'd1' }, { id: 'd2' }] };
    expect(mapDeliveryResponse(payload)).toBe(payload);
  });
});
