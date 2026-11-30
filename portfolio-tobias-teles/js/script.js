/* ==========================================================================
   script.js — JavaScript Vanilla (ES6+), sem bibliotecas.
   Módulos: 1) tema  2) menu mobile  3) scroll spy  4) filtro de projetos
            5) copiar e-mail  6) formulário + modal
   Decisão: cada bloco é independente e usa apenas a API do DOM.
   ========================================================================== */
'use strict';

document.addEventListener('DOMContentLoaded', () => {

  /* 1) TEMA CLARO/ESCURO PERSISTENTE ------------------------------------- */
  const raiz = document.documentElement;
  const btnTema = document.getElementById('btn-tema');

  // Aplica o tema no <html> e sincroniza o estado acessível do botão.
  // O CSS decide qual ícone (sol/lua) aparece a partir de data-theme.
  function aplicarTema(tema) {
    raiz.setAttribute('data-theme', tema);
    btnTema.setAttribute('aria-pressed', String(tema === 'dark'));
    btnTema.setAttribute('aria-label', tema === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro');
  }
  aplicarTema(raiz.getAttribute('data-theme') || 'light'); // valor já definido pelo script do <head>

  btnTema.addEventListener('click', () => {
    const novo = raiz.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    aplicarTema(novo);
    try { localStorage.setItem('tema', novo); } catch (e) { /* armazenamento bloqueado: segue sem persistir */ }
  });

  /* 2) MENU HAMBÚRGUER (MOBILE) ------------------------------------------ */
  const btnMenu = document.getElementById('btn-menu');
  const menu = document.getElementById('menu');

  function alternarMenu(abrir) {
    menu.classList.toggle('aberto', abrir);
    btnMenu.setAttribute('aria-expanded', String(abrir));
    btnMenu.setAttribute('aria-label', abrir ? 'Fechar menu' : 'Abrir menu');
  }
  btnMenu.addEventListener('click', () => alternarMenu(!menu.classList.contains('aberto')));
  menu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => alternarMenu(false)));

  /* 3) SCROLL SPY com IntersectionObserver ------------------------------- */
  // rootMargin cria uma "faixa de leitura" no meio da tela: a seção que cruza
  // essa faixa é considerada a atual. Mais eficiente que ouvir o evento scroll.
  const links = [...menu.querySelectorAll('a')];
  const observador = new IntersectionObserver((entradas) => {
    entradas.forEach(entrada => {
      if (!entrada.isIntersecting) return;
      links.forEach(l => {
        const ativo = l.getAttribute('href') === '#' + entrada.target.id;
        l.classList.toggle('ativo', ativo);
        if (ativo) l.setAttribute('aria-current', 'true'); else l.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  document.querySelectorAll('main section[id]').forEach(s => observador.observe(s));

  /* 4) FILTRO DE PROJETOS ------------------------------------------------ */
  const filtros = document.querySelectorAll('.filtro');
  const cartoes = document.querySelectorAll('.projeto');
  const contador = document.getElementById('contador');

  filtros.forEach(btn => btn.addEventListener('click', () => {
    const alvo = btn.dataset.filtro;
    filtros.forEach(b => b.setAttribute('aria-pressed', String(b === btn)));
    let visiveis = 0;

    cartoes.forEach(cartao => {
      const mostrar = alvo === 'todos' || cartao.dataset.categoria === alvo;
      if (mostrar) {
        visiveis++;
        cartao.hidden = false;
        // Dois frames garantem que o navegador pinte o estado "saindo" antes de removê-lo (transição suave)
        requestAnimationFrame(() => requestAnimationFrame(() => cartao.classList.remove('saindo')));
      } else {
        cartao.classList.add('saindo');
        // Só esconde de fato após o fim da transição (250ms), se continuar filtrado
        setTimeout(() => { if (cartao.classList.contains('saindo')) cartao.hidden = true; }, 250);
      }
    });
    contador.textContent = `Exibindo ${visiveis} de ${cartoes.length} projetos`; // região aria-live
  }));

  /* 5) COPIAR E-MAIL ----------------------------------------------------- */
  const btnCopiar = document.getElementById('btn-copiar');
  const statusCopia = document.getElementById('copiar-status');

  btnCopiar.addEventListener('click', async () => {
    const email = document.getElementById('email-texto').textContent.trim();
    try {
      await navigator.clipboard.writeText(email);
    } catch (e) {
      // Plano B para contextos sem Clipboard API (ex.: http, navegadores antigos)
      const area = document.createElement('textarea');
      area.value = email; document.body.appendChild(area); area.select();
      document.execCommand('copy'); area.remove();
    }
    btnCopiar.classList.add('copiado');
    btnCopiar.textContent = 'Copiado ✓';
    statusCopia.textContent = 'E-mail copiado para a área de transferência.';
    setTimeout(() => {
      btnCopiar.classList.remove('copiado');
      btnCopiar.textContent = 'Copiar e-mail';
      statusCopia.textContent = '';
    }, 2000);
  });

  /* 6) FORMULÁRIO COM VALIDAÇÃO EM TEMPO REAL ---------------------------- */
  const form = document.getElementById('form-contato');
  const campos = [...form.querySelectorAll('input, textarea')];

  // Regex rigorosa: sem pontos consecutivos, sem hífen nas pontas dos rótulos, TLD com 2+ letras
  const REGEX_EMAIL = /^[a-z0-9]+([._%+-][a-z0-9]+)*@[a-z0-9]+(-[a-z0-9]+)*(\.[a-z0-9]+(-[a-z0-9]+)*)*\.[a-z]{2,}$/i;

  // Cada validador devolve a mensagem de erro ('' = campo válido). trim() barra "só espaços".
  const validadores = {
    nome: v => !v.trim() ? 'Informe seu nome.'
      : v.trim().length < 3 ? 'O nome precisa ter ao menos 3 caracteres.' : '',
    email: v => !v.trim() ? 'Informe seu e-mail.'
      : !REGEX_EMAIL.test(v.trim()) ? 'E-mail inválido. Use o formato usuario@dominio.com.' : '',
    mensagem: v => !v.trim() ? 'Escreva uma mensagem.'
      : v.trim().length < 10 ? 'A mensagem precisa ter ao menos 10 caracteres.' : ''
  };

  // Mostra/limpa o erro de um campo e sincroniza aria-invalid. Retorna true se válido.
  function validarCampo(campo) {
    const msg = validadores[campo.name](campo.value);
    document.getElementById('erro-' + campo.name).textContent = msg;
    campo.setAttribute('aria-invalid', msg ? 'true' : 'false');
    return !msg;
  }

  campos.forEach(campo => {
    campo.addEventListener('blur', () => validarCampo(campo)); // valida ao sair do campo
    campo.addEventListener('input', () => {                    // corrige o erro em tempo real
      if (campo.getAttribute('aria-invalid') === 'true') validarCampo(campo);
    });
  });

  form.addEventListener('submit', (evento) => {
    evento.preventDefault(); // impede o envio real: o envio é apenas simulado
    const resultados = campos.map(validarCampo);
    const primeiroInvalido = campos[resultados.indexOf(false)];
    if (primeiroInvalido) { primeiroInvalido.focus(); return; }

    // Copia os dados ANTES de limpar o formulário (para o resumo do modal)
    const dados = Object.fromEntries(campos.map(c => [c.name, c.value.trim()]));
    form.reset();
    campos.forEach(c => { c.setAttribute('aria-invalid', 'false'); });
    form.querySelectorAll('.erro').forEach(e => { e.textContent = ''; });
    abrirModal(dados);
  });

  /* MODAL ACESSÍVEL ------------------------------------------------------ */
  const modal = document.getElementById('modal');
  const caixa = modal.querySelector('.modal__caixa');
  const btnFechar = document.getElementById('modal-fechar');
  let focoAnterior = null;

  // Gera um protocolo simulado: AAAAMMDD-HHMM-XXXX
  function gerarProtocolo() {
    const d = new Date(), p = n => String(n).padStart(2, '0');
    const sufixo = Math.random().toString(36).slice(2, 6).toUpperCase();
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}-${p(d.getHours())}${p(d.getMinutes())}-${sufixo}`;
  }

  function abrirModal(dados) {
    const resumo = document.getElementById('modal-resumo');
    resumo.replaceChildren(); // limpa o resumo anterior
    const itens = [
      ['Protocolo', gerarProtocolo()],
      ['Nome', dados.nome],
      ['E-mail', dados.email],
      ['Mensagem', dados.mensagem.length > 120 ? dados.mensagem.slice(0, 120) + '…' : dados.mensagem]
    ];
    itens.forEach(([rotulo, valor]) => {
      const linha = document.createElement('div');
      const dt = document.createElement('dt'); dt.textContent = rotulo;
      const dd = document.createElement('dd'); dd.textContent = valor; // textContent: evita injeção de HTML
      linha.append(dt, dd); resumo.appendChild(linha);
    });
    focoAnterior = document.activeElement;
    modal.hidden = false;
    document.body.classList.add('modal-aberto'); // trava a rolagem do fundo
    caixa.focus();
  }

  function fecharModal() {
    modal.hidden = true;
    document.body.classList.remove('modal-aberto');
    if (focoAnterior) focoAnterior.focus(); // devolve o foco a quem abriu
  }

  btnFechar.addEventListener('click', fecharModal);
  modal.addEventListener('click', (e) => { if (e.target === modal) fecharModal(); }); // clique no overlay
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (!modal.hidden) fecharModal();
      else if (menu.classList.contains('aberto')) alternarMenu(false);
    }
    // Armadilha de foco: o único elemento focável do modal é o botão Fechar
    if (e.key === 'Tab' && !modal.hidden) { e.preventDefault(); btnFechar.focus(); }
  });
});
