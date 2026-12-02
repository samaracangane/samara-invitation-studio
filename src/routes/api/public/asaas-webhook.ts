import { createFileRoute } from '@tanstack/react-router';
import { z } from 'zod';
export const Route = createFileRoute('/api/public/asaas-webhook')({ server: { handlers: { POST: async ({ request }) => {
  const expected = process.env['ASAAS_CONNECTION_WEBHOOK_TOKEN'];
  if (!expected || request.headers.get('asaas-access-token') !== expected) return new Response('Asaas webhook: unauthorized', { status: 401 });
  try {
    const raw = await request.json();
    const checkoutEvent = z.object({
      id: z.string().min(1).max(200),
      event: z.enum(['CHECKOUT_CREATED','CHECKOUT_PAID','CHECKOUT_CANCELED','CHECKOUT_EXPIRED']),
      checkout: z.object({ id: z.string().uuid(), status: z.string().optional() }),
    }).safeParse(raw);
    if (checkoutEvent.success) {
      if (checkoutEvent.data.event === 'CHECKOUT_PAID') {
        const { confirmCheckout } = await import('@/lib/asaas.server');
        await confirmCheckout(checkoutEvent.data.checkout.id, checkoutEvent.data.id);
      }
      return Response.json({ received: true });
    }
    const paymentEvent = z.object({
      id: z.string().min(1).max(200),
      event: z.string().startsWith('PAYMENT_'),
      payment: z.object({ id: z.string().regex(/^pay_[a-zA-Z0-9]+$/) }),
    }).safeParse(raw);
    if (!paymentEvent.success) return Response.json({ ignored: true });
    const { confirmPayment } = await import('@/lib/asaas.server');
    await confirmPayment(paymentEvent.data.payment.id, paymentEvent.data.id);
    return Response.json({ received: true });
  } catch (error) {
    console.error('Asaas confirmation failed', error);
    return Response.json({ error: 'Não foi possível confirmar o pagamento.' }, { status: 500 });
  }
} } } });
