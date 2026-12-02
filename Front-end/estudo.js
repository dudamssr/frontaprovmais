
(() => {
    const usuarioId =
        localStorage.getItem("usuarioId") ||
        localStorage.getItem("id") ||
        localStorage.getItem("email") ||
        localStorage.getItem("nomeUsuario") ||
        "usuario";

    const CHAVE = `aprovTempoEstudo_${usuarioId}`;
    const INTERVALO = 5000;
    const TEMPO_INATIVIDADE = 5 * 60 * 1000;

    let ultimaAtividade = Date.now();
    let ultimoRegistro = Date.now();

    function carregarDados() {
        try {
            return JSON.parse(localStorage.getItem(CHAVE)) || {};
        } catch {
            return {};
        }
    }

    function salvarTempo(segundos) {
        if (segundos <= 0) return;

        const dados = carregarDados();
        const hoje = new Date().toLocaleDateString("en-CA");

        dados[hoje] = (dados[hoje] || 0) + segundos;

        localStorage.setItem(CHAVE, JSON.stringify(dados));
    }

    function registrarAtividade() {
        ultimaAtividade = Date.now();
    }

    function atualizarTempo() {
        const agora = Date.now();
        const intervalo = Math.min(
            Math.floor((agora - ultimoRegistro) / 1000),
            10
        );

        ultimoRegistro = agora;

        if (
            document.visibilityState === "visible" &&
            agora - ultimaAtividade <= TEMPO_INATIVIDADE
        ) {
            salvarTempo(intervalo);
        }
    }

    [
        "mousemove",
        "mousedown",
        "keydown",
        "scroll",
        "touchstart",
        "click"
    ].forEach(evento => {
        document.addEventListener(evento, registrarAtividade, {
            passive: true
        });
    });

    document.addEventListener("visibilitychange", () => {
        atualizarTempo();
        ultimaAtividade = Date.now();
        ultimoRegistro = Date.now();
    });

    window.addEventListener("pagehide", atualizarTempo);

    setInterval(atualizarTempo, INTERVALO);

    window.EstudoAprov = {
        obterDados: carregarDados,

        obterTempoHoje() {
            const hoje = new Date().toLocaleDateString("en-CA");
            return carregarDados()[hoje] || 0;
        }
    };
})();
