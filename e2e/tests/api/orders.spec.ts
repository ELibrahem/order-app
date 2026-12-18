import { test, expect } from '@playwright/test';

const customerId = 'STUDENT_ID';

test.describe('POST /api/orders', () => {
  test('valid request returns 201 with id, status and total', async ({ request }) => {
    const response = await request.post('/api/orders', {
      data: { customerId, quantity: 2, unitPrice: 30 }
    });

    expect(response.status()).toBe(201);
    const order = await response.json();
    expect(order.id).toBeTruthy();
    expect(order.status).toBe('PAID');
    expect(order.total).toBe(60);
  });

  test('total is the subtotal when it is not above 100', async ({ request }) => {
    const response = await request.post('/api/orders', {
      data: { customerId, quantity: 2, unitPrice: 30 }
    });

    expect((await response.json()).total).toBe(60);
  });

  test('total gets 10% off when the subtotal is above 100', async ({ request }) => {
    const response = await request.post('/api/orders', {
      data: { customerId, quantity: 4, unitPrice: 50 }
    });

    expect((await response.json()).total).toBeCloseTo(180, 2);
  });

  test('subtotal of exactly 100 gets no discount', async ({ request }) => {
    const response = await request.post('/api/orders', {
      data: { customerId, quantity: 1, unitPrice: 100 }
    });

    expect((await response.json()).total).toBe(100);
  });

  test('empty customer id returns 400', async ({ request }) => {
    const response = await request.post('/api/orders', {
      data: { customerId: '', quantity: 2, unitPrice: 30 }
    });

    expect(response.status()).toBe(400);
    expect(await response.text()).toContain('Customer id is required');
  });

  test('quantity zero returns 400', async ({ request }) => {
    const response = await request.post('/api/orders', {
      data: { customerId, quantity: 0, unitPrice: 30 }
    });

    expect(response.status()).toBe(400);
    expect(await response.text()).toContain('Quantity must be positive');
  });

  test('negative quantity returns 400', async ({ request }) => {
    const response = await request.post('/api/orders', {
      data: { customerId, quantity: -1, unitPrice: 30 }
    });

    expect(response.status()).toBe(400);
  });
});

test.describe('GET /api/orders/{id}', () => {
  test('unknown id returns 404', async ({ request }) => {
    const response = await request.get('/api/orders/does-not-exist');

    expect(response.status()).toBe(404);
  });

  test('a created order can be read back', async ({ request }) => {
    const created = await request.post('/api/orders', {
      data: { customerId, quantity: 2, unitPrice: 30 }
    });
    const order = await created.json();

    const response = await request.get(`/api/orders/${order.id}`);

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual(order);
  });
});
