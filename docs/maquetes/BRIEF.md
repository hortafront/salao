# Briefing visual — maquetes TWO Hair Design

Maquetes ESTÁTICAS (HTML + CSS inline num único arquivo, sem JS obrigatório) para mostrar ao cliente como o site vai ficar. Serão fotografadas (screenshot de página inteira) em 1440px e 390px de largura. Mostre cada tela no seu "estado final" (sem depender de animação para aparecer).

## Marca
- Salão TWO Hair Design, Fortaleza. Tripé "HAIR | COLOR | DESIGN". Assinatura "Conheça a experiência #TWO". 7 anos (maio/2026). 36,5 mil seguidores. "O TWO é feito de pessoas e para pessoas". "O verdadeiro luxo começa com um cabelo saudável". CTA "Agende seu momento".
- Endereço: Pátio Dom Luís, Térreo, Fortaleza (CE). Seg a sáb · 09h às 20h. WhatsApp (85) 98182-2504. Instagram @twohdesign.

## Tokens (copie exatamente este :root)
```css
:root{
  --preto:#141414; --offwhite:#F5F0E8; --caramelo:#B08A5B; --areia:#DDD4C7; --cinza:#6B6560;
  --fonte-titulo:'EB Garamond', Georgia, serif;
  --fonte-texto:'Jost', system-ui, sans-serif;
}
```
Google Fonts: `https://fonts.googleapis.com/css2?family=EB+Garamond:ital,wght@0,400;0,500;1,400&family=Jost:wght@300;400;500&display=swap`
Só essas 5 cores (pode usar transparências delas). Nada de azul, verde, gradiente colorido.

## Direção de arte (siga à risca para as telas combinarem)
- **Editorial de luxo, quente.** Muito respiro, grid assimétrico, nada de "cara de template".
- **Títulos:** EB Garamond peso 400, enormes (hero 88–120px desktop / 48–56px mobile), entrelinha 0.95–1.05, com UMA palavra em itálico caramelo por título (ex.: "Conheça a *experiência* TWO.").
- **Rótulos/menus:** Jost 400, 11–12px, CAIXA ALTA, letter-spacing .3em. Seções numeradas: "01 — A EXPERIÊNCIA".
- **Texto corrido:** Jost 300, 16–17px, cor --cinza sobre claro / areia sobre escuro.
- **Motivo visual:** fotos em moldura de ARCO (border-radius: 999px 999px 0 0) — referência aos espelhos redondos com LED do salão. Use em retratos e destaques; o resto das fotos com cantos retos.
- **Linhas finas** 1px caramelo/areia como divisórias.
- **Botões:** retangulares, 52px de altura, Jost caixa alta espaçada 12px. Primário: fundo caramelo, texto preto. Secundário: contorno 1px (preto ou offwhite conforme fundo). Sem border-radius (ou 2px).
- **Ritmo de seções:** alterna escuro (#141414) e off-white (#F5F0E8); bege areia para faixas de apoio.
- **Logo (texto):** "TWO" Jost 300, letter-spacing .45em, + linha de baixo "HAIR DESIGN" Jost 400 9–10px letter-spacing .5em caramelo.
- **Header:** logo à esquerda, links centrais em caixa alta pequena, botão "Agendar" à direita. No mobile: logo + ícone hambúrguer fino.
- **Botão WhatsApp flutuante:** círculo 56px caramelo no canto inferior direito com ícone SVG de WhatsApp em preto.
- Ícones: SVG inline traço fino (1.25px).

## Fotos (Unsplash, tons quentes: loiros, ondas, morenas iluminadas, salão com madeira, espelhos redondos, flores brancas, luz natural)
Use URLs `https://images.unsplash.com/photo-<id>?w=1600&q=80&auto=format&fit=crop`. **Verifique cada URL com `curl -s -o /dev/null -w '%{http_code}'` → 200** antes de usar. Nada de fotos frias/azuladas. Pode aplicar `filter: saturate(.9) sepia(.08)` para aquecer.

## Responsivo
Mobile-first; a mesma página precisa ficar bonita em 390px (empilhado, títulos menores) e 1440px. Sem rolagem horizontal.

## Entrega
Um arquivo HTML autocontido no caminho indicado no seu pedido. Textos em pt-BR, tom caloroso, frases curtas. Dados de equipe/preços/depoimentos fictícios (é maquete).
