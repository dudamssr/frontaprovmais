
const API = "http://localhost:3000";

const parametros = new URLSearchParams(window.location.search);

const materiaId = Number(parametros.get("materia"));
const conteudoId = Number(parametros.get("conteudo"));

const nomeUsuario = localStorage.getItem("nomeUsuario") ||
    localStorage.getItem("nome") ||
    "Usuário";

document.getElementById("nomeUsuario").textContent = nomeUsuario;

const icones = {
    "Matemática": "fa-calculator",
    "Português": "fa-book-open",
    "Literatura": "fa-feather",
    "História": "fa-landmark",
    "Geografia": "fa-earth-americas",
    "Biologia": "fa-dna",
    "Física": "fa-atom",
    "Química": "fa-flask",
    "Filosofia": "fa-brain",
    "Sociologia": "fa-people-group",
    "Inglês": "fa-language",
    "Redação": "fa-pen-nib"
};

const areas = {
    "Matemática": "Matemática",
    "Português": "Linguagens",
    "Literatura": "Linguagens",
    "História": "Ciências Humanas",
    "Geografia": "Ciências Humanas",
    "Biologia": "Ciências da Natureza",
    "Física": "Ciências da Natureza",
    "Química": "Ciências da Natureza",
    "Filosofia": "Ciências Humanas",
    "Sociologia": "Ciências Humanas",
    "Inglês": "Linguagens",
    "Redação": "Linguagens"
};

let materiaAtual = null;
let conteudoAtual = null;

const botaoConcluir = document.getElementById("botaoConcluir");
const botaoPraticar = document.getElementById("botaoPraticar");
const mensagemErro = document.getElementById("mensagemErro");

function mostrarErro(mensagem) {
    mensagemErro.textContent = mensagem;
    mensagemErro.hidden = false;

    document.getElementById("tituloConteudo").textContent =
        "Não foi possível carregar o conteúdo";

    document.getElementById("descricaoConteudo").textContent =
        "Confira a conexão com o servidor e tente novamente.";

    document.getElementById("textoResumo").textContent = mensagem;

    botaoConcluir.disabled = true;
    botaoPraticar.disabled = true;
}

async function buscarDados(url) {
    const resposta = await fetch(url);

    if (!resposta.ok) {
        throw new Error(`Erro ${resposta.status} ao acessar ${url}`);
    }

    const dados = await resposta.json();

    if (dados && dados.data) {
        return dados.data;
    }

    return dados;
}

async function carregarConteudo() {
    try {
        if (!materiaId || !conteudoId) {
            throw new Error("Os identificadores da matéria e do conteúdo não foram encontrados no endereço.");
        }

        document.getElementById("linkVoltarMateria").href =
            `materia.html?id=${materiaId}`;

        const materia = await buscarDados(
            `${API}/materia/buscar/${materiaId}`
        );

        const conteudo = await buscarDados(
            `${API}/conteudo/buscar/${conteudoId}`
        );

        materiaAtual = Array.isArray(materia) ? materia[0] : materia;
        conteudoAtual = Array.isArray(conteudo) ? conteudo[0] : conteudo;

        if (!materiaAtual || !conteudoAtual) {
            throw new Error("A matéria ou o conteúdo não foram encontrados.");
        }

        mostrarMateria();
        mostrarConteudo();

        botaoConcluir.disabled = false;

        verificarConclusao();

    } catch (erro) {
        console.error("ERRO AO CARREGAR CONTEÚDO:", erro);
        mostrarErro(erro.message || "Ocorreu um erro ao carregar os dados.");
    }
}

function mostrarMateria() {
    const nome = materiaAtual.nome || materiaAtual.titulo || "Matéria";

    const icone = icones[nome] || "fa-book";
    const area = areas[nome] || "Estudos";

    document.getElementById("iconeConteudo").innerHTML =
        `<i class="fa-solid ${icone}"></i>`;

    document.getElementById("areaConteudo").textContent = area;
    document.getElementById("nomeMateria").textContent = nome;
}

function mostrarConteudo() {
    const titulo = conteudoAtual.titulo || "Conteúdo";
    const descricao = conteudoAtual.descricao || "";
    const resumo = conteudoAtual.resumo ||
        conteudoAtual.descricao ||
        "Este conteúdo ainda não possui um resumo cadastrado.";

    document.getElementById("tituloConteudo").textContent = titulo;
    document.getElementById("descricaoConteudo").textContent =
        descricao || "Estude este assunto e revise os principais conceitos.";

    document.getElementById("textoResumo").textContent = resumo;
}

function chaveConclusao() {
    return `conteudoConcluido:${materiaId}:${conteudoId}`;
}

function verificarConclusao() {
    const concluido = localStorage.getItem(chaveConclusao()) === "true";

    if (concluido) {
        botaoConcluir.classList.add("concluido");

        botaoConcluir.innerHTML = `
            <i class="fa-solid fa-circle-check"></i>
            Conteúdo concluído
        `;

        botaoPraticar.disabled = false;
    }
}

botaoConcluir.addEventListener("click", function () {
    if (!conteudoAtual) {
        return;
    }

    localStorage.setItem(chaveConclusao(), "true");

    this.classList.add("concluido");

    this.innerHTML = `
        <i class="fa-solid fa-circle-check"></i>
        Conteúdo concluído
    `;

    botaoPraticar.disabled = false;
});

botaoPraticar.addEventListener("click", function () {
    if (this.disabled || !conteudoAtual) {
        return;
    }

    window.location.href =
        `exercicios.html?materia=${materiaId}&conteudo=${conteudoId}`;
});

document.getElementById("botaoSair").addEventListener("click", function () {
    localStorage.removeItem("nomeUsuario");
    localStorage.removeItem("nome");

    window.location.href = "login.html";
});

carregarConteudo();
