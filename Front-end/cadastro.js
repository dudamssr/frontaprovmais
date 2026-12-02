const API_URL = "http://localhost:3000/usuario/adicionar";
const PAGINA_INICIAL = "inicio.html"; 

const formCadastro = document.getElementById("formCadastro");
const nome = document.getElementById("nome");
const email = document.getElementById("email");
const senha = document.getElementById("senha");
const confirmarSenha = document.getElementById("confirmarSenha");
const mensagem = document.getElementById("mensagem");
const mostrarSenha = document.getElementById("mostrarSenha");
const btnCadastrar = document.getElementById("btnCadastrar");


if (mostrarSenha && senha) {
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


if (formCadastro) {
    formCadastro.addEventListener("submit", async function (event) {
        event.preventDefault();

        const nomeValor = nome ? nome.value.trim() : "";
        const emailValor = email ? email.value.trim() : "";
        const senhaValor = senha ? senha.value : "";
        const confirmarSenhaValor = confirmarSenha ? confirmarSenha.value : "";


        if (nomeValor.length < 3) {
            mostrarMensagem("Digite seu nome completo.", "erro");
            if (nome) nome.focus();
            return;
        }

        if (!validarEmail(emailValor)) {
            mostrarMensagem("Digite um e-mail válido.", "erro");
            if (email) email.focus();
            return;
        }

        if (senhaValor.length < 6) {
            mostrarMensagem("A senha deve ter pelo menos 6 caracteres.", "erro");
            if (senha) senha.focus();
            return;
        }

        if (senhaValor !== confirmarSenhaValor) {
            mostrarMensagem("As senhas não coincidem.", "erro");
            if (confirmarSenha) confirmarSenha.focus();
            return;
        }

        if (btnCadastrar) btnCadastrar.disabled = true;
        mostrarMensagem("Criando conta...", "sucesso");

        try {
            const resposta = await fetch(API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    nome: nomeValor,
                    email: emailValor,
                    senha: senhaValor
                })
            });

            const dados = await resposta.json().catch(() => ({}));

            if (resposta.ok) {
                mostrarMensagem("Conta criada com sucesso! Redirecionando...", "sucesso");

                if (dados.token) {
                    localStorage.setItem("token", dados.token);
                }
                localStorage.setItem("usuario", JSON.stringify(dados.usuario || { nome: nomeValor, email: emailValor }));

              
                setTimeout(function () {
                    window.location.href = PAGINA_INICIAL;
                }, 1500);

            } else {
                console.warn("Aviso do servidor:", dados);
                const mensagemErro = dados.mensagem || dados.erro || dados.error || dados.msg || "Verifique as informações preenchidas.";
                mostrarMensagem(mensagemErro, "erro");
            }
        } catch (erro) {
            console.error("Erro na comunicação:", erro);
            mostrarMensagem("Erro ao se comunicar com o servidor.", "erro");
        } finally {
            if (btnCadastrar) btnCadastrar.disabled = false;
        }
    });
}

function validarEmail(email) {
    const regex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return regex.test(email);
}

function mostrarMensagem(texto, tipo) {
    if (!mensagem) return;
    mensagem.textContent = texto;

    if (tipo === "erro") {
        mensagem.style.color = "#dc3545";
    } else if (tipo === "sucesso") {
        mensagem.style.color = "#198754";
    }
}

const botaoGoogle = document.getElementById("botaoGoogle");
if (botaoGoogle) {
    botaoGoogle.addEventListener("click", function () {
        mostrarMensagem("O login com Google será configurado em breve.", "erro");
    });
}