
document.addEventListener('DOMContentLoaded', () => {

    // NOME DO USUÁRIO NO CABEÇALHO
    const nome = localStorage.getItem("nomeUsuario") || localStorage.getItem("nome") || "Usuário";
    const elNome = document.getElementById("nomeUsuario");

    if (elNome) {
        elNome.textContent = nome;
    }

    let areaSelecionada = 'Linguagens e Códigos';
    let resultadoCalculado = false;

    // ELEMENTOS
    const sliderFaceis = document.getElementById('sliderFaceis');
    const sliderMedias = document.getElementById('sliderMedias');
    const sliderDificeis = document.getElementById('sliderDificeis');
    const sliderMeta = document.getElementById('sliderMeta');

    const valorFaceis = document.getElementById('valorFaceis');
    const valorMedias = document.getElementById('valorMedias');
    const valorDificeis = document.getElementById('valorDificeis');

    const valorTotal = document.getElementById('valorAcertosTotais');
    const progressoTotal = document.getElementById('progressoAcertosTotais');

    const valorMeta = document.getElementById('valorMeta');

    const painelInicial = document.getElementById('painelInicial');
    const painelResultado = document.getElementById('painelResultado');

    const btnCalcularTRI = document.getElementById('btnCalcularTRI');

    // CAPTURA DOS VALORES
    function obterDados() {

        const faceis = Number(sliderFaceis.value);
        const medias = Number(sliderMedias.value);
        const dificeis = Number(sliderDificeis.value);

        return {
            faceis,
            medias,
            dificeis,
            total: faceis + medias + dificeis,
            meta: Number(sliderMeta.value)
        };
    }

    // ATUALIZA O TOTAL SEM ALTERAR OS OUTROS SLIDERS
    function atualizarTotal() {

        const dados = obterDados();

        valorTotal.textContent = dados.total;

        progressoTotal.style.width =
            `${(dados.total / 45) * 100}%`;
    }

    // CÁLCULO DA ESTIMATIVA
    function calcularEstimativa() {

        const dados = obterDados();

        let pesoBase = 350;

        if (areaSelecionada === 'Matemática') {
            pesoBase = 380;
        }

        if (areaSelecionada === 'Linguagens e Códigos') {
            pesoBase = 320;
        }

        const nota = Math.min(
            980,
            Math.round(
                pesoBase +
                dados.faceis * 14 +
                dados.medias * 10 +
                dados.dificeis * 6
            )
        );

        let probabilidade = Math.round(
            (nota / dados.meta) * 100
        );

        if (nota >= dados.meta) {
            probabilidade = 95;
        }

        probabilidade = Math.max(
            5,
            Math.min(99, probabilidade)
        );

        // NOTA
        document.getElementById('notaTRIExibida').textContent =
            nota.toFixed(1);

        // PROBABILIDADE
        document.getElementById('textoPorcentagemProb').textContent =
            `${probabilidade}%`;

        document.getElementById('textoMetaInfo').textContent =
            dados.meta;

        // CÍRCULO
        const circle = document.getElementById('circleFill');

        circle.setAttribute(
            'stroke-dasharray',
            `${probabilidade}, 100`
        );

        // COMPARAÇÃO
        document.getElementById('textoComparacao').textContent =
            `Sua estimativa para ${areaSelecionada} considera ${dados.total} acertos: ${dados.faceis} fáceis, ${dados.medias} médias e ${dados.dificeis} difíceis.`;

        // RECOMENDAÇÃO
        document.getElementById('textoRecomendacao').textContent =
            `Sua meta é ${dados.meta} pontos. Atualmente, você possui ${dados.total} acertos. Continue trabalhando a consistência nas questões fáceis e médias e amplie gradualmente seu desempenho nas difíceis.`;

        return nota;
    }

    // ATUALIZA A TELA
    function atualizarTela() {

        valorFaceis.textContent = sliderFaceis.value;
        valorMedias.textContent = sliderMedias.value;
        valorDificeis.textContent = sliderDificeis.value;
        valorMeta.textContent = sliderMeta.value;

        atualizarTotal();

        // Se já calculou uma vez, atualiza a nota em tempo real.
        if (resultadoCalculado) {
            calcularEstimativa();
        }
    }

    // EVENTOS INDIVIDUAIS
    sliderFaceis.addEventListener('input', atualizarTela);
    sliderMedias.addEventListener('input', atualizarTela);
    sliderDificeis.addEventListener('input', atualizarTela);
    sliderMeta.addEventListener('input', atualizarTela);

    // SELEÇÃO DA ÁREA
    document.querySelectorAll('.btn-area').forEach(btn => {

        btn.addEventListener('click', () => {

            document.querySelectorAll('.btn-area').forEach(botao => {
                botao.classList.remove('ativo');
            });

            btn.classList.add('ativo');

            areaSelecionada = btn.dataset.area;

            if (resultadoCalculado) {
                calcularEstimativa();
            }
        });
    });

    // GRÁFICO INICIAL
    const ctx = document
        .getElementById('graficoEvolucaoTRI')
        .getContext('2d');

    new Chart(ctx, {
        type: 'line',

        data: {
            labels: ['Sim 1', 'Sim 2', 'Sim 3', 'Sim 4', 'Sim 5'],

            datasets: [{
                label: 'Evolução TRI',
                data: [620, 640, 680, 710, 730],
                borderColor: '#2b62b7',
                backgroundColor: 'rgba(43, 98, 183, 0.1)',
                borderWidth: 3,
                pointRadius: 5,
                pointBackgroundColor: '#2b62b7',
                tension: 0.2
            }]
        },

        options: {
            responsive: true,
            maintainAspectRatio: false,

            plugins: {
                legend: {
                    display: false
                }
            },

            scales: {
                y: {
                    min: 0,
                    max: 1000,
                    ticks: {
                        stepSize: 250
                    }
                }
            }
        }
    });

    // BOTÃO CALCULAR
    btnCalcularTRI.addEventListener('click', () => {

        resultadoCalculado = true;

        calcularEstimativa();

        painelInicial.classList.add('hidden');
        painelResultado.classList.remove('hidden');

        window.scrollTo({
            top: 0,
            behavior: 'smooth'
        });
    });

    // VALORES INICIAIS
    atualizarTela();

});
