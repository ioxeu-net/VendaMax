DROP TABLE IF EXISTS assinantes;
CREATE TABLE assinantes (
  chave TEXT PRIMARY KEY,
  nome TEXT NOT NULL,
  ciclo TEXT NOT NULL,
  validade TEXT NOT NULL,
  ativo INTEGER DEFAULT 1
);

DROP TABLE IF EXISTS acervo_criativo;
CREATE TABLE acervo_criativo (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  tipo TEXT NOT NULL,
  titulo TEXT NOT NULL,
  conteudo TEXT NOT NULL
);

DROP TABLE IF EXISTS historico_ofertas;
CREATE TABLE historico_ofertas (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  chave_usuario TEXT,
  seller TEXT,
  produto TEXT,
  preco TEXT,
  link_final TEXT,
  criado_em TEXT DEFAULT CURRENT_TIMESTAMP
);

-- Acervo inicial de CTAs persuasivos
INSERT INTO acervo_criativo (tipo, titulo, conteudo) VALUES
('cta', 'Urgência Relâmpago', '🚨 CORRE QUE O ESTOQUE É LIMITADO!'),
('cta', 'Menor Preço', '🔥 MENOR PREÇO REGISTRADO HOJE!'),
('cta', 'Achadinho Imperdível', '✨ ACHADINHO DO DIA COM DESCONTO REAL!'),
('cta', 'Oportunidade Única', '⚡ PREÇO DE FÁBRICA POR POUCAS HORAS!');

-- Acervo de trilhas musicais livres sugeridas para Reels / Status
INSERT INTO acervo_criativo (tipo, titulo, conteudo) VALUES
('musica', 'Vintage Bossa Instrumental', 'Ideal para ofertas de casa, cozinha e decoração'),
('musica', 'Upbeat Pop Retrô 60s', 'Perfeita para achadinhos rápidos e eletrônicos'),
('musica', 'Lo-Fi Suave & Elegante', 'Ótima para beleza, moda e cuidados pessoais');

-- Acervo de 3 molduras retrô anos 60 e 70 (Paletas oficiais)
INSERT INTO acervo_criativo (tipo, titulo, conteudo) VALUES
('moldura', 'Cartaz Vintage 1960 (Verde & Laranja)', '{"bg":"#F3E7CE","primaria":"#134B3E","destaque":"#D9532F","texto":"#1A2A24","selo":"OFERTA ESPECIAL"}'),
('moldura', 'Vitrola Retrô 1970 (Mostarda & Marrom)', '{"bg":"#F7EDD4","primaria":"#4A2C18","destaque":"#E08E1B","texto":"#2B180C","selo":"ACHADINHO VIP"}'),
('moldura', 'Noite de Gala 60s (Roxo & Ouro)', '{"bg":"#1A0D2B","primaria":"#F5C352","destaque":"#F8B4D9","texto":"#F8F5FC","selo":"PREÇO IMBATÍVEL"}');
