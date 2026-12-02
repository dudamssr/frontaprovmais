const API = "http://localhost:3000";

const parametros = new URLSearchParams(window.location.search);

const materiaId = Number(
    parametros.get("id") ||
    parametros.get("materia") ||
    parametros.get("materiaId")
);

const nomeUsuario =
    localStorage.getItem("nomeUsuario") ||
    localStorage.getItem("nome") ||
    "Usuário";

const listaConteudos = document.getElementById("listaConteudos");
const semConteudos = document.getElementById("semConteudos");

let conteudos = [];
let filtroAtual = "todos";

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

document.getElementById("nomeUsuario").textContent = nomeUsuario;

async function carregarMateria() {
    try {
        if (!materiaId || !Number.isInteger(materiaId)) {
            throw new Error(
                "ID da matéria não encontrado. Volte para a página de matérias e selecione uma matéria."
            );
        }

        const resposta = await fetch(
            `${API}/materia/buscar/${materiaId}`
        );

        if (!resposta.ok) {
            throw new Error("Não foi possível encontrar essa matéria.");
        }

        const materia = await resposta.json();

        if (!materia || !materia.id) {
            throw new Error("A matéria não foi encontrada no banco de dados.");
        }

        document.getElementById("tituloMateria").textContent =
            materia.nome || "Matéria";

        document.getElementById("descricaoMateria").textContent =
            materia.descricao || "Estude os conteúdos desta matéria.";

        document.getElementById("areaMateria").textContent =
            areas[materia.nome] || "Estudos";

        document.getElementById("iconeMateria").innerHTML = `
            <i class="fa-solid ${icones[materia.nome] || "fa-book"}"></i>
        `;

        await carregarConteudos();

    } catch (erro) {
        console.error("ERRO AO CARREGAR MATÉRIA:", erro);

        listaConteudos.innerHTML = `
            <div class="erro">
                <i class="fa-solid fa-circle-exclamation"></i>
                <h3>Erro ao carregar matéria</h3>
                <p>${erro.message}</p>
                <a href="materias.html">Voltar para matérias</a>
            </div>
        `;

        semConteudos.style.display = "none";
    }
}

async function carregarConteudos() {
    try {
        listaConteudos.innerHTML = `
            <div class="carregando">
                <i class="fa-solid fa-spinner fa-spin"></i>
                <p>Buscando conteúdos...</p>
            </div>
        `;

        const resposta = await fetch(
            `${API}/conteudo/listar?materiaId=${materiaId}`
        );

        if (!resposta.ok) {
            throw new Error("Não foi possível buscar os conteúdos.");
        }

        conteudos = await resposta.json();

        if (!Array.isArray(conteudos)) {
            conteudos = [];
        }

        conteudos.sort((a, b) => {
            return Number(a.ordem) - Number(b.ordem);
        });

        document.getElementById("quantidadeConteudos").textContent =
            conteudos.length;

        atualizarProgresso();
        mostrarConteudos();

    } catch (erro) {
        console.error("ERRO AO CARREGAR CONTEÚDOS:", erro);

        listaConteudos.innerHTML = `
            <div class="erro">
                <i class="fa-solid fa-circle-exclamation"></i>
                <h3>Erro ao carregar conteúdos</h3>
                <p>${erro.message}</p>
                <button onclick="carregarConteudos()">
                    Tentar novamente
                </button>
            </div>
        `;

        semConteudos.style.display = "none";
    }
}

function mostrarConteudos() {
    let lista = [...conteudos];

    if (filtroAtual === "pendente") {
        lista = lista.filter(
            conteudo => !estaConcluido(conteudo.id)
        );
    }

    if (filtroAtual === "concluido") {
        lista = lista.filter(
            conteudo => estaConcluido(conteudo.id)
        );
    }

    listaConteudos.innerHTML = "";

    if (lista.length === 0) {
        semConteudos.style.display = "block";
        return;
    }

    semConteudos.style.display = "none";

    lista.forEach((conteudo, index) => {
        const concluido = estaConcluido(conteudo.id);
        const numero = Number(conteudo.ordem) || index + 1;

        const card = document.createElement("div");
        card.className = "card-conteudo";

        if (concluido) {
            card.classList.add("concluido");
        }

        const numeroCard = document.createElement("div");
        numeroCard.className = "numero";
        numeroCard.textContent = numero;

        const informacoes = document.createElement("div");
        informacoes.className = "card-info";

        const status = document.createElement("div");
        status.className = "status";

        status.innerHTML = concluido
            ? '<i class="fa-solid fa-circle-check"></i> Concluído'
            : '<i class="fa-regular fa-circle"></i> Pendente';

        const titulo = document.createElement("h3");
        titulo.textContent = conteudo.titulo || "Conteúdo sem título";

        const resumo = document.createElement("p");
        resumo.textContent = conteudo.resumo || "Sem descrição disponível.";

        const rodape = document.createElement("div");
        rodape.className = "card-rodape";

        const ordem = document.createElement("span");
        ordem.className = "ordem";
        ordem.textContent = `Conteúdo ${numero}`;

        const botao = document.createElement("button");
        botao.className = "botao-estudar";
        botao.innerHTML = `
            ${concluido ? "Revisar" : "Estudar"}
            <i class="fa-solid fa-arrow-right"></i>
        `;

        botao.addEventListener("click", () => {
            window.location.href =
                `conteudo.html?materia=${materiaId}&conteudo=${conteudo.id}`;
        });

        rodape.appendChild(ordem);
        rodape.appendChild(botao);

        informacoes.appendChild(status);
        informacoes.appendChild(titulo);
        informacoes.appendChild(resumo);
        informacoes.appendChild(rodape);

        card.appendChild(numeroCard);
        card.appendChild(informacoes);

        listaConteudos.appendChild(card);
    });
}

function estaConcluido(conteudoId) {
    return localStorage.getItem(
        `conteudoConcluido:${materiaId}:${conteudoId}`
    ) === "true";
}

function atualizarProgresso() {
    const total = conteudos.length;

    const concluidos = conteudos.filter(
        conteudo => estaConcluido(conteudo.id)
    ).length;

    const porcentagem = total > 0
        ? Math.round((concluidos / total) * 100)
        : 0;

    document.getElementById("porcentagemProgresso").textContent =
        `${porcentagem}%`;

    document.getElementById("barraProgresso").style.width =
        `${porcentagem}%`;
}

document.querySelectorAll(".filtro").forEach(botao => {
    botao.addEventListener("click", () => {
        document.querySelectorAll(".filtro").forEach(item => {
            item.classList.remove("ativo");
        });

        botao.classList.add("ativo");

        filtroAtual = botao.dataset.filtro;

        mostrarConteudos();
    });
});

document.getElementById("botaoSair").addEventListener("click", () => {
    localStorage.removeItem("nomeUsuario");
    localStorage.removeItem("nome");

    window.location.href = "login.html";
});

carregarMateria();