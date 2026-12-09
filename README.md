# BRASA 41

Site de uma hamburgueria fictícia de Curitiba, com burger na brasa. Dá para ver o cardápio, montar o próprio lanche em 3D e mandar o pedido pelo WhatsApp.

**[Ver o site](https://zulark.github.io/hamburgueria/)**

![Herói do site: "Assado na brasa." com um burger entre as palavras, chamas saindo de "brasa" e vídeo de grelha ao fundo](docs/hero.webp)

## O que tem

- **Cardápio** com busca, filtros (veggie, picante, mais pedidos), prato do dia, abas por categoria que acompanham a rolagem e um painel de detalhes com adicionais. Bebidas e acompanhamentos sem opção entram no pedido direto pelo botão + do card, e cada burger tem um atalho para abrir a receita no montador.
- **Monte o seu:** escolhe o pão e empilha carne, queijo, extras e molho. Cada camada cai no burger 3D na hora. A pilha pode ser reordenada arrastando ou pelas setas do teclado, e o preço é recalculado a cada mudança. O lanche montado vira um link (`?lanche=brioche.blend.cheddar`) para mandar pra alguém.
- **Carrinho** guardado no navegador, com entrega, retirada ou mesa. Quando tem burger sem batata ou bebida, o carrinho sugere completar. O pedido sai pronto numa mensagem de WhatsApp. Abrir o site por um QR code com `?mesa=7` já preenche a mesa.
- **Horário de funcionamento** calculado no fuso de São Paulo: o cabeçalho mostra se está aberto e o carrinho avisa quando a casa está fechada.
- **Herói** com vídeo de grelha, chamas animadas saindo das letras de "brasa", faíscas e parallax na rolagem.

| Cardápio | Monte o seu |
|---|---|
| ![Prato do dia em destaque no cardápio, com busca e filtros acima](docs/cardapio.webp) | ![Montador com o burger 3D à esquerda e os ingredientes à direita](docs/montador.webp) |

![No celular: herói, montador e o pedido aberto com entrega, nome e endereço](docs/celular.webp)

## Decisões técnicas

**O 3D não pesa o carregamento.** O Three.js só é baixado quando o montador está a uns 600 px de entrar na tela, num chunk separado. Fora da tela a cena para de renderizar. Sem WebGL, aparece uma foto e a lista continua funcionando.

**Nenhum modelo 3D é arquivo.** Pão, carne, queijo, bacon, alface e o resto são gerados no código (`app/components/builder/scene/geometries.ts`): torno para os pães, discos irregulares para carne e molho, fatias que caem pelas bordas no queijo. Tudo com material toon e contorno, longe do fotorrealismo. Um gerador de números com semente deixa cada peça igual em toda renderização.

**A física é feita à mão.** As camadas caem com gravidade, quicam e achatam no impacto. Quando entra um ingrediente, o pão de cima pula, o ingrediente cai embaixo dele e o pão fecha por cima.

<p align="center"><img src="docs/montador.gif" width="340" alt="Burger 3D recebendo carne, cheddar, bacon, alface e tomate: a cada camada o pão de cima pula e fecha por cima"></p>

**Animação de rolagem só com CSS.** O parallax do herói e da faixa da brasa usa `animation-timeline: scroll()` e `view()`, sem JavaScript, e só é ativado em navegadores com suporte e para quem não pediu movimento reduzido.

**O fogo é um canvas de partículas.** A palavra é desenhada escondida com a mesma fonte para achar o topo de cada letra, e as chamas nascem dali. O contorno é recalculado quando a tela muda de tamanho, e a animação pausa fora da tela. Ela só começa depois que a página carrega e fica ociosa, e mede o próprio custo a cada quadro: em aparelho lento, solta menos partículas.

**Os vídeos não atrasam a página.** Eles começam a tocar só depois do `load` e enquanto estão visíveis, com uma versão mais leve no celular.

**Site estático no GitHub Pages.** Next.js com `output: "export"`, sem servidor. Carrinho e montador vivem no navegador: o carrinho é um store próprio com `useSyncExternalStore` salvo no `localStorage`, e o montador é um `useReducer`.

## Stack

- [Next.js 16](https://nextjs.org) (App Router, export estático) e React 19
- TypeScript
- [Tailwind CSS 4](https://tailwindcss.com), com cores, sombras e animações como tokens em `@theme`
- [Three.js](https://threejs.org) com [React Three Fiber](https://r3f.docs.pmnd.rs) e [drei](https://drei.docs.pmnd.rs)

O `three` está fixado na 0.182 porque o React Three Fiber 9 ainda usa o `THREE.Clock`, depreciado a partir da 0.183.

## Rodando localmente

Precisa do Node 20.9 ou mais novo.

```bash
npm install
npm run dev
```

O site abre em [localhost:3000/hamburgueria](http://localhost:3000/hamburgueria), com o mesmo caminho do GitHub Pages.

| Comando | O que faz |
|---|---|
| `npm run dev` | Servidor de desenvolvimento |
| `npm run build` | Gera o site estático em `out/` |
| `npm run lint` | ESLint |

## Estrutura

```
app/
├── page.tsx, cardapio/   páginas
├── components/
│   ├── sections/         blocos da home (herói, cardápio, brasa, montador, avaliações, endereço)
│   ├── menu/             cardápio, filtros, painel do item
│   ├── builder/          montador e a cena 3D (scene/)
│   ├── cart/             carrinho, barra de pedido, aviso
│   ├── layout/           cabeçalho, rodapé, logo
│   └── ui/               botão, painel, vídeo de fundo, fogo, faíscas
├── data/                 cardápio, ingredientes, horários, contato
├── lib/                  regras: preço, carrinho, pedido, WhatsApp, horário, busca
└── types/
```

Cardápio, ingredientes, preços e horários ficam em `app/data/`. Para mudar o que a casa vende não é preciso mexer em componente.

## Deploy

Cada push na `main` dispara o workflow `.github/workflows/deploy.yml`, que roda lint e build e publica a pasta `out/` no GitHub Pages.

## Créditos

Fotos dos burgers de Jonathan Borba, fotos do resto do cardápio de vários autores e vídeos de Italo Bicca e Florian Delée, todos do [Pexels](https://www.pexels.com/license/). A lista completa está em [CREDITS.md](CREDITS.md).

BRASA 41 é uma marca fictícia, criada para portfólio. O telefone e o Instagram são de mentira.
