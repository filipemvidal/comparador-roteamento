# Comparador Visual de Algoritmos de Roteamento

Aplicação web **100% frontend** que compara, passo a passo e lado a lado, o funcionamento dos algoritmos **Vetor de Distância (Bellman-Ford)** e **Estado de Enlace (Dijkstra/SPF)** sobre o mesmo grafo interativo.

## Tecnologias

- **Vite** — servidor de desenvolvimento e build
- **JavaScript (ES Modules)** — lógica pura dos algoritmos e interface
- **Tailwind CSS v4** — estilização da interface
- **Cytoscape.js** — renderização e interação com o grafo
- **Node.js (`node:test`)** — testes unitários do núcleo (`src/core`)

## Como executar

### Pré-requisitos

- [Node.js](https://nodejs.org/) (versão 18+ recomendada) e `npm` instalados.

### 1. Instalar as dependências

Na raiz do projeto, execute:

```bash
npm install
```

Isso instalará o `vite`, `tailwindcss`, `@tailwindcss/vite` e `cytoscape`.

### 2. Rodar o servidor local

```bash
npm run dev
```

O Vite iniciará o servidor de desenvolvimento e exibirá no terminal o endereço local (por padrão `http://localhost:5173`) para acessar a aplicação no navegador.

## Outros comandos úteis

- **Executar os testes unitários:**
  ```bash
  npm test
  ```
- **Gerar o build de produção:**
  ```bash
  npm run build
  ```
- **Pré-visualizar o build de produção:**
  ```bash
  npm run preview
  ```
