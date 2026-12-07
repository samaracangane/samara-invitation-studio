import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { CheckCircle2, Clock3, RefreshCw, XCircle } from 'lucide-react';
import { getPaymentStatus } from '@/lib/asaas.functions';
import { orderAccessSchema } from '@/lib/asaas-checkout-schema';
import { getWiapyOrderStatus } from '@/lib/wiapy-checkout';
import { Button } from '@/components/ui/button';

type SavedOrder = { orderId: string; accessToken: string; inviteId: string; provider: 'wiapy' | 'asaas'; checkoutUrl?: string };
type OrderState = { status: string; inviteId: string; inviteName: string; amountCents: number; checkoutUrl: string | null };

export const Route = createFileRoute('/retorno')({
  head: () => ({ meta: [
    { title: "Status do pedido — Samara Criar Art's Convites" },
    { name: 'description', content: 'Acompanhe a confirmação do pagamento e a entrega do seu convite.' },
    { property: 'og:title', content: "Status do pedido — Samara Criar Art's Convites" },
    { property: 'og:description', content: 'Acompanhe a confirmação do pagamento e a entrega do seu convite.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }),
  component: ReturnPage,
});

function ReturnPage() {
  const checkPayment = useServerFn(getPaymentStatus);
  const [saved, setSaved] = useState<SavedOrder | null>(null);
  const [order, setOrder] = useState<OrderState | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('Localizando seu pedido...');
  const [polling, setPolling] = useState(true);

  useEffect(() => {
    try {
      const raw = localStorage.getItem('samara-last-order');
      if (!raw) { setMessage('Não encontramos um pedido salvo neste navegador.'); return; }
      const parsed = JSON.parse(raw);
      const access = orderAccessSchema.parse(parsed);
      setSaved({ ...access, inviteId: typeof parsed.inviteId === 'string' ? parsed.inviteId : '', provider: parsed.provider === 'asaas' ? 'asaas' : 'wiapy', ...(typeof parsed.checkoutUrl === 'string' ? { checkoutUrl: parsed.checkoutUrl } : {}) });
    } catch { setMessage('Não foi possível recuperar os dados deste pedido.'); }
  }, []);

  useEffect(() => {
    if (!saved) return;
    const current = saved;
    let alive = true;
    let running = false;
    let interval: ReturnType<typeof setInterval> | undefined;
    async function poll() {
      if (running) return;
      running = true;
      try {
        const result = current.provider === 'wiapy' ? await getWiapyOrderStatus(current) : await checkPayment({ data: { orderId: current.orderId, accessToken: current.accessToken, manual: false } });
        if (!alive) return;
        setOrder(result);
        if (result.status !== 'pending') { setPolling(false); if (interval) clearInterval(interval); }
        setMessage(statusMessage(result.status));
        if (result.status === 'approved') localStorage.removeItem('samara-asaas-pending:' + result.inviteId);
      } catch (error) { if (alive) setMessage(error instanceof Error ? error.message : 'Não foi possível consultar o pedido.'); }
      finally { running = false; }
    }
    void poll();
    interval = setInterval(() => void poll(), 20000);
    const stop = setTimeout(() => { setPolling(false); if (interval) clearInterval(interval); }, 5 * 60000);
    return () => { alive = false; if (interval) clearInterval(interval); clearTimeout(stop); };
  }, [saved, checkPayment]);

  async function checkManually() {
    if (!saved || busy) return;
    setBusy(true);
    try {
      const result = saved.provider === 'wiapy' ? await getWiapyOrderStatus(saved) : await checkPayment({ data: { orderId: saved.orderId, accessToken: saved.accessToken, manual: true } });
      setOrder(result);
      setMessage(statusMessage(result.status));
      if (result.status === 'approved') localStorage.removeItem('samara-asaas-pending:' + result.inviteId);
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível consultar o pedido.'); }
    finally { setBusy(false); }
  }

  const paid = order?.status === 'approved';
  return <main className="grid min-h-screen place-items-center bg-background px-4 py-10 text-foreground">
    <section className="w-full max-w-lg rounded-lg border bg-card p-7 text-center shadow-sm sm:p-10">
      {paid ? <CheckCircle2 className="mx-auto h-14 w-14 text-primary"/> : order && order.status !== 'pending' ? <XCircle className="mx-auto h-14 w-14 text-destructive"/> : <Clock3 className="mx-auto h-14 w-14 text-primary"/>}
      <p className="mt-5 text-xs font-semibold uppercase text-primary">Samara Criar Art's Convites</p>
      <h1 className="mt-2 font-display text-3xl font-semibold">{paid ? 'Pagamento confirmado!' : 'Status do pagamento'}</h1>
      <p role="status" className="mt-3 text-sm leading-6 text-muted-foreground">{message}</p>
      {order && <div className="mt-5 border-y py-4 text-left text-sm"><p className="font-semibold">{order.inviteName}</p><p className="mt-1 text-muted-foreground">Valor: {(order.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</p></div>}
      {paid && <Button asChild className="mt-6 h-auto w-full py-3"><Link to="/minha-conta">Acompanhar meu convite</Link></Button>}
      {order?.status === 'pending' && order.checkoutUrl && <Button asChild variant="outline" className="mt-4 h-auto w-full py-3"><a href={order.checkoutUrl}>Voltar ao pagamento</a></Button>}
      {!paid && <Button onClick={() => void checkManually()} disabled={busy || !saved} className="mt-4 h-auto w-full py-3"><RefreshCw size={16} className={busy ? 'animate-spin' : ''}/>{busy ? 'Consultando...' : 'Já paguei, verificar'}</Button>}
      {saved && order?.status === 'pending' && !polling && <p className="mt-3 text-xs text-muted-foreground">O status será atualizado assim que recebermos a confirmação do pagamento.</p>}
      <Link to="/" className="mt-5 inline-flex text-sm text-primary underline">Voltar à loja</Link>
    </section>
  </main>;
}

function statusMessage(status: string) {
  if (status === 'approved') return 'Seu pedido foi recebido. Acompanhe a preparação e a entrega do convite na sua conta.';
  if (status === 'refunded') return 'Este pagamento foi reembolsado.';
  if (status === 'chargedback') return 'O pagamento está em contestação.';
  if (status === 'cancelled') return 'Este pagamento foi cancelado.';
  return 'Ainda estamos aguardando a confirmação do pagamento.';
}
