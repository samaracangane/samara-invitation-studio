-- Allow the Asaas Checkout integration while preserving historical provider values.
alter table public.orders
  drop constraint if exists orders_payment_provider_check;

alter table public.orders
  add constraint orders_payment_provider_check
  check (payment_provider in ('wiapy', 'asaas', 'mercado_pago'));

create index if not exists orders_asaas_checkout_idx
  on public.orders (provider_checkout_id)
  where payment_provider = 'asaas' and provider_checkout_id is not null;
