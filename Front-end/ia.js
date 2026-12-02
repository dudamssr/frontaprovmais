
document.addEventListener("DOMContentLoaded", () => {

    const chatContainer = document.getElementById("chatContainer");
    const inputDuvida = document.getElementById("inputDuvida");
    const btnEnviar = document.getElementById("btnEnviar");
    const elNome = document.getElementById("nomeUsuario");
    const botaoSair = document.getElementById("botaoSair");

    // ==========================================
    // IDENTIFICAÇÃO DO USUÁRIO
    // ==========================================

    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    const nomeUsuario =
        localStorage.getItem("nomeUsuario") ||
        localStorage.getItem("nome");

    if (elNome) {
        elNome.textContent = nomeUsuario || "Estudante";
    }

    // ==========================================
    // SAIR DO SISTEMA
    // ==========================================

    if (botaoSair) {
        botaoSair.addEventListener("click", () => {
            localStorage.removeItem("token");
            localStorage.removeItem("nomeUsuario");
            localStorage.removeItem("nome");
            localStorage.removeItem("usuarioId");
            localStorage.removeItem("emailUsuario");

            window.location.href = "login.html";
        });
    }

    if (!chatContainer || !inputDuvida || !btnEnviar) {
        console.error("Elementos do chat não encontrados.");
        return;
    }

    // ==========================================
    // FORMATAR RESPOSTA DA IA
    // ==========================================

    function formatarResposta(texto) {

        if (typeof texto !== "string") {
            return "<p>Não foi possível interpretar a resposta da IA.</p>";
        }

        if (!window.marked || !window.DOMPurify) {
            return "<p>Não foi possível carregar a formatação da resposta.</p>";
        }

        texto = texto.replace(/\r\n/g, "\n").trim();

        const html = window.marked.parse(texto, {
            gfm: true,
            breaks: false
        });

        return window.DOMPurify.sanitize(html, {
            USE_PROFILES: {
                html: true
            }
        });
    }

    // ==========================================
    // RENDERIZAR FÓRMULAS MATEMÁTICAS
    // ==========================================

    async function renderizarMatematica(elemento) {

        if (!window.MathJax || !window.MathJax.typesetPromise) {
            return;
        }

        try {

            if (window.MathJax.startup?.promise) {
                await window.MathJax.startup.promise;
            }

            await window.MathJax.typesetPromise([elemento]);

        } catch (erro) {
            console.error("Erro ao renderizar fórmulas:", erro);
        }
    }

    // ==========================================
    // ENVIAR DÚVIDA PARA O BACKEND
    // ==========================================

    async function enviarMensagem() {

        const textoDuvida = inputDuvida.value.trim();

        if (!textoDuvida || btnEnviar.disabled) {
            return;
        }

        adicionarMensagem(textoDuvida, "usuario");

        inputDuvida.value = "";

        const idCarregamento = adicionarMensagem(
            "Pensando na resposta...",
            "ia carregando"
        );

        btnEnviar.disabled = true;

        try {

            const resposta = await fetch("http://localhost:3000/ia/duvida", {

                method: "POST",

                headers: {
                    "Content-Type": "application/json",
                    "Authorization": `Bearer ${token}`
                },

                body: JSON.stringify({
                    duvida: textoDuvida
                })

            });

            const dados = await resposta.json();

            removerMensagem(idCarregamento);

            if (!resposta.ok) {

                adicionarMensagem(
                    dados.erro ||
                    dados.mensagem ||
                    "Não foi possível consultar a IA.",
                    "ia"
                );

                console.error("Erro retornado pelo backend:", dados);

                return;
            }

            if (dados.resposta) {

                adicionarMensagem(dados.resposta, "ia");

            } else {

                adicionarMensagem(
                    "A IA não retornou uma resposta válida.",
                    "ia"
                );

            }

        } catch (erro) {

            removerMensagem(idCarregamento);

            adicionarMensagem(
                "Não foi possível conectar ao servidor. Verifique se o backend está funcionando.",
                "ia"
            );

            console.error("Erro ao enviar pergunta:", erro);

        } finally {

            btnEnviar.disabled = false;

            chatContainer.scrollTop = chatContainer.scrollHeight;

            inputDuvida.focus();

        }
    }

    // ==========================================
    // ADICIONAR MENSAGENS AO CHAT
    // ==========================================

    function adicionarMensagem(texto, tipo) {

        const divMsg = document.createElement("div");

        const idUnico = "msg-" + Date.now() + Math.random();

        divMsg.id = idUnico;
        divMsg.className = `mensagem ${tipo}`;

        const avatar = document.createElement("div");
        avatar.className = "avatar-msg";

        const icone = document.createElement("i");

        if (tipo.includes("usuario")) {
            icone.className = "fa-solid fa-user";
        } else {
            icone.className = "fa-solid fa-wand-magic-sparkles";
        }

        avatar.appendChild(icone);

        const balao = document.createElement("div");
        balao.className = "balao-msg";

        if (tipo.includes("ia") && !tipo.includes("carregando")) {

            balao.classList.add("resposta-ia");
            balao.innerHTML = formatarResposta(texto);

        } else {

            balao.textContent = texto;

        }

        divMsg.appendChild(avatar);
        divMsg.appendChild(balao);

        chatContainer.appendChild(divMsg);

        if (tipo.includes("ia") && !tipo.includes("carregando")) {
            renderizarMatematica(balao);
        }

        chatContainer.scrollTop = chatContainer.scrollHeight;

        return idUnico;
    }

    // ==========================================
    // REMOVER MENSAGEM
    // ==========================================

    function removerMensagem(id) {

        const elemento = document.getElementById(id);

        if (elemento) {
            elemento.remove();
        }
    }

    // ==========================================
    // EVENTOS
    // ==========================================

    btnEnviar.addEventListener("click", enviarMensagem);

    inputDuvida.addEventListener("keydown", (e) => {

        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            enviarMensagem();
        }

    });

});
