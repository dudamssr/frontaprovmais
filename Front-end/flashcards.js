
const API = "http://localhost:3000";

const token = localStorage.getItem("token");
const usuarioId = localStorage.getItem("usuarioId");

let flashcards = [];
let filtroAtual = "todas";
let materiaAtual = "todas";

const gradeCards = document.getElementById("gradeCards");
const semCards = document.getElementById("semCards");

const totalCards = document.getElementById("totalCards");
const aprendidosCards = document.getElementById("aprendidosCards");
const pendentesCards = document.getElementById("pendentesCards");

const filtroMateria = document.getElementById("filtroMateria");

const chaveFavoritos = `flashcardsFavoritos_${usuarioId}`;
const chaveAprendidos = `flashcardsAprendidos_${usuarioId}`;

let favoritos = JSON.parse(localStorage.getItem(chaveFavoritos) || "[]");
let aprendidos = JSON.parse(localStorage.getItem(chaveAprendidos) || "[]");

function escapar(texto) {
    return String(texto ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[caractere]);
}

async function carregarNomeUsuario() {
    const nomeElemento = document.getElementById("nomeUsuario");

    if (!nomeElemento) return;

    nomeElemento.textContent =
        localStorage.getItem("nomeUsuario") ||
        localStorage.getItem("nome") ||
        "Estudante";

    try {
        const resposta = await fetch(`${API}/usuario/buscar/${usuarioId}`, {
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!resposta.ok) return;

        const dados = await resposta.json();
        const nome = dados.nome || dados.usuario?.nome;

        if (nome) {
            nomeElemento.textContent = nome;
            localStorage.setItem("nomeUsuario", nome);
        }
    } catch (erro) {
        console.error("Erro ao carregar nome:", erro);
    }
}

function obterMateria(card) {
    return card.conteudo?.materia?.nome ||
        card.conteudo?.materia?.titulo ||
        "Sem matéria";
}

async function carregarFlashcards() {
    try {
        gradeCards.innerHTML = "<p>Carregando flashcards...</p>";

        const resposta = await fetch(`${API}/flashcards/listar`, {
            method: "GET",
            headers: {
                Authorization: `Bearer ${token}`
            }
        });

        if (!resposta.ok) {
            throw new Error(`Erro ao buscar flashcards: ${resposta.status}`);
        }

        const dados = await resposta.json();

        flashcards = Array.isArray(dados)
            ? dados
            : dados.flashcards || [];

        atualizarMaterias();
        atualizarEstatisticas();
        renderizarFlashcards();

    } catch (erro) {
        console.error("Erro ao carregar flashcards:", erro);

        gradeCards.innerHTML = "";

        semCards.style.display = "block";
        semCards.querySelector("h2").textContent =
            "Não foi possível carregar os flashcards";

        semCards.querySelector("p").textContent =
            "Verifique se o servidor está funcionando e confira a rota de listagem.";
    }
}

function atualizarMaterias() {
    const materias = [...new Set(flashcards.map(obterMateria))].sort();

    filtroMateria.innerHTML =
        '<option value="todas">Todas as matérias</option>';

    materias.forEach(materia => {
        const option = document.createElement("option");
        option.value = materia;
        option.textContent = materia;
        filtroMateria.appendChild(option);
    });
}

function atualizarEstatisticas() {
    const total = flashcards.length;

    const quantidadeAprendidos = flashcards.filter(card =>
        aprendidos.includes(Number(card.id))
    ).length;

    totalCards.textContent = total;
    aprendidosCards.textContent = quantidadeAprendidos;
    pendentesCards.textContent = total - quantidadeAprendidos;
}

function obterFlashcardsFiltrados() {
    return flashcards.filter(card => {
        const id = Number(card.id);
        const materia = obterMateria(card);

        const ehFavorito = favoritos.includes(id);
        const foiAprendido = aprendidos.includes(id);

        const correspondeFiltro =
            filtroAtual === "todas" ||
            (filtroAtual === "pendentes" && !foiAprendido) ||
            (filtroAtual === "favoritas" && ehFavorito);

        const correspondeMateria =
            materiaAtual === "todas" ||
            materia === materiaAtual;

        return correspondeFiltro && correspondeMateria;
    });
}

function renderizarFlashcards() {
    const lista = obterFlashcardsFiltrados();

    gradeCards.innerHTML = "";

    if (lista.length === 0) {
        semCards.style.display = "block";
        semCards.querySelector("h2").textContent =
            "Nenhum flashcard encontrado";

        semCards.querySelector("p").textContent =
            "Tente alterar os filtros para encontrar outros flashcards.";

        atualizarEstatisticas();
        return;
    }

    semCards.style.display = "none";

    lista.forEach(card => {
        const id = Number(card.id);
        const favorito = favoritos.includes(id);
        const aprendido = aprendidos.includes(id);

        const materia = escapar(obterMateria(card));
        const pergunta = escapar(card.pergunta);
        const resposta = escapar(card.resposta);

        const wrapper = document.createElement("article");
        wrapper.className = "card-wrapper";

        wrapper.innerHTML = `
            <div class="flashcard ${aprendido ? "aprendido" : ""}" tabindex="0" role="button" aria-label="Virar flashcard">
                <div class="card-inner">

                    <div class="card-face card-frente">
                        <span class="materia">${materia}</span>

                        <button class="btn-favorito ${favorito ? "favorito" : ""}"
                            data-acao="favoritar"
                            type="button"
                            aria-label="Favoritar flashcard">
                            <i class="${favorito ? "fa-solid" : "fa-regular"} fa-star"></i>
                        </button>

                        <div class="pergunta">${pergunta}</div>

                        <span class="instrucao">
                            <i class="fa-solid fa-rotate"></i>
                            Clique para revelar a resposta
                        </span>
                    </div>

                    <div class="card-face card-verso">
                        <span class="materia">${materia}</span>

                        <div class="resposta">${resposta}</div>

                        <span class="instrucao">
                            <i class="fa-solid fa-rotate-left"></i>
                            Clique para voltar à pergunta
                        </span>
                    </div>

                </div>
            </div>

            <button class="botao-aprendido ${aprendido ? "aprendido" : ""}"
                data-acao="aprender"
                type="button">
                <i class="fa-solid fa-circle-check"></i>
                ${aprendido ? "Aprendido" : "Marcar como aprendido"}
            </button>
        `;

        wrapper.dataset.id = id;
        gradeCards.appendChild(wrapper);
    });

    atualizarEstatisticas();
}

function salvarFavoritos() {
    localStorage.setItem(chaveFavoritos, JSON.stringify(favoritos));
}

function salvarAprendidos() {
    localStorage.setItem(chaveAprendidos, JSON.stringify(aprendidos));
}

function virarCartao(cartao) {
    cartao.classList.toggle("virado");
}

gradeCards.addEventListener("click", function(event) {
    const botao = event.target.closest("button[data-acao]");

    if (botao) {
        const wrapper = botao.closest(".card-wrapper");
        const id = Number(wrapper.dataset.id);
        const acao = botao.dataset.acao;

        if (acao === "favoritar") {
            favoritos = favoritos.includes(id)
                ? favoritos.filter(item => item !== id)
                : [...favoritos, id];

            salvarFavoritos();
            renderizarFlashcards();
            return;
        }

        if (acao === "aprender") {
            aprendidos = aprendidos.includes(id)
                ? aprendidos.filter(item => item !== id)
                : [...aprendidos, id];

            salvarAprendidos();
            renderizarFlashcards();
            return;
        }
    }

    const cartao = event.target.closest(".flashcard");

    if (cartao) {
        virarCartao(cartao);
    }
});

gradeCards.addEventListener("keydown", function(event) {
    const cartao = event.target.closest(".flashcard");

    if (!cartao || (event.key !== "Enter" && event.key !== " ")) return;

    event.preventDefault();
    virarCartao(cartao);
});

document.querySelectorAll(".filtro").forEach(botao => {
    botao.addEventListener("click", function() {
        document.querySelectorAll(".filtro").forEach(item => {
            item.classList.remove("ativo");
        });

        this.classList.add("ativo");
        filtroAtual = this.dataset.filtro;

        renderizarFlashcards();
    });
});

filtroMateria.addEventListener("change", function() {
    materiaAtual = this.value;
    renderizarFlashcards();
});

const btnSair = document.getElementById("btnSair");

if (btnSair) {
    btnSair.addEventListener("click", function() {
        localStorage.removeItem("token");
        localStorage.removeItem("usuarioId");
        localStorage.removeItem("nomeUsuario");
        localStorage.removeItem("nome");
        localStorage.removeItem("emailUsuario");

        window.location.href = "login.html";
    });
}

document.addEventListener("DOMContentLoaded", async function() {
    if (!token || !usuarioId) {
        window.location.href = "login.html";
        return;
    }

    await carregarNomeUsuario();
    await carregarFlashcards();
});
