export interface Env {
  DB: D1Database;
  GEMINI_API_KEY?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    // 1. LISTA ACERVO CRIATIVO (MOLDURAS ANOS 60/70, CTAS E TRILHAS)
    if (url.pathname === "/api/acervo" && request.method === "GET") {
      const { results } = await env.DB.prepare("SELECT * FROM acervo_criativo ORDER BY id DESC").all();
      return Response.json({ ok: true, itens: results }, { headers: cors });
    }

    // 2. ADICIONA NOVO ITEM AO ACERVO CRIATIVO (ADMIN)
    if (url.pathname === "/api/acervo" && request.method === "POST") {
      const body: any = await request.json();
      await env.DB.prepare("INSERT INTO acervo_criativo (tipo, titulo, conteudo) VALUES (?, ?, ?)")
        .bind(body.tipo, body.titulo, body.conteudo)
        .run();
      return Response.json({ ok: true }, { headers: cors });
    }

    // 3. MOTOR PRINCIPAL: IDENTIFICA SELLER, EXTRAI DADOS E GERA COPY
    if (url.pathname === "/api/processar" && request.method === "POST") {
      try {
        const body: any = await request.json();
        const linkBruto = (body.link || "").trim();
        const ids = body.ids || {};

        if (!linkBruto) {
          return Response.json({ ok: false, erro: "Cole o link do produto." }, { headers: cors });
        }

        const infoLoja = detectarEInjetarLink(linkBruto, ids);
        const dadosWeb = await extrairDadosProduto(linkBruto, infoLoja.loja);
        const tituloFinal = body.tituloManual || dadosWeb.titulo;
        const precoFinal = body.precoManual || dadosWeb.preco;

        const textos = await gerarTextosOferta(env, infoLoja.loja, tituloFinal, precoFinal, infoLoja.linkFinal);

        await env.DB.prepare(
          "INSERT INTO historico_ofertas (loja, titulo, preco, link_final) VALUES (?, ?, ?, ?)"
        ).bind(infoLoja.loja, tituloFinal, precoFinal, infoLoja.linkFinal).run();

        return Response.json({
          ok: true,
          loja: infoLoja.loja,
          avisoLoja: infoLoja.aviso,
          linkFinal: infoLoja.linkFinal,
          titulo: tituloFinal,
          preco: precoFinal,
          imagem: dadosWeb.imagem,
          textos
        }, { headers: cors });
      } catch (e: any) {
        return Response.json({ ok: false, erro: "Erro ao processar: " + e.message }, { headers: cors });
      }
    }

    return new Response("Motor VendaMax 24/7 Ativo", { headers: cors });
  },
};

function detectarEInjetarLink(raw: string, ids: any) {
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();
    const baseLimpa = u.origin + u.pathname;

    if (host.includes("shopee")) {
      const link = ids.shopee ? `${baseLimpa}?utm_source=an_${ids.shopee}&utm_medium=affiliates` : baseLimpa;
      return { loja: "Shopee", linkFinal: link, aviso: ids.shopee ? "" : "Configure seu ID Shopee para comissionar." };
    }
    if (host.includes("amazon") || host.includes("amzn")) {
      const link = ids.amazon ? `${baseLimpa}?tag=${ids.amazon}` : baseLimpa;
      return { loja: "Amazon", linkFinal: link, aviso: ids.amazon ? "" : "Configure sua Tag Amazon para comissionar." };
    }
    if (host.includes("magazineluiza") || host.includes("magalu") || host.includes("magazinevoce")) {
      return { loja: "Magalu", linkFinal: raw, aviso: "Use o botão Lu Creator se precisar gerar o link da sua loja." };
    }
    if (host.includes("mercadolivre") || host.includes("mercadolivre") || host.includes("meli.la")) {
      return { loja: "Mercado Livre", linkFinal: raw, aviso: "Use o link encurtado oficial da central Mercado Livre Afiliados." };
    }
    return { loja: "Outra Loja", linkFinal: raw, aviso: "" };
  } catch {
    return { loja: "Link Direto", linkFinal: raw, aviso: "" };
  }
}

async function extrairDadosProduto(url: string, loja: string) {
  let titulo = `Oferta Especial ${loja}`;
  let preco = "Confira no link";
  let imagem = "";

  try {
    const resp = await fetch(url, {
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://google.com)" }
    });
    const html = await resp.text();

    const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (ogTitle && ogTitle[1]) titulo = ogTitle[1].replace(/\s+/g, " ").trim().slice(0, 90);

    const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    if (ogImg && ogImg[1]) imagem = ogImg[1];

    const matchPreco = html.match(/R\$\s?\d{1,3}(?:\.\d{3})*,\d{2}/);
    if (matchPreco) preco = matchPreco[0];
  } catch {
    // Mantém valores padrão se a loja bloquear leitura direta
  }
  return { titulo, preco, imagem };
}

async function gerarTextosOferta(env: Env, loja: string, titulo: string, preco: string, link: string) {
  if (env.GEMINI_API_KEY) {
    try {
      const prompt = `Crie 3 opções curtas e persuasivas de anúncio para WhatsApp (com emojis, sem enrolação) para este produto da loja ${loja}: "${titulo}", preço "${preco}", link "${link}". Separe cada opção apenas com ###.`;
      const res = await fetch(
        `https://googleapis.com{env.GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] })
        }
      );
      const data: any = await res.json();
      const bruto = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
      const lista = bruto.split("###").map((s: string) => s.trim()).filter(Boolean);
      if (lista.length >= 2) return lista.slice(0, 3);
    } catch {
      // Cai silenciosamente no plano B gratuito offline
    }
  }

  return [
    `🚨 *ACHADINHO ${loja.toUpperCase()}!*\n✨ *${titulo}*\n💰 Por apenas: *${preco}*\n\n🛒 Garanta o seu antes que acabe 👇\n${link}`,
    `🔥 *PREÇO IMBATÍVEL NA ${loja.toUpperCase()}!*\n📦 ${titulo}\n🏷️ Saindo por: *${preco}*\n\n👉 Clique para aproveitar agora:\n${link}`,
    `💖 *SELEÇÃO VIP DO DIA!*\n🛍️ *${titulo}*\n✨ Valor promocional: *${preco}*\n\n⚡ Corre aqui 👇\n${link}`
  ];
}
