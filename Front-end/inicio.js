
document.addEventListener("DOMContentLoaded", () => {

    const token = localStorage.getItem("token");

    if (!token) {
        window.location.href = "login.html";
        return;
    }

    const nome =
        localStorage.getItem("nomeUsuario") ||
        localStorage.getItem("nome") ||
        "Usuário";

    const elNome = document.getElementById("nomeUsuario");
    const elBoasVindas = document.getElementById("tituloBoasVindas");

    if (elNome) elNome.textContent = nome;
    if (elBoasVindas) elBoasVindas.textContent = `Olá, ${nome}!`;

    const hoje = new Date();

    const elData = document.getElementById("dataAtual");

    if (elData) {
        elData.textContent = hoje.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    const usuarioId =
        localStorage.getItem("usuarioId") ||
        localStorage.getItem("id") ||
        localStorage.getItem("email") ||
        localStorage.getItem("nomeUsuario") ||
        "usuario";

    const CHAVE = `aprovTempoEstudo_${usuarioId}`;

    function carregarDados() {
        try {
            return JSON.parse(localStorage.getItem(CHAVE)) || {};
        } catch {
            return {};
        }
    }

    function formatarData(data) {
        const ano = data.getFullYear();
        const mes = String(data.getMonth() + 1).padStart(2, "0");
        const dia = String(data.getDate()).padStart(2, "0");

        return `${ano}-${mes}-${dia}`;
    }

    function obterData(diasAtras) {
        const data = new Date();

        data.setHours(12, 0, 0, 0);
        data.setDate(data.getDate() - diasAtras);

        return data;
    }

    function formatarTempo(segundos) {
        const horas = Math.floor(segundos / 3600);
        const minutos = Math.floor((segundos % 3600) / 60);

        if (horas > 0) {
            return `${horas}h ${minutos}min`;
        }

        return `${minutos}min`;
    }

    function atualizarCards() {
        const dados = carregarDados();
        const dataHoje = formatarData(new Date());

        const tempoHoje = dados[dataHoje] || 0;
        const metaDiaria = 2 * 60 * 60;

        const progresso = Math.min(
            Math.round((tempoHoje / metaDiaria) * 100),
            100
        );

        const elTempo = document.getElementById("tempoEstudo");
        const elMeta = document.getElementById("metaDiaria");

        if (elTempo) {
            elTempo.textContent = formatarTempo(tempoHoje);
        }

        if (elMeta) {
            elMeta.textContent = `${progresso}%`;
        }
    }

    function obterDadosGrafico(periodo) {
        const dados = carregarDados();

        const labels = [];
        const valores = [];

        if (periodo === 7 || periodo === 30) {

            for (let i = periodo - 1; i >= 0; i--) {
                const data = obterData(i);
                const chave = formatarData(data);

                labels.push(
                    periodo === 7
                        ? data.toLocaleDateString("pt-BR", {
                            weekday: "short"
                        })
                        : `${data.getDate()}/${data.getMonth() + 1}`
                );

                valores.push((dados[chave] || 0) / 3600);
            }

        } else {

            for (let semana = 12; semana >= 0; semana--) {

                let total = 0;

                for (let dia = 6; dia >= 0; dia--) {

                    const diasAtras = semana * 7 + dia;

                    if (diasAtras >= 90) continue;

                    const data = obterData(diasAtras);
                    const chave = formatarData(data);

                    total += dados[chave] || 0;
                }

                labels.push(`Sem. ${13 - semana}`);
                valores.push(total / 3600);
            }
        }

        return { labels, valores };
    }

    const ctx = document.getElementById("graficoDesempenho");

    let grafico = null;

    if (ctx && typeof Chart !== "undefined") {

        const dadosIniciais = obterDadosGrafico(7);

        grafico = new Chart(ctx, {
            type: "line",

            data: {
                labels: dadosIniciais.labels,

                datasets: [{
                    label: "Horas estudadas",
                    data: dadosIniciais.valores,

                    borderColor: "#2457c5",
                    backgroundColor: "rgba(36,87,197,.10)",
                    borderWidth: 3,

                    pointRadius: 4,
                    pointHoverRadius: 6,
                    pointBackgroundColor: "#2457c5",

                    fill: true,
                    tension: 0.35
                }]
            },

            options: {
                responsive: true,
                maintainAspectRatio: false,

                interaction: {
                    intersect: false,
                    mode: "index"
                },

                plugins: {
                    legend: {
                        display: false
                    },

                    tooltip: {
                        backgroundColor: "#102f55",
                        displayColors: false,

                        callbacks: {
                            label: contexto => {
                                return ` ${contexto.parsed.y.toFixed(2)} horas`;
                            }
                        }
                    }
                },

                scales: {
                    x: {
                        grid: {
                            display: false
                        },

                        ticks: {
                            color: "#9aa7b5",
                            font: {
                                size: 10
                            },
                            maxTicksLimit: 10
                        }
                    },

                    y: {
                        beginAtZero: true,

                        title: {
                            display: true,
                            text: "Horas de estudo"
                        },

                        grid: {
                            color: "#edf1f4"
                        },

                        border: {
                            display: false
                        },

                        ticks: {
                            color: "#9aa7b5",

                            callback: valor => `${valor}h`
                        }
                    }
                }
            }
        });

        document.querySelectorAll(".filtro").forEach(botao => {

            botao.addEventListener("click", () => {

                document.querySelectorAll(".filtro").forEach(b => {
                    b.classList.remove("ativo");
                });

                botao.classList.add("ativo");

                const periodo = Number(botao.dataset.periodo);
                const novosDados = obterDadosGrafico(periodo);

                grafico.data.labels = novosDados.labels;
                grafico.data.datasets[0].data = novosDados.valores;

                grafico.update();
            });
        });
    }

    atualizarCards();

    setInterval(() => {
        atualizarCards();

        if (grafico) {
            const botaoAtivo = document.querySelector(".filtro.ativo");
            const periodo = botaoAtivo
                ? Number(botaoAtivo.dataset.periodo)
                : 7;

            const novosDados = obterDadosGrafico(periodo);

            grafico.data.labels = novosDados.labels;
            grafico.data.datasets[0].data = novosDados.valores;

            grafico.update("none");
        }
    }, 5000);

    const botaoSair = document.getElementById("botaoSair");

    if (botaoSair) {
        botaoSair.addEventListener("click", () => {
            localStorage.clear();
            window.location.href = "login.html";
        });
    }

});
