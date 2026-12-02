
document.addEventListener('DOMContentLoaded', () => {
    const formEsqueciSenha = document.getElementById('formEsqueciSenha');
    const inputEmail = document.getElementById('email');
    const divMensagem = document.getElementById('mensagem');

    if (formEsqueciSenha) {
        formEsqueciSenha.addEventListener('submit', async (e) => {
            e.preventDefault();

            const email = inputEmail.value.trim();

            divMensagem.style.color = '#6d7787';
            divMensagem.innerText = 'Enviando e-mail de recuperação...';

            try {
                const resposta = await fetch('http://localhost:3000/auth/esqueci-senha', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({ email })
                });

                const dados = await resposta.json();

                if (resposta.ok) {
                    divMensagem.style.color = '#28a745';
                    divMensagem.innerText =
                        dados.mensagem || 'Se o e-mail estiver cadastrado, você receberá as instruções.';

                    // Permanece na página de recuperação.
                } else {
                    divMensagem.style.color = '#dc3545';
                    divMensagem.innerText = dados.erro || 'Falha ao enviar o e-mail.';
                }

            } catch (erro) {
                console.error(erro);
                divMensagem.style.color = '#dc3545';
                divMensagem.innerText = 'Erro de conexão com o servidor.';
            }
        });
    }
});
