
const API = "http://localhost:3000";

const parametros = new URLSearchParams(window.location.search);

const materiaId = parametros.get("materia");
const conteudoId = parametros.get("conteudo");

const nomeUsuario = document.getElementById("nomeUsuario");
const botaoSair = document.getElementById("botaoSair");

const linkVoltar = document.getElementById("linkVoltar");
const nomeMateria = document.getElementById("nomeMateria");
const tituloConteudo = document.getElementById("tituloConteudo");

const mensagemStatus = document.getElementById("mensagemStatus");

const progressoArea = document.getElementById("progressoArea");
const numeroQuestao = document.getElementById("numeroQuestao");
const porcentagem = document.getElementById("porcentagem");
const barraProgresso = document.getElementById("barraProgresso");

const quizCard = document.getElementById("quizCard");
const nivelQuestao = document.getElementById("nivelQuestao");
const enunciado = document.getElementById("enunciado");
const alternativasArea = document.getElementById("alternativas");

const feedbackArea = document.getElementById("feedbackArea");
const feedbackIcone = document.getElementById("feedbackIcone");
const feedbackTitulo = document.getElementById("feedbackTitulo");
const feedbackTexto = document.getElementById("feedbackTexto");

const botaoResponder = document.getElementById("botaoResponder");
const botaoProxima = document.getElementById("botaoProxima");

const resultadoCard = document.getElementById("resultadoCard");
const resultadoAcertos = document.getElementById("resultadoAcertos");
const resultadoErros = document.getElementById("resultadoErros");
const resultadoPorcentagem = document.getElementById("resultadoPorcentagem");

const botaoRefazer = document.getElementById("botaoRefazer");
const botaoVoltarConteudo = document.getElementById("botaoVoltarConteudo");

let questoes = [];
let indiceAtual = 0;
let acertos = 0;
let erros = 0;
let alternativaSelecionada = null;
let respostaConfirmada = false;

nomeUsuario.textContent =
    localStorage.getItem("nomeUsuario") ||
    localStorage.getItem("nome") ||
    "Estudante";

function voltarParaConteudo() {
    window.location.href =
        `conteudo.html?materia=${materiaId}&conteudo=${conteudoId}`;
}

linkVoltar.href = materiaId
    ? `materia.html?id=${materiaId}`
    : "materias.html";

botaoVoltarConteudo.addEventListener("click", voltarParaConteudo);

botaoSair.addEventListener("click", () => {
    localStorage.removeItem("nomeUsuario");
    localStorage.removeItem("nome");
    localStorage.removeItem("token");
    localStorage.removeItem("tokenUsuario");
    localStorage.removeItem("authToken");
    localStorage.removeItem("accessToken");

    window.location.href = "login.html";
});

function mostrarMensagem(mensagem, erro = false) {
    mensagemStatus.hidden = false;
    mensagemStatus.innerHTML = "";

    const icone = document.createElement("i");
    icone.className = erro
        ? "fa-solid fa-circle-exclamation"
        : "fa-solid fa-spinner fa-spin";

    const texto = document.createElement("span");
    texto.textContent = mensagem;

    mensagemStatus.appendChild(icone);
    mensagemStatus.appendChild(texto);
}

function esconderMensagem() {
    mensagemStatus.hidden = true;
}

async function requisicaoAPI(caminho) {
    const resposta = await fetch(`${API}${caminho}`);

    let dados;

    try {
        dados = await resposta.json();
    } catch {
        throw new Error("A API retornou uma resposta inválida.");
    }

    if (!resposta.ok) {
        throw new Error(
            dados.erro ||
            dados.mensagem ||
            `Erro ${resposta.status} ao consultar a API.`
        );
    }

    return dados;
}

function extrairObjeto(dados, chave) {
    if (Array.isArray(dados)) {
        return dados[0] || null;
    }

    if (!dados || typeof dados !== "object") {
        return null;
    }

    if (dados[chave]) {
        return extrairObjeto(dados[chave], chave);
    }

    if (dados.dados) {
        return extrairObjeto(dados.dados, chave);
    }

    if (dados.data) {
        return extrairObjeto(dados.data, chave);
    }

    return dados;
}

function normalizarDificuldade(dificuldade) {
    if (!dificuldade) {
        return "Não informada";
    }

    const valor = String(dificuldade).toLowerCase().trim();

    if (valor === "facil" || valor === "fácil" || valor === "easy") {
        return "Fácil";
    }

    if (valor === "medio" || valor === "médio" || valor === "medium") {
        return "Médio";
    }

    if (valor === "dificil" || valor === "difícil" || valor === "hard") {
        return "Difícil";
    }

    return dificuldade;
}

async function carregarDados() {
    try {
        if (!materiaId || !conteudoId) {
            throw new Error("Não foi possível identificar a matéria ou o conteúdo. Volte e tente novamente.");
        }

        if (!Number.isInteger(Number(materiaId)) ||
            !Number.isInteger(Number(conteudoId))) {
            throw new Error("Os identificadores da matéria e do conteúdo são inválidos.");
        }

        const [materiaResposta, conteudoResposta, questoesResposta] =
            await Promise.all([
                requisicaoAPI(`/materia/buscar/${materiaId}`),
                requisicaoAPI(`/conteudo/buscar/${conteudoId}`),
                requisicaoAPI("/questao/listar")
            ]);

        const materia = extrairObjeto(materiaResposta, "materia");
        const conteudo = extrairObjeto(conteudoResposta, "conteudo");

        if (!materia || !conteudo) {
            throw new Error("Não foi possível encontrar a matéria ou o conteúdo.");
        }

        if (Number(conteudo.materiaId) !== Number(materiaId)) {
            throw new Error("Este conteúdo não pertence à matéria selecionada.");
        }

        nomeMateria.textContent = materia.nome || "Matéria";
        tituloConteudo.textContent = conteudo.titulo || "Conteúdo";

        if (!Array.isArray(questoesResposta)) {
            throw new Error("A API não retornou a lista de questões no formato esperado.");
        }

        const questoesDoConteudo = questoesResposta.filter(questao =>
            Number(questao.conteudoId) === Number(conteudoId)
        );

        if (questoesDoConteudo.length === 0) {
            esconderMensagem();
            mostrarMensagem("Ainda não existem questões cadastradas para este conteúdo.");
            return;
        }

        const questoesComAlternativas = await Promise.all(
            questoesDoConteudo.map(async questao => {
                const alternativas = await requisicaoAPI(
                    `/alternativa/listar/${questao.id}`
                );

                if (!Array.isArray(alternativas)) {
                    return null;
                }

                const alternativasOrdenadas = [...alternativas].sort(
                    (a, b) => String(a.ordem).localeCompare(String(b.ordem), "pt-BR", {
                        numeric: true,
                        sensitivity: "base"
                    })
                );

                const alternativasValidas = alternativasOrdenadas.filter(
                    alternativa =>
                        alternativa.texto &&
                        typeof alternativa.correta === "boolean"
                );

                const possuiRespostaCorreta = alternativasValidas.some(
                    alternativa => alternativa.correta === true
                );

                if (alternativasValidas.length < 2 || !possuiRespostaCorreta) {
                    return null;
                }

                return {
                    ...questao,
                    alternativas: alternativasValidas
                };
            })
        );

        questoes = questoesComAlternativas.filter(Boolean);

        if (questoes.length === 0) {
            esconderMensagem();
            mostrarMensagem("As questões encontradas ainda não possuem alternativas suficientes ou uma resposta correta cadastrada.");
            return;
        }

        esconderMensagem();

        progressoArea.hidden = false;
        quizCard.hidden = false;

        carregarQuestao();

    } catch (erro) {
        console.error("Erro ao carregar exercícios:", erro);
        esconderMensagem();
        mostrarMensagem(erro.message || "Não foi possível carregar os exercícios.", true);
    }
}

function carregarQuestao() {
    const questao = questoes[indiceAtual];

    if (!questao) {
        finalizarQuiz();
        return;
    }

    alternativaSelecionada = null;
    respostaConfirmada = false;

    feedbackArea.hidden = true;
    botaoResponder.hidden = false;
    botaoProxima.hidden = true;

    botaoResponder.disabled = false;

    nivelQuestao.textContent = normalizarDificuldade(questao.dificuldade);
    enunciado.textContent = questao.enunciado;

    numeroQuestao.textContent =
        `Questão ${indiceAtual + 1} de ${questoes.length}`;

    const progresso = Math.round(
        (indiceAtual / questoes.length) * 100
    );

    porcentagem.textContent = `${progresso}%`;
    barraProgresso.style.width = `${progresso}%`;

    alternativasArea.innerHTML = "";

    questao.alternativas.forEach(alternativa => {
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "alternativa";

        const letra = document.createElement("span");
        letra.className = "letra-alternativa";
        letra.textContent = alternativa.ordem;

        const texto = document.createElement("span");
        texto.textContent = alternativa.texto;

        botao.appendChild(letra);
        botao.appendChild(texto);

        botao.addEventListener("click", () => {
            selecionarAlternativa(alternativa, botao);
        });

        alternativasArea.appendChild(botao);
    });
}

function selecionarAlternativa(alternativa, botaoSelecionado) {
    if (respostaConfirmada) {
        return;
    }

    alternativaSelecionada = alternativa;

    document.querySelectorAll(".alternativa").forEach(botao => {
        botao.classList.remove("selecionada");
    });

    botaoSelecionado.classList.add("selecionada");
}

function responderQuestao() {
    if (!alternativaSelecionada) {
        alert("Selecione uma alternativa antes de confirmar.");
        return;
    }

    if (respostaConfirmada) {
        return;
    }

    respostaConfirmada = true;

    const questao = questoes[indiceAtual];

    const acertou = alternativaSelecionada.correta === true;

    if (acertou) {
        acertos++;
    } else {
        erros++;
    }

    document.querySelectorAll(".alternativa").forEach(botao => {
        botao.disabled = true;
    });

    const botoes = document.querySelectorAll(".alternativa");

    questao.alternativas.forEach((alternativa, indice) => {
        if (alternativa.correta === true) {
            botoes[indice].classList.add("correta");
        }

        if (
            alternativa.id === alternativaSelecionada.id &&
            !acertou
        ) {
            botoes[indice].classList.add("errada");
        }
    });

    feedbackArea.hidden = false;

    if (acertou) {
        feedbackArea.className = "feedback-area acerto";
        feedbackIcone.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
        feedbackTitulo.textContent = "Muito bem! Você acertou.";
        feedbackTitulo.style.color = "#28a36a";
        feedbackTexto.textContent = "Continue assim! Você selecionou a alternativa correta.";
    } else {
        const alternativaCorreta = questao.alternativas.find(
            alternativa => alternativa.correta === true
        );

        feedbackArea.className = "feedback-area erro";
        feedbackIcone.innerHTML = '<i class="fa-solid fa-circle-xmark"></i>';
        feedbackTitulo.textContent = "Não foi dessa vez!";
        feedbackTitulo.style.color = "#e45b65";

        feedbackTexto.textContent =
            `A resposta correta é a alternativa ${alternativaCorreta.ordem}. ${alternativaCorreta.texto}`;
    }

    botaoResponder.hidden = true;
    botaoProxima.hidden = false;

    botaoProxima.innerHTML =
        indiceAtual === questoes.length - 1
            ? 'Ver resultado <i class="fa-solid fa-trophy"></i>'
            : 'Próxima questão <i class="fa-solid fa-arrow-right"></i>';
}

function proximaQuestao() {
    indiceAtual++;

    if (indiceAtual >= questoes.length) {
        finalizarQuiz();
        return;
    }

    carregarQuestao();
}

function finalizarQuiz() {
    quizCard.hidden = true;
    progressoArea.hidden = true;
    resultadoCard.hidden = false;

    const total = questoes.length;
    const aproveitamento = total > 0
        ? Math.round((acertos / total) * 100)
        : 0;

    resultadoAcertos.textContent = acertos;
    resultadoErros.textContent = erros;
    resultadoPorcentagem.textContent = `${aproveitamento}%`;

    resultadoCard.scrollIntoView({
        behavior: "smooth",
        block: "center"
    });
}

function refazerQuiz() {
    indiceAtual = 0;
    acertos = 0;
    erros = 0;
    alternativaSelecionada = null;
    respostaConfirmada = false;

    resultadoCard.hidden = true;
    progressoArea.hidden = false;
    quizCard.hidden = false;

    carregarQuestao();

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

botaoResponder.addEventListener("click", responderQuestao);
botaoProxima.addEventListener("click", proximaQuestao);
botaoRefazer.addEventListener("click", refazerQuiz);

carregarDados();
