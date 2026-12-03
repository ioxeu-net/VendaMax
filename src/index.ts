export interface Env {
  DB: D1Database;
  ASSETS: Fetcher;
  GEMINI_API_KEY?: string;
  ADMIN_KEY?: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    const cors = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, x-admin-key",
    };

    if (request.method === "OPTIONS") return new Response(null, { headers: cors });

    // 1. VALIDA CHAVE DA AFILIADA NO BANCO D1
    if (url.pathname === "/api/validar-chave" && request.method === "POST") {
      try {
        const body: any = await request.json();
        const chave = (body.chave || "").trim().toUpperCase();
        const row: any = await env.DB.prepare("SELECT * FROM assinantes WHERE chave = ? AND ativo = 1").bind(chave).first();

        if (!row) {
          return Response.json({ ok: false, erro: "Chave não encontrada ou bloqueada." }, { headers: cors });
        }

        const hoje = new Date().toISOString().slice(0, 10);
        if (row.validade < hoje) {
          return Response.json({ ok: false, erro: `Sua assinatura venceu em ${row.validade}. Renove no PIX.` }, { headers: cors });
        }

        return Response.json({ ok: true, nome: row.nome, validade: row.validade }, { headers: cors });
      } catch (e: any) {
        return Response.json({ ok: false, erro: "Erro ao validar: " + e.message }, { headers: cors });
      }
    }

    // 2. CENTRAL ADMIN: RESUMO DE VENDAS E AFILIADAS ATIVAS
    if (url.pathname === "/api/admin/resumo" && request.method === "GET") {
      const admKey = request.headers.get("x-admin-key") || "";
      if (!env.ADMIN_KEY || admKey !== env.ADMIN_KEY) {
        return Response.json({ ok: false, erro: "ADMIN_KEY inválida." }, { status: 401, headers: cors });
      }

      const { results } = await env.DB.prepare("SELECT * FROM assinantes ORDER BY validade DESC").all();
      const lista = results || [];
      const hoje = new Date().toISOString().slice(0, 10);
      const ativas = lista.filter((a: any) => a.ativo === 1 && a.validade >= hoje).length;

      return Response.json({
        ok: true,
        totalVendas: lista.length,
        ativas: ativas,
        assinantes: lista
      }, { headers: cors });
    }

    // 3. CENTRAL ADMIN: GERAR NOVA CHAVE DE ASSINATURA
    if (url.pathname === "/api/admin/gerar-chave" && request.method === "POST") {
      const admKey = request.headers.get("x-admin-key") || "";
      if (!env.ADMIN_KEY || admKey !== env.ADMIN_KEY) {
        return Response.json({ ok: false, erro: "ADMIN_KEY inválida." }, { status: 401, headers: cors });
      }

      const body: any = await request.json();
      const nome = (body.nome || "Afiliada").trim();
      const dias = parseInt(body.dias || "30", 10);

      const prefixo = nome.replace(/[^a-zA-Z]/g, "").toUpperCase().slice(0, 3).padEnd(3, "X");
      const aleatorio = Math.floor(1000 + Math.random() * 9000);
      const novaChave = `${prefixo}-${dias}D-${aleatorio}`;

      const dataVenc = new Date();
      dataVenc.setDate(dataVenc.getDate() + dias);
      const validadeStr = dataVenc.toISOString().slice(0, 10);

      await env.DB.prepare("INSERT INTO assinantes (chave, nome, ciclo, validade, ativo) VALUES (?, ?, ?, ?, 1)")
        .bind(novaChave, nome, `${dias}D`, validadeStr)
        .run();

      return Response.json({ ok: true, chave: novaChave, validade: validadeStr }, { headers: cors });
    }

    // 4. LISTA ACERVO CRIATIVO (MOLDURAS ANOS 60/70, CTAS E TRILHAS)
    if (url.pathname === "/api/acervo" && request.method === "GET") {
      const { results } = await env.DB.prepare("SELECT * FROM acervo_criativo ORDER BY id DESC").all();
      return Response.json({ ok: true, itens: results }, { headers: cors });
    }

    // 5. MOTOR PRINCIPAL: DESEMBRULHA, FAXINA, INJETA ID DA USUÁRIA E GERA COPY
    if (url.pathname === "/api/processar" && request.method === "POST") {
      try {
        const body: any = await request.json();
        const linkBruto = (body.link || "").trim();
        const ids = body.ids || {};

        if (!linkBruto) {
          return Response.json({ ok: false, erro: "Cole o link do produto." }, { headers: cors });
        }

        const dadosWeb = await extrairDadosProduto(linkBruto);
        const infoLoja = faxinarEInjetarLink(dadosWeb.urlReal || linkBruto, ids);

        const tituloFinal = (body.tituloManual || "").trim() || dadosWeb.titulo || `Oferta Especial ${infoLoja.loja}`;
        const precoDe = (body.precoDe || "").trim();
        const precoPor = (body.precoPor || "").trim() || dadosWeb.preco || "Confira no link";

        const textos = await gerarTextosOferta(
          env,
          infoLoja.loja,
          tituloFinal,
          precoDe,
          precoPor,
          infoLoja.linkFinal,
          ids.nomeAfiliada || ""
        );

        await env.DB.prepare(
          "INSERT INTO historico_ofertas (loja, titulo, preco, link_final) VALUES (?, ?, ?, ?)"
        ).bind(infoLoja.loja, tituloFinal, precoPor, infoLoja.linkFinal).run();

        return Response.json({
          ok: true,
          loja: infoLoja.loja,
          avisoLoja: infoLoja.aviso,
          linkLimpo: infoLoja.linkLimpo,
          linkFinal: infoLoja.linkFinal,
          titulo: tituloFinal,
          precoDe: precoDe,
          preco: precoPor,
          imagem: dadosWeb.imagem,
          textos
        }, { headers: cors });
      } catch (e: any) {
        return Response.json({ ok: false, erro: "Erro ao processar: " + e.message }, { headers: cors });
      }
    }

    return env.ASSETS.fetch(request);
  },
};

function extrairMlbReal(rawUrl: string) {
  try {
    const decodificada = decodeURIComponent(rawUrl);
    const itemMatch = decodificada.match(/item_id[:=](MLB-?\d{6,})/i);
    if (itemMatch) return itemMatch[1].replace("-", "").toUpperCase();
    const pMatch = decodificada.match(/\/p\/(MLB-?\d{6,})/i);
    if (pMatch) return pMatch[1].replace("-", "").toUpperCase();
    const geralMatch = decodificada.match(/(MLB-?\d{6,})/i);
    return geralMatch ? geralMatch[1].replace("-", "").toUpperCase() : null;
  } catch {
    const m = rawUrl.match(/(MLB-?\d{6,})/i);
    return m ? m[1].replace("-", "").toUpperCase() : null;
  }
}

function faxinarEInjetarLink(raw: string, ids: any) {
  try {
    const u = new URL(raw);
    const domain = u.hostname.toLowerCase();
    let linkPuro = u.origin + u.pathname;

    // 1. AMAZON
    if (domain.includes("amazon.") || domain.includes("amzn.")) {
      const matchAsin = u.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})/i);
      if (matchAsin) linkPuro = `https://www.amazon.com.br/dp/${matchAsin[1].toUpperCase()}`;
      const tag = (ids.amazon || "").trim();
      if (tag) {
        return { loja: "Amazon", linkLimpo: linkPuro, linkFinal: `${linkPuro}?tag=${tag}`, aviso: "" };
      }
      return { loja: "Amazon", linkLimpo: linkPuro, linkFinal: linkPuro, aviso: "Link limpo! Salve sua Tag Amazon para comissionar." };
    }

    // 2. SHOPEE
    if (domain.includes("shopee.") || domain.includes("shp.ee")) {
      const trackId = (ids.shopee || "").trim();
      if (trackId) {
        return { loja: "Shopee", linkLimpo: linkPuro, linkFinal: `${linkPuro}?uls_trackid=${trackId}`, aviso: "" };
      }
      return { loja: "Shopee", linkLimpo: linkPuro, linkFinal: linkPuro, aviso: "Link limpo! Salve seu ID Shopee para comissionar." };
    }

    // 3. MERCADO LIVRE (Suporta /up/MLBU...?pdp_filters=item_id%3AMLB...)
    if (domain.includes("mercadolivre.") || domain.includes("mercadolibre.") || domain.includes("meli.la")) {
      const mlb = extrairMlbReal(raw);
      const slugMatch = u.pathname.match(/^\/([^/]+)\/(?:p|up)\//i);
      const slug = slugMatch ? `/${slugMatch[1]}` : "";
      const linkLimpoMl = mlb ? `https://www.mercadolivre.com.br${slug}/p/${mlb}` : linkPuro;

      const word = (ids.mlWord || "").trim();
      const tool = (ids.mlTool || "").trim();
      if (mlb && word && tool) {
        return {
          loja: "Mercado Livre",
          linkLimpo: linkLimpoMl,
          linkFinal: `${linkLimpoMl}?matt_tool=${tool}&matt_word=${word}`,
          aviso: "Cole a URL Limpa no Link Builder do ML para gerar seu meli.la oficial!"
        };
      }
      return {
        loja: "Mercado Livre",
        linkLimpo: linkLimpoMl,
        linkFinal: linkLimpoMl,
        aviso: "URL limpa pronta! Cole no Link Builder do ML para copiar seu meli.la."
      };
    }

    // 4. MAGALU
    if (domain.includes("magazinevoce.") || domain.includes("magazineluiza.") || domain.includes("maga.lu")) {
      const lojaMagalu = (ids.magalu || "").trim().replace(/^\/+|\/+$/g, "");
      let caminho = u.pathname.replace(/^\/magazine[^/]+/i, "");
      if (!caminho.startsWith("/")) caminho = "/" + caminho;
      if (lojaMagalu) {
        const destino = `https://www.magazinevoce.com.br/${lojaMagalu}${caminho}`;
        return {
          loja: "Magalu",
          linkLimpo: destino,
          linkFinal: destino,
          aviso: "Dica: gere o link oficial no app Parceiro Magalu / Lu Creator para garantir comissão."
        };
      }
      return {
        loja: "Magalu",
        linkLimpo: linkPuro,
        linkFinal: linkPuro,
        aviso: "Salve o nome da sua loja Magalu (ex: magazinehdmicroloja) e gere o link no Parceiro Magalu."
      };
    }

    return { loja: "Oferta", linkLimpo: linkPuro, linkFinal: linkPuro, aviso: "" };
  } catch {
    return { loja: "Oferta", linkLimpo: raw, linkFinal: raw, aviso: "" };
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
      headers: { "User-Agent": "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" }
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

async function gerarTextosOferta(
  env: Env,
  loja: string,
  titulo: string,
  precoDe: string,
  precoPor: string,
  link: string,
  nomeAfiliada: string
) {
  const assinatura = nomeAfiliada ? `
✨ Curadoria: *${nomeAfiliada}*` : "";
  const blocoPreco = precoDe
    ? `❌ De: ~${precoDe}~
🔥 Por apenas: *${precoPor}*`
    : `💰 Por apenas: *${precoPor}*`;

  if (env.GEMINI_API_KEY) {
    try {
      const prompt = `Crie 3 opções curtas e persuasivas de anúncio para WhatsApp (com emojis, sem enrolação) para este produto da loja ${loja}: "${titulo}", ${precoDe ? `de ${precoDe} por ${precoPor}` : `preço "${precoPor}"`}, link "${link}"${nomeAfiliada ? `, assinado por ${nomeAfiliada}` : ""}. Separe cada opção apenas com ###.`;
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash-lite:generateContent?key=${env.GEMINI_API_KEY}`,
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
    `🚨 *ACHADINHO ${loja.toUpperCase()}!*
✨ *${titulo}*
${blocoPreco}${assinatura}

🛒 Garanta o seu antes que acabe 👇
${link}`,
    `🔥 *PREÇO IMBATÍVEL NA ${loja.toUpperCase()}!*
📦 ${titulo}
${blocoPreco}${assinatura}

👉 Clique para aproveitar agora:
${link}`,
    `💖 *SELEÇÃO VIP DO DIA!*
🛍️ *${titulo}*
${blocoPreco}${assinatura}

⚡ Corre aqui 👇
${link}`
  ];
}
