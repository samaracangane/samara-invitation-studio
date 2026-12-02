import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/editor")({
  head: () => ({ meta: [{ title: "Personalização — Samara Criar Art's Convites" }, { name: "description", content: "Encontre seu modelo de convite para personalizar." }, { property: "og:title", content: "Personalização — Samara Criar Art's Convites" }, { property: "og:description", content: "Encontre seu modelo de convite para personalizar." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  beforeLoad: () => {
    throw redirect({ to: "/catalogo" });
  },
});
