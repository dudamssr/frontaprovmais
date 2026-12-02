
document.addEventListener('DOMContentLoaded', () => {

    const formRedefinir = document.getElementById('formRedefinirSenha');
    const inputNovaSenha = document.getElementById('novaSenha');
    const inputConfirmaSenha = document.getElementById('confirmaSenha');
    const divMensagem = document.getElementById('mensagem');
    const botaoEnviar = formRedefinir.querySelector('button[type="submit"]');

    // Capturar token da URL
    const urlParams = new URLSearchParams(window.location.search);
    const token = urlParams.get('token');

    // Mostrar e ocultar senha
    function configurarMostrarSenha(inputId, botaoId) {
        const input = document.getElementById(inputId);
        const botao = document.getElementById(botaoId);

        botao.addEventListener('click', () => {
            const senhaVisivel = input.type === 'text';

            input.type = senhaVisivel ? 'password' : 'text';
            botao.innerText = senhaVisivel ? 'Mostrar' : 'Ocultar';
        });
    }

    configurarMostrarSenha('novaSenha', 'mostrarNova');
    configurarMostrarSenha('confirmaSenha', 'mostrarConfirma');

    // Verificar token
    if (!token) {
        divMensagem.style.color = '#dc3545';
        divMensagem.innerText = 'Link de recuperação inválido ou incompleto.';
        botaoEnviar.disabled = true;
        return;
    }

    // Enviar nova senha
    formRedefinir.addEventListener('submit', async (e) => {
        e.preventDefault();

        const novaSenha = inputNovaSenha.value;
        const confirmaSenha = inputConfirmaSenha.value;

        if (novaSenha !== confirmaSenha) {
            divMensagem.style.color = '#dc3545';
            divMensagem.innerText = 'As senhas não coincidem!';
            return;
        }

        if (novaSenha.length < 8) {
            divMensagem.style.color = '#dc3545';
            divMensagem.innerText = 'A senha deve ter pelo menos 8 caracteres.';
            return;
        }

        divMensagem.style.color = '#6d7787';
        divMensagem.innerText = 'Atualizando senha...';
        botaoEnviar.disabled = true;

        try {
            const resposta = await fetch('http://localhost:3000/auth/redefinir-senha', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    token: token,
                    novaSenha: novaSenha
                })
            });

            const dados = await resposta.json();

            if (resposta.ok) {
                divMensagem.style.color = '#28a745';
                divMensagem.innerText = 'Senha alterada com sucesso! Redirecionando...';

                setTimeout(() => {
                    window.location.href = 'login.html';
                }, 2000);

            } else {
                divMensagem.style.color = '#dc3545';
                divMensagem.innerText = dados.erro || 'Erro ao redefinir a senha.';
                botaoEnviar.disabled = false;
            }

        } catch (erro) {
            console.error('Erro ao redefinir senha:', erro);

            divMensagem.style.color = '#dc3545';
            divMensagem.innerText = 'Erro de conexão com o servidor.';
            botaoEnviar.disabled = false;
        }
    });

});
