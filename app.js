const WPP = 'https://wa.me/5531984622230';
const grid = document.getElementById('grid');
const empty = document.getElementById('empty');
let todosProdutos = [];
let filtroAtivo = 'Todos';
let filtroTipo = 'Todos';
let filtroBusca = new URLSearchParams(window.location.search).get('q') || '';
let ordemAtiva = window.ORDEM_PADRAO || 'padrao';

const COR_TIPO = {
  'Caixa de Booster':          '#e63946',
  'Blister Triplo':            '#2a9d8f',
  'Blister Quádruplo':         '#2a9d8f',
  'Coleção Treinador Avançado':'#7209b7',
  'Box':                       '#f4a261',
  'Single':                    '#457b9d',
  'Combo de Pacotes':          '#e76f51',
  'Mini Tin':                  '#606c38',
  'Lorcana':                   '#d6336c',
  '30 Anos':                   '#ffcb05',
  'Outros':                    '#888',
};

const CATEGORIAS = [
  { arquivo: 'produtos/caixa-booster.json',    tipo: 'Caixa de Booster' },
  { arquivo: 'produtos/blister-triplo.json',   tipo: 'Blister Triplo' },
  { arquivo: 'produtos/blister-quadruplo.json',tipo: 'Blister Quádruplo' },
  { arquivo: 'produtos/colecao-treinador.json',tipo: 'Coleção Treinador Avançado' },
  { arquivo: 'produtos/box.json',              tipo: 'Box' },
  { arquivo: 'produtos/single.json',           tipo: 'Single' },
  { arquivo: 'produtos/combo.json',            tipo: 'Combo de Pacotes' },
  { arquivo: 'produtos/mini-tin.json',          tipo: 'Mini Tin' },
  { arquivo: 'produtos/lorcana.json',           tipo: 'Lorcana' },
  { arquivo: 'produtos/30-anos.json',           tipo: '30 Anos' },
  { arquivo: 'produtos/outros.json',            tipo: 'Outros' },
];

async function carregarProdutos() {
  // Carrega ordem personalizada
  let ordemTipos = CATEGORIAS.map(c => c.tipo);
  try {
    const ro = await fetch('ordem.json');
    const od = await ro.json();
    if (od.categorias && od.categorias.length) ordemTipos = od.categorias;
  } catch {}

  const resultados = await Promise.all(
    CATEGORIAS.map(async cat => {
      try {
        const res = await fetch(cat.arquivo);
        const data = await res.json();
        const items = data.items || [];
        return items.map(p => ({ ...p, tipo: cat.tipo }));
      } catch { return []; }
    })
  );
  todosProdutos = resultados.flat();

  // Reordena CATEGORIAS conforme ordem.json
  CATEGORIAS.sort((a, b) => {
    const ia = ordemTipos.indexOf(a.tipo);
    const ib = ordemTipos.indexOf(b.tipo);
    return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
  });

  if (window.FILTRO_EDICAO) {
    filtroAtivo = window.FILTRO_EDICAO;
  }
  popularFiltro();
  renderizar();
}

function popularFiltro() {
  const select = document.getElementById('filtro-select');
  const base = filtroTipo === 'Todos' ? todosProdutos : todosProdutos.filter(p => p.tipo === filtroTipo);
  const edicoes = [...new Set(base.map(p => p.edicao).filter(Boolean))].sort();
  select.innerHTML = '<option value="Todos">Todas as Edições</option>';
  edicoes.forEach(e => {
    const opt = document.createElement('option');
    opt.value = e;
    opt.textContent = e;
    select.appendChild(opt);
  });
}

function compartilhar(nome) {
  const url = window.location.href.split('?')[0] + '?q=' + encodeURIComponent(nome);
  if (navigator.share) {
    navigator.share({ title: nome, url });
  } else {
    navigator.clipboard.writeText(url);
    alert('Link copiado!');
  }
}

// 1499 -> "1.499,00"
function formatarPreco(valor) {
  return valor.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function criarCard(p) {
  const cor = COR_TIPO[p.tipo] || '#0d1f3c';
  const precoFmt = formatarPreco(p.preco);
  const msg = encodeURIComponent(`Olá! Tenho interesse no produto: ${p.nome} (R$ ${precoFmt})`);

  // Suporte a múltiplas imagens (imagens[]) e imagem única (imagem)
  const imgs = (p.imagens && p.imagens.length > 0) ? p.imagens : (p.imagem ? [p.imagem] : []);

  let imgHtml;
  if (imgs.length === 0) {
    imgHtml = `<div class="card-img-placeholder">📦</div>`;
  } else if (imgs.length === 1) {
    imgHtml = `<img class="card-img" src="${imgs[0]}" alt="${p.nome}" loading="lazy" decoding="async" style="cursor:zoom-in" onerror="this.outerHTML='<div class=\\'card-img-placeholder\\'>📦</div>'" />`;
  } else {
    imgHtml = `
      <div class="card-carousel">
        <img class="card-img" src="${imgs[0]}" alt="${p.nome}" loading="lazy" decoding="async" style="cursor:zoom-in" />
        <button class="carousel-btn carousel-prev" type="button">‹</button>
        <button class="carousel-btn carousel-next" type="button">›</button>
        <div class="carousel-dots">
          ${imgs.map((_, i) => `<span class="carousel-dot${i === 0 ? ' active' : ''}"></span>`).join('')}
        </div>
      </div>`;
  }

  const msgEsgotado = encodeURIComponent(`Olá! Gostaria de ser avisado quando o produto estiver disponível: ${p.nome}`);

  const card = document.createElement('div');
  card.className = 'card' + (p.esgotado ? ' esgotado' : '');
  card.innerHTML = `
    ${p.ultimo && !p.esgotado ? `<div class="badge-ultimo">🔥 Último!</div>` : ''}
    ${p.novidade && !p.esgotado ? `<div class="badge-novidade">✨ Novidade!</div>` : ''}
    ${p.prevenda && !p.esgotado ? `<div class="badge-prevenda">⏳ Pré Venda</div>` : ''}
    ${p.raridade && !p.esgotado ? `<div class="badge-raridade">💎 Raridade</div>` : ''}
    ${imgHtml}
    ${p.esgotado ? `<div class="badge-esgotado">⛔ Esgotado</div>` : ''}
    <div class="card-body">
      <div class="card-top">
        <span class="card-edicao" style="background:${cor}">${p.edicao}</span>
        ${p.lingua ? `<span class="card-lingua">${p.lingua.toUpperCase()}</span>` : ''}
      </div>
      <div class="card-nome">${p.nome}</div>
    </div>
    <div class="card-footer">
      <div class="card-preco-row">
        <div class="card-preco">R$ ${precoFmt}</div>
        <button class="card-share" title="Copiar link">🔗</button>
      </div>
      ${p.esgotado
        ? `<a class="card-wpp" href="${WPP}?text=${msgEsgotado}" target="_blank">🔔 Avisar</a>`
        : `<a class="card-wpp" href="${WPP}?text=${msg}" target="_blank">💬 Quero</a>`
      }
    </div>
  `;

  // Listener do botão compartilhar
  card.querySelector('.card-share').addEventListener('click', (e) => {
    e.stopPropagation();
    compartilhar(p.nome);
  });

  // Listeners de imagem e carrossel
  if (imgs.length >= 1) {
    const imgEl = card.querySelector('.card-img');
    let idx = 0;

    if (imgs.length === 1) {
      imgEl.addEventListener('click', () => abrirLightbox(imgs, 0, p.nome, precoFmt, p.edicao, p.lingua || '', cor));
    } else {
      const dots = card.querySelectorAll('.carousel-dot');

      function mostrarImg(novoIdx) {
        idx = (novoIdx + imgs.length) % imgs.length;
        imgEl.src = imgs[idx];
        dots.forEach((d, i) => d.classList.toggle('active', i === idx));
      }

      imgEl.addEventListener('click', () => abrirLightbox(imgs, idx, p.nome, precoFmt, p.edicao, p.lingua || '', cor));
      card.querySelector('.carousel-prev').addEventListener('click', (e) => { e.stopPropagation(); mostrarImg(idx - 1); });
      card.querySelector('.carousel-next').addEventListener('click', (e) => { e.stopPropagation(); mostrarImg(idx + 1); });
      dots.forEach((dot, i) => dot.addEventListener('click', (e) => { e.stopPropagation(); mostrarImg(i); }));
    }
  }

  return card;
}

// Esgotados vão para o fim, mantendo a ordem dos disponíveis
function esgotadosPorUltimo(lista) {
  return [...lista.filter(p => !p.esgotado), ...lista.filter(p => p.esgotado)];
}

function ordenar(lista) {
  let ordenada = lista;
  if (ordemAtiva === 'menor') ordenada = [...lista].sort((a,b) => a.preco - b.preco);
  if (ordemAtiva === 'maior') ordenada = [...lista].sort((a,b) => b.preco - a.preco);
  if (ordemAtiva === 'az')    ordenada = [...lista].sort((a,b) => a.nome.localeCompare(b.nome));
  return esgotadosPorUltimo(ordenada);
}

function renderizar() {
  grid.innerHTML = '';

  const filtrados = ordenar(todosProdutos.filter(p => {
    const porBusca = !filtroBusca || p.nome.toLowerCase().includes(filtroBusca.toLowerCase());
    if (window.FILTRO_FN) return window.FILTRO_FN(p) && porBusca;
    const porTipo = filtroTipo === 'Todos' || p.tipo === filtroTipo;
    const porEdicao = filtroAtivo === 'Todos' || p.edicao === filtroAtivo;
    return porTipo && porEdicao && porBusca;
  }));

  if (filtrados.length === 0) {
    empty.style.display = 'block';
    return;
  }
  empty.style.display = 'none';

  // Modo Netflix: agrupa por categoria (desativado se window.MODO_FLAT estiver definido)
  const modoNetflix = !window.MODO_FLAT && filtroTipo === 'Todos' && filtroAtivo === 'Todos' && !filtroBusca && ordemAtiva === 'padrao';

  if (modoNetflix) {
    CATEGORIAS.forEach(cat => {
      const itens = filtrados.filter(p => p.tipo === cat.tipo);
      if (itens.length === 0) return;

      const secao = document.createElement('div');
      secao.className = 'netflix-secao';
      secao.innerHTML = `<h2 class="netflix-titulo">${cat.tipo} <span class="netflix-count">${itens.length}</span></h2>`;

      const rowWrap = document.createElement('div');
      rowWrap.className = 'netflix-row-wrap';

      const btnPrev = document.createElement('button');
      btnPrev.className = 'netflix-arrow netflix-arrow-prev';
      btnPrev.innerHTML = '&#8249;';
      btnPrev.setAttribute('aria-label', 'Anterior');

      const btnNext = document.createElement('button');
      btnNext.className = 'netflix-arrow netflix-arrow-next';
      btnNext.innerHTML = '&#8250;';
      btnNext.setAttribute('aria-label', 'Próximo');

      const row = document.createElement('div');
      row.className = 'netflix-row';
      itens.forEach(p => row.appendChild(criarCard(p)));

      btnPrev.addEventListener('click', () => row.scrollBy({ left: -420, behavior: 'smooth' }));
      btnNext.addEventListener('click', () => row.scrollBy({ left: 420, behavior: 'smooth' }));

      rowWrap.appendChild(btnPrev);
      rowWrap.appendChild(row);
      rowWrap.appendChild(btnNext);
      secao.appendChild(rowWrap);
      grid.appendChild(secao);
    });
  } else {
    const wrapper = document.createElement('div');
    wrapper.className = 'grid-filtrado';
    filtrados.forEach(p => wrapper.appendChild(criarCard(p)));
    grid.appendChild(wrapper);
  }
}

document.getElementById('filtro-select').addEventListener('change', (e) => {
  filtroAtivo = e.target.value;
  renderizar();
});

document.getElementById('filtro-busca').addEventListener('input', (e) => {
  filtroBusca = e.target.value;
  renderizar();
});

document.getElementById('filtro-ordem').addEventListener('change', (e) => {
  ordemAtiva = e.target.value;
  renderizar();
});

document.getElementById('filtro-tipo').addEventListener('change', (e) => {
  filtroTipo = e.target.value;
  filtroAtivo = 'Todos';
  document.getElementById('filtro-select').value = 'Todos';
  popularFiltro();
  renderizar();
});

// Pré-preenche busca se vier de link compartilhado
if (filtroBusca) {
  document.getElementById('filtro-busca').value = filtroBusca;
}

carregarProdutos();
