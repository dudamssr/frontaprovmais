
const API_URL = "http://localhost:3000/agenda";

const token = localStorage.getItem("token");

const nomeUsuario = document.getElementById("nomeUsuario");
const botaoSair = document.getElementById("botaoSair");
const novaTarefa = document.getElementById("novaTarefa");
const checklist = document.getElementById("checklist");
const contadorTarefas = document.getElementById("contadorTarefas");
const resumoChecklist = document.getElementById("resumoChecklist");

const modalFundo = document.getElementById("modalFundo");
const formTarefa = document.getElementById("formTarefa");
const tituloModal = document.getElementById("tituloModal");
const tituloTarefa = document.getElementById("tituloTarefa");
const dataTarefa = document.getElementById("dataTarefa");
const horarioTarefa = document.getElementById("horarioTarefa");
const materiaTarefa = document.getElementById("materiaTarefa");
const tipoTarefa = document.getElementById("tipoTarefa");
const prioridadeTarefa = document.getElementById("prioridadeTarefa");
const mensagemFormulario = document.getElementById("mensagemFormulario");
const salvarTarefa = document.getElementById("salvarTarefa");

const calendarioSemana = document.getElementById("calendarioSemana");
const calendarioMes = document.getElementById("calendarioMes");
const tituloCalendario = document.getElementById("tituloCalendario");
const periodoCalendario = document.getElementById("periodoCalendario");
const etiquetaCalendario = document.getElementById("etiquetaCalendario");

const botaoAnterior = document.getElementById("anterior");
const botaoProximo = document.getElementById("proximo");
const botaoHoje = document.getElementById("hoje");
const botaoFecharModal = document.getElementById("fecharModal");
const botaoCancelarModal = document.getElementById("cancelarModal");

const botoesVisualizacao = document.querySelectorAll(".botao-visualizacao");

let tarefas = [];
let tarefaEditando = null;
let visualizacao = "semana";
let dataSelecionada = inicioDoDia(new Date());
let dataReferencia = inicioDoDia(new Date());

const diasSemana = [
    "Domingo",
    "Segunda-feira",
    "Terça-feira",
    "Quarta-feira",
    "Quinta-feira",
    "Sexta-feira",
    "Sábado"
];

const meses = [
    "janeiro",
    "fevereiro",
    "março",
    "abril",
    "maio",
    "junho",
    "julho",
    "agosto",
    "setembro",
    "outubro",
    "novembro",
    "dezembro"
];

const nomesDiasCurtos = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];

function inicioDoDia(data) {
    const novaData = new Date(data);
    novaData.setHours(0, 0, 0, 0);
    return novaData;
}

function dataLocal(data) {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

function converterData(valor) {
    if (!valor) return "";

    if (typeof valor === "string") {
        const correspondencia = valor.match(/^(\d{4}-\d{2}-\d{2})/);

        if (correspondencia) {
            return correspondencia[1];
        }
    }

    const data = new Date(valor);

    if (Number.isNaN(data.getTime())) return "";

    return dataLocal(data);
}

function formatarData(valor) {
    const data = converterData(valor);

    if (!data) return "";

    const [ano, mes, dia] = data.split("-");

    return `${dia}/${mes}/${ano}`;
}

function dataDaTarefa(tarefa) {
    return converterData(tarefa.data);
}

function idDaTarefa(tarefa) {
    return tarefa.id ?? tarefa.id_agenda ?? tarefa.idAgenda;
}

function tarefaConcluida(tarefa) {
    return tarefa.concluida === true ||
        tarefa.concluida === 1 ||
        tarefa.concluida === "true";
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caractere => {
        const caracteres = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return caracteres[caractere];
    });
}

function obterNomeUsuario() {
    const nome = localStorage.getItem("nomeUsuario") ||
        localStorage.getItem("nome");

    if (nome && nomeUsuario) {
        nomeUsuario.textContent = nome;
    }
}

function mostrarErro(mensagem) {
    if (mensagemFormulario) {
        mensagemFormulario.textContent = mensagem;
    }
}

async function requisicao(endpoint, opcoes = {}) {
    if (!token) {
        localStorage.removeItem("token");
        window.location.href = "login.html";
        throw new Error("Sua sessão expirou. Faça login novamente.");
    }

    const cabecalhos = {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        ...(opcoes.headers || {})
    };

    const resposta = await fetch(`${API_URL}${endpoint}`, {
        ...opcoes,
        headers: cabecalhos
    });

    const texto = await resposta.text();

    let resultado = {};

    if (texto) {
        try {
            resultado = JSON.parse(texto);
        } catch {
            resultado = { mensagem: texto };
        }
    }

    if (resposta.status === 401 || resposta.status === 403) {
        localStorage.removeItem("token");
        window.location.href = "login.html";
        throw new Error("Sessão inválida. Faça login novamente.");
    }

    if (!resposta.ok) {
        throw new Error(
            resultado.mensagem ||
            resultado.message ||
            resultado.erro ||
            resultado.detalhe ||
            `Erro na requisição (${resposta.status}).`
        );
    }

    return resultado;
}

// ==============================
// CARREGAR TAREFAS DO BACKEND
// ==============================

async function carregarTarefas() {
    if (!checklist) return;

    checklist.innerHTML = `
        <div class="estado-vazio">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <strong>Carregando tarefas...</strong>
        </div>
    `;

    try {
        const resultado = await requisicao("/listar");

        if (Array.isArray(resultado)) {
            tarefas = resultado;
        } else if (Array.isArray(resultado.tarefas)) {
            tarefas = resultado.tarefas;
        } else if (Array.isArray(resultado.dados)) {
            tarefas = resultado.dados;
        } else {
            tarefas = [];
        }

        renderizarTudo();

    } catch (erro) {
        checklist.innerHTML = `
            <div class="estado-vazio">
                <i class="fa-solid fa-triangle-exclamation"></i>
                <strong>Não foi possível carregar as tarefas.</strong>
                <span>${escaparHTML(erro.message)}</span>
                <button class="botao-secundario" id="tentarNovamente">
                    Tentar novamente
                </button>
            </div>
        `;

        document.getElementById("tentarNovamente")
            ?.addEventListener("click", carregarTarefas);
    }
}

function tarefasDoDia(data) {
    const dia = dataLocal(data);

    return tarefas.filter(tarefa => dataDaTarefa(tarefa) === dia);
}

// ==============================
// CHECKLIST
// ==============================

function atualizarChecklist() {
    if (!checklist || !contadorTarefas || !resumoChecklist) return;

    const hoje = inicioDoDia(new Date());
    const listaHoje = tarefasDoDia(hoje);

    const concluidas = listaHoje.filter(tarefaConcluida).length;

    contadorTarefas.textContent =
        `${listaHoje.length} ${listaHoje.length === 1 ? "tarefa" : "tarefas"}`;

    resumoChecklist.textContent = listaHoje.length
        ? `${concluidas} de ${listaHoje.length} tarefas concluídas`
        : "Acompanhe suas tarefas do dia.";

    if (!listaHoje.length) {
        checklist.innerHTML = `
            <div class="estado-vazio">
                <i class="fa-regular fa-calendar-check"></i>
                <strong>Nenhuma tarefa para hoje.</strong>
                <span>Adicione uma!</span>
            </div>
        `;
        return;
    }

    listaHoje.sort((a, b) => {
        const horarioA = a.horario || "23:59";
        const horarioB = b.horario || "23:59";

        return horarioA.localeCompare(horarioB);
    });

    checklist.innerHTML = listaHoje.map(tarefa => {
        const concluida = tarefaConcluida(tarefa);
        const prioridade = String(tarefa.prioridade || "Normal").toLowerCase();

        const detalhes = [
            tarefa.horario || "Sem horário",
            tarefa.materia || "Sem matéria",
            tarefa.tipo || "Estudo"
        ].map(escaparHTML).join(" · ");

        return `
            <article class="tarefa ${concluida ? "concluida" : ""}">
                <input
                    class="checkbox-tarefa"
                    type="checkbox"
                    data-acao="concluir"
                    data-id="${escaparHTML(idDaTarefa(tarefa))}"
                    aria-label="Marcar tarefa como concluída"
                    ${concluida ? "checked" : ""}
                >

                <div class="tarefa-info">
                    <strong>${escaparHTML(tarefa.titulo)}</strong>
                    <span>${detalhes}</span>
                </div>

                <span class="etiqueta-prioridade ${escaparHTML(prioridade)}">
                    ${escaparHTML(tarefa.prioridade || "Normal")}
                </span>

                <div class="acoes-tarefa">
                    <button class="acao-tarefa"
                        data-acao="editar"
                        data-id="${escaparHTML(idDaTarefa(tarefa))}"
                        title="Editar tarefa"
                        aria-label="Editar tarefa">
                        <i class="fa-solid fa-pen"></i>
                    </button>

                    <button class="acao-tarefa excluir"
                        data-acao="excluir"
                        data-id="${escaparHTML(idDaTarefa(tarefa))}"
                        title="Excluir tarefa"
                        aria-label="Excluir tarefa">
                        <i class="fa-solid fa-trash"></i>
                    </button>
                </div>
            </article>
        `;
    }).join("");
}

function renderizarTudo() {
    atualizarChecklist();
    renderizarCalendario();
}

// ==============================
// CALENDÁRIO
// ==============================

function inicioDaSemana(data) {
    const inicio = inicioDoDia(data);
    inicio.setDate(inicio.getDate() - inicio.getDay());

    return inicio;
}

function formatarPeriodoSemana(inicio, fim) {
    const mesmoMes = inicio.getMonth() === fim.getMonth();
    const mesmoAno = inicio.getFullYear() === fim.getFullYear();

    if (mesmoMes && mesmoAno) {
        return `${inicio.getDate()} a ${fim.getDate()} de ${meses[fim.getMonth()]} de ${fim.getFullYear()}`;
    }

    if (mesmoAno) {
        return `${inicio.getDate()} ${meses[inicio.getMonth()]} a ${fim.getDate()} ${meses[fim.getMonth()]} de ${fim.getFullYear()}`;
    }

    return `${formatarData(dataLocal(inicio))} a ${formatarData(dataLocal(fim))}`;
}

function renderizarSemana() {
    if (!calendarioSemana || !tituloCalendario || !etiquetaCalendario || !periodoCalendario) return;

    const inicio = inicioDaSemana(dataReferencia);
    const fim = new Date(inicio);

    fim.setDate(fim.getDate() + 6);

    tituloCalendario.textContent = "Semana";
    etiquetaCalendario.textContent = "SUA ROTINA";
    periodoCalendario.textContent = formatarPeriodoSemana(inicio, fim);

    calendarioSemana.innerHTML = "";

    for (let i = 0; i < 7; i++) {
        const dia = new Date(inicio);

        dia.setDate(inicio.getDate() + i);

        const chave = dataLocal(dia);
        const selecionado = chave === dataLocal(dataSelecionada);
        const hoje = chave === dataLocal(new Date());

        const temTarefas = tarefas.some(
            tarefa => dataDaTarefa(tarefa) === chave
        );

        const botao = document.createElement("button");

        botao.type = "button";
        botao.className = [
            "dia-semana",
            selecionado ? "selecionado" : "",
            hoje ? "hoje" : ""
        ].filter(Boolean).join(" ");

        botao.setAttribute("aria-pressed", String(selecionado));

        botao.innerHTML = `
            <span class="nome-dia">${nomesDiasCurtos[dia.getDay()]}</span>
            <span class="numero-dia">${dia.getDate()}</span>
            ${temTarefas ? '<span class="ponto-tarefa"></span>' : ""}
        `;

        botao.addEventListener("click", () => {
            dataSelecionada = inicioDoDia(dia);
            dataReferencia = inicioDoDia(dia);

            renderizarCalendario();
        });

        calendarioSemana.appendChild(botao);
    }
}

function renderizarMes() {
    if (!calendarioMes || !tituloCalendario || !etiquetaCalendario || !periodoCalendario) return;

    const ano = dataReferencia.getFullYear();
    const mes = dataReferencia.getMonth();

    tituloCalendario.textContent = "Calendário mensal";
    etiquetaCalendario.textContent = "SUA ROTINA";

    periodoCalendario.textContent =
        `${meses[mes].charAt(0).toUpperCase() + meses[mes].slice(1)} de ${ano}`;

    calendarioMes.innerHTML = "";

    nomesDiasCurtos.forEach(nome => {
        const elemento = document.createElement("div");

        elemento.className = "nome-dia-mes";
        elemento.textContent = nome;

        calendarioMes.appendChild(elemento);
    });

    const primeiroDia = new Date(ano, mes, 1);

    const inicio = new Date(
        ano,
        mes,
        1 - primeiroDia.getDay()
    );

    const quantidadeDias = Math.ceil(
        (primeiroDia.getDay() + new Date(ano, mes + 1, 0).getDate()) / 7
    ) * 7;

    for (let i = 0; i < quantidadeDias; i++) {
        const dia = new Date(inicio);

        dia.setDate(inicio.getDate() + i);

        const chave = dataLocal(dia);
        const selecionado = chave === dataLocal(dataSelecionada);
        const hoje = chave === dataLocal(new Date());
        const doMes = dia.getMonth() === mes;

        const quantidadeTarefas = tarefas.filter(
            tarefa => dataDaTarefa(tarefa) === chave
        ).length;

        const botao = document.createElement("button");

        botao.type = "button";

        botao.className = [
            "dia-mes",
            !doMes ? "fora-mes" : "",
            selecionado ? "selecionado" : "",
            hoje ? "hoje" : ""
        ].filter(Boolean).join(" ");

        botao.setAttribute("aria-pressed", String(selecionado));

        botao.innerHTML = `
            <span>${dia.getDate()}</span>
            <span class="indicadores-dia">
                ${quantidadeTarefas
                    ? "<i></i>".repeat(Math.min(quantidadeTarefas, 3))
                    : ""}
            </span>
        `;

        botao.addEventListener("click", () => {
            dataSelecionada = inicioDoDia(dia);
            dataReferencia = inicioDoDia(dia);

            renderizarCalendario();
        });

        calendarioMes.appendChild(botao);
    }
}

function renderizarCalendario() {
    if (visualizacao === "semana") {
        calendarioSemana?.classList.remove("oculto");
        calendarioMes?.classList.add("oculto");

        renderizarSemana();
    } else {
        calendarioSemana?.classList.add("oculto");
        calendarioMes?.classList.remove("oculto");

        renderizarMes();
    }
}

function mudarVisualizacao(novaVisualizacao) {
    visualizacao = novaVisualizacao;

    botoesVisualizacao.forEach(botao => {
        const ativo = botao.dataset.visualizacao === visualizacao;

        botao.classList.toggle("ativo", ativo);
        botao.setAttribute("aria-pressed", String(ativo));
    });

    renderizarCalendario();
}

// ==============================
// MODAL
// ==============================

function abrirModal(tarefa = null) {
    if (!formTarefa || !modalFundo) return;

    tarefaEditando = tarefa ? idDaTarefa(tarefa) : null;

    formTarefa.reset();

    mensagemFormulario.textContent = "";

    tituloModal.textContent = tarefa ? "Editar tarefa" : "Nova tarefa";

    salvarTarefa.textContent = tarefa
        ? "Salvar alterações"
        : "Salvar tarefa";

    dataTarefa.value = tarefa
        ? dataDaTarefa(tarefa)
        : dataLocal(dataSelecionada);

    if (tarefa) {
        tituloTarefa.value = tarefa.titulo || "";
        horarioTarefa.value = tarefa.horario || "";
        materiaTarefa.value = tarefa.materia || "";
        tipoTarefa.value = tarefa.tipo || "Estudo";
        prioridadeTarefa.value = tarefa.prioridade || "Normal";
    }

    modalFundo.classList.remove("oculto");

    tituloTarefa.focus();
}

function fecharModal() {
    modalFundo?.classList.add("oculto");

    tarefaEditando = null;

    if (mensagemFormulario) {
        mensagemFormulario.textContent = "";
    }
}

// ==============================
// ADICIONAR E EDITAR
// ==============================

async function salvarFormulario(evento) {
    evento.preventDefault();

    mensagemFormulario.textContent = "";

    const estaEditando = tarefaEditando !== null;
    const idAtual = tarefaEditando;

    salvarTarefa.disabled = true;
    salvarTarefa.textContent = "Salvando...";

    const tarefaExistente = tarefas.find(
        tarefa => String(idDaTarefa(tarefa)) === String(idAtual)
    );

    const dados = {
        titulo: tituloTarefa.value.trim(),
        data: dataTarefa.value,
        horario: horarioTarefa.value || "",
        materia: materiaTarefa.value || "",
        tipo: tipoTarefa.value,
        prioridade: prioridadeTarefa.value,
        concluida: tarefaExistente
            ? tarefaConcluida(tarefaExistente)
            : false
    };

    try {
        if (!dados.titulo || !dados.data) {
            throw new Error("Preencha o nome e a data da tarefa.");
        }

        if (estaEditando) {
            await requisicao(`/atualizar/${encodeURIComponent(idAtual)}`, {
                method: "PUT",
                body: JSON.stringify(dados)
            });
        } else {
            await requisicao("/adicionar", {
                method: "POST",
                body: JSON.stringify(dados)
            });
        }

        fecharModal();

        await carregarTarefas();

    } catch (erro) {
        mostrarErro(
            erro.message || "Não foi possível salvar a tarefa."
        );

    } finally {
        salvarTarefa.disabled = false;

        salvarTarefa.textContent = estaEditando
            ? "Salvar alterações"
            : "Salvar tarefa";
    }
}

// ==============================
// CONCLUIR TAREFA
// ==============================

async function alternarConclusao(id, concluida) {
    const tarefa = tarefas.find(
        item => String(idDaTarefa(item)) === String(id)
    );

    if (!tarefa) return;

    const dados = {
        titulo: tarefa.titulo,
        data: dataDaTarefa(tarefa),
        horario: tarefa.horario || "",
        materia: tarefa.materia || "",
        tipo: tarefa.tipo || "Estudo",
        prioridade: tarefa.prioridade || "Normal",
        concluida: Boolean(concluida)
    };

    try {
        await requisicao(`/atualizar/${encodeURIComponent(id)}`, {
            method: "PUT",
            body: JSON.stringify(dados)
        });

        await carregarTarefas();

    } catch (erro) {
        alert(erro.message || "Não foi possível atualizar a tarefa.");

        await carregarTarefas();
    }
}

// ==============================
// EXCLUIR TAREFA
// ==============================

async function excluirTarefa(id) {
    const tarefa = tarefas.find(
        item => String(idDaTarefa(item)) === String(id)
    );

    if (!tarefa) return;

    const confirmar = confirm(
        `Deseja excluir a tarefa "${tarefa.titulo}"?`
    );

    if (!confirmar) return;

    try {
        await requisicao(`/excluir/${encodeURIComponent(id)}`, {
            method: "DELETE"
        });

        await carregarTarefas();

    } catch (erro) {
        alert(erro.message || "Não foi possível excluir a tarefa.");
    }
}

// ==============================
// EVENTOS
// ==============================

function registrarEvento(elemento, evento, callback) {
    if (!elemento) {
        console.error("Elemento não encontrado no HTML.");
        return;
    }

    elemento.addEventListener(evento, callback);
}

registrarEvento(checklist, "change", evento => {
    const checkbox = evento.target.closest('[data-acao="concluir"]');

    if (checkbox) {
        alternarConclusao(
            checkbox.dataset.id,
            checkbox.checked
        );
    }
});

registrarEvento(checklist, "click", evento => {
    const botao = evento.target.closest("button[data-acao]");

    if (!botao) return;

    const { acao, id } = botao.dataset;

    if (acao === "editar") {
        const tarefa = tarefas.find(
            item => String(idDaTarefa(item)) === String(id)
        );

        if (tarefa) abrirModal(tarefa);
    }

    if (acao === "excluir") {
        excluirTarefa(id);
    }
});

registrarEvento(novaTarefa, "click", () => abrirModal());

registrarEvento(botaoFecharModal, "click", fecharModal);

registrarEvento(botaoCancelarModal, "click", fecharModal);

registrarEvento(modalFundo, "click", evento => {
    if (evento.target === modalFundo) {
        fecharModal();
    }
});

registrarEvento(formTarefa, "submit", salvarFormulario);

botoesVisualizacao.forEach(botao => {
    botao.addEventListener("click", () => {
        mudarVisualizacao(botao.dataset.visualizacao);
    });
});

registrarEvento(botaoAnterior, "click", () => {
    if (visualizacao === "semana") {
        dataReferencia.setDate(dataReferencia.getDate() - 7);
    } else {
        dataReferencia = new Date(
            dataReferencia.getFullYear(),
            dataReferencia.getMonth() - 1,
            1
        );
    }

    renderizarCalendario();
});

registrarEvento(botaoProximo, "click", () => {
    if (visualizacao === "semana") {
        dataReferencia.setDate(dataReferencia.getDate() + 7);
    } else {
        dataReferencia = new Date(
            dataReferencia.getFullYear(),
            dataReferencia.getMonth() + 1,
            1
        );
    }

    renderizarCalendario();
});

registrarEvento(botaoHoje, "click", () => {
    dataSelecionada = inicioDoDia(new Date());
    dataReferencia = inicioDoDia(new Date());

    renderizarCalendario();
});

registrarEvento(botaoSair, "click", () => {
    localStorage.removeItem("token");
    localStorage.removeItem("nomeUsuario");
    localStorage.removeItem("nome");

    window.location.href = "login.html";
});

document.addEventListener("keydown", evento => {
    if (
        evento.key === "Escape" &&
        modalFundo &&
        !modalFundo.classList.contains("oculto")
    ) {
        fecharModal();
    }
});

// ==============================
// INICIALIZAÇÃO
// ==============================

obterNomeUsuario();

if (!token) {
    window.location.href = "login.html";
} else {
    mudarVisualizacao("semana");
    carregarTarefas();
}
