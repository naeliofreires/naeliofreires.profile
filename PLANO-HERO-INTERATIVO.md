# Núcleo arquitetural interativo do hero

O hero do portfólio deve comunicar precisão técnica e reforçar o trabalho com engenharia de front-end, sistemas orientados a dados e IA. Uma estrutura visual com nós conectados e pulsos nas arestas representa dados em movimento.

## Escopo

- Fundo procedural de baixa opacidade em toda a abertura, atrás do título e dos botões centralizados.
- Grafo distribuído com variação aleatória leve no espaçamento dos nós e na disposição das conexões.
- Paralaxe com o mouse e reação local ao cursor. Nós próximos ganham brilho e as conexões se deslocam levemente em direção ao ponteiro.
- Partículas luminosas que percorrem as arestas, evocando pipelines de dados e agentes de IA.
- Pulsos leves em dispositivos de toque, com uma malha menos densa em telas estreitas. O movimento de aproximação e a paralaxe respondem ao mouse.
- Quadro estático do grafo com movimento reduzido. Cor de fundo do site quando o canvas estiver indisponível.

## Encaixe no site atual

As rotas [PT](./src/pages/pt/index.astro#L24) e [EN](./src/pages/en/index.astro#L24) usam o mesmo [hero](./src/components/Hero.astro#L17). O fundo ocupa o `#about` e preserva a composição centralizada em uma coluna. A navbar e a faixa de tecnologias ficam fora da área desenhada.

## Abordagem aprovada

Um componente decorativo Astro renderiza o fundo em Canvas 2D com TypeScript. Uma semente fixa gera espaçamentos e conexões levemente irregulares e permite repetir verificações. A malha tem menos contraste na região de leitura. A área de desenho acompanha o tamanho do hero. [Dependências e scripts atuais](./package.json#L8)

O contêiner fornece as coordenadas do mouse ao desenho. A paralaxe move a malha suavemente e a atração afeta os nós dentro de um raio do cursor. Ao sair do hero, as posições voltam gradualmente ao repouso. As conexões e os pulsos acompanham as posições dos nós em cada quadro.

O canvas fica atrás do conteúdo, fora da ordem de tabulação e sem capturar eventos do ponteiro. O título, os botões, os links sociais, o download e os chips permanecem acessíveis no HTML. Uma única rotina de quadros roda enquanto o hero estiver visível e a aba estiver ativa. A preferência de movimento reduzido alterna o fundo para um quadro estático.

## Etapas de implementação

1. **Integrar o fundo estático.** Montar o canvas no `#about` compartilhado e desenhar nós e arestas. Conferir enquadramento, contraste, foco e cliques em PT e EN. Simular falha ao criar o contexto 2D e confirmar a cor de fundo.
2. **Adicionar movimento.** Implementar paralaxe, atração local, retorno ao repouso e pulsos nas arestas. Testar o estado do grafo com coordenadas e tempo conhecidos, depois conferir o efeito no hero.
3. **Adaptar a execução.** Reduzir densidade em telas estreitas e suavizar os pulsos em toque. Aplicar movimento reduzido e pausar quadros fora da tela ou quando a aba estiver oculta. Conferir as transições de estado, os fluxos do hero e o build Astro.

## Verificação

### Evidência mínima e responsáveis

| Comportamento | Responsável | Evidência de aceitação |
| --- | --- | --- |
| Grafo levemente irregular e movimento coerente | Implementador do grafo | Usar a mesma semente e dimensões para obter o mesmo grafo. Controlar o relógio e a posição do mouse para testar a paralaxe, o brilho e a atração dentro do raio e o retorno ao repouso. Descontar o deslocamento global da paralaxe ao medir o efeito local. Em dois tempos conhecidos, comprovar que um pulso avançou sobre o segmento entre as posições atuais dos nós. |
| Composição e ações no hero real | Verificador da interface | Comparar capturas de `/pt` e `/en` em 1440 × 900 e 390 × 844 com a linha de base. Verificar enquadramento após redimensionar, legibilidade no estado de maior brilho e ausência de rolagem horizontal. Usar mouse e teclado para conferir a navegação para `#work`, foco e chips. Conferir os destinos de contato e o download localizado em ambas as rotas. No contexto de toque, observar pulsos leves ao longo de alguns quadros. |
| Movimento reduzido, pausa e fallback | Implementador da execução | Usar um agendador falso com nome para contar quadros ao mudar visibilidade ou preferência. A animação deixa de agendar quadros ao ocultar a aba, sair da área visível ou ativar movimento reduzido. Ao voltar, mantém uma única rotina ativa quando as condições permitem. No navegador, emular movimento reduzido, confirmar que um quadro estático permanece visível e forçar falha de `getContext('2d')` no canvas do hero para conferir a cor base e o acesso aos links. |
| Custo da animação e build | Integrador | Rodar o build Astro e confirmar a geração de PT e EN. Capturar um perfil curto no mesmo Chrome antes e depois, em desktop e toque emulado, com o hero visível e após rolar para `#work`. Registrar o p95 do tempo de quadro e o intervalo do monitor. Usar o orçamento de um intervalo por quadro como alvo e conferir no perfil que o grafo deixa de rodar fora da tela. Se a linha de base já ultrapassar o alvo, medir o custo incremental do grafo e registrar a limitação. |

### Execução

1. **Antes da implementação**, guardar a linha de base do commit `ce67c40` com os tamanhos acima. Usar `rtk npm ci` para preparar as dependências e `rtk npm run dev -- --host 127.0.0.1` para servir as duas rotas. Registrar navegador, dimensões e condições do perfil para repetir a medição.
2. **Na implementação**, incluir regressões headless no comando `rtk npm test`, com o runner nativo do Node compatível com a versão mínima declarada no projeto. A semente, o tempo e as coordenadas são entradas dos testes. Um agendador e um desenhista falsos observam as transições sem depender de tempo real. Esses testes ficam no repositório.
3. **Após a implementação**, executar `rtk npm test` e `rtk npm run build`. Usar o Playwright já instalado no ambiente com o canal `chrome` para repetir as capturas, emular toque e preferência de movimento e simular a falha do canvas. As capturas, o script de inspeção local e o perfil servem como evidência desta mudança.

Testes determinísticos comprovam a matemática e o agendamento. A comparação no Chrome comprova o efeito visível e a integração com o hero. Uma inspeção manual no Chrome pode cobrir os mesmos cenários caso o Playwright não consiga iniciar. Se o perfil emulado mostrar custo excessivo ou comportamento instável em toque, repetir em um dispositivo móvel físico antes de concluir sobre desempenho móvel.

A preparação confirmou o Node, o pacote Playwright e o executável do Chrome no ambiente. A linha de base, os testes, o build e as medições fazem parte da execução do plano.
