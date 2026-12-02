
const API = "http://localhost:3000";

let questoes = [];
let abaAtual = "todas";

let favoritos = JSON.parse(localStorage.getItem("questoesFavoritas")) || [];
let respostas = JSON.parse(localStorage.getItem("questoesRespondidas")) || {};

const token = localStorage.getItem("token");
const usuarioId = localStorage.getItem("usuarioId") || localStorage.getItem("id");

// ===============================
// FUNÇÕES AUXILIARES
// ===============================

function escaparHTML(texto) {
    return String(texto ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function obterMateria(questao) {
    return questao.conteudo?.materia?.nome ||
        questao.area ||
        "Matéria não informada";
}

function embaralharQuestoes(lista) {
    const copia = [...lista];

    for (let i = copia.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copia[i], copia[j]] = [copia[j], copia[i]];
    }

    return copia;
}

function obterHeaders() {
    return {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };
}

// ===============================
// CONFIGURAR BOTÃO SAIR
// ===============================

function configurarBotaoSair() {
    const botaoSair = document.getElementById("btnSair");

    if (!botaoSair) return;

    botaoSair.addEventListener("click", () => {
        localStorage.removeItem("token");
        localStorage.removeItem("nomeUsuario");
        localStorage.removeItem("nome");
        localStorage.removeItem("usuarioId");
        localStorage.removeItem("id");

        window.location.href = "login.html";
    });
}

// ===============================
// CARREGAR NOME DO USUÁRIO
// ===============================

async function carregarNomeUsuario() {
    const nomeElemento = document.getElementById("nomeUsuario");

    try {
        const resposta = await fetch(`${API}/usuario/buscar/${encodeURIComponent(usuarioId)}`, {
            method: "GET",
            headers: obterHeaders()
        });

        if (!resposta.ok) {
            throw new Error(`Erro ao buscar usuário: ${resposta.status}`);
        }

        const dados = await resposta.json();
        const usuario = dados.usuario || dados;

        if (!usuario.nome) {
            throw new Error("Nome do usuário não encontrado.");
        }

        if (nomeElemento) {
            nomeElemento.textContent = usuario.nome;
        }

        localStorage.setItem("nomeUsuario", usuario.nome);

        return true;

    } catch (erro) {
        console.error("Erro ao carregar usuário:", erro);

        const nomeSalvo =
            localStorage.getItem("nomeUsuario") ||
            localStorage.getItem("nome");

        if (nomeElemento) {
            nomeElemento.textContent = nomeSalvo || "Usuário";
        }

        return false;
    }
}

// ===============================
// CARREGAR QUESTÕES
// ===============================

async function carregarQuestoes() {
    const lista = document.getElementById("listaQuestoes");
    const quantidade = document.getElementById("quantidade");

    try {
        if (lista) {
            lista.innerHTML = "<p>Carregando questões...</p>";
        }

        if (quantidade) {
            quantidade.textContent = "Carregando...";
        }

        const resposta = await fetch(`${API}/questao/listar`);

        if (!resposta.ok) {
            throw new Error(`Erro ao buscar questões: ${resposta.status}`);
        }

        const dados = await resposta.json();

        const listaDados = Array.isArray(dados)
            ? dados
            : dados.questoes;

        if (!Array.isArray(listaDados)) {
            throw new Error("O servidor não retornou uma lista de questões.");
        }

        questoes = embaralharQuestoes(listaDados);

        preencherFiltroMateria();
        preencherFiltroAno();
        atualizarResumoBanco();
        renderizarQuestoes();

    } catch (erro) {
        console.error("Erro ao carregar questões:", erro);

        if (lista) {
            lista.innerHTML = `
                <div class="vazio">
                    <h3>Não foi possível carregar as questões.</h3>
                    <p>Verifique se o servidor está funcionando e tente novamente.</p>
                </div>
            `;
        }

        if (quantidade) {
            quantidade.textContent = "0 questões";
        }
    }
}

// ===============================
// PREENCHER FILTRO DE MATÉRIAS
// ===============================

function preencherFiltroMateria() {
    const filtro = document.getElementById("filtroMateria");

    if (!filtro) return;

    const valorAtual = filtro.value;

    const materias = [
        ...new Set(
            questoes
                .map(questao => obterMateria(questao))
                .filter(Boolean)
        )
    ].sort((a, b) => a.localeCompare(b, "pt-BR"));

    filtro.innerHTML = '<option value="">Todas as matérias</option>';

    materias.forEach(materia => {
        filtro.innerHTML += `
            <option value="${escaparHTML(materia)}">
                ${escaparHTML(materia)}
            </option>
        `;
    });

    filtro.value = valorAtual;
}

// ===============================
// PREENCHER FILTRO DE ANO
// ===============================

function preencherFiltroAno() {
    const filtro = document.getElementById("filtroAno");

    if (!filtro) return;

    const valorAtual = filtro.value;

    const anos = [
        ...new Set(
            questoes
                .map(questao => questao.ano)
                .filter(Boolean)
        )
    ].sort((a, b) => Number(b) - Number(a));

    filtro.innerHTML = '<option value="">Todos os anos</option>';

    anos.forEach(ano => {
        filtro.innerHTML += `
            <option value="${escaparHTML(ano)}">
                ${escaparHTML(ano)}
            </option>
        `;
    });

    filtro.value = valorAtual;
}

// ===============================
// RESUMO DO BANCO
// ===============================

function atualizarResumoBanco() {
    const totalQuestoes = document.getElementById("totalQuestoes");
    const totalRespondidas = document.getElementById("totalRespondidas");
    const totalFavoritas = document.getElementById("totalFavoritas");
    const taxaAcertos = document.getElementById("taxaAcertos");
    const contagemTodas = document.getElementById("contagemTodas");

    const quantidadeRespondidas = Object.keys(respostas).length;

    const quantidadeAcertos = Object.values(respostas)
        .filter(resposta => resposta.correta).length;

    const taxa = quantidadeRespondidas > 0
        ? Math.round((quantidadeAcertos / quantidadeRespondidas) * 100)
        : 0;

    if (totalQuestoes) {
        totalQuestoes.textContent = questoes.length;
    }

    if (totalRespondidas) {
        totalRespondidas.textContent = quantidadeRespondidas;
    }

    if (totalFavoritas) {
        totalFavoritas.textContent = favoritos.length;
    }

    if (taxaAcertos) {
        taxaAcertos.textContent = `${taxa}%`;
    }

    if (contagemTodas) {
        contagemTodas.textContent = questoes.length;
    }
}

// ===============================
// FILTRAR QUESTÕES
// ===============================

function obterQuestoesFiltradas() {
    const busca = document.getElementById("busca")?.value
        .toLowerCase()
        .trim() || "";

    const materia = document.getElementById("filtroMateria")?.value || "";
    const dificuldade = document.getElementById("filtroDificuldade")?.value || "";
    const ano = document.getElementById("filtroAno")?.value || "";

    return questoes.filter(questao => {
        const enunciado = (questao.enunciado || "").toLowerCase();
        const nomeMateria = obterMateria(questao);
        const tituloConteudo = questao.conteudo?.titulo || "";

        const correspondeBusca =
            enunciado.includes(busca) ||
            nomeMateria.toLowerCase().includes(busca) ||
            tituloConteudo.toLowerCase().includes(busca);

        const correspondeMateria =
            !materia || nomeMateria === materia;

        const correspondeDificuldade =
            !dificuldade ||
            (questao.dificuldade || "").toLowerCase() === dificuldade.toLowerCase();

        const correspondeAno =
            !ano || String(questao.ano) === ano;

        const id = String(questao.id);

        const correspondeAba =
            abaAtual === "todas" ||
            (abaAtual === "favoritas" && favoritos.includes(id)) ||
            (abaAtual === "respondidas" && Boolean(respostas[id])) ||
            (
                abaAtual === "erradas" &&
                respostas[id] &&
                !respostas[id].correta
            );

        return correspondeBusca &&
            correspondeMateria &&
            correspondeDificuldade &&
            correspondeAno &&
            correspondeAba;
    });
}

// ===============================
// RENDERIZAR QUESTÕES
// ===============================

function renderizarQuestoes() {
    const lista = document.getElementById("listaQuestoes");
    const quantidade = document.getElementById("quantidade");

    if (!lista) return;

    const questoesFiltradas = obterQuestoesFiltradas();

    if (quantidade) {
        quantidade.textContent = `${questoesFiltradas.length} questões`;
    }

    if (questoesFiltradas.length === 0) {
        lista.innerHTML = `
            <div class="vazio">
                <h3>Nenhuma questão encontrada</h3>
                <p>Tente alterar os filtros ou a pesquisa.</p>
            </div>
        `;
        return;
    }

    lista.innerHTML = questoesFiltradas.map((questao, index) => {
        const id = String(questao.id);
        const favorita = favoritos.includes(id);
        const respostaAnterior = respostas[id];

        const materia = obterMateria(questao);
        const conteudo = questao.conteudo?.titulo || "Conteúdo não informado";
        const dificuldade = questao.dificuldade || "Não informado";
        const ano = questao.ano || "";

        const alternativas = [...(questao.alternativas || [])].sort(
            (a, b) => String(a.ordem || "").localeCompare(
                String(b.ordem || ""),
                "pt-BR",
                { numeric: true }
            )
        );

        const letras = ["A", "B", "C", "D", "E", "F"];

        return `
            <article class="questao-card" data-id="${escaparHTML(id)}">

                <div class="questao-cabecalho">

                    <div class="questao-identificacao">
                        <span class="numero-questao">
                            QUESTÃO ${String(index + 1).padStart(2, "0")}
                        </span>

                        <span class="materia-questao">
                            ${escaparHTML(materia)}
                        </span>
                    </div>

                    <button
                        type="button"
                        class="botao-favorito ${favorita ? "favorito-ativo" : ""}"
                        onclick="alternarFavorito('${id}')"
                        title="${favorita ? "Remover dos favoritos" : "Adicionar aos favoritos"}"
                    >
                        <i class="${favorita ? "fa-solid" : "fa-regular"} fa-bookmark"></i>
                    </button>

                </div>

                <div class="questao-informacoes">

                    <span class="nivel-questao">
                        ${escaparHTML(dificuldade)}
                    </span>

                    ${ano ? `
                        <span class="ano-questao">
                            ENEM ${escaparHTML(ano)}
                        </span>
                    ` : ""}

                    <span class="conteudo-questao">
                        ${escaparHTML(conteudo)}
                    </span>

                </div>

                <div class="questao-enunciado">
                    ${escaparHTML(questao.enunciado)}
                </div>

                <div class="alternativas-questao">

                    <h4>Alternativas</h4>

                    ${alternativas.map((alternativa, indice) => {
                        const alternativaId = String(alternativa.id);

                        const selecionada =
                            respostaAnterior?.alternativaId === alternativaId;

                        let classe = "";

                        if (respostaAnterior) {
                            if (alternativa.correta) {
                                classe = "correta";
                            } else if (selecionada) {
                                classe = "incorreta";
                            }
                        }

                        return `
                            <button
                                type="button"
                                class="alternativa ${classe}"
                                onclick="responderQuestao('${id}', '${alternativaId}')"
                                ${respostaAnterior ? "disabled" : ""}
                            >

                                <span class="letra-alternativa">
                                    ${letras[indice] || indice + 1}
                                </span>

                                <span class="texto-alternativa">
                                    ${escaparHTML(alternativa.texto)}
                                </span>

                            </button>
                        `;
                    }).join("")}

                </div>

                ${respostaAnterior ? `
                    <div class="feedback ${respostaAnterior.correta ? "feedback-correto" : "feedback-errado"}">
                        ${respostaAnterior.correta
                            ? "Você acertou!"
                            : "Você errou. Confira a alternativa correta."}
                    </div>
                ` : `
                    <div class="instrucao-questao">
                        Selecione uma alternativa para responder.
                    </div>
                `}

            </article>
        `;
    }).join("");
}

// ===============================
// REGISTRAR RESPOSTA NO BACKEND
// ===============================

async function registrarRespostaBackend(questaoId, alternativaId) {
    const resposta = await fetch(`${API}/questao/responder`, {
        method: "POST",
        headers: obterHeaders(),
        body: JSON.stringify({
            questaoId: Number(questaoId),
            alternativaId: Number(alternativaId)
        })
    });

    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(
            dados.erro || dados.mensagem || "Não foi possível registrar a resposta."
        );
    }

    return dados;
}

// ===============================
// RESPONDER QUESTÃO
// ===============================

async function responderQuestao(questaoId, alternativaId) {
    const id = String(questaoId);

    if (respostas[id]) return;

    const questao = questoes.find(
        item => String(item.id) === id
    );

    if (!questao) return;

    const alternativa = (questao.alternativas || []).find(
        item => String(item.id) === String(alternativaId)
    );

    if (!alternativa) return;

    const card = document.querySelector(
        `.questao-card[data-id="${id}"]`
    );

    if (card) {
        card.querySelectorAll(".alternativa").forEach(botao => {
            botao.disabled = true;
        });
    }

    try {
        // Registra a resposta permanentemente no backend.
        const dados = await registrarRespostaBackend(id, alternativaId);

        // O backend deverá retornar se a resposta está correta.
        // Não confiamos apenas no resultado calculado pelo navegador.
        const respostaRegistrada = {
            alternativaId: String(alternativaId),
            correta: Boolean(dados.correta),
            registradaNoBanco: true
        };

        respostas[id] = respostaRegistrada;

        localStorage.setItem(
            "questoesRespondidas",
            JSON.stringify(respostas)
        );

        atualizarResumoBanco();
        renderizarQuestoes();

    } catch (erro) {
        console.error("Erro ao registrar resposta:", erro);

        if (card) {
            card.querySelectorAll(".alternativa").forEach(botao => {
                botao.disabled = false;
            });
        }

        alert(
            "Não foi possível registrar sua resposta. Verifique sua conexão com o servidor e tente novamente."
        );
    }
}

// ===============================
// FAVORITAR QUESTÃO
// ===============================

function alternarFavorito(questaoId) {
    const id = String(questaoId);

    if (favoritos.includes(id)) {
        favoritos = favoritos.filter(item => item !== id);
    } else {
        favoritos.push(id);
    }

    localStorage.setItem(
        "questoesFavoritas",
        JSON.stringify(favoritos)
    );

    atualizarResumoBanco();
    renderizarQuestoes();
}

// ===============================
// ABAS
// ===============================

function configurarAbas() {
    const abas = document.querySelectorAll(".aba");

    abas.forEach(aba => {
        aba.addEventListener("click", () => {
            abas.forEach(item => item.classList.remove("ativa"));

            aba.classList.add("ativa");

            abaAtual = aba.dataset.tipo || "todas";

            renderizarQuestoes();
        });
    });
}

// ===============================
// FILTROS E PESQUISA
// ===============================

function configurarFiltros() {
    const busca = document.getElementById("busca");
    const filtroMateria = document.getElementById("filtroMateria");
    const filtroDificuldade = document.getElementById("filtroDificuldade");
    const filtroAno = document.getElementById("filtroAno");

    [busca, filtroMateria, filtroDificuldade, filtroAno]
        .forEach(elemento => {
            if (!elemento) return;

            elemento.addEventListener("input", renderizarQuestoes);
            elemento.addEventListener("change", renderizarQuestoes);
        });
}

// ===============================
// INICIALIZAÇÃO
// ===============================

document.addEventListener("DOMContentLoaded", async () => {

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    if (!usuarioId) {
        console.warn("ID local do usuário não encontrado. A autenticação será validada pelo token.");
    }

    configurarBotaoSair();
    configurarAbas();
    configurarFiltros();

    document.getElementById("botaoAtualizar")
        ?.addEventListener("click", carregarQuestoes);

    await carregarNomeUsuario();
    await carregarQuestoes();

});
