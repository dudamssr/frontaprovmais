
const API = "http://localhost:3000";

const API_QUESTOES = `${API}/questao/listar`;
const API_SIMULADOS = `${API}/simulado/adicionar`;

const token = localStorage.getItem("token");
const USUARIO_ID_LOGADO = Number(
    localStorage.getItem("usuarioId") || localStorage.getItem("id")
);

document.addEventListener("DOMContentLoaded", async () => {

    // ===============================
    // AUTENTICAÇÃO
    // ===============================

    if (!token || !USUARIO_ID_LOGADO) {
        window.location.href = "login.html";
        return;
    }

    const headersAutenticacao = {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${token}`
    };

    // ===============================
    // VARIÁVEIS
    // ===============================

    let tipoSimuladoSelecionado = "completo";
    let materiaSelecionada = "Matemática";
    let cronometroAtivo = true;

    let listaQuestoes = [];
    let indiceQuestaoAtual = 0;
    let respostasUsuario = {};
    let revisoesMarcadas = new Set();

    let tempoDecorridoSegundos = 0;
    let timerInterval = null;
    let simuladoFinalizado = false;

    // ===============================
    // ELEMENTOS
    // ===============================

    const etapaSelecao = document.getElementById("etapaSelecao");
    const etapaQuestoes = document.getElementById("etapaQuestoes");
    const etapaResultado = document.getElementById("etapaResultado");

    const boxSelecaoMateria = document.getElementById("boxSelecaoMateria");
    const exibicaoCronometro = document.getElementById("exibicaoCronometro");

    const btnIniciarSimulado = document.getElementById("btnIniciarSimulado");
    const btnNovoSimulado = document.getElementById("btnNovoSimulado");
    const btnFinalizar = document.getElementById("btnFinalizar");

    const btnAnterior = document.getElementById("btnAnterior");
    const btnProxima = document.getElementById("btnProxima");
    const btnRevisao = document.getElementById("btnRevisao");

    // ===============================
    // FUNÇÃO AUXILIAR
    // ===============================

    function escaparHTML(texto) {
        return String(texto ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // ===============================
    // CARREGAR NOME DO USUÁRIO
    // ===============================

    async function carregarNomeUsuario() {
        const nomeElemento = document.getElementById("nomeUsuario");

        if (!nomeElemento) return;

        try {
            const resposta = await fetch(
                `${API}/usuario/buscar/${USUARIO_ID_LOGADO}`,
                {
                    method: "GET",
                    headers: headersAutenticacao
                }
            );

            if (!resposta.ok) {
                throw new Error(
                    `Erro ao buscar usuário: ${resposta.status}`
                );
            }

            const dados = await resposta.json();
            const usuario = dados.usuario || dados;

            if (!usuario.nome) {
                throw new Error("Nome do usuário não encontrado.");
            }

            nomeElemento.textContent = usuario.nome;

            localStorage.setItem("nomeUsuario", usuario.nome);

        } catch (erro) {
            console.error("Erro ao carregar usuário:", erro);

            nomeElemento.textContent =
                localStorage.getItem("nomeUsuario") ||
                localStorage.getItem("nome") ||
                "Usuário";
        }
    }

    // ===============================
    // CONFIGURAR BOTÃO SAIR
    // ===============================

    function configurarBotaoSair() {
        const botaoSair =
            document.getElementById("btnSair") ||
            document.getElementById("botaoSair");

        if (!botaoSair) return;

        botaoSair.addEventListener("click", () => {
            clearInterval(timerInterval);

            localStorage.removeItem("token");
            localStorage.removeItem("nomeUsuario");
            localStorage.removeItem("nome");
            localStorage.removeItem("usuarioId");
            localStorage.removeItem("id");

            window.location.href = "login.html";
        });
    }

    // ===============================
    // ALTERNAR ETAPAS
    // ===============================

    function alternarEtapa(etapaAtiva) {
        [etapaSelecao, etapaQuestoes, etapaResultado].forEach(el => {
            if (el) el.classList.remove("ativo");
        });

        if (etapaAtiva) {
            etapaAtiva.classList.add("ativo");
        }

        window.scrollTo(0, 0);
    }

    // ===============================
    // NORMALIZAR QUESTÕES DO BANCO
    // ===============================

    function normalizarQuestao(questao) {
        const alternativasOriginais =
            questao.alternativas || [];

        const alternativasOrdenadas = [...alternativasOriginais].sort(
            (a, b) => {
                return String(a.ordem || "").localeCompare(
                    String(b.ordem || ""),
                    "pt-BR",
                    { numeric: true }
                );
            }
        );

        let opcoes = [];
        let correta = -1;

        if (alternativasOrdenadas.length > 0) {
            opcoes = alternativasOrdenadas.map(alternativa => {
                return typeof alternativa === "string"
                    ? alternativa
                    : alternativa.texto || "";
            });

            correta = alternativasOrdenadas.findIndex(
                alternativa =>
                    typeof alternativa === "object" &&
                    alternativa.correta === true
            );

            // Compatibilidade com questões que já possuem
            // a resposta correta armazenada como índice.
            if (
                correta === -1 &&
                Number.isInteger(questao.correta)
            ) {
                correta = questao.correta;
            }

        } else if (Array.isArray(questao.opcoes)) {
            opcoes = questao.opcoes;

            correta = Number.isInteger(questao.correta)
                ? questao.correta
                : -1;
        }

        return {
            id: questao.id,
            materia:
                questao.conteudo?.materia?.nome ||
                questao.area ||
                questao.materia ||
                "Matéria não informada",

            dificuldade:
                questao.dificuldade || "Médio",

            pergunta:
                questao.enunciado ||
                questao.pergunta ||
                "Enunciado não informado",

            opcoes,

            correta,

            resolucao:
                questao.resolucao ||
                questao.explicacao ||
                "Sem resolução disponível."
        };
    }

    // ===============================
    // SELEÇÃO DO TIPO DE SIMULADO
    // ===============================

    document.querySelectorAll(".tipo-card").forEach(card => {
        card.addEventListener("click", () => {

            document.querySelectorAll(".tipo-card").forEach(c => {
                c.classList.remove("ativo");
            });

            card.classList.add("ativo");

            tipoSimuladoSelecionado = card.dataset.tipo;

            if (boxSelecaoMateria) {
                if (tipoSimuladoSelecionado === "materia") {
                    boxSelecaoMateria.classList.remove("hidden");
                } else {
                    boxSelecaoMateria.classList.add("hidden");
                }
            }
        });
    });

    // ===============================
    // SELEÇÃO DE MATÉRIA
    // ===============================

    document.querySelectorAll(".tag-materia-btn").forEach(btn => {
        btn.addEventListener("click", () => {

            document.querySelectorAll(".tag-materia-btn").forEach(b => {
                b.classList.remove("ativo");
            });

            btn.classList.add("ativo");

            materiaSelecionada = btn.dataset.materia;
        });
    });

    // ===============================
    // SELEÇÃO DE CRONÔMETRO
    // ===============================

    document.querySelectorAll(".crono-card").forEach(card => {
        card.addEventListener("click", () => {

            document.querySelectorAll(".crono-card").forEach(c => {
                c.classList.remove("ativo");
            });

            card.classList.add("ativo");

            cronometroAtivo = card.dataset.crono === "com";
        });
    });

    // ===============================
    // BUSCAR QUESTÕES DO BACKEND
    // ===============================

    async function obterQuestoes() {
        try {
            const resposta = await fetch(API_QUESTOES, {
                method: "GET",
                headers: headersAutenticacao
            });

            if (!resposta.ok) {
                throw new Error(
                    `Erro ao buscar questões: ${resposta.status}`
                );
            }

            const dados = await resposta.json();

            const questoesRecebidas = Array.isArray(dados)
                ? dados
                : dados.questoes;

            if (!Array.isArray(questoesRecebidas)) {
                throw new Error(
                    "O servidor não retornou uma lista de questões."
                );
            }

            let questoesNormalizadas =
                questoesRecebidas.map(normalizarQuestao);

            if (tipoSimuladoSelecionado === "materia") {
                questoesNormalizadas =
                    questoesNormalizadas.filter(questao =>
                        questao.materia.toLowerCase() ===
                        materiaSelecionada.toLowerCase()
                    );
            }

            questoesNormalizadas = questoesNormalizadas.filter(
                questao =>
                    questao.id !== undefined &&
                    questao.opcoes.length > 0 &&
                    questao.correta >= 0 &&
                    questao.correta < questao.opcoes.length
            );

            return questoesNormalizadas;

        } catch (erro) {
            console.error("Erro ao carregar questões:", erro);

            alert(
                "Não foi possível carregar as questões. Verifique o servidor e tente novamente."
            );

            return [];
        }
    }

    // ===============================
    // INICIAR SIMULADO
    // ===============================

    if (btnIniciarSimulado) {
        btnIniciarSimulado.addEventListener("click", async () => {

            btnIniciarSimulado.disabled = true;
            btnIniciarSimulado.textContent = "Carregando...";

            listaQuestoes = await obterQuestoes();

            btnIniciarSimulado.disabled = false;

            btnIniciarSimulado.innerHTML =
                'Iniciar simulado <i class="fa-solid fa-arrow-right"></i>';

            if (!listaQuestoes.length) {
                alert(
                    "Nenhuma questão válida cadastrada para este modo."
                );
                return;
            }

            respostasUsuario = {};
            revisoesMarcadas.clear();

            indiceQuestaoAtual = 0;
            tempoDecorridoSegundos = 0;
            simuladoFinalizado = false;

            clearInterval(timerInterval);

            if (cronometroAtivo) {
                if (exibicaoCronometro) {
                    exibicaoCronometro.classList.remove("hidden");
                }

                atualizarTextoCronometro();

            } else {
                if (exibicaoCronometro) {
                    exibicaoCronometro.classList.add("hidden");
                }
            }

            timerInterval = setInterval(() => {
                tempoDecorridoSegundos++;

                if (cronometroAtivo) {
                    atualizarTextoCronometro();
                }
            }, 1000);

            const tituloTela =
                tipoSimuladoSelecionado === "materia"
                    ? `Simulado - ${materiaSelecionada}`
                    : "Simulado completo";

            const elTitulo =
                document.getElementById("tituloSimuladoAtual");

            if (elTitulo) {
                elTitulo.textContent = tituloTela;
            }

            alternarEtapa(etapaQuestoes);

            carregarQuestao();
        });
    }

    // ===============================
    // ATUALIZAR CRONÔMETRO
    // ===============================

    function atualizarTextoCronometro() {
        if (!exibicaoCronometro) return;

        const min = Math.floor(
            tempoDecorridoSegundos / 60
        ).toString().padStart(2, "0");

        const seg = (
            tempoDecorridoSegundos % 60
        ).toString().padStart(2, "0");

        exibicaoCronometro.textContent = `${min}:${seg}`;
    }

    // ===============================
    // RENDERIZAR QUESTÃO
    // ===============================

    function carregarQuestao() {
        const questao = listaQuestoes[indiceQuestaoAtual];

        if (!questao) return;

        const totalQuestoes = listaQuestoes.length;

        const contador = document.getElementById("contadorQuestoes");
        const status = document.getElementById("statusRespondidas");
        const barra = document.getElementById("barraProgressoQuestoes");

        if (contador) {
            contador.textContent =
                `Questão ${indiceQuestaoAtual + 1} de ${totalQuestoes}`;
        }

        if (status) {
            status.textContent =
                `${Object.keys(respostasUsuario).length} respondidas`;
        }

        if (barra) {
            const pct =
                ((indiceQuestaoAtual + 1) / totalQuestoes) * 100;

            barra.style.width = `${pct}%`;
        }

        const tagMateria = document.getElementById("tagMateria");
        const tagDificuldade = document.getElementById("tagDificuldade");
        const textoPergunta = document.getElementById("textoPergunta");

        if (tagMateria) {
            tagMateria.textContent = questao.materia;
        }

        if (tagDificuldade) {
            tagDificuldade.textContent = questao.dificuldade;
        }

        if (textoPergunta) {
            textoPergunta.textContent = questao.pergunta;
        }

        const containerAlternativas =
            document.getElementById("containerAlternativas");

        if (containerAlternativas) {
            containerAlternativas.innerHTML = "";
        }

        const letras = ["A", "B", "C", "D", "E", "F"];

        questao.opcoes.forEach((opcao, index) => {

            const div = document.createElement("div");

            div.className = "item-alternativa";

            if (respostasUsuario[questao.id] === index) {
                div.classList.add("selecionada");
            }

            div.innerHTML = `
                <span class="letra-alternativa">
                    ${letras[index] || index + 1}
                </span>

                <span class="texto-alternativa">
                    ${escaparHTML(opcao)}
                </span>
            `;

            div.addEventListener("click", () => {

                respostasUsuario[questao.id] = index;

                carregarQuestao();
            });

            containerAlternativas?.appendChild(div);
        });

        if (btnRevisao) {
            if (revisoesMarcadas.has(questao.id)) {

                btnRevisao.classList.add("marcado");

                btnRevisao.innerHTML =
                    '<i class="fa-solid fa-bookmark"></i> Marcado para revisão';

            } else {

                btnRevisao.classList.remove("marcado");

                btnRevisao.innerHTML =
                    '<i class="fa-regular fa-bookmark"></i> Marcar revisão';
            }
        }

        if (btnAnterior) {
            btnAnterior.disabled = indiceQuestaoAtual === 0;
        }

        if (btnProxima) {
            if (indiceQuestaoAtual === totalQuestoes - 1) {
                btnProxima.textContent = "Finalizar";
            } else {
                btnProxima.innerHTML =
                    'Próxima <i class="fa-solid fa-arrow-right"></i>';
            }
        }
    }

    // ===============================
    // QUESTÃO ANTERIOR
    // ===============================

    btnAnterior?.addEventListener("click", () => {

        if (indiceQuestaoAtual > 0) {
            indiceQuestaoAtual--;

            carregarQuestao();
        }
    });

    // ===============================
    // PRÓXIMA QUESTÃO
    // ===============================

    btnProxima?.addEventListener("click", () => {

        if (indiceQuestaoAtual < listaQuestoes.length - 1) {

            indiceQuestaoAtual++;

            carregarQuestao();

        } else {

            finalizarSimulado();
        }
    });

    // ===============================
    // MARCAR PARA REVISÃO
    // ===============================

    btnRevisao?.addEventListener("click", () => {

        const questao = listaQuestoes[indiceQuestaoAtual];

        if (!questao) return;

        if (revisoesMarcadas.has(questao.id)) {
            revisoesMarcadas.delete(questao.id);
        } else {
            revisoesMarcadas.add(questao.id);
        }

        carregarQuestao();
    });

    // ===============================
    // BOTÃO FINALIZAR
    // ===============================

    btnFinalizar?.addEventListener("click", finalizarSimulado);

    // ===============================
    // FINALIZAR SIMULADO
    // ===============================

    async function finalizarSimulado() {

        if (simuladoFinalizado || !listaQuestoes.length) {
            return;
        }

        simuladoFinalizado = true;

        clearInterval(timerInterval);

        let acertos = 0;
        let erros = 0;

        const statsPorMateria = {};

        listaQuestoes.forEach(questao => {

            const materia = questao.materia;

            if (!statsPorMateria[materia]) {
                statsPorMateria[materia] = {
                    total: 0,
                    acertos: 0
                };
            }

            statsPorMateria[materia].total++;

            if (
                respostasUsuario[questao.id] === questao.correta
            ) {
                acertos++;

                statsPorMateria[materia].acertos++;

            } else {
                erros++;
            }
        });

        const totalQuestoes = listaQuestoes.length;

        const aproveitamento = Math.round(
            (acertos / totalQuestoes) * 100
        );

        const notaCalculada = Math.round(
            (acertos / totalQuestoes) * 1000
        );

        const tempoMinutos = Math.max(
            1,
            Math.round(tempoDecorridoSegundos / 60)
        );

        // ===============================
        // SALVAR SIMULADO NO BACKEND
        // ===============================

        const dadosSimuladoBackend = {
            usuarioId: USUARIO_ID_LOGADO,
            comTempo: cronometroAtivo,
            tempoTotalMin: cronometroAtivo
                ? tempoMinutos
                : null,
            notaObjetiva: notaCalculada,
            dataRealizacao: new Date().toISOString()
        };

        try {

            const resposta = await fetch(API_SIMULADOS, {
                method: "POST",
                headers: headersAutenticacao,
                body: JSON.stringify(dadosSimuladoBackend)
            });

            const dadosResposta = await resposta.json();

            if (!resposta.ok) {
                throw new Error(
                    dadosResposta.erro ||
                    dadosResposta.mensagem ||
                    `Erro ao salvar simulado: ${resposta.status}`
                );
            }

            console.log(
                "Simulado salvo com sucesso:",
                dadosResposta
            );

        } catch (erro) {

            console.error(
                "Erro ao salvar simulado no backend:",
                erro
            );

            alert(
                "O resultado foi calculado, mas não foi possível salvar no banco de dados."
            );
        }

        // ===============================
        // RESULTADO GERAL
        // ===============================

        const pontuacao = document.getElementById("pontuacaoTotal");
        const statAcertos = document.getElementById("statAcertos");
        const statErros = document.getElementById("statErros");
        const statPorcentagem = document.getElementById("statPorcentagem");
        const statTempo = document.getElementById("statTempo");

        if (pontuacao) {
            pontuacao.textContent = notaCalculada;
        }

        if (statAcertos) {
            statAcertos.textContent = acertos;
        }

        if (statErros) {
            statErros.textContent = erros;
        }

        if (statPorcentagem) {
            statPorcentagem.textContent = `${aproveitamento}%`;
        }

        if (statTempo) {

            const minStr = Math.floor(
                tempoDecorridoSegundos / 60
            ).toString().padStart(2, "0");

            const segStr = (
                tempoDecorridoSegundos % 60
            ).toString().padStart(2, "0");

            statTempo.textContent = `${minStr}:${segStr}`;
        }

        // ===============================
        // ESTATÍSTICAS POR MATÉRIA
        // ===============================

        const containerStats =
            document.getElementById("containerStatsMaterias");

        if (containerStats) {

            containerStats.innerHTML = "";

            Object.keys(statsPorMateria).forEach(materia => {

                const dado = statsPorMateria[materia];

                const pctMat =
                    (dado.acertos / dado.total) * 100;

                const div = document.createElement("div");

                div.className = "linha-stat-materia";

                div.innerHTML = `
                    <span class="nome-materia-stat">
                        ${escaparHTML(materia)}
                    </span>

                    <div class="barra-materia-container">
                        <div
                            class="barra-materia-fill"
                            style="width: ${pctMat}%"
                        ></div>
                    </div>

                    <span class="fracao-materia-stat">
                        ${dado.acertos}/${dado.total}
                    </span>
                `;

                containerStats.appendChild(div);
            });
        }

        // ===============================
        // CORREÇÃO DETALHADA
        // ===============================

        const containerCorrecao =
            document.getElementById("containerCorrecao");

        if (containerCorrecao) {

            containerCorrecao.innerHTML = "";

            const letras = ["A", "B", "C", "D", "E", "F"];

            listaQuestoes.forEach((questao, index) => {

                const respostaUsuario =
                    respostasUsuario[questao.id];

                const acertou =
                    respostaUsuario === questao.correta;

                const letraUsuario =
                    respostaUsuario !== undefined
                        ? letras[respostaUsuario] || respostaUsuario + 1
                        : "Não respondida";

                const letraCorreta =
                    letras[questao.correta] ||
                    questao.correta + 1;

                const div = document.createElement("div");

                div.className = "item-correcao";

                div.innerHTML = `
                    <div class="titulo-correcao">

                        <i class="fa-solid ${
                            acertou
                                ? "fa-circle-check icone-resultado correto"
                                : "fa-circle-xmark icone-resultado incorreto"
                        }"></i>

                        <span>
                            ${index + 1}. ${escaparHTML(questao.pergunta)}
                        </span>

                    </div>

                    <div class="resposta-usuario ${
                        acertou ? "certa" : "errada"
                    }">

                        Sua resposta: ${letraUsuario}

                        ${acertou
                            ? "✓"
                            : `X (Correta: ${letraCorreta})`
                        }

                    </div>

                    <div class="resolucao-texto">
                        <strong>Resolução:</strong>
                        ${escaparHTML(questao.resolucao)}
                    </div>
                `;

                containerCorrecao.appendChild(div);
            });
        }

        alternarEtapa(etapaResultado);
    }

    // ===============================
    // NOVO SIMULADO
    // ===============================

    btnNovoSimulado?.addEventListener("click", () => {

        clearInterval(timerInterval);

        listaQuestoes = [];
        respostasUsuario = {};

        revisoesMarcadas.clear();

        indiceQuestaoAtual = 0;
        tempoDecorridoSegundos = 0;
        simuladoFinalizado = false;

        alternarEtapa(etapaSelecao);
    });

    // ===============================
    // INICIALIZAÇÃO
    // ===============================

    configurarBotaoSair();

    await carregarNomeUsuario();

});
