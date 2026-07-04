# ✨ Planejador de Sonhos Financeiros — Front-end (SPA)

## 📌 Descrição do projeto

Single Page Application desenvolvida em **HTML, CSS e JavaScript puro** (sem frameworks) para
consumir a API do *Planejador de Sonhos Financeiros*.

A interface permite:

- 🌌 visualizar todos os seus sonhos em cards, cada um com um **anel de progresso** que se
  colore de acordo com a situação (verde-menta = em dia, dourado = concluído, coral = atrasado);
- ➕ cadastrar novos sonhos, escolhendo categoria ou criando uma categoria própria;
- 💰 registrar aportes (depósitos) e acompanhar o histórico de cada sonho em um modal de detalhes;
- 📊 acompanhar um painel geral com totais guardados, sonhos ativos, concluídos e atrasados;
- 🔎 filtrar os sonhos por categoria através de chips.

O conceito visual é o de uma **constelação de sonhos** em um céu noturno: cada sonho é uma
estrela que se acende conforme o progresso avança.

---

## 🛠️ Tecnologias utilizadas

- HTML5
- CSS3 (custom, sem Bootstrap ou qualquer framework de estilo)
- JavaScript puro (ES6+), sem React, Vue, Angular ou qualquer biblioteca SPA

---

## 📂 Estrutura do projeto

```
planejador-sonhos-frontend/
├── index.html   # Estrutura da SPA
├── style.css    # Estilos (tema "constelação de sonhos")
├── app.js       # Lógica de consumo da API e renderização
└── README.md
```

---

## 🚀 Instruções de instalação e execução

### 1. Pré-requisitos

- O **back-end da API** precisa estar rodando (veja o repositório
  `planejador-sonhos-backend`), pois esta SPA consome os dados de lá.
- Um navegador atualizado (Chrome, Firefox, Edge etc.).

### 2. Clonar o repositório

```bash
git clone https://github.com/SEU_USUARIO/planejador-sonhos-frontend.git
cd planejador-sonhos-frontend
```

### 3. Executar

Basta **abrir o arquivo `index.html` diretamente no navegador** (duplo clique ou
"Abrir com" → navegador). Não é necessário instalar nada, configurar servidor local
ou usar extensões.

> ⚠️ Antes de abrir a página, certifique-se de que a API está rodando em
> `http://127.0.0.1:5000` (endereço padrão configurado em `app.js`, na constante
> `API_BASE`). Caso sua API esteja em outro endereço/porta, edite essa constante
> no início do arquivo `app.js`.

---

## 🖱️ Como usar

1. Clique em **"+ Traçar novo sonho"** para cadastrar um novo objetivo (nome, valor,
   prazo e categoria). Se quiser, crie uma categoria personalizada direto no formulário.
2. Cada sonho aparece como um card com um **anel de progresso**, o valor já guardado e
   quanto falta guardar por mês para bater a meta no prazo.
3. Clique em um card para abrir os **detalhes**: lá você registra novos aportes, visualiza
   o histórico completo e pode excluir aportes ou o sonho inteiro.
4. Use os **chips de categoria** no topo da galeria para filtrar os sonhos exibidos.
5. O **painel geral**, no topo da página, mostra o resumo consolidado de todos os sonhos.

---

## 🔗 Rotas da API consumidas

| Rota                              | Onde é usada na interface                                  |
|------------------------------------|---------------------------------------------------------------|
| `GET /categorias`                  | Preenche o seletor do formulário e os chips de filtro          |
| `POST /categorias`                 | Criação de categoria personalizada no formulário               |
| `POST /objetivos`                  | Cadastro de novo sonho                                          |
| `GET /objetivos`                   | Renderização dos cards na galeria                               |
| `GET /objetivos/<id>`              | Abertura do modal de detalhes (progresso + histórico)           |
| `PUT /objetivos/<id>`              | *(disponível na API; pode ser habilitado em edições futuras)*   |
| `DELETE /objetivos/<id>`           | Botão "Excluir sonho" dentro do modal                            |
| `POST /aportes`                    | Formulário "Registrar novo aporte" dentro do modal               |
| `GET /aportes/<objetivo_id>`       | Histórico de aportes exibido no modal (via `/objetivos/<id>`)   |
| `DELETE /aportes/<id>`             | Botão 🗑 em cada item do histórico de aportes                     |
| `GET /dashboard`                   | Painel geral no topo da página                                   |

---

## ✅ Constraints REST exploradas

- **Cliente-servidor**: o front-end não conhece a implementação interna da API, apenas seu
  contrato HTTP/JSON — ambos podem evoluir de forma independente.
- **Interface uniforme**: todas as interações usam os mesmos padrões de URL e verbo HTTP
  definidos pela API.
- **Ausência de estado (stateless)**: nenhuma sessão é mantida; a cada ação, a SPA busca
  novamente os dados necessários da API.
