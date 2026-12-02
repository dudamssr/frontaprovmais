
const API_URL = "http://localhost:3000";

const token = localStorage.getItem("token");

if (!token) {
    window.location.href = "login.html";
}

const nomeUsuario =
    localStorage.getItem("nomeUsuario") ||
    localStorage.getItem("nome") ||
    "Usuário";

const elementoNome = document.getElementById("nomeUsuario");

if (elementoNome) {
    elementoNome.textContent = nomeUsuario;
}

const botaoSair = document.getElementById("botaoSair");

if (botaoSair) {
    botaoSair.addEventListener("click", () => {
        localStorage.clear();
        window.location.href = "login.html";
    });
}

const gradeMaterias = document.getElementById("gradeMaterias");
const buscarMateria = document.getElementById("buscarMateria");
const filtroStatus = document.getElementById("filtroStatus");
const filtrosArea = document.getElementById("filtrosArea");

let materias = [];
let conteudos = [];
let areaAtual = "todas";

let concluidos = JSON.parse(
    localStorage.getItem("aprovConteudosConcluidos") || "[]"
);

async function buscarAPI(url) {
    const resposta = await fetch(`${API_URL}${url}`);
    const dados = await resposta.json().catch(() => ({}));

    if (!resposta.ok) {
        throw new Error(
            dados.erro || "Não foi possível carregar os dados."
        );
    }

    return dados;
}

function escaparHTML(valor) {
    return String(valor ?? "").replace(/[&<>"']/g, caractere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[caractere]);
}

function identificarArea(nome) {
    const materia = (nome || "").toLowerCase();

    if (
        ["português", "portugues", "literatura", "inglês",
         "ingles", "espanhol", "artes", "educação física",
         "educacao fisica"].some(item => materia.includes(item))
    ) {
        return "Linguagens";
    }

    if (
        ["história", "historia", "geografia",
         "filosofia", "sociologia"].some(item => materia.includes(item))
    ) {
        return "Humanas";
    }

    if (
        ["biologia", "química", "quimica",
         "física", "fisica"].some(item => materia.includes(item))
    ) {
        return "Natureza";
    }

    if (
        materia.includes("matemática") ||
        materia.includes("matematica")
    ) {
        return "Matemática";
    }

    return "Natureza";
}

function identificarIcone(nome) {
    const materia = (nome || "").toLowerCase();

    if (materia.includes("matemática") || materia.includes("matematica")) {
        return "fa-calculator";
    }

    if (
        materia.includes("português") ||
        materia.includes("portugues") ||
        materia.includes("literatura")
    ) {
        return "fa-book-open";
    }

    if (materia.includes("biologia")) return "fa-dna";

    if (materia.includes("química") || materia.includes("quimica")) {
        return "fa-flask";
    }

    if (materia.includes("física") || materia.includes("fisica")) {
        return "fa-atom";
    }

    if (materia.includes("história") || materia.includes("historia")) {
        return "fa-landmark";
    }

    if (materia.includes("geografia")) return "fa-earth-americas";

    if (
        materia.includes("filosofia") ||
        materia.includes("sociologia")
    ) {
        return "fa-brain";
    }

    if (
        materia.includes("inglês") ||
        materia.includes("ingles") ||
        materia.includes("espanhol")
    ) {
        return "fa-language";
    }

    return "fa-book";
}

function identificarCor(area) {
    const cores = {
        Linguagens: "azul",
        Humanas: "roxo",
        Natureza: "verde",
        Matemática: "laranja"
    };

    return cores[area] || "azul";
}

function estaConcluido(conteudo) {
    const id = Number(conteudo.id);
    const materiaId = Number(conteudo.materiaId);

    const concluidoNaLista = concluidos.includes(id);

    const concluidoNaMateria = localStorage.getItem(
        `conteudoConcluido:${materiaId}:${id}`
    ) === "true";

    return concluidoNaLista || concluidoNaMateria;
}

function atualizarResumo() {
    const totalMaterias = document.getElementById("totalMaterias");
    const totalConcluidos = document.getElementById("totalConcluidos");
    const progressoGeral = document.getElementById("progressoGeral");

    const total = conteudos.length;

    const quantidadeConcluida = conteudos.filter(
        conteudo => estaConcluido(conteudo)
    ).length;

    const progresso = total > 0
        ? Math.round((quantidadeConcluida / total) * 100)
        : 0;

    if (totalMaterias) {
        totalMaterias.textContent = materias.length;
    }

    if (totalConcluidos) {
        totalConcluidos.textContent = quantidadeConcluida;
    }

    if (progressoGeral) {
        progressoGeral.textContent = `${progresso}%`;
    }
}

function obterConteudosMateria(id) {
    return conteudos.filter(
        conteudo => Number(conteudo.materiaId) === Number(id)
    );
}

function exibirMaterias() {
    if (!gradeMaterias) return;

    const busca = buscarMateria?.value.trim().toLowerCase() || "";
    const status = filtroStatus?.value || "todas";

    const filtradas = materias.filter(materia => {
        const nome = materia.nome || "";
        const descricao = materia.descricao || "";
        const area = identificarArea(nome);

        const conteudosMateria = obterConteudosMateria(materia.id);

        const correspondeBusca =
            nome.toLowerCase().includes(busca) ||
            descricao.toLowerCase().includes(busca) ||
            conteudosMateria.some(conteudo =>
                `${conteudo.titulo} ${conteudo.resumo || ""}`
                    .toLowerCase()
                    .includes(busca)
            );

        const correspondeArea =
            areaAtual === "todas" || area === areaAtual;

        const concluidosMateria = conteudosMateria.filter(
            conteudo => estaConcluido(conteudo)
        ).length;

        let correspondeStatus = true;

        if (status === "pendentes") {
            correspondeStatus =
                concluidosMateria < conteudosMateria.length;
        }

        if (status === "concluidas") {
            correspondeStatus =
                conteudosMateria.length > 0 &&
                concluidosMateria === conteudosMateria.length;
        }

        return correspondeBusca &&
            correspondeArea &&
            correspondeStatus;
    });

    if (filtradas.length === 0) {
        gradeMaterias.innerHTML = `
            <div class="sem-resultados">
                <i class="fa-solid fa-magnifying-glass"></i>
                <h3>Nenhuma matéria encontrada</h3>
                <p>Tente alterar sua busca ou selecionar outro filtro.</p>
            </div>
        `;
        return;
    }

    gradeMaterias.innerHTML = filtradas.map(materia => {
        const id = Number(materia.id);
        const area = identificarArea(materia.nome);
        const cor = identificarCor(area);
        const icone = identificarIcone(materia.nome);

        const lista = obterConteudosMateria(id);
        const quantidade = lista.length;

        const feitos = lista.filter(
            conteudo => estaConcluido(conteudo)
        ).length;

        const porcentagem = quantidade > 0
            ? Math.round((feitos / quantidade) * 100)
            : 0;

        return `
            <article class="materia-card">

                <div class="materia-card-topo">
                    <div class="icone-materia ${cor}">
                        <i class="fa-solid ${icone}"></i>
                    </div>

                    <span class="area-tag">
                        ${escaparHTML(area)}
                    </span>
                </div>

                <h3>${escaparHTML(materia.nome)}</h3>

                <p>
                    ${escaparHTML(
                        materia.descricao ||
                        "Organize seus estudos e acompanhe sua evolução nesta matéria."
                    )}
                </p>

                <div class="materia-estatisticas">
                    <span>
                        <strong>${quantidade}</strong>
                        ${quantidade === 1 ? "conteúdo" : "conteúdos"}
                    </span>

                    <span>
                        <strong>${porcentagem}%</strong> concluído
                    </span>
                </div>

                <div class="barra-materia">
                    <div style="width: ${porcentagem}%"></div>
                </div>

                <button
                    class="botao-conteudos"
                    type="button"
                    data-abrir-materia="${id}">

                    <span>Ver conteúdos</span>
                    <i class="fa-solid fa-arrow-right"></i>
                </button>

            </article>
        `;
    }).join("");
}

async function iniciarPagina() {
    try {
        if (gradeMaterias) {
            gradeMaterias.innerHTML = `
                <p>Carregando matérias...</p>
            `;
        }

        const [listaMaterias, listaConteudos] = await Promise.all([
            buscarAPI("/materia/listar"),
            buscarAPI("/conteudo/listar")
        ]);

        if (!Array.isArray(listaMaterias)) {
            throw new Error("A lista de matérias retornada é inválida.");
        }

        if (!Array.isArray(listaConteudos)) {
            throw new Error("A lista de conteúdos retornada é inválida.");
        }

        materias = listaMaterias;
        conteudos = listaConteudos;

        atualizarResumo();
        exibirMaterias();

    } catch (erro) {
        console.error("Erro ao iniciar matérias:", erro);

        if (gradeMaterias) {
            gradeMaterias.innerHTML = `
                <div class="sem-resultados">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    <h3>Não foi possível carregar as matérias</h3>
                    <p>
                        Confira se o backend está funcionando
                        na porta 3000 e tente novamente.
                    </p>
                </div>
            `;
        }
    }
}

if (buscarMateria) {
    buscarMateria.addEventListener("input", exibirMaterias);
}

if (filtroStatus) {
    filtroStatus.addEventListener("change", exibirMaterias);
}

if (filtrosArea) {
    filtrosArea.addEventListener("click", evento => {
        const botao = evento.target.closest("[data-area]");

        if (!botao) return;

        areaAtual = botao.dataset.area;

        filtrosArea.querySelectorAll(".filtro-area").forEach(filtro => {
            filtro.classList.toggle("ativo", filtro === botao);
        });

        exibirMaterias();
    });
}

if (gradeMaterias) {
    gradeMaterias.addEventListener("click", evento => {
        const botao = evento.target.closest("[data-abrir-materia]");

        if (!botao) return;

        const id = botao.dataset.abrirMateria;

        if (!id || id === "undefined" || id === "NaN") {
            console.error("ID da matéria inválido:", id);
            alert("Não foi possível identificar esta matéria.");
            return;
        }

        window.location.href =
            `materia.html?id=${encodeURIComponent(id)}`;
    });
}

iniciarPagina();
