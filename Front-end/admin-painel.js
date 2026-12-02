
const API = "http://localhost:3000";
const tokenAdmin = sessionStorage.getItem("tokenAdmin");

// VERIFICAR ADMINISTRADOR

async function verificarAdmin() {
    if (!tokenAdmin) {
        window.location.href = "admin-login.html";
        return false;
    }

    try {
        const resposta = await fetch(`${API}/admin/verificar`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${tokenAdmin}`
            }
        });

        if (!resposta.ok) {
            sessionStorage.removeItem("tokenAdmin");
            window.location.href = "admin-login.html";
            return false;
        }

        return true;
    } catch (erro) {
        console.error("Erro ao verificar administrador:", erro);
        return false;
    }
}

// LER RESPOSTAS

async function lerResposta(resposta) {
    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(
            dados.erro ||
            dados.mensagem ||
            "Não foi possível realizar a operação."
        );
    }

    return dados;
}

// ABAS

const abasAdmin = document.querySelectorAll(".aba-admin");
const paineisAdmin = document.querySelectorAll(".painel-aba");
const cardsAdmin = document.querySelectorAll(".card-admin");

function abrirAba(nomeAba) {
    abasAdmin.forEach(aba => aba.classList.remove("ativa"));
    paineisAdmin.forEach(painel => painel.classList.remove("ativo"));
    cardsAdmin.forEach(card => card.classList.remove("ativo"));

    const abaSelecionada = document.querySelector(
        `.aba-admin[data-tab="${nomeAba}"]`
    );

    const painelSelecionado = document.getElementById(
        `painel-${nomeAba}`
    );

    const cardSelecionado = document.querySelector(
        `.card-admin[data-tab="${nomeAba}"]`
    );

    if (abaSelecionada) abaSelecionada.classList.add("ativa");
    if (painelSelecionado) painelSelecionado.classList.add("ativo");
    if (cardSelecionado) cardSelecionado.classList.add("ativo");
}

abasAdmin.forEach(aba => {
    aba.addEventListener("click", () => abrirAba(aba.dataset.tab));
});

cardsAdmin.forEach(card => {
    card.addEventListener("click", () => abrirAba(card.dataset.tab));
});

// SAIR

const btnSair = document.getElementById("btnSair");

if (btnSair) {
    btnSair.addEventListener("click", () => {
        sessionStorage.removeItem("tokenAdmin");
        window.location.href = "admin-login.html";
    });
}

// ELEMENTOS

const questaoMateria = document.getElementById("questaoMateria");
const questaoConteudo = document.getElementById("questaoConteudo");
const questaoArea = document.getElementById("questaoArea");

const flashcardMateria = document.getElementById("flashcardMateria");
const flashcardConteudo = document.getElementById("flashcardConteudo");

const conteudoMateria = document.getElementById("conteudoMateria");

const formQuestao = document.getElementById("formQuestao");
const formFlashcard = document.getElementById("formFlashcard");
const formMateria = document.getElementById("formMateria");
const formConteudo = document.getElementById("formConteudo");

const mensagemQuestao = document.getElementById("mensagemQuestao");
const mensagemFlashcard = document.getElementById("mensagemFlashcard");
const mensagemMateria = document.getElementById("mensagemMateria");
const mensagemConteudo = document.getElementById("mensagemConteudo");

let materiasCadastradas = [];

// MENSAGENS

function mostrarMensagem(elemento, texto, sucesso = true) {
    if (!elemento) return;

    elemento.textContent = texto;
    elemento.className = sucesso
        ? "mensagem-admin sucesso"
        : "mensagem-admin erro";
}

// CARREGAR MATÉRIAS

async function carregarMaterias() {
    try {
        const resposta = await fetch(`${API}/materia/listar`);
        const materias = await lerResposta(resposta);

        materiasCadastradas = materias;

        preencherSelectMaterias(questaoMateria, materias);
        preencherSelectMaterias(flashcardMateria, materias);
        preencherSelectMaterias(conteudoMateria, materias);
        preencherMateriasVisualizacao();

    } catch (erro) {
        console.error("Erro ao carregar matérias:", erro);
    }
}

function preencherSelectMaterias(select, materias) {
    if (!select) return;

    select.innerHTML = '<option value="">Selecione a matéria</option>';

    materias.forEach(materia => {
        const option = document.createElement("option");
        option.value = materia.id;
        option.textContent = materia.nome;
        select.appendChild(option);
    });
}

// BUSCAR CONTEÚDOS

async function buscarConteudos(materiaId) {
    if (!materiaId) return [];

    const resposta = await fetch(
        `${API}/conteudo/listar?materiaId=${materiaId}`
    );

    return await lerResposta(resposta);
}

// SELECT DE CONTEÚDOS

function preencherSelectConteudos(select, conteudos) {
    if (!select) return;

    select.innerHTML = '<option value="">Selecione o conteúdo</option>';

    if (conteudos.length === 0) {
        select.innerHTML =
            '<option value="">Nenhum conteúdo cadastrado</option>';
        return;
    }

    conteudos.forEach(conteudo => {
        const option = document.createElement("option");
        option.value = conteudo.id;
        option.textContent = conteudo.titulo;
        select.appendChild(option);
    });
}

// CONTEÚDOS DAS QUESTÕES

if (questaoMateria && questaoConteudo) {
    questaoMateria.addEventListener("change", async () => {
        const materiaId = questaoMateria.value;

        questaoConteudo.innerHTML =
            '<option value="">Carregando conteúdos...</option>';

        if (!materiaId) {
            questaoConteudo.innerHTML =
                '<option value="">Selecione primeiro a matéria</option>';
            return;
        }

        try {
            const conteudos = await buscarConteudos(materiaId);
            preencherSelectConteudos(questaoConteudo, conteudos);
        } catch (erro) {
            console.error(erro);
            questaoConteudo.innerHTML =
                '<option value="">Erro ao carregar conteúdos</option>';
        }
    });
}

// CONTEÚDOS DOS FLASHCARDS

if (flashcardMateria && flashcardConteudo) {
    flashcardMateria.addEventListener("change", async () => {
        const materiaId = flashcardMateria.value;

        flashcardConteudo.innerHTML =
            '<option value="">Carregando conteúdos...</option>';

        if (!materiaId) {
            flashcardConteudo.innerHTML =
                '<option value="">Selecione primeiro a matéria</option>';
            return;
        }

        try {
            const conteudos = await buscarConteudos(materiaId);
            preencherSelectConteudos(flashcardConteudo, conteudos);
        } catch (erro) {
            console.error(erro);
            flashcardConteudo.innerHTML =
                '<option value="">Erro ao carregar conteúdos</option>';
        }
    });
}

// CADASTRAR MATÉRIA SEPARADAMENTE

if (formMateria) {
    formMateria.addEventListener("submit", async event => {
        event.preventDefault();

        const nome = document.getElementById("materiaNome").value.trim();
        const descricao = document.getElementById("materiaDescricao").value.trim();
        const cor = document.getElementById("materiaCor")?.value || "#2457c5";

        if (!nome || !descricao) {
            mostrarMensagem(
                mensagemMateria,
                "Preencha o nome e a descrição da matéria.",
                false
            );
            return;
        }

        mostrarMensagem(mensagemMateria, "Cadastrando matéria...");

        const botao = formMateria.querySelector('button[type="submit"]');

        if (botao) botao.disabled = true;

        try {
            const resposta = await fetch(`${API}/materia/adicionar`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${tokenAdmin}`
                },
                body: JSON.stringify({
                    nome,
                    descricao,
                    cor
                })
            });

            await lerResposta(resposta);

            mostrarMensagem(
                mensagemMateria,
                "Matéria cadastrada com sucesso!"
            );

            formMateria.reset();

            await carregarMaterias();

        } catch (erro) {
            console.error("Erro ao cadastrar matéria:", erro);

            mostrarMensagem(
                mensagemMateria,
                erro.message,
                false
            );

        } finally {
            if (botao) botao.disabled = false;
        }
    });
}

// VISUALIZAR CONTEÚDOS CADASTRADOS

const blocoCadastroAula = document.querySelector(".bloco-cadastro-aula");

let areaVisualizarConteudos;

if (blocoCadastroAula) {
    areaVisualizarConteudos = document.getElementById(
        "areaVisualizarConteudos"
    );

    if (!areaVisualizarConteudos) {
        areaVisualizarConteudos = document.createElement("div");
        areaVisualizarConteudos.id = "areaVisualizarConteudos";
        areaVisualizarConteudos.className = "bloco-cadastro-aula";

        areaVisualizarConteudos.innerHTML = `
            <h4>
                <i class="fa-solid fa-book-open"></i>
                Conteúdos cadastrados
            </h4>

            <div class="campo-admin">
                <label for="visualizarMateriaSelect">Matéria</label>
                <select id="visualizarMateriaSelect">
                    <option value="">Selecione uma matéria</option>
                </select>
            </div>

            <div class="campo-admin">
                <label for="visualizarConteudoSelect">Conteúdo</label>
                <select id="visualizarConteudoSelect" disabled>
                    <option value="">Selecione primeiro uma matéria</option>
                </select>
            </div>

            <div id="detalhesConteudoAdmin" style="display:none; margin-top:20px; padding:20px; background:#e8f3fd; border-radius:15px;">
                <h3 id="detalhesTituloConteudo" style="color:#12315b; margin-bottom:12px;"></h3>
                <p id="detalhesResumoConteudo" style="color:#12315b; line-height:1.7; margin-bottom:12px;"></p>
                <span id="detalhesOrdemConteudo" style="color:#3972b2; font-weight:600;"></span>
            </div>

            <p id="mensagemVisualizarConteudos" style="margin-top:12px;"></p>
        `;

        blocoCadastroAula.insertAdjacentElement(
            "afterend",
            areaVisualizarConteudos
        );
    }
}

const visualizarMateriaSelect = document.getElementById(
    "visualizarMateriaSelect"
);

const visualizarConteudoSelect = document.getElementById(
    "visualizarConteudoSelect"
);

const detalhesConteudoAdmin = document.getElementById(
    "detalhesConteudoAdmin"
);

const detalhesTituloConteudo = document.getElementById(
    "detalhesTituloConteudo"
);

const detalhesResumoConteudo = document.getElementById(
    "detalhesResumoConteudo"
);

const detalhesOrdemConteudo = document.getElementById(
    "detalhesOrdemConteudo"
);

const mensagemVisualizarConteudos = document.getElementById(
    "mensagemVisualizarConteudos"
);

let conteudosVisualizados = [];

function preencherMateriasVisualizacao() {
    if (!visualizarMateriaSelect) return;

    visualizarMateriaSelect.innerHTML =
        '<option value="">Selecione uma matéria</option>';

    materiasCadastradas.forEach(materia => {
        const option = document.createElement("option");
        option.value = materia.id;
        option.textContent = materia.nome;
        visualizarMateriaSelect.appendChild(option);
    });
}

if (visualizarMateriaSelect && visualizarConteudoSelect) {
    visualizarMateriaSelect.addEventListener("change", async () => {
        const materiaId = visualizarMateriaSelect.value;

        visualizarConteudoSelect.disabled = true;
        visualizarConteudoSelect.innerHTML =
            '<option value="">Carregando conteúdos...</option>';

        conteudosVisualizados = [];

        if (detalhesConteudoAdmin) {
            detalhesConteudoAdmin.style.display = "none";
        }

        if (mensagemVisualizarConteudos) {
            mensagemVisualizarConteudos.textContent = "";
        }

        if (!materiaId) {
            visualizarConteudoSelect.innerHTML =
                '<option value="">Selecione primeiro uma matéria</option>';
            return;
        }

        try {
            conteudosVisualizados = await buscarConteudos(materiaId);

            preencherSelectConteudos(
                visualizarConteudoSelect,
                conteudosVisualizados
            );

            visualizarConteudoSelect.disabled =
                conteudosVisualizados.length === 0;

            if (
                conteudosVisualizados.length === 0 &&
                mensagemVisualizarConteudos
            ) {
                mensagemVisualizarConteudos.textContent =
                    "Essa matéria ainda não possui conteúdos cadastrados.";
            }

        } catch (erro) {
            console.error(erro);

            visualizarConteudoSelect.innerHTML =
                '<option value="">Erro ao carregar conteúdos</option>';

            if (mensagemVisualizarConteudos) {
                mensagemVisualizarConteudos.textContent =
                    "Não foi possível carregar os conteúdos.";
            }
        }
    });
}

if (visualizarConteudoSelect) {
    visualizarConteudoSelect.addEventListener("change", () => {
        const idConteudo = visualizarConteudoSelect.value;

        const conteudo = conteudosVisualizados.find(item =>
            String(item.id) === String(idConteudo)
        );

        if (!conteudo) {
            if (detalhesConteudoAdmin) {
                detalhesConteudoAdmin.style.display = "none";
            }
            return;
        }

        detalhesTituloConteudo.textContent =
            conteudo.titulo || "Sem título";

        detalhesResumoConteudo.textContent =
            conteudo.resumo || "Sem resumo cadastrado.";

        detalhesOrdemConteudo.textContent =
            `Ordem do conteúdo: ${conteudo.ordem ?? "Não definida"}`;

        detalhesConteudoAdmin.style.display = "block";
    });
}

// CADASTRAR CONTEÚDO SEPARADAMENTE

if (formConteudo) {
    formConteudo.addEventListener("submit", async event => {
        event.preventDefault();

        const materiaId = conteudoMateria.value;
        const titulo = document.getElementById("conteudoTitulo").value.trim();
        const resumo = document.getElementById("conteudoTexto").value.trim();

        if (!materiaId) {
            mostrarMensagem(
                mensagemConteudo,
                "Selecione uma matéria.",
                false
            );
            return;
        }

        if (!titulo || !resumo) {
            mostrarMensagem(
                mensagemConteudo,
                "Preencha o título e a descrição do conteúdo.",
                false
            );
            return;
        }

        mostrarMensagem(mensagemConteudo, "Cadastrando conteúdo...");

        const botao = formConteudo.querySelector('button[type="submit"]');

        if (botao) botao.disabled = true;

        try {
            const conteudosExistentes = await buscarConteudos(materiaId);

            const maiorOrdem = conteudosExistentes.reduce((maior, item) => {
                return Math.max(maior, Number(item.ordem) || 0);
            }, 0);

            const ordem = maiorOrdem + 1;

            const resposta = await fetch(`${API}/conteudo/adicionar`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${tokenAdmin}`
                },
                body: JSON.stringify({
                    titulo,
                    resumo,
                    ordem,
                    materiaId: Number(materiaId)
                })
            });

            await lerResposta(resposta);

            mostrarMensagem(
                mensagemConteudo,
                "Conteúdo cadastrado com sucesso!"
            );

            formConteudo.reset();

            if (visualizarConteudoSelect) {
                visualizarConteudoSelect.innerHTML =
                    '<option value="">Selecione primeiro uma matéria</option>';
                visualizarConteudoSelect.disabled = true;
            }

            if (detalhesConteudoAdmin) {
                detalhesConteudoAdmin.style.display = "none";
            }

            if (visualizarMateriaSelect) {
                visualizarMateriaSelect.value = "";
            }

        } catch (erro) {
            console.error(erro);
            mostrarMensagem(mensagemConteudo, erro.message, false);
        } finally {
            if (botao) botao.disabled = false;
        }
    });
}

// CADASTRAR QUESTÃO E ALTERNATIVAS

if (formQuestao) {
    formQuestao.addEventListener("submit", async event => {
        event.preventDefault();

        const conteudoId = Number(questaoConteudo.value);
        const dificuldade = document.getElementById("questaoDificuldade").value;
        const area = questaoArea ? questaoArea.value : "";
        const ano = document.getElementById("questaoAno").value.trim();
        const enunciado = document.getElementById("questaoEnunciado").value.trim();
        const gabarito = document.getElementById("questaoGabarito").value;

        const alternativas = [
            { ordem: "A", texto: document.getElementById("alternativaA").value.trim() },
            { ordem: "B", texto: document.getElementById("alternativaB").value.trim() },
            { ordem: "C", texto: document.getElementById("alternativaC").value.trim() },
            { ordem: "D", texto: document.getElementById("alternativaD").value.trim() },
            { ordem: "E", texto: document.getElementById("alternativaE").value.trim() }
        ];

        if (!area) {
            mostrarMensagem(mensagemQuestao, "Selecione a área da questão.", false);
            return;
        }

        if (!ano) {
            mostrarMensagem(mensagemQuestao, "Informe o ano da questão.", false);
            return;
        }

        if (alternativas.some(item => !item.texto)) {
            mostrarMensagem(mensagemQuestao, "Preencha todas as alternativas.", false);
            return;
        }

        mostrarMensagem(mensagemQuestao, "Cadastrando questão...");

        const botao = formQuestao.querySelector('button[type="submit"]');

        if (botao) botao.disabled = true;

        try {
            const respostaQuestao = await fetch(`${API}/questao/adicionar`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    enunciado,
                    dificuldade,
                    area,
                    ano,
                    conteudoId
                })
            });

            const dadosQuestao = await lerResposta(respostaQuestao);
            const questao = dadosQuestao.questao;

            if (!questao || !questao.id) {
                throw new Error(
                    "O servidor não retornou o ID da questão cadastrada."
                );
            }

            for (const alternativa of alternativas) {
                const respostaAlternativa = await fetch(
                    `${API}/alternativa/adicionar`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json"
                        },
                        body: JSON.stringify({
                            texto: alternativa.texto,
                            correta: alternativa.ordem === gabarito,
                            ordem: alternativa.ordem,
                            questaoId: questao.id
                        })
                    }
                );

                await lerResposta(respostaAlternativa);
            }

            mostrarMensagem(
                mensagemQuestao,
                "Questão e cinco alternativas cadastradas com sucesso!"
            );

            formQuestao.reset();

            questaoConteudo.innerHTML =
                '<option value="">Selecione o conteúdo</option>';

        } catch (erro) {
            console.error("Erro ao cadastrar questão:", erro);

            mostrarMensagem(
                mensagemQuestao,
                `Erro: ${erro.message}. Verifique os dados e tente novamente.`,
                false
            );
        } finally {
            if (botao) botao.disabled = false;
        }
    });
}

// BUSCAR FLASHCARDS

async function buscarFlashcards(conteudoId) {
    if (!conteudoId) return [];

    const resposta = await fetch(`${API}/flashcards/listar`);
    const flashcards = await lerResposta(resposta);

    return flashcards.filter(item =>
        Number(item.conteudoId) === Number(conteudoId)
    );
}

// CADASTRAR FLASHCARD

if (formFlashcard) {
    formFlashcard.addEventListener("submit", async event => {
        event.preventDefault();

        const conteudoId = Number(flashcardConteudo.value);
        const pergunta = document.getElementById("flashcardFrente").value.trim();
        const respostaTexto = document.getElementById("flashcardVerso").value.trim();

        mostrarMensagem(mensagemFlashcard, "Cadastrando flashcard...");

        const botao = formFlashcard.querySelector('button[type="submit"]');

        if (botao) botao.disabled = true;

        try {
            const flashcardsExistentes = await buscarFlashcards(conteudoId);

            const maiorOrdem = flashcardsExistentes.reduce((maior, item) => {
                return Math.max(maior, Number(item.ordem) || 0);
            }, 0);

            const ordem = maiorOrdem + 1;

            const respostaCadastro = await fetch(`${API}/flashcards/adicionar`, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    pergunta,
                    resposta: respostaTexto,
                    conteudoId,
                    ordem
                })
            });

            await lerResposta(respostaCadastro);

            mostrarMensagem(
                mensagemFlashcard,
                "Flashcard cadastrado com sucesso!"
            );

            formFlashcard.reset();

            flashcardConteudo.innerHTML =
                '<option value="">Selecione o conteúdo</option>';

        } catch (erro) {
            console.error("Erro ao cadastrar flashcard:", erro);
            mostrarMensagem(mensagemFlashcard, erro.message, false);
        } finally {
            if (botao) botao.disabled = false;
        }
    });
}

// INICIAR PAINEL

async function iniciarPainel() {
    const autenticado = await verificarAdmin();

    if (!autenticado) return;

    await carregarMaterias();
}

iniciarPainel();
