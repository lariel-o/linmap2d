## ⚠️ Outdated Documentation

This documentation is outdated and doesn't reflect the actual status of the project.

# Arquitetura

## Fluxo principal
A relação de dependência e controle será: `UI -> (SIMULATION, RENDERER)`.

Sob coordenação da `UI`, os dados fluem na direção `UI -> SIMULATION -> snapshot -> RENDERER`:

* **UI:** ponto de entrada das matrizes, do vetor opcional, do teclado numérico e dos controles de animação. É a única camada que manipula os elementos de interface e eventos da página, lê o estado atual da simulação para atualizar os controles e repassa o *snapshot* de cada quadro para o `RENDERER` desenhar.
* **SIMULATION:** computa a lógica da fila de matrizes, o tempo e o estado atual da animação, produzindo o *snapshot* de cada quadro sem depender de detalhes de tela ou Canvas.
* **RENDERER:** recebe o *snapshot* do quadro e plota o plano cartesiano, vetores, pontos e malhas na superfície de desenho, sem conhecer as regras da simulação nem a interface.

Como em uma hierarquia desacoplada, camadas inferiores não conhecem as superiores: `SIMULATION` e `RENDERER` são camadas irmãs no mesmo nível, não sabem da existência de `UI` e permanecem independentes entre si.

## Camadas do núcleo
As camadas de mais baixo nível oferecem suporte às demais sem tocar no DOM nem na interface:

* **EXPRESSION:** valida e avalia as expressões vindas da `UI` em valores numéricos prontos (convertendo constantes irracionais como `PI` e o número de Euler `e` em aproximações numéricas finitas de ponto flutuante).
* **MATH:** concentra a álgebra linear e a matemática numérica da aplicação — vetores, matrizes $2\times2$, multiplicações, transformações, interpolação e curvas de *easing*.
