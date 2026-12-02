
const formAdmin = document.getElementById("formAdmin");
const senhaAdmin = document.getElementById("senhaAdmin");
const mostrarSenha = document.getElementById("mostrarSenha");
const mensagem = document.getElementById("mensagem");
const botaoEntrar = document.getElementById("botaoEntrar");

mostrarSenha.addEventListener("click", () => {
    const senhaVisivel = senhaAdmin.type === "text";

    senhaAdmin.type = senhaVisivel ? "password" : "text";

    mostrarSenha.innerHTML = senhaVisivel
        ? '<i class="fa-solid fa-eye"></i>'
        : '<i class="fa-solid fa-eye-slash"></i>';

    mostrarSenha.setAttribute(
        "aria-label",
        senhaVisivel ? "Mostrar senha" : "Ocultar senha"
    );
});

formAdmin.addEventListener("submit", async (event) => {
    event.preventDefault();

    const senha = senhaAdmin.value.trim();

    if (!senha) {
        mensagem.textContent = "Digite o código de administrador.";
        mensagem.className = "mensagem erro";
        return;
    }

    botaoEntrar.disabled = true;
    botaoEntrar.innerHTML = '<span>Verificando...</span>';

    mensagem.textContent = "";
    mensagem.className = "mensagem";

    try {
        const resposta = await fetch("http://localhost:3000/admin/login", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ senha })
        });

        const dados = await resposta.json();

        if (!resposta.ok) {
            mensagem.textContent = dados.mensagem || dados.erro || "Código de administrador incorreto.";
            mensagem.className = "mensagem erro";
            return;
        }

        const token = dados.token || dados.tokenAdmin || dados.jwt;

        if (!token) {
            mensagem.textContent = "O servidor não retornou o token de acesso.";
            mensagem.className = "mensagem erro";
            return;
        }

        sessionStorage.setItem("tokenAdmin", token);

        mensagem.textContent = "Login realizado com sucesso!";
        mensagem.className = "mensagem sucesso";

        window.location.href = "admin-painel.html";

    } catch (erro) {
        console.error("Erro ao fazer login:", erro);

        mensagem.textContent = "Não foi possível conectar ao servidor. Verifique se o backend está rodando.";
        mensagem.className = "mensagem erro";

    } finally {
        botaoEntrar.disabled = false;
        botaoEntrar.innerHTML = '<span>Acessar painel</span><i class="fa-solid fa-arrow-right"></i>';
    }
});
