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

    // 3. MOTOR PRINCIPAL: DESEMBRULHA, FAXINA, INJETA ID DA USUÁRIA E GERA COPY
    if (url.pathname === "/api/processar" && request.method === "POST") {
      try {
        const body: any = await request.json();
        const linkBruto = (body.link || "").trim();
        const ids = body.ids || {};

        if (!linkBruto) {
          return Response.json({ ok: false, erro: "Cole o link do produto." }, { headers: cors });
        }

        // Passo 1: Segue redirecionamento de links curtos e extrai dados do produto
        const dadosWeb = await extrairDadosProduto(linkBruto);

        // Passo 2: Faxina parâmetros antigos e injeta APENAS o ID informado pela usuária
        const infoLoja = faxinarEInjetarLink(dadosWeb.urlReal || linkBruto, ids);

        const tituloFinal = body.tituloManual || dadosWeb.titulo || `Oferta Especial ${infoLoja.loja}`;
        const precoFinal = body.precoManual || dadosWeb.preco || "Confira no link";

        // Passo 3: Gera 3 opções de texto persuasivo (Gemini gratuito ou templates reserva)
        const textos = await gerarTextosOferta(env, infoLoja.loja, tituloFinal, precoFinal, infoLoja.linkFinal);

        // Passo 4: Registra no histórico do Banco D1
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

function extrairMlb(link: string) {
  const m = link.match(/(MLB-?\d{6,})/i);
  return m ? m[1].replace("-", "").toUpperCase() : null;
}

function faxinarEInjetarLink(raw: string, ids: any) {
  try {
    const u = new URL(raw);
    const domain = u.hostname.toLowerCase();
    // Faxina total: apaga qualquer tag, matt_word, matt_tool, uls_trackid, fbclid, utm e extraParams
    let linkPuro = u.origin + u.pathname;

    // 1. AMAZON
    if (domain.includes("amazon.") || domain.includes("amzn.")) {
      const matchAsin = u.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      if (matchAsin) linkPuro = `https://amazon.com.br{matchAsin[1].toUpperCase()}`;
      const tag = (ids.amazon || "").trim();
      if (tag) {
        return { loja: "Amazon", linkFinal: `${linkPuro}?tag=${tag}`, aviso: "" };
      }
      return { loja: "Amazon", linkFinal: linkPuro, aviso: "Link limpo! Salve sua Tag Amazon para comissionar." };
    }

    // 2. SHOPEE
    if (domain.includes("shopee.") || domain.includes("shp.ee")) {
      const trackId = (ids.shopee || "").trim();
      if (trackId) {
        return { loja: "Shopee", linkFinal: `${linkPuro}?uls_trackid=${trackId}`, aviso: "" };
      }
      return { loja: "Shopee", linkFinal: linkPuro, aviso: "Link limpo! Salve seu ID Shopee para comissionar." };
    }

    // 3. MERCADO LIVRE
    if (domain.includes("mercadolivre.") || domain.includes("mercadolibre.") || domain.includes("meli.la")) {
      const mlb = extrairMlb(raw);
      const word = (ids.mlWord || "").trim();
      const tool = (ids.mlTool || "").trim();
      if (mlb && word && tool) {
        return {
          loja: "Mercado Livre",
          linkFinal: `https://mercadolivre.com.br{mlb}?matt_word=${word}&matt_tool=${tool}`,
          aviso: ""
        };
      }
      const destinoLimpo = mlb ? `https://mercadolivre.com.br{mlb}` : linkPuro;
      return {
        loja: "Mercado Livre",
        linkFinal: destinoLimpo,
        aviso: "Link limpo! Salve seu matt_word e matt_tool para rastrear comissão."
      };
    }

    // 4. MAGALU
    if (domain.includes("magazinevoce.") || domain.includes("magazineluiza.") || domain.includes("maga.lu")) {
      const lojaMagalu = (ids.magalu || "").trim().replace(/^\/+|\/+$/g, "");
      let caminho = u.pathname.replace(/^\/magazine[^/]+/i, "");
      if (!caminho.startsWith("/")) caminho = "/" + caminho;
      if (lojaMagalu) {
        return {
          loja: "Magalu",
          linkFinal: `https://magazinevoce.com.br{lojaMagalu}${caminho}`,
          aviso: ""
        };
      }
      return {
        loja: "Magalu",
        linkFinal: linkPuro,
        aviso: "Salve o nome da sua loja Magalu (ex: magazinehdmicroloja) para trocar automaticamente."
      };
    }

    return { loja: "Oferta", linkFinal: linkPuro, aviso: "" };
  } catch {
    return { loja: "Oferta", linkFinal: raw, aviso: "" };
  }
}

async function extrairDadosProduto(url: string) {
  let titulo = "";
  let preco = "";
  let imagem = "";
  let urlReal = url;

  try {
    const resp = await fetch(url, {
      redirect: "follow",
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://google.com)" }
    });
    if (resp.url) urlReal = resp.url;
    const html = await resp.text();

    const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
      || html.match(/<title[^>]*>([^<]+)<\/title>/i);
    if (ogTitle && ogTitle[1]) titulo = ogTitle[1].replace(/\s+/g, " ").trim().slice(0, 90);

    const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    if (ogImg && ogImg[1]) imagem = ogImg[1];

    const matchPreco = html.match(/R\$\s?\d{1,3}(?:\.\d{3})*,\d{2}/);
    if (matchPreco) preco = matchPreco[0];
  } catch {}
  return { titulo, preco, imagem, urlReal };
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
    } catch {}
  }

  return [
    `🚨 *ACHADINHO ${loja.toUpperCase()}!*\n✨ *${titulo}*\n💰 Por apenas: *${preco}*\n\n🛒 Garanta o seu antes que acabe 👇\n${link}`,
    `🔥 *PREÇO IMBATÍVEL NA ${loja.toUpperCase()}!*\n📦 ${titulo}\n🏷️ Saindo por: *${preco}*\n\n👉 Clique para aproveitar agora:\n${link}`,
    `💖 *SELEÇÃO VIP DO DIA!*\n🛍️ *${titulo}*\n✨ Valor promocional: *${preco}*\n\n⚡ Corre aqui 👇\n${link}`
  ];
}
