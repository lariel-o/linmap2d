## ⚠️ Outdated Documentation

This documentation is outdated and doesn't reflect the actual status of the project.

# decisões basicas
## Ideia e Conceitos
### Basico
A ideia base do projeto é: Dado um conjunto de n matrizes de transformação, o programa exibe uma animação correspondente para cada uma das n matrizes. 

---
### Design
O design é constituido de: Um campo para entrar n matrizes 2x2 (Vai criando-se novas matrizes a medida que as anteriores são completadas); um campo para a entrada das cordenadas de um vetor v (esse campo é opicional); um plano cartesiano de tamanho fixo na tela, mas normalizado para varios pontos caberem em um tamanho fixo(assim não me preocupo com quebras de pagina); dentro do plano cartesiano deve haver também vetores "i" e "j", que representam uma unica unidade no eixo x e y respectivamente; um botão do tipo seletor para trocar o tipo de animação; um botão para inicializar a simulação. 

Durante a animação, deve haver um controle de animação com as seguintes funções (esse controle está diretamente relacionado ao que acontece no plano cartesiano):
- botão de reset: reinicia a simulação ao estado inicial
- seletor de tempo: Um seletor de tempo em segundos, representa quanto tempo demora para passar de uma animação (aplicação de uma matriz) para outra. Ou seja, define a duração de cada animação
- botão de simular automaticamente: Roda a(s) animação(ões) automaticamente.
- conjunto de botões para simulação manual: Um botão de "pular animação" para pular a animação atual e um botão "passar" para rodar a animação atual 

Observe que as limitações de entrada dos campos fazem parte do design. Por exemplo, as celulas das matrizes só aceita expressões numericas simples e algumas funções matematicas. Para isso, vamos implementar um teclado numerico simples para escrever como entrada nas matrizes e no vetor opicional.

Além disso, o plano cartesiano ocupa um width e um height de 80vw. Não há problema se o height não for suficiente (o que provavelmente vai acontecer) e criar uma rolagem vertical, o problema seria criar uma rolagem horizontal no plano.

---
### O que muda durante as animações
Mas então, o que realmente é animado?

#### Ordem aplicada das matrizes de tranformação
As matrizes de transformação são aplicadas em ordem inversa das inseridas(primeira escrita ultima aplicada). No geral, a UI vai ser desenvolvida de modo que não reste duvidas para a ordem sendo aplicada, uma vez que o metodo de entrada será uma composição de matrizes explicita. 

#### Para todas as animações
Para todas as animações os vetores padrões "i" e "j" devem ser também animados, bem como o vetor de entrada "v" caso ele exista

#### Formatos de animação
A ideia é ter 3 formatos de animação:

##### 1. Animação com grade fixa e grade movel
Nesse tipo de animação cria-se uma segunda grade no background do plano cartesiano, e é justamente essa grade que se move durante a animação. 

##### 2. Animação com grade fixa e pontos moveis
Nesse tipo de animação cria-se um conjunto de ponto nos "vertices" das grades, são esses pontos que se movem.

##### 3. Animação com pontos fixos e grade movel
Nesse tipo de animação cria-se uma grade no background e pontos fixos, é justamente a grade que se move.
