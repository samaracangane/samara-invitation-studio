import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { InviteCard } from "@/components/InviteCard";
import { mapSupabaseInvite, type Invite } from "@/data/invites";
import { supabase } from "@/lib/supabase";
import { ArrowRight, Heart, ShieldCheck, Sparkles, WandSparkles, Star, PartyPopper, Search, ChevronLeft, ChevronRight } from "lucide-react";
import { SiteLayout } from "@/components/SiteLayout";
import { CATEGORIES } from "@/data/invites";
import blueyInvite from "@/assets/convite-bluey-helena.jpg.asset.json";
import { invites as localInvites } from "@/data/invites";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Samara Criar Art's Convites — Convites digitais para momentos inesquecíveis" },
      { name: "description", content: "Encontre o convite digital perfeito para sua comemoração na Samara Criar Art's Convites." },
      { property: "og:title", content: "Samara Criar Art's Convites — Seu momento merece um convite especial" },
      { property: "og:description", content: "Convites digitais e animados para celebrar momentos especiais." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      { property: "og:image", content: blueyInvite.url },
      { name: "twitter:image", content: blueyInvite.url },
    ],
  }),
  component: Home,
});

function Home() {
  const [featuredInvites, setFeaturedInvites] = useState<Invite[]>([]);
  const [launchInvites, setLaunchInvites] = useState<Invite[]>([]);
  const [homeSearch, setHomeSearch] = useState("");
  const [categoryImages, setCategoryImages] = useState<Record<string, string>>({});
  const [showcaseInvites, setShowcaseInvites] = useState<Invite[]>(localInvites.slice(0, 3));
  useEffect(() => {
    let alive = true;
    async function load() {
      if (!supabase) return;
      const inviteFields = "slug,name,category,description,price,image_url,image_urls,video_url,fields";
      const [featuredResult, launchResult, categoryResult, showcaseResult] = await Promise.all([
        supabase.from("invites").select(inviteFields).eq("is_active", true).eq("is_featured", true).order("created_at", { ascending: false }).limit(8),
        supabase.from("invites").select(inviteFields).eq("is_active", true).eq("is_new", true).order("created_at", { ascending: false }).limit(8),
        supabase.from("category_media").select("category,image_url"),
        supabase.from("invites").select(inviteFields).eq("is_active", true).order("created_at", { ascending: false }).limit(3),
      ]);
      if (!alive) return;
      if (featuredResult.data) setFeaturedInvites(featuredResult.data.map((row) => mapSupabaseInvite(row)));
      if (launchResult.data) setLaunchInvites(launchResult.data.map((row) => mapSupabaseInvite(row)));
      if (categoryResult.data) setCategoryImages(Object.fromEntries(categoryResult.data.map((row) => [row.category, row.image_url])));
      if (showcaseResult.data?.length) setShowcaseInvites(showcaseResult.data.map((row) => mapSupabaseInvite(row)));
    }
    void load();
    return () => { alive = false; };
  }, []);
  return (
    <SiteLayout>
      <section aria-label="Destaques da Samara Studio Arts" className="relative isolate overflow-hidden bg-gradient-to-br from-[#ff4f91] via-[#a83ee8] to-[#ff9b42] text-white">
        <div className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-[#ffe66d]/40 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 right-1/3 h-96 w-96 rounded-full bg-[#ffb5d2]/40 blur-3xl" />
        <div className="relative mx-auto grid min-h-[500px] max-w-7xl items-center gap-8 px-5 py-12 md:grid-cols-[1fr_1.05fr] md:px-10 md:py-14">
          <div className="relative z-10 max-w-xl">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/15 px-4 py-2 text-xs font-extrabold uppercase tracking-[.18em] shadow-sm backdrop-blur"><Sparkles className="h-4 w-4 text-[#fff08a]" /> Samara Studio Art's</span>
            <p className="mt-6 font-script text-3xl text-[#fff0a8] md:text-4xl">Sua comemoração merece esse encanto!</p>
            <h1 className="mt-2 font-display text-4xl font-black leading-[1.02] tracking-tight md:text-6xl">Convites que fazem <span className="text-[#fff08a]">brilhar</span> antes mesmo da festa!</h1>
            <p className="mt-5 max-w-lg text-base font-medium leading-7 text-white/95 md:text-lg">Escolha seu modelo favorito, personalize com os detalhes da sua comemoração e surpreenda seus convidados.</p>
            <div className="mt-7 flex flex-wrap gap-3"><Link to="/catalogo" className="inline-flex items-center gap-2 rounded-full bg-[#fff08a] px-7 py-4 text-sm font-black text-[#65205e] shadow-xl transition hover:-translate-y-1 hover:shadow-2xl">VER CONVITES <ArrowRight className="h-4 w-4" /></Link><span className="inline-flex items-center gap-2 rounded-full border border-white/45 bg-white/10 px-5 py-4 text-sm font-bold text-white"><Heart className="h-4 w-4 fill-[#ffb7d2] text-[#ffb7d2]" /> Feitos com carinho</span></div>
            <div className="mt-6 flex flex-wrap gap-2 text-xs font-bold uppercase tracking-wider text-white/95"><span className="rounded-full bg-white/15 px-3 py-2">✨ Infantil</span><span className="rounded-full bg-white/15 px-3 py-2">🎬 Animados</span><span className="rounded-full bg-white/15 px-3 py-2">💍 Casamento</span><span className="rounded-full bg-white/15 px-3 py-2">👑 15 anos</span></div>
          </div>
          <div className="relative mx-auto flex min-h-[390px] w-full max-w-[600px] items-center justify-center">
            <div className="absolute left-[12%] top-[8%] h-20 w-20 rounded-full bg-[#ffe36e] opacity-90 blur-[1px]" /><div className="absolute bottom-[8%] right-[10%] h-24 w-24 rounded-full bg-[#69e7df] opacity-90 blur-[1px]" /><div className="absolute right-[5%] top-[3%] rotate-12 rounded-2xl bg-white/20 px-4 py-3 text-2xl shadow-lg backdrop-blur">✦ ✨</div>
            {showcaseInvites.slice(0, 3).map((invite, index) => {
              const offsets = ["-rotate-[10deg] translate-y-5", "z-20 -translate-y-5", "rotate-[10deg] translate-y-7"];
              const positions = ["5%", "33%", "62%"];
              return <Link key={invite.id} to="/catalogo" className={"absolute top-1/2 w-[34%] max-w-[205px] -translate-y-1/2 rounded-[2rem] border-[7px] border-[#24212b] bg-[#24212b] p-1.5 shadow-[0_25px_55px_rgba(50,15,60,.4)] transition duration-500 hover:-translate-y-[55%] " + offsets[index]} style={{ left: positions[index] }}><div className="relative aspect-[9/18] overflow-hidden rounded-[1.35rem] bg-white"><img src={invite.image} alt={invite.name} loading={index === 1 ? "eager" : "lazy"} decoding="async" className="h-full w-full object-cover" /><div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-2 pb-3 pt-10 text-center text-[10px] font-extrabold leading-tight text-white">{invite.name}</div></div><span className="absolute left-1/2 top-1.5 h-3 w-12 -translate-x-1/2 rounded-full bg-[#24212b]" /></Link>;
            })}
            <div className="absolute bottom-0 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2 rounded-full border border-white/30 bg-[#57245f]/55 px-4 py-2 text-xs font-bold text-white shadow-lg backdrop-blur"><span className="h-2 w-2 rounded-full bg-[#80f2b4]" /> MODELOS REAIS DA NOSSA LOJA</div>
          </div>
        </div>
        <div className="absolute bottom-0 left-0 h-2 w-full bg-gradient-to-r from-[#fff08a] via-[#ffb7d2] to-[#69e7df]" />
      </section>

          <section className="mx-auto max-w-6xl px-5 pt-10"><form onSubmit={(event) => { event.preventDefault(); window.location.href = "/catalogo?busca=" + encodeURIComponent(homeSearch.trim()); }} className="mx-auto flex max-w-2xl items-center gap-3 rounded-full border border-[#efd9e8] bg-white p-2 pl-5 shadow-md"><Search className="h-5 w-5 shrink-0 text-primary"/><input value={homeSearch} onChange={(event) => setHomeSearch(event.target.value)} placeholder="Pesquise por convite, tema ou personagem..." aria-label="Pesquisar convites" className="min-w-0 flex-1 bg-transparent py-2 text-sm outline-none"/><button type="submit" className="rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-foreground">Buscar</button></form></section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-7 text-center"><p className="font-script text-3xl text-primary">Encontre seu tema favorito</p><h2 className="mt-1 font-display text-3xl font-bold text-foreground md:text-4xl">Categorias encantadoras</h2><p className="mt-2 text-sm text-muted-foreground">Um convite especial para cada tipo de comemoração.</p></div>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5">
          {CATEGORIES.map((category, index) => <Link key={category} to="/catalogo" search={{ categoria: category }} className="group flex min-h-[156px] flex-col items-center justify-center gap-3 rounded-3xl border border-[#f2dce9] bg-white px-3 py-4 text-center shadow-sm transition hover:-translate-y-1 hover:border-[#e75a9d] hover:shadow-lg">
            <span className={`flex h-20 w-20 items-center justify-center overflow-hidden rounded-2xl text-4xl shadow-sm transition group-hover:scale-105 ${["bg-[#ffe1ed]","bg-[#e2f7ff]","bg-[#fff0ce]","bg-[#eee3ff]"][index % 4]}`}>{categoryImages[category] ? <img src={categoryImages[category]} alt={category} loading="lazy" decoding="async" width={80} height={80} className="h-full w-full object-cover"/> : ({"Mickey":"🐭","Minnie":"🎀","Bluey":"🐶","Alice":"🐇","Dos Rosa":"💗","Guerreiras K-Pop":"🎤","Desenhos Animados":"🎨","Princesas":"👑","Super Herói":"🦸","Fundo do Mar":"🧜‍♀️","Dinossauro":"🦕","Toy Story":"🚀","Barbie":"💖","Hello Kitty":"🎀","Fazendinha":"🐮","Circo":"🎪","Safari":"🦁","Jardim Encantado":"🦋","365 Sorrisos":"🌈","Patrulha Canina":"🐾"})[category]}</span>
            <span className="text-sm font-bold text-[#60475f]">{category}</span>
          </Link>)}
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-5 py-12"><div className="mb-7"><p className="font-script text-3xl text-primary">Novidades chegando</p><h2 className="mt-1 font-display text-3xl font-bold text-foreground md:text-4xl">Lançamentos</h2></div>{launchInvites.length > 0 ? <div className="grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">{launchInvites.map((invite) => <InviteCard key={invite.id} invite={invite}/>)}</div> : <p className="rounded-2xl border border-dashed border-primary/30 bg-white p-5 text-center text-sm text-muted-foreground">Novos lançamentos aparecerão aqui em breve.</p>}</section>
      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-7 flex flex-wrap items-end justify-between gap-3"><div><p className="font-script text-3xl text-primary">Escolha seu favorito</p><h2 className="mt-1 font-display text-3xl font-bold text-foreground md:text-4xl">Convites em destaque</h2><p className="mt-2 text-sm text-muted-foreground">Veja os modelos disponíveis e escolha o que combina com sua festa.</p></div><Link to="/catalogo" className="text-sm font-bold text-primary hover:underline">Ver todos os convites →</Link></div>
        {featuredInvites.length > 0 ? <div className="mb-12 grid grid-cols-2 gap-4 sm:gap-6 md:grid-cols-4">{featuredInvites.map((invite) => <InviteCard key={invite.id} invite={invite}/>)}</div> : <div className="mb-12 rounded-2xl border border-dashed border-primary/30 bg-white p-6 text-center text-sm text-muted-foreground">Novos convites estarão disponíveis aqui em breve.</div> }

      </section>

      <section className="mx-auto max-w-6xl px-5 py-12">
        <div className="mb-7 text-center"><p className="font-script text-3xl text-primary">Quem já comemorou com a gente</p><h2 className="mt-1 font-display text-3xl font-bold text-foreground md:text-4xl">Depoimentos de clientes</h2></div>
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { name: "Juliana M.", event: "Aniversário de 5 anos", text: "O convite ficou perfeito! Recebi rapidinho e todos os convidados elogiaram as cores." },
            { name: "Patrícia S.", event: "Chá de bebê", text: "Atendimento carinhoso e um resultado lindo. Já escolhi o próximo para o aniversário dela." },
            { name: "Renata L.", event: "Festa de 15 anos", text: "Super fácil de comprar e o convite chegou exatamente como eu imaginava. Recomendo muito!" },
          ].map((d) => <figure key={d.name} className="rounded-3xl border border-[#f2dce9] bg-white p-6 shadow-sm">
            <div className="text-lg text-[#ffb400]" aria-label="5 estrelas">★★★★★</div>
            <blockquote className="mt-3 text-sm leading-6 text-[#60475f]">“{d.text}”</blockquote>
            <figcaption className="mt-4"><span className="block font-bold text-foreground">{d.name}</span><span className="text-xs text-muted-foreground">{d.event}</span></figcaption>
          </figure>)}
        </div>
      </section>

      <section className="mx-5 mb-16 overflow-hidden rounded-[2rem] bg-gradient-to-r from-[#ff397d] via-[#a52be2] to-[#ff8a28] text-white shadow-xl md:mx-auto md:max-w-6xl">
        <div className="flex flex-col items-start justify-between gap-6 px-7 py-10 md:flex-row md:items-center md:px-12 md:py-12">
          <div><p className="font-script text-3xl text-[#ffe6a6]">Vamos comemorar?</p><h2 className="mt-1 font-display text-3xl font-bold md:text-4xl">Seu próximo convite começa aqui.</h2><p className="mt-2 max-w-xl text-sm text-white/90">Explore os modelos e encontre aquele que combina com a sua festa.</p></div>
          <Link to="/catalogo" className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#ffe36e] px-6 py-3 font-bold text-[#54205e] transition hover:-translate-y-0.5">Explorar catálogo <ArrowRight className="h-4 w-4" /></Link>
        </div>
      </section>
    </SiteLayout>
  );
}