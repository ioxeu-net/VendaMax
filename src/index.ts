<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>VendaMax Studio • Terminal & Cartazes Retrô</title>
  <link rel="preconnect" href="https://googleapis.com">
  <link rel="preconnect" href="https://gstatic.com" crossorigin>
  <link href="https://googleapis.com/css2?family=Inter:wght@500;600;700;800&family=Playfair+Display:ital,wght@0,800;1,800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #130920; --surface: #1E1033; --surface-2: #2A1747;
      --rosa: #F8B4D9; --ouro: #F5C352; --ouro-dark: #D49B27;
      --texto: #F8F5FC; --suave: #CBB8DC; --borda: rgba(248, 180, 217, 0.22); --zap: #25D366;
    }
    * { box-sizing: border-box; }
    body { margin: 0; padding: 16px; background: var(--bg); color: var(--texto); font-family: 'Inter', system-ui, sans-serif; }
    .container { max-width: 640px; margin: 0 auto; }
    header { text-align: center; padding: 12px 0 18px; border-bottom: 1px solid var(--borda); margin-bottom: 18px; }
    header h1 { margin: 0; color: var(--ouro); font-size: 26px; }
    header p { margin: 4px 0 0; color: var(--rosa); font-size: 13px; font-weight: 600; }
    .card { background: var(--surface); border: 1px solid var(--borda); border-radius: 20px; padding: 18px; margin-bottom: 16px; }
    .card h2 { margin: 0 0 12px; font-size: 17px; color: var(--rosa); }
    .label { display: block; font-size: 12px; font-weight: 700; color: var(--rosa); margin: 10px 0 5px; }
    .field {
      width: 100%; border: 1.5px solid rgba(245, 195, 82, 0.38); background: #10071B;
      color: var(--texto); border-radius: 12px; padding: 11px 13px; font-size: 14px; font-weight: 600; outline: none;
    }
    .field:focus { border-color: var(--ouro); }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .btn-ouro {
      width: 100%; min-height: 46px; border: none; border-radius: 12px;
      background: linear-gradient(135deg, var(--ouro), var(--ouro-dark));
      color: #130920; font-weight: 800; font-size: 15px; cursor: pointer; margin-top: 12px;
    }
    .btn-sec {
      min-height: 38px; padding: 8px 12px; border: 1px solid var(--rosa);
      background: var(--surface-2); color: var(--rosa); border-radius: 10px; font-weight: 700; font-size: 13px; cursor: pointer;
    }
    .btn-zap {
      width: 100%; min-height: 46px; border: none; border-radius: 12px;
      background: var(--zap); color: #081C0E; font-weight: 800; font-size: 15px; cursor: pointer; margin-top: 8px;
    }
    .cartaz-vintage {
      position: relative; width: 100%; max-width: 380px; margin: 14px auto; padding: 22px 18px; border-radius: 18px;
      background: #F3E7CE; color: #1A2A24; border: 6px double #134B3E; box-shadow: 0 14px 30px rgba(0, 0, 0, 0.5); text-align: center;
    }
    .cartaz-faixa {
      background: #134B3E; color: #F3E7CE; padding: 6px 14px; border-radius: 99px;
      font-size: 11px; font-weight: 800; letter-spacing: 1px; text-transform: uppercase; display: inline-block;
    }
    .cartaz-titulo { font-family: 'Playfair Display', Georgia, serif; font-size: 22px; line-height: 1.15; margin: 12px 0; font-weight: 800; }
    .cartaz-moldura-foto {
      width: 210px; height: 210px; margin: 10px auto; border-radius: 50%; border: 5px solid #134B3E;
      background: #FFFFFF; overflow: hidden; display: flex; align-items: center; justify-content: center;
    }
    .cartaz-moldura-foto img { width: 100%; height: 100%; object-fit: cover; }
    .cartaz-selo-preco {
      display: inline-block; background: #D9532F; color: #FFFFFF; padding: 10px 22px; border-radius: 14px;
      margin-top: 8px; font-size: 22px; font-weight: 800; transform: rotate(-2deg); box-shadow: 0 6px 14px rgba(0, 0, 0, 0.25);
    }
    .cartaz-rodape { margin-top: 12px; font-size: 11px; font-weight: 700; opacity: 0.85; border-top: 1px dashed currentColor; padding-top: 8px; }
    .temas-row { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; margin-bottom: 10px; }
    .copy-box { background: #10071B; border: 1px solid var(--borda); border-radius: 12px; padding: 12px; margin-bottom: 10px; }
    .hidden { display: none !important; }
  </style>
</head>
<body>
<div class="container">
  <div id="tela-bloqueio" class="card" style="border-color: var(--ouro); text-align: center;">
    <h2 style="color: var(--ouro);">🔐 Acesso Exclusivo VendaMax</h2>
    <p style="font-size: 13px; color: var(--suave);">Digite sua chave de assinatura ou assine no PIX para liberar o motor 24/7.</p>
    <input type="text" id="input-chave-acesso" class="field" placeholder="Ex: MAR-30D-4821" style="text-align: center; text-transform: uppercase;">
    <button class="btn-ouro" onclick="validarMinhaChave()">🔓 Liberar Meu Acesso</button>
    <div style="margin-top: 14px; padding-top: 12px; border-top: 1px dashed var(--borda); font-size: 13px;">
      <strong style="color: var(--rosa);">Ainda não tem chave?</strong><br>
      <span style="color: var(--suave);">30 dias: R$ 12 • 90 dias: R$ 30 • 180 dias: R$ 54</span><br>
      <button class="btn-sec" style="margin-top: 8px; width: 100%;" onclick="copiarPixVendaMax()">💠 Copiar Chave PIX (17992644042)</button>
    </div>
  </div>

  <div style="text-align: right; margin-bottom: 10px;">
    <button class="btn-sec" style="font-size: 11px; padding: 5px 10px;" onclick="abrirCentralAdmin()">⚙️ Central Admin</button>
  </div>

  <div id="painel-admin" class="card hidden" style="border-color: var(--ouro); background: #160B26;">
    <h2>📊 Central de Controle (Vendas & Afiliadas)</h2>
    <div id="admin-login-box">
      <input type="password" id="input-admin-key" class="field" placeholder="Digite sua ADMIN_KEY secreta...">
      <button class="btn-ouro" onclick="carregarResumoAdmin()">🔓 Entrar no Painel</button>
    </div>
    <div id="admin-conteudo" class="hidden">
      <div class="grid-2" style="margin-bottom: 12px;">
        <div style="background: #10071B; padding: 12px; border-radius: 12px; text-align: center; border: 1px solid var(--borda);">
          <div style="font-size: 11px; color: var(--suave);">TOTAL DE VENDAS</div>
          <div id="adm-total-vendas" style="font-size: 24px; font-weight: 800; color: var(--ouro);">0</div>
        </div>
        <div style="background: #10071B; padding: 12px; border-radius: 12px; text-align: center; border: 1px solid var(--borda);">
          <div style="font-size: 11px; color: var(--suave);">AFILIADAS ATIVAS</div>
          <div id="adm-ativas" style="font-size: 24px; font-weight: 800; color: var(--zap);">0</div>
        </div>
      </div>
      <label class="label">➕ Gerar Nova Chave (Após receber PIX):</label>
      <input type="text" id="adm-nome-cliente" class="field" placeholder="Nome da afiliada (Ex: Mariana Silva)">
      <div class="grid-2" style="margin-top: 8px;">
        <select id="adm-dias-plano" class="field">
          <option value="30">30 Dias (R$ 12)</option>
          <option value="90">90 Dias (R$ 30)</option>
          <option value="180">180 Dias (R$ 54)</option>
        </select>
        <button class="btn-ouro" style="margin-top: 0;" onclick="gerarChaveAdmin()">⚡ Gerar Chave</button>
      </div>
      <div id="adm-chave-gerada" class="hidden" style="margin-top: 10px; padding: 10px; background: #10071B; border: 1px solid var(--zap); border-radius: 10px; font-size: 13px;"></div>
      <label class="label" style="margin-top: 14px;">📋 Lista de Afiliadas Cadastradas:</label>
      <div id="adm-lista-afiliadas" style="max-height: 180px; overflow-y: auto; font-size: 12px;"></div>
    </div>
  </div>

  <header>
    <h1>⚡ VENDAMAX STUDIO</h1>
    <p>Motor 24/7 Multi-Seller & Cartazes Retrô Anos 60/70</p>
  </header>

  <div class="card">
    <h2>🔑 1. Seus Códigos de Afiliada</h2>
    <div class="grid-2">
      <div><label class="label">ID Shopee (uls_trackid):</label><input type="text" id="cfg-shopee" class="field" placeholder="Ex: 18338650355"></div>
      <div><label class="label">Tag Amazon:</label><input type="text" id="cfg-amazon" class="field" placeholder="Ex: sualoja-20"></div>
      <div><label class="label">Loja Magalu:</label><input type="text" id="cfg-magalu" class="field" placeholder="Ex: magazinehdmicroloja"></div>
      <div><label class="label">ML matt_word:</label><input type="text" id="cfg-mlword" class="field" placeholder="Ex: ml2024..."></div>
    </div>
    <label class="label">ML matt_tool:</label>
    <input type="text" id="cfg-mltool" class="field" placeholder="Ex: 21171981">
    <button class="btn-sec" style="width:100%; margin-top:10px;" onclick="salvarConfig()">💾 Salvar Todos os IDs no Aparelho</button>
  </div>

  <div class="card">
    <h2>🚀 2. Cole o Link da Oferta</h2>
    <input type="text" id="input-link" class="field" placeholder="Cole link da Shopee, Amazon, Magalu ou Mercado Livre...">
    <button id="btn-gerar" class="btn-ouro" onclick="processarOferta()">✨ Buscar Produto & Montar Cartaz Retrô</button>
    <p id="status-msg" style="font-size:13px; color:var(--ouro); text-align:center; margin:8px 0 0;"></p>
  </div>

  <div id="area-resultado" class="hidden">
    <div class="card">
      <h2>🎨 3. Cartaz Retrô Anos 60/70</h2>
      <div id="lista-molduras" class="temas-row"></div>
      <div id="cartaz-vintage" class="cartaz-vintage">
        <div id="res-faixa" class="cartaz-faixa">✦ OFERTA VIP ✦</div>
        <div id="res-titulo" class="cartaz-titulo">Produto em Promoção</div>
        <div class="cartaz-moldura-foto"><img id="res-img" alt="Produto" class="hidden"></div>
        <div id="res-preco" class="cartaz-selo-preco">R$ 99,00</div>
        <div id="res-rodape" class="cartaz-rodape">✦ GARANTA O SEU NO LINK ✦</div>
      </div>
    </div>
    <div class="card">
      <h2>📣 4. Textos Prontos para Disparar</h2>
      <div id="lista-copys"></div>
    </div>
  </div>

  <div class="card">
    <h2>📚 5. Cofre Criativo (CTAs & Trilhas)</h2>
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

        const tituloFinal = body.tituloManual || dadosWeb.titulo || `Oferta Especial ${infoLoja.loja}`;
        const precoFinal = body.precoManual || dadosWeb.preco || "Confira no link";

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

function extrairMlb(link: string) {
  const m = link.match(/(MLB-?\d{6,})/i);
  return m ? m[1].replace("-", "").toUpperCase() : null;
}

function faxinarEInjetarLink(raw: string, ids: any) {
  try {
    const u = new URL(raw);
    const domain = u.hostname.toLowerCase();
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
        aviso: "Salve o nome da sua loja Magalu para trocar automaticamente."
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
