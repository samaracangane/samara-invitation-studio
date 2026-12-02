import { createFileRoute, Link } from '@tanstack/react-router';
import { useEffect, useState, type FormEvent } from 'react';
import { useServerFn } from '@tanstack/react-start';
import type { Session } from '@supabase/supabase-js';
import { ArrowLeft, LogIn, RefreshCw, ShieldCheck } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { asaasAdminAction } from '@/lib/asaas.functions';
import { Button } from '@/components/ui/button';

type Diagnostics = { accountStatus: string; bankStatus: string; webhookActive: boolean };
export const Route = createFileRoute('/pagamentos')({
  head: () => ({ meta: [
    { title: "Pagamentos Asaas — Samara Criar Art's Convites" },
    { name: 'description', content: 'Gerencie a conexão Asaas e a confirmação dos pedidos da loja.' },
    { property: 'og:title', content: "Pagamentos Asaas — Samara Criar Art's Convites" },
    { property: 'og:description', content: 'Gerencie a conexão Asaas e a confirmação dos pedidos da loja.' },
    { property: 'og:type', content: 'website' }, { name: 'twitter:card', content: 'summary' },
  ] }), component: PaymentSettings,
});

function PaymentSettings() {
  const action = useServerFn(asaasAdminAction);
  const [email, setEmail] = useState('');
  const [session, setSession] = useState<Session | null>(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [diagnostics, setDiagnostics] = useState<Diagnostics | null>(null);

  useEffect(() => {
    if (!supabase) { setChecking(false); return; }
    let alive = true;
    void supabase.auth.getSession().then(({ data }) => { if (alive) { setSession(data.session); setChecking(false); } });
    const { data } = supabase.auth.onAuthStateChange((_event, next) => { setSession(next); setDiagnostics(null); });
    return () => { alive = false; data.subscription.unsubscribe(); };
  }, []);

  async function login(event: FormEvent) {
    event.preventDefault();
    if (!supabase) return;
    const { error } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { emailRedirectTo: window.location.origin + '/pagamentos' } });
    setMessage(error ? error.message : 'Link enviado. Abra o e-mail neste mesmo dispositivo.');
  }
  async function run(kind: 'status' | 'webhook' | 'reconcile') {
    if (busy) return;
    setBusy(true); setMessage('');
    try {
      setDiagnostics(await action({ data: { action: kind } }));
      setMessage(kind === 'webhook' ? 'Confirmação automática ativada.' : kind === 'reconcile' ? 'Pedidos pendentes conferidos.' : 'Conexão verificada.');
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Não foi possível verificar o Asaas.'); }
    finally { setBusy(false); }
  }
  return <main className="min-h-screen bg-background px-4 py-8 text-foreground sm:px-6"><div className="mx-auto max-w-3xl">
    <Link to="/admin" className="mb-6 inline-flex items-center gap-2 text-sm text-primary"><ArrowLeft size={16}/> Voltar ao painel administrativo</Link>
    <h1 className="font-display text-3xl font-semibold">Pagamentos Asaas</h1>
    {checking && <p className="mt-5 text-sm text-muted-foreground">Verificando acesso...</p>}
    {!checking && !session && <form onSubmit={login} className="mt-6 space-y-3"><label className="block text-sm font-medium">E-mail do administrador<input type="email" required value={email} onChange={event => setEmail(event.target.value)} className="mt-2 w-full rounded-lg border bg-background px-4 py-3"/></label><Button type="submit"><LogIn size={16}/> Enviar link de acesso</Button></form>}
    {session && <section className="mt-6 space-y-5 border-y py-6">
      <h2 className="flex items-center gap-2 font-semibold"><ShieldCheck size={19}/> Conexão e confirmação de pedidos</h2>
      <div className="flex flex-wrap gap-3"><Button disabled={busy} onClick={() => void run('status')}><RefreshCw className={busy ? 'animate-spin' : ''}/> Verificar Asaas</Button><Button variant="outline" disabled={busy} onClick={() => void run('webhook')}>Ativar confirmação automática</Button><Button variant="outline" disabled={busy} onClick={() => void run('reconcile')}>Conferir pedidos pendentes</Button></div>
      {diagnostics && <dl className="space-y-3 text-sm"><div><dt className="text-muted-foreground">Conta Asaas</dt><dd>{diagnostics.accountStatus === 'APPROVED' ? 'Aprovada' : diagnostics.accountStatus}</dd></div><div><dt className="text-muted-foreground">Dados bancários</dt><dd>{diagnostics.bankStatus === 'APPROVED' ? 'Aprovados' : diagnostics.bankStatus === 'PENDING' ? 'Pendentes no Asaas' : diagnostics.bankStatus}</dd></div><div><dt className="text-muted-foreground">Confirmação automática</dt><dd>{diagnostics.webhookActive ? 'Ativa' : 'Não ativa — publique a loja e ative a confirmação'}</dd></div></dl>}
      <Button variant="link" onClick={() => void supabase?.auth.signOut()}>Sair</Button>
    </section>}
    {message && <p role="status" className="mt-4 rounded-lg bg-muted p-3 text-sm break-words">{message}</p>}
  </div></main>;
}
