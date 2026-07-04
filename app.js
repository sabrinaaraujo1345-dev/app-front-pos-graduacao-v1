/* =====================================================================
   PLANEJADOR DE SONHOS FINANCEIROS — app.js
   SPA em JavaScript puro (sem frameworks), consumindo a API Flask.
   ===================================================================== */

// Ajuste este endereço caso sua API esteja rodando em outra porta/host.
const API_BASE = "http://127.0.0.1:5000";

// Estado em memória da aplicação
let estado = {
  categorias: [],
  objetivos: [],
  filtroCategoria: "todas",
  objetivoAberto: null, // id do objetivo aberto no modal
};

// ---------------------------------------------------------------------
// Utilitários
// ---------------------------------------------------------------------

function formatarMoeda(valor) {
  return (valor ?? 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function formatarData(dataISO) {
  if (!dataISO) return "—";
  const [ano, mes, dia] = dataISO.split("-");
  return `${dia}/${mes}/${ano}`;
}

function rotuloStatus(status) {
  return { em_dia: "Em dia", atrasado: "Atrasado", concluido: "Concluído" }[status] || status;
}

async function apiFetch(caminho, opcoes = {}) {
  const resposta = await fetch(`${API_BASE}${caminho}`, {
    headers: { "Content-Type": "application/json" },
    ...opcoes,
  });
  const dados = await resposta.json().catch(() => ({}));
  if (!resposta.ok) {
    throw new Error(dados.erro || `Erro na requisição (${resposta.status})`);
  }
  return dados;
}

// ---------------------------------------------------------------------
// Carregamento inicial
// ---------------------------------------------------------------------

async function iniciar() {
  gerarEstrelas();
  ligarEventosGlobais();
  try {
    await Promise.all([carregarCategorias(), carregarDashboard(), carregarObjetivos()]);
  } catch (erro) {
    console.error(erro);
    alert("Não foi possível conectar à API. Verifique se o back-end está rodando em " + API_BASE);
  }
}

function gerarEstrelas() {
  // Puramente decorativo — não depende da API
  const ceu = document.getElementById("ceu");
  if (!ceu) return;
}

// ---------------------------------------------------------------------
// CATEGORIAS  (GET /categorias, POST /categorias)
// ---------------------------------------------------------------------

async function carregarCategorias() {
  estado.categorias = await apiFetch("/categorias");
  renderizarSelectCategorias();
  renderizarChipsCategorias();
}

function renderizarSelectCategorias() {
  const select = document.getElementById("select-categoria");
  select.innerHTML = estado.categorias
    .map((c) => `<option value="${c.id}">${c.icone} ${c.nome}</option>`)
    .join("");
}

function renderizarChipsCategorias() {
  const container = document.getElementById("chips-categorias");
  const chipsCategorias = estado.categorias
    .map(
      (c) => `<button class="chip" data-categoria="${c.id}">${c.icone} ${c.nome}</button>`
    )
    .join("");
  container.innerHTML =
    `<button class="chip ${estado.filtroCategoria === "todas" ? "chip-ativo" : ""}" data-categoria="todas">Todos os sonhos</button>` +
    chipsCategorias;

  container.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      estado.filtroCategoria = chip.dataset.categoria;
      renderizarChipsCategorias();
      renderizarGaleria();
    });
  });
  // Reaplica destaque visual após o innerHTML ser reconstruído
  container.querySelectorAll(".chip").forEach((chip) => {
    if (chip.dataset.categoria === String(estado.filtroCategoria)) {
      chip.classList.add("chip-ativo");
    }
  });
}

async function criarCategoria() {
  const nome = document.getElementById("cat-nome").value.trim();
  const icone = document.getElementById("cat-icone").value.trim() || "⭐";
  const cor = document.getElementById("cat-cor").value;

  if (!nome) {
    alert("Informe um nome para a categoria.");
    return;
  }
  try {
    await apiFetch("/categorias", {
      method: "POST",
      body: JSON.stringify({ nome, icone, cor }),
    });
    document.getElementById("cat-nome").value = "";
    document.getElementById("cat-icone").value = "";
    await carregarCategorias();
  } catch (erro) {
    alert(erro.message);
  }
}

// ---------------------------------------------------------------------
// DASHBOARD  (GET /dashboard)
// ---------------------------------------------------------------------

async function carregarDashboard() {
  const d = await apiFetch("/dashboard");
  document.getElementById("stat-ativos").textContent = d.sonhos_em_andamento;
  document.getElementById("stat-concluidos").textContent = d.sonhos_concluidos;
  document.getElementById("stat-atrasados").textContent = d.sonhos_atrasados;
  document.getElementById("stat-guardado").textContent = formatarMoeda(d.total_guardado);
}

// ---------------------------------------------------------------------
// OBJETIVOS  (GET/POST /objetivos, GET/PUT/DELETE /objetivos/<id>)
// ---------------------------------------------------------------------

async function carregarObjetivos() {
  estado.objetivos = await apiFetch("/objetivos");
  renderizarGaleria();
}

async function criarObjetivo(evento) {
  evento.preventDefault();
  const nome = document.getElementById("input-nome").value.trim();
  const valor_total = parseFloat(document.getElementById("input-valor").value);
  const prazo_meses = parseInt(document.getElementById("input-prazo").value, 10);
  const categoria_id = parseInt(document.getElementById("select-categoria").value, 10);

  try {
    await apiFetch("/objetivos", {
      method: "POST",
      body: JSON.stringify({ nome, valor_total, prazo_meses, categoria_id }),
    });
    document.getElementById("form-objetivo").reset();
    fecharFormulario();
    await Promise.all([carregarObjetivos(), carregarDashboard()]);
  } catch (erro) {
    alert(erro.message);
  }
}

async function excluirObjetivo(id) {
  if (!confirm("Tem certeza que deseja excluir este sonho? Essa ação não pode ser desfeita.")) return;
  try {
    await apiFetch(`/objetivos/${id}`, { method: "DELETE" });
    fecharModal();
    await Promise.all([carregarObjetivos(), carregarDashboard()]);
  } catch (erro) {
    alert(erro.message);
  }
}

// ---------------------------------------------------------------------
// APORTES  (POST /aportes, GET /aportes/<objetivo_id>, DELETE /aportes/<id>)
// ---------------------------------------------------------------------

async function registrarAporte(objetivoId) {
  const valorInput = document.getElementById("aporte-valor");
  const obsInput = document.getElementById("aporte-obs");
  const valor = parseFloat(valorInput.value);

  if (!valor || valor <= 0) {
    alert("Informe um valor de aporte válido.");
    return;
  }

  try {
    await apiFetch("/aportes", {
      method: "POST",
      body: JSON.stringify({ objetivo_id: objetivoId, valor, observacao: obsInput.value.trim() }),
    });
    valorInput.value = "";
    obsInput.value = "";
    await abrirModal(objetivoId); // recarrega detalhes + progresso
    await Promise.all([carregarObjetivos(), carregarDashboard()]);
  } catch (erro) {
    alert(erro.message);
  }
}

async function excluirAporte(aporteId, objetivoId) {
  try {
    await apiFetch(`/aportes/${aporteId}`, { method: "DELETE" });
    await abrirModal(objetivoId);
    await Promise.all([carregarObjetivos(), carregarDashboard()]);
  } catch (erro) {
    alert(erro.message);
  }
}

// ---------------------------------------------------------------------
// Renderização — Galeria de cards
// ---------------------------------------------------------------------

function anelSVG(percentual, status, tamanho = 88, raio = 34) {
  const cor = { em_dia: "var(--menta)", atrasado: "var(--coral)", concluido: "var(--dourado)" }[status] || "var(--dourado)";
  const circunferencia = 2 * Math.PI * raio;
  const preenchido = Math.min(percentual, 100) / 100 * circunferencia;
  const centro = tamanho / 2;
  return `
    <div class="anel-wrap" style="width:${tamanho}px;height:${tamanho}px;">
      <svg width="${tamanho}" height="${tamanho}" viewBox="0 0 ${tamanho} ${tamanho}">
        <circle class="anel-fundo" cx="${centro}" cy="${centro}" r="${raio}"></circle>
        <circle class="anel-progresso" cx="${centro}" cy="${centro}" r="${raio}"
          stroke="${cor}"
          stroke-dasharray="${preenchido} ${circunferencia}"></circle>
      </svg>
      <div class="anel-texto">${Math.round(percentual)}%</div>
    </div>
  `;
}

function renderizarGaleria() {
  const galeria = document.getElementById("galeria");
  const vazio = document.getElementById("galeria-vazia");

  let lista = estado.objetivos;
  if (estado.filtroCategoria !== "todas") {
    lista = lista.filter((o) => String(o.categoria_id) === String(estado.filtroCategoria));
  }

  galeria.querySelectorAll(".card-sonho").forEach((el) => el.remove());

  if (lista.length === 0) {
    vazio.hidden = false;
    return;
  }
  vazio.hidden = true;

  lista.forEach((obj) => {
    const p = obj.progresso;
    const card = document.createElement("article");
    card.className = "card-sonho";
    card.innerHTML = `
      <div class="card-topo">
        <div class="card-icone" style="background:${obj.categoria_cor || "#333c72"}22;">${obj.categoria_icone || "⭐"}</div>
        <div class="card-titulo">
          <p class="card-nome">${obj.nome}</p>
          <p class="card-categoria">${obj.categoria_nome || "Sem categoria"}</p>
        </div>
      </div>
      <div class="card-corpo">
        ${anelSVG(p.progresso_percentual, p.status_alerta)}
        <div class="card-info">
          <span class="badge badge-${p.status_alerta}">${rotuloStatus(p.status_alerta)}</span>
          <div class="card-valores"><strong>${formatarMoeda(p.valor_atual)}</strong> de ${formatarMoeda(obj.valor_total)}</div>
          <div class="card-valores">Guardar ${formatarMoeda(p.valor_mensal_necessario)}/mês</div>
        </div>
      </div>
      <div class="card-rodape">
        ${p.status_alerta === "concluido"
          ? "🎉 Meta atingida!"
          : `Previsão de conclusão: ${p.projecao_conclusao ? formatarData(p.projecao_conclusao) : "indefinida"}`}
      </div>
    `;
    card.addEventListener("click", () => abrirModal(obj.id));
    galeria.appendChild(card);
  });
}

// ---------------------------------------------------------------------
// Modal de detalhes (GET /objetivos/<id>, GET /aportes/<id>)
// ---------------------------------------------------------------------

async function abrirModal(objetivoId) {
  estado.objetivoAberto = objetivoId;
  try {
    const obj = await apiFetch(`/objetivos/${objetivoId}`);
    renderizarModal(obj);
    document.getElementById("modal-fundo").hidden = false;
  } catch (erro) {
    alert(erro.message);
  }
}

function renderizarModal(obj) {
  const p = obj.progresso;
  const conteudo = document.getElementById("modal-conteudo");

  const listaAportes = obj.aportes.length
    ? obj.aportes
        .map(
          (a) => `
        <li class="item-aporte">
          <div>
            <span class="valor">${formatarMoeda(a.valor)}</span>
            <div class="meta">${formatarData(a.data)}${a.observacao ? " · " + a.observacao : ""}</div>
          </div>
          <button title="Excluir aporte" data-aporte-id="${a.id}">🗑</button>
        </li>`
        )
        .join("")
    : `<p class="aportes-vazio">Nenhum aporte registrado ainda.</p>`;

  conteudo.innerHTML = `
    <h2>${obj.categoria_icone || "⭐"} ${obj.nome}</h2>
    <p class="modal-sub">${obj.categoria_nome || "Sem categoria"} · criado em ${formatarData(obj.data_criacao)}</p>

    <div class="modal-anel-linha">
      ${anelSVG(p.progresso_percentual, p.status_alerta, 110, 42)}
      <div>
        <span class="badge badge-${p.status_alerta}">${rotuloStatus(p.status_alerta)}</span>
        <div class="card-valores" style="margin-top:8px;"><strong>${formatarMoeda(p.valor_atual)}</strong> guardados de ${formatarMoeda(obj.valor_total)}</div>
        <div class="card-valores">Faltam ${formatarMoeda(p.valor_restante)}</div>
      </div>
    </div>

    <div class="modal-metricas">
      <div class="metrica">
        <div class="metrica-label">Guardar por mês</div>
        <div class="metrica-valor">${formatarMoeda(p.valor_mensal_necessario)}</div>
      </div>
      <div class="metrica">
        <div class="metrica-label">Ritmo atual</div>
        <div class="metrica-valor">${formatarMoeda(p.ritmo_medio_mensal)}/mês</div>
      </div>
      <div class="metrica">
        <div class="metrica-label">Prazo combinado</div>
        <div class="metrica-valor">${formatarData(p.data_prazo_final)}</div>
      </div>
      <div class="metrica">
        <div class="metrica-label">Previsão no ritmo atual</div>
        <div class="metrica-valor">${p.projecao_conclusao ? formatarData(p.projecao_conclusao) : "—"}</div>
      </div>
    </div>

    <div class="modal-secao">
      <h3>Registrar novo aporte</h3>
      <div class="form-aporte">
        <input type="number" id="aporte-valor" placeholder="Valor (R$)" min="0.01" step="0.01" />
        <input type="text" id="aporte-obs" placeholder="Observação (opcional)" />
        <button class="btn btn-primary btn-pequeno" id="btn-registrar-aporte">Guardar</button>
      </div>
    </div>

    <div class="modal-secao">
      <h3>Histórico de aportes</h3>
      <ul class="lista-aportes">${listaAportes}</ul>
    </div>

    <div class="modal-acoes-finais">
      <button class="btn btn-perigo btn-pequeno" id="btn-excluir-objetivo">Excluir sonho</button>
    </div>
  `;

  document.getElementById("btn-registrar-aporte").addEventListener("click", () => registrarAporte(obj.id));
  document.getElementById("btn-excluir-objetivo").addEventListener("click", () => excluirObjetivo(obj.id));
  conteudo.querySelectorAll("[data-aporte-id]").forEach((btn) => {
    btn.addEventListener("click", () => excluirAporte(btn.dataset.aporteId, obj.id));
  });
}

function fecharModal() {
  document.getElementById("modal-fundo").hidden = true;
  estado.objetivoAberto = null;
}

// ---------------------------------------------------------------------
// Formulário "novo sonho" — abrir/fechar
// ---------------------------------------------------------------------

function abrirFormulario() {
  document.getElementById("form-panel").hidden = false;
  document.getElementById("form-panel").scrollIntoView({ behavior: "smooth", block: "start" });
}

function fecharFormulario() {
  document.getElementById("form-panel").hidden = true;
}

// ---------------------------------------------------------------------
// Eventos globais
// ---------------------------------------------------------------------

function ligarEventosGlobais() {
  document.getElementById("btn-abrir-form").addEventListener("click", abrirFormulario);
  document.getElementById("btn-cancelar-form").addEventListener("click", fecharFormulario);
  document.getElementById("form-objetivo").addEventListener("submit", criarObjetivo);
  document.getElementById("btn-add-categoria").addEventListener("click", criarCategoria);
  document.getElementById("modal-fechar").addEventListener("click", fecharModal);
  document.getElementById("modal-fundo").addEventListener("click", (e) => {
    if (e.target.id === "modal-fundo") fecharModal();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") fecharModal();
  });
}

document.addEventListener("DOMContentLoaded", iniciar);
