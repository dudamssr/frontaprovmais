
document.addEventListener('DOMContentLoaded', () => {

    // NOME DO USUÁRIO NO CABEÇALHO
    const nome = localStorage.getItem("nomeUsuario") || localStorage.getItem("nome") || "Usuário";
    const elNome = document.getElementById("nomeUsuario");

    if (elNome) {
        elNome.textContent = nome;
    }

    const API_CORRECAO_IA = 'http://localhost:3000/redacao/corrigir';

    let historicoRedacoes = [];

    const abaEscrever = document.getElementById('abaEscrever');
    const abaHistorico = document.getElementById('abaHistorico');
    const viewEscrever = document.getElementById('viewEscrever');
    const viewHistorico = document.getElementById('viewHistorico');

    const selectTema = document.getElementById('selectTema');
    const inputTitulo = document.getElementById('inputTitulo');
    const textareaRedacao = document.getElementById('textareaRedacao');
    const contadorCaracteres = document.getElementById('contadorCaracteres');
    const btnEnviarRedacao = document.getElementById('btnEnviarRedacao');

    const panelCompetenciasInicial = document.getElementById('panelCompetenciasInicial');
    const panelCorrecaoDetalhada = document.getElementById('panelCorrecaoDetalhada');
    const cardNotaFinal = document.getElementById('cardNotaFinal');

    // ALTERNÂNCIA DE ABAS
    if (abaEscrever && abaHistorico) {
        abaEscrever.addEventListener('click', () => {
            abaEscrever.classList.add('ativo');
            abaHistorico.classList.remove('ativo');
            viewEscrever.classList.remove('hidden');
            viewHistorico.classList.add('hidden');
        });

        abaHistorico.addEventListener('click', () => {
            abaHistorico.classList.add('ativo');
            abaEscrever.classList.remove('ativo');
            viewHistorico.classList.remove('hidden');
            viewEscrever.classList.add('hidden');
            renderizarHistorico();
        });
    }

    // CONTADOR DE CARACTERES
    if (textareaRedacao) {
        textareaRedacao.addEventListener('input', () => {
            const qtd = textareaRedacao.value.length;
            if (contadorCaracteres) contadorCaracteres.textContent = `(${qtd} caracteres)`;
            if (btnEnviarRedacao) btnEnviarRedacao.disabled = qtd < 100;
        });
    }

    // ENVIO E CORREÇÃO VIA IA
    if (btnEnviarRedacao) {
        btnEnviarRedacao.addEventListener('click', async () => {
            const tema = selectTema.value;
            const titulo = inputTitulo.value;
            const texto = textareaRedacao.value;

            btnEnviarRedacao.disabled = true;
            btnEnviarRedacao.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Analisando com IA...';

            try {
                const resposta = await fetch(API_CORRECAO_IA, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ tema, titulo, texto })
                });

                const dados = await resposta.json();

                if (!resposta.ok) {
                    throw new Error(dados.erro || `Erro no servidor: ${resposta.status}`);
                }

                exibirResultadoCorrecao(dados);

                // ADICIONA AO HISTÓRICO LOCAL
                historicoRedacoes.unshift({
                    id: Date.now(),
                    tema,
                    titulo: titulo || "Sem título",
                    data: "Hoje",
                    nota: dados.notaTotal
                });

            } catch (erro) {
                console.error('Erro detalhado:', erro);
                alert(`Erro na correção: ${erro.message}`);
            } finally {
                btnEnviarRedacao.disabled = false;
                btnEnviarRedacao.innerHTML = '<i class="fa-regular fa-paper-plane"></i> Enviar para correção';
            }
        });
    }

    // ATUALIZA A INTERFACE COM OS RESULTADOS DA IA
    function exibirResultadoCorrecao(dados) {
        const valorNotaTotal = document.getElementById('valorNotaTotal');
        if (valorNotaTotal) valorNotaTotal.textContent = dados.notaTotal;

        // MAPEAMENTO DAS 5 COMPETÊNCIAS
        const comps = [
            { id: 1, data: dados.c1 },
            { id: 2, data: dados.c2 },
            { id: 3, data: dados.c3 },
            { id: 4, data: dados.c4 },
            { id: 5, data: dados.c5 }
        ];

        comps.forEach(item => {
            const notaEl = document.getElementById(`notaComp${item.id}`);
            const fillEl = document.getElementById(`fillComp${item.id}`);
            const feedEl = document.getElementById(`feedbackComp${item.id}`);

            if (item.data) {
                if (notaEl) notaEl.textContent = item.data.nota;
                if (fillEl) fillEl.style.width = `${(item.data.nota / 200) * 100}%`;
                if (feedEl) feedEl.textContent = item.data.feedback;
            }
        });

        // COMENTÁRIOS GERAIS E SUGESTÕES
        const textoComentarios = document.getElementById('textoComentarios');
        const textoSugestoes = document.getElementById('textoSugestoes');

        if (textoComentarios && dados.comentarios) textoComentarios.textContent = dados.comentarios;
        if (textoSugestoes && dados.sugestoes) textoSugestoes.textContent = dados.sugestoes;

        // ALTERNA A EXIBIÇÃO DOS PAINÉIS LATERAIS
        if (cardNotaFinal) cardNotaFinal.classList.remove('hidden');
        if (panelCompetenciasInicial) panelCompetenciasInicial.classList.add('hidden');
        if (panelCorrecaoDetalhada) panelCorrecaoDetalhada.classList.remove('hidden');

        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    // RENDERIZAR HISTÓRICO
    function renderizarHistorico() {
        const container = document.getElementById('listaHistoricoRedacoes');
        if (!container) return;

        container.innerHTML = '';

        if (historicoRedacoes.length === 0) {
            container.innerHTML = '<p style="font-size: 13px; color: #6d7e94;">Nenhuma redação enviada ainda.</p>';
            return;
        }

        historicoRedacoes.forEach(item => {
            const div = document.createElement('div');
            div.className = 'item-historico-redacao';
            div.innerHTML = `
                <div class="info-hist">
                    <strong>${item.tema}</strong>
                    <span>${item.titulo} • ${item.data}</span>
                </div>
                <div class="nota-hist">${item.nota} pts</div>
            `;
            container.appendChild(div);
        });
    }

});
