import { z } from 'zod';

export const orderAccessSchema = z.object({
  orderId: z.string().uuid(),
  accessToken: z.string().regex(/^[a-f0-9]{64}$/),
});

export const asaasCheckoutSchema = orderAccessSchema.extend({
  inviteSlug: z.string().min(1).max(250),
  customerName: z.string().trim().min(2, 'Informe seu nome completo.').max(120),
  customerCpfCnpj: z.string().transform(s => s.replace(/\D/g, '')).pipe(z.string().regex(/^(\d{11}|\d{14})$/, 'Informe CPF ou CNPJ com 11 ou 14 dígitos.')),
  customerEmail: z.string().trim().email('Informe um e-mail válido.').max(254).transform(s => s.toLowerCase()),
  customerWhatsapp: z.string().trim().regex(/^\+?[0-9()\s-]{10,20}$/, 'Informe um WhatsApp válido com DDD.'),
  eventDetails: z.record(z.string().max(500)).refine(v => Object.keys(v).length <= 10),
});