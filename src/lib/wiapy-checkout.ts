import { z } from 'zod';
import { supabase } from '@/lib/supabase';

export const wiapyCheckoutSchema = z.object({
  inviteSlug: z.string().min(1),
  customerEmail: z.string().trim().email('Informe um e-mail válido.').transform(value => value.toLowerCase()),
  customerWhatsapp: z.string().trim().regex(/^\+?[0-9()\s-]{10,20}$/, 'Informe um WhatsApp válido com DDD.'),
  eventDetails: z.record(z.string().max(500)),
});

export async function createWiapyCheckout(input: z.infer<typeof wiapyCheckoutSchema>) {
  if (!supabase) throw new Error('Não foi possível conectar à loja.');
  const { data, error } = await supabase.functions.invoke('create-checkout', { body: wiapyCheckoutSchema.parse(input) });
  if (error) {
    const response = 'context' in error && error.context instanceof Response ? error.context : null;
    const body = response ? await response.json().catch(() => null) : null;
    throw new Error(body?.error ?? error.message);
  }
  if (data?.error) throw new Error(data.error);
  return z.object({ orderId: z.string().uuid(), accessToken: z.string().regex(/^[a-f0-9]{64}$/), checkoutUrl: z.string().url() }).parse(data);
}

export async function getWiapyOrderStatus(input: { orderId: string; accessToken: string; checkoutUrl?: string }) {
  if (!supabase) throw new Error('Não foi possível conectar à loja.');
  const { data, error } = await supabase.functions.invoke('order-status', { body: { orderId: input.orderId, accessToken: input.accessToken } });
  if (error || data?.error) throw new Error(data?.error ?? error?.message ?? 'Não foi possível consultar o pedido.');
  const order = z.object({ status: z.string(), inviteId: z.string(), inviteName: z.string(), amountCents: z.number() }).parse(data);
  return { ...order, checkoutUrl: input.checkoutUrl ?? null };
}