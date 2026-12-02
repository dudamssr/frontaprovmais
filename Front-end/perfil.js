
document.addEventListener("DOMContentLoaded", async () => {
    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    const API_URL = "http://localhost:3000";

    function buscarUsuarioId(usuario) {
        return usuario.id ||
            usuario.usuarioId ||
            localStorage.getItem("usuarioId") ||
            localStorage.getItem("id");
    }

    function obterRegistroEstudo() {
        const usuarioId =
            localStorage.getItem("usuarioId") ||
            localStorage.getItem("id") ||
            localStorage.getItem("email") ||
            localStorage.getItem("nomeUsuario") ||
            "usuario";

        const registro = localStorage.getItem(`aprovTempoEstudo_${usuarioId}`);

        if (!registro) return {};

        try {
            return JSON.parse(registro);
        } catch {
            return {};
        }
    }

    function calcularTempoTotal() {
        const registro = obterRegistroEstudo();

        const totalSegundos = Object.values(registro).reduce((total, valor) => {
            return total + (Number(valor) || 0);
        }, 0);

        const horas = Math.floor(totalSegundos / 3600);
        const minutos = Math.floor((totalSegundos % 3600) / 60);

        if (horas > 0) {
            return `${horas}h ${minutos}min`;
        }

        return `${minutos}min`;
    }

    function atualizarTempoEstudo() {
        const elemento = document.getElementById("tempoEstudo");

        if (elemento) {
            elemento.textContent = calcularTempoTotal();
        }
    }

    function atualizarResumo(usuario) {
        const questoes = Number(usuario.questoesResolvidas) || 0;
        const acertos = Number(usuario.taxaAcertos) || 0;

        const meta = Number(usuario.metaQuestoes) || 0;

        const progresso = meta > 0
            ? Math.min(100, Math.round((questoes / meta) * 100))
            : 0;

        const elementoQuestoes = document.getElementById("questoesResolvidas");
        const elementoAcertos = document.getElementById("taxaAcertos");
        const elementoProgresso = document.getElementById("progresso");
        const elementoMeta = document.getElementById("metaQuestoes");

        if (elementoQuestoes) {
            elementoQuestoes.textContent = questoes;
        }

        if (elementoAcertos) {
            elementoAcertos.textContent = `${acertos}%`;
        }

        if (elementoProgresso) {
            elementoProgresso.textContent = `${progresso}%`;
        }

        if (elementoMeta) {
            elementoMeta.textContent = meta;
        }

        atualizarTempoEstudo();
    }

    try {
        const resposta = await fetch(`${API_URL}/perfil`, {
            method: "GET",
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            }
        });

        if (resposta.status === 401 || resposta.status === 403) {
            localStorage.clear();
            window.location.href = "login.html";
            return;
        }

        if (!resposta.ok) {
            throw new Error("Erro ao carregar os dados do perfil.");
        }

        const usuario = await resposta.json();

        const nomeExibicao = usuario.nome || "Usuário";
        const emailExibicao = usuario.email || "seuemail@email.com";

        const dataFormatada = usuario.dataCadastro
            ? new Date(usuario.dataCadastro).toLocaleDateString("pt-BR")
            : "--/--/----";

        const preencher = (id, valor) => {
            const elemento = document.getElementById(id);

            if (elemento) {
                elemento.textContent = valor;
            }
        };

        preencher("nomeUsuario", nomeExibicao);
        preencher("nomePerfilBanner", nomeExibicao);
        preencher("emailPerfilBanner", emailExibicao);
        preencher("perfilNome", nomeExibicao);
        preencher("perfilEmail", emailExibicao);
        preencher("dataBanner", dataFormatada);
        preencher("dataCadastro", dataFormatada);
        preencher("pontosTotais", usuario.pontos || 0);
        preencher("materiasFavoritas", usuario.materiasFavoritas ?? 0);

        atualizarResumo(usuario);

    } catch (erro) {
        console.error("Erro ao carregar perfil:", erro);
    }

    // Atualiza o tempo de estudo enquanto o perfil estiver aberto.
    atualizarTempoEstudo();
    setInterval(atualizarTempoEstudo, 5000);

    const botaoEditar = document.getElementById("botaoEditar");

    if (botaoEditar) {
        botaoEditar.addEventListener("click", () => {
            alert("Modo de edição de perfil em desenvolvimento.");
        });
    }

    const notificacoes = document.getElementById("notificacoes");

    if (notificacoes) {
        notificacoes.addEventListener("change", function () {
            console.log(
                this.checked
                    ? "Notificações ativadas"
                    : "Notificações desativadas"
            );
        });
    }

    const sair = () => {
        localStorage.clear();
        window.location.href = "login.html";
    };

    const botaoSair = document.getElementById("botaoSair");

    if (botaoSair) {
        botaoSair.addEventListener("click", sair);
    }
});
