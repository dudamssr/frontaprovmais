
const formLogin = document.getElementById("formLogin");
const email = document.getElementById("email");
const senha = document.getElementById("senha");
const mensagem = document.getElementById("mensagem");
const mostrarSenha = document.getElementById("mostrarSenha");

const API = "http://localhost:3000";

// MOSTRAR OU OCULTAR SENHA
if (mostrarSenha) {
    mostrarSenha.addEventListener("click", function () {

        if (senha.type === "password") {
            senha.type = "text";
            mostrarSenha.textContent = "Ocultar";
        } else {
            senha.type = "password";
            mostrarSenha.textContent = "Mostrar";
        }

    });
}

// LOGIN TRADICIONAL
if (formLogin) {

    formLogin.addEventListener("submit", async function (event) {

        event.preventDefault();

        const emailValor = email.value.trim();
        const senhaValor = senha.value;

        if (!validarEmail(emailValor)) {
            mostrarMensagem("Digite um e-mail válido.", "erro");
            email.focus();
            return;
        }

        if (senhaValor.length < 6) {
            mostrarMensagem(
                "A senha deve ter pelo menos 6 caracteres.",
                "erro"
            );

            senha.focus();
            return;
        }

        try {

            mostrarMensagem("Verificando seus dados...", "normal");

            const resposta = await fetch(`${API}/usuario/login`, {
                method: "POST",

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify({
                    email: emailValor,
                    senha: senhaValor
                })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {

                mostrarMensagem(
                    dados.erro ||
                    dados.mensagem ||
                    "Falha ao realizar login.",
                    "erro"
                );

                return;
            }

            if (!dados.token || !dados.usuario) {

                mostrarMensagem(
                    "Dados de autenticação incompletos.",
                    "erro"
                );

                return;
            }

            salvarSessao(dados);

            mostrarMensagem(
                "Login realizado com sucesso!",
                "sucesso"
            );

            setTimeout(() => {
                window.location.href = "inicio.html";
            }, 500);

        } catch (erro) {

            console.error("Erro na requisição:", erro);

            mostrarMensagem(
                "Não foi possível conectar ao servidor.",
                "erro"
            );

        }

    });

}

// SALVAR DADOS DA SESSÃO
function salvarSessao(dados) {

    localStorage.setItem("token", dados.token);

    localStorage.setItem(
        "nomeUsuario",
        dados.usuario.nome || "Usuário"
    );

    localStorage.setItem(
        "nome",
        dados.usuario.nome || "Usuário"
    );

    localStorage.setItem(
        "usuarioId",
        dados.usuario.id || ""
    );

    localStorage.setItem(
        "emailUsuario",
        dados.usuario.email || ""
    );

}

// VALIDAR E-MAIL
function validarEmail(email) {

    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    return regex.test(email);

}

// EXIBIR MENSAGENS
function mostrarMensagem(texto, tipo) {

    if (!mensagem) return;

    mensagem.textContent = texto;

    if (tipo === "erro") {

        mensagem.style.color = "#dc3545";

    } else if (tipo === "sucesso") {

        mensagem.style.color = "#198754";

    } else {

        mensagem.style.color = "#6d7787";

    }

}
