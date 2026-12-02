import { describe, expect, it, vi, beforeEach } from 'vitest';
import { asaasCheckoutSchema } from '@/lib/asaas-checkout-schema';
import { asaasPaymentStatus, paymentMatchesAmount } from '@/lib/asaas-rules';

const db = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock('@/integrations/supabase/client.server', () => ({ supabaseAdmin: db }));
import { checkout, hashToken } from '@/lib/asaas.server';

const input = {
  orderId: 'eeb53e39-5d3f-49b4-98de-7aa1fab7a7a2', accessToken: 'a'.repeat(64),
  inviteSlug: 'convite-teste', customerName: 'Samara Teste', customerCpfCnpj: '123.456.789-01',
  customerEmail: 'teste@example.com', customerWhatsapp: '11 99999-9999', eventDetails: { celebrantName: 'Helena' },
};

describe('Asaas checkout', () => {
  beforeEach(() => { vi.restoreAllMocks(); db.from.mockReset(); db.rpc.mockReset(); });

  it('requires a buyer name and CPF or CNPJ before checkout', () => {
    expect(asaasCheckoutSchema.safeParse({ ...input, customerName: '', customerCpfCnpj: '' }).success).toBe(false);
    expect(asaasCheckoutSchema.parse(input).customerCpfCnpj).toBe('12345678901');
  });

  it('creates a hosted checkout with only Pix and credit card, including installments', async () => {
    vi.stubEnv('LOVABLE_API_KEY', 'test'); vi.stubEnv('ASAAS_CONNECTION_KEY', 'test');
    const order = { id: input.orderId, access_token_hash: await hashToken(input.accessToken), payment_provider: 'asaas', invite_id: input.inviteSlug, amount_cents: 1200, checkout_url: null };
    const updates: unknown[] = [];
    db.from.mockImplementation(() => {
      const chain = {
        select: () => chain, eq: () => chain,
        maybeSingle: async () => ({ data: order, error: null }),
        update: (value: unknown) => { updates.push(value); return { eq: async () => { Object.assign(order, value); return { error: null }; } }; },
      };
      return chain;
    });
    db.rpc.mockResolvedValue({ data: true, error: null });
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({ id: 'c7b1c696-b27b-4d3d-80b9-d1c018e387f8' }));
    const result = await checkout({ ...input, customerCpfCnpj: '12345678901' });
    expect(result.checkoutUrl).toBe('https://asaas.com/checkoutSession/show?id=c7b1c696-b27b-4d3d-80b9-d1c018e387f8');
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0]?.[0]).toContain('/checkouts');
    expect(fetchMock.mock.calls[0]?.[1]?.method).toBe('POST');
    const payload = JSON.parse(String(fetchMock.mock.calls[0]?.[1]?.body));
    expect(payload.billingTypes).toEqual(['PIX', 'CREDIT_CARD']);
    expect(payload.chargeTypes).toEqual(['DETACHED', 'INSTALLMENT']);
    expect(payload.installment.maxInstallmentCount).toBe(12);
    expect(payload.items[0].value).toBe(12);
    expect(updates).toEqual([{ provider_checkout_id: 'c7b1c696-b27b-4d3d-80b9-d1c018e387f8', checkout_url: result.checkoutUrl }]);
    vi.unstubAllEnvs();
  });

  it('keeps historical Wiapy orders out of the Asaas checkout', async () => {
    const order = { id: input.orderId, access_token_hash: await hashToken(input.accessToken), payment_provider: 'wiapy', invite_id: input.inviteSlug };
    db.from.mockImplementation(() => {
      const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: order, error: null }) };
      return chain;
    });
    await expect(checkout(input)).rejects.toThrow('Pedido inválido para o Asaas.');
    expect(db.rpc).not.toHaveBeenCalled();
  });

  it.each(['RECEIVED', 'CONFIRMED', 'RECEIVED_IN_CASH', 'AWAITING_CHARGEBACK_REVERSAL'])('confirms %s but never pending', status => {
    expect(asaasPaymentStatus(status)).toBe('approved');
    expect(asaasPaymentStatus('PENDING')).toBeNull();
  });

  it('compares the original charge in cents despite late-payment interest', () => {
    expect(paymentMatchesAmount({ value: 13, originalValue: 12 }, 1200)).toBe(true);
    expect(paymentMatchesAmount({ value: 13 }, 1200)).toBe(false);
  });
});