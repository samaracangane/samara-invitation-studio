import { createFileRoute, notFound } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Sparkles, CreditCard } from "lucide-react";
import { Link } from "@tanstack/react-router";
import { SiteLayout } from "@/components/SiteLayout";
import { InviteCanvas } from "@/components/InviteCanvas";
import { mapSupabaseInvite } from "@/data/invites";
import { supabase } from "@/lib/supabase";
import { useServerFn } from "@tanstack/react-start";
import { createAsaasCheckout } from "@/lib/asaas.functions";
import { asaasCheckoutSchema } from "@/lib/asaas-checkout-schema";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/convite/$id")({
  loader: async ({ params }) => {
    if (!supabase) throw notFound();
    const { data } = await supabase
      .from("invites")
      .select("slug,name,category,description,price,image_url,image_urls,video_url,fields")
      .eq("slug", params.id)
      .eq("is_active", true)
      .maybeSingle();
    if (!data) throw notFound();
    return { invite: mapSupabaseInvite(data) };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: loaderData.invite.name + " — Samara Criar Art's Convites" },
          { name: "description", content: loaderData.invite.description },
          { property: "og:title", content: loaderData.invite.name + " — Samara Criar Art's Convites" },
          { property: "og:description", content: loaderData.invite.description },
          { property: "og:type", content: "product" },
          { name: "twitter:card", content: "summary_large_image" },
          ...(loaderData.invite.image.startsWith('https://') ? [{ property: "og:image", content: loaderData.invite.image }, { name: "twitter:image", content: loaderData.invite.image }] : []),
        ]
      : [{ title: "Convite não encontrado" }, { name: "robots", content: "noindex" }],
  }),
  component: InviteProduct,
});

function InviteProduct() {
  const { invite } = Route.useLoaderData();
  const createCheckout = useServerFn(createAsaasCheckout);
  const [customerName, setCustomerName] = useState("");
  const [customerCpfCnpj, setCustomerCpfCnpj] = useState("");
  const [customerEmail, setCustomerEmail] = useState("");
  const [customerWhatsapp, setCustomerWhatsapp] = useState("");
  const [selectedImage, setSelectedImage] = useState(invite.image);
  const [eventName, setEventName] = useState("");
  const [eventAge, setEventAge] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [eventTime, setEventTime] = useState("");
  const [eventLocation, setEventLocation] = useState("");
  const [eventAddress, setEventAddress] = useState("");
  const [eventMessage, setEventMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");

  async function startCheckout() {
    if (busy) return;
    setBusy(true);
    setNotice("");
    try {
      // Persist the same reference before requesting a charge, including on retries.
      const storageKey = "samara-asaas-pending:" + invite.id;
      let credentials: { orderId: string; accessToken: string } | null = null;
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          const valid = asaasCheckoutSchema.pick({ orderId: true, accessToken: true }).safeParse(parsed);
          if (valid.success) credentials = valid.data;
        }
      } catch { /* Replace invalid local data, never a valid pending reference. */ }
      if (!credentials) credentials = { orderId: crypto.randomUUID(), accessToken: Array.from(crypto.getRandomValues(new Uint8Array(32)), b => b.toString(16).padStart(2, "0")).join("") };
      const validated = asaasCheckoutSchema.safeParse({
        ...credentials,
        inviteSlug: invite.id,
        customerName,
        customerCpfCnpj,
        customerEmail: customerEmail.trim().toLowerCase(),
        customerWhatsapp: customerWhatsapp.trim(),
        eventDetails: {
          celebrantName: eventName.trim(),
          age: eventAge.trim(),
          eventDate,
          eventTime,
          location: eventLocation.trim(),
          address: eventAddress.trim(),
          message: eventMessage.trim(),
        },
      });
      if (!validated.success) { setNotice(validated.error.issues[0]?.message ?? "Confira os dados do pedido."); return; }
      const saved = { ...credentials, inviteId: invite.id, provider: "asaas" };
      localStorage.setItem(storageKey, JSON.stringify(credentials));
      localStorage.setItem("samara-order:" + credentials.orderId, JSON.stringify(saved));
      localStorage.setItem("samara-last-order", JSON.stringify(saved));
      const data = await createCheckout({ data: validated.data });
      window.location.assign(data.checkoutUrl);
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Não foi possível abrir o pagamento Asaas. Tente novamente.");
    } finally { setBusy(false); }
  }


  return (
    <SiteLayout>
      <main className="mx-auto max-w-6xl px-4 py-7 sm:px-6 sm:py-10">
        <Link to="/catalogo" className="mb-6 inline-flex items-center gap-2 text-sm font-medium text-muted-foreground transition hover:text-primary">
          <ArrowLeft className="h-4 w-4" /> Voltar ao catálogo
        </Link>
        <div className="mb-7">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-secondary px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-primary"><Sparkles className="h-3.5 w-3.5"/> Convite personalizável</span>
          <h1 className="mt-3 font-display text-3xl font-semibold sm:text-4xl">{invite.name}</h1>
          <p className="mt-2 max-w-2xl whitespace-pre-line text-sm leading-6 text-muted-foreground">{invite.description}</p>
        </div>
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,430px)_minmax(0,1fr)] lg:gap-10">
          <section className="rounded-3xl border border-border/70 bg-card p-3 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-3 px-1">
              <div><p className="text-xs font-semibold uppercase tracking-wider text-primary">Prévia do convite</p><p className="mt-1 text-xs text-muted-foreground">{invite.video ? "Modelo animado" : "Modelo em imagem"}</p></div>
              {invite.video && <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-primary">Vídeo</span>}
            </div>
            <div className="mx-auto max-w-[340px] overflow-hidden rounded-2xl bg-muted">
              <InviteCanvas image={selectedImage} video={invite.video} fields={invite.fields}/>
            </div>
            {invite.images && invite.images.length > 1 && <div className="mt-3 flex gap-2 overflow-x-auto pb-1">{invite.images.map((src, index) => <button key={src} type="button" onClick={() => setSelectedImage(src)} aria-label={`Ver foto ${index + 1}`} className={`h-20 w-16 shrink-0 overflow-hidden rounded-lg border-2 ${selectedImage === src ? "border-primary" : "border-transparent"}`}><img src={src} alt={`${invite.name} - foto ${index + 1}`} className="h-full w-full object-cover"/></button>)}</div>}
            {invite.video && <video src={invite.video} controls playsInline preload="metadata" poster={invite.image} className="mt-4 w-full rounded-xl bg-black" />}
            <p className="mt-3 text-center text-xs text-muted-foreground">A arte final será liberada após a confirmação do pagamento.</p>
          </section>

          <section className="space-y-5">
            <div className="rounded-3xl border border-border/70 bg-card p-5 shadow-sm sm:p-7">
              <p className="text-xs font-semibold uppercase tracking-wider text-primary">Investimento</p>
              <p className="mt-2 font-display text-3xl font-semibold">{invite.price}</p>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">Personalize os dados da comemoração e receba a arte final preparada por nossa equipe após a confirmação do pagamento.</p>
              <div className="mt-6 space-y-4">
                <div>
                  <h2 className="text-base font-semibold">Dados da festa</h2>
                  <p className="mt-1 text-xs leading-5 text-muted-foreground">Preencha as informações que deverão aparecer no convite. Elas serão enviadas junto com seu pedido antes do pagamento.</p>
                </div>
                <label className="block text-sm font-semibold">Nome do aniversariante *
                  <input required value={eventName} onChange={(event) => setEventName(event.target.value)} maxLength={100} placeholder="Nome que aparecerá no convite" className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/>
                </label>
                <label className="block text-sm font-semibold">Idade que vai completar
                  <input value={eventAge} onChange={(event) => setEventAge(event.target.value)} maxLength={30} placeholder="Ex.: 5 anos" className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/>
                </label>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <label className="block text-sm font-semibold">Data da festa *
                    <input required type="date" value={eventDate} onChange={(event) => setEventDate(event.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/>
                  </label>
                  <label className="block text-sm font-semibold">Horário *
                    <input required type="time" value={eventTime} onChange={(event) => setEventTime(event.target.value)} className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/>
                  </label>
                </div>
                <label className="block text-sm font-semibold">Local da festa *
                  <input required value={eventLocation} onChange={(event) => setEventLocation(event.target.value)} maxLength={160} placeholder="Ex.: Salão de festas, sítio, buffet..." className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/>
                </label>
                <label className="block text-sm font-semibold">Endereço completo
                  <input value={eventAddress} onChange={(event) => setEventAddress(event.target.value)} maxLength={240} placeholder="Rua, número, bairro e cidade" className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/>
                </label>
                <label className="block text-sm font-semibold">Observações ou mensagem extra
                  <textarea value={eventMessage} onChange={(event) => setEventMessage(event.target.value)} maxLength={500} rows={3} placeholder="Informações adicionais para colocar no convite..." className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/>
                </label>
                <label className="block text-sm font-semibold">WhatsApp com DDD *
                  <input required type="tel" inputMode="tel" autoComplete="tel" value={customerWhatsapp} onChange={(event) => setCustomerWhatsapp(event.target.value)} maxLength={20} placeholder="(11) 99999-9999" className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/><span className="mt-1 block text-xs text-muted-foreground">Obrigatório para contato sobre seu pedido.</span>
                </label>
                <label className="block text-sm font-semibold">Seu nome completo *
                  <input required autoComplete="name" value={customerName} onChange={event => setCustomerName(event.target.value)} maxLength={120} className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary"/>
                </label>
                <label className="block text-sm font-semibold">CPF ou CNPJ *
                  <input required inputMode="numeric" value={customerCpfCnpj} onChange={event => setCustomerCpfCnpj(event.target.value)} maxLength={18} className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary"/>
                </label>
                <label className="block text-sm font-semibold">Seu e-mail *
                  <input required type="email" value={customerEmail} onChange={(event) => setCustomerEmail(event.target.value)} placeholder="voce@exemplo.com" className="mt-2 w-full rounded-xl border border-input bg-background px-4 py-3 text-sm outline-none focus:border-primary focus:ring-4 focus:ring-primary/10"/><span className="mt-1 block text-xs text-muted-foreground">E-mail para acompanhar seu pedido.</span>
                </label>
              </div>
              <Button type="button" onClick={startCheckout} disabled={busy} className="mt-4 h-auto w-full rounded-full px-5 py-3.5">
                <CreditCard className="h-4 w-4"/>{busy ? "Preparando pagamento..." : "Comprar e personalizar"}
              </Button>
              <p className="mt-2 text-center text-xs text-muted-foreground">Pagamento seguro pelo Asaas · Pix ou cartão de crédito</p>
              {notice && <p role="status" className="mt-3 rounded-xl bg-muted p-3 text-xs leading-5 text-foreground">{notice}</p>}
            </div>
          </section>
        </div>
      </main>
    </SiteLayout>
  );
}
