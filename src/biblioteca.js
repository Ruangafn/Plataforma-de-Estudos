/*
 * Biblioteca de Materiais
 * Guarda assuntos já estudados (PDFs, aulas, resumos e cadernos de questões)
 * para montar a grade de um novo concurso: o aluno marca os assuntos do edital
 * e eles entram no plano atual com os links prontos.
 *
 * Os links são dados do aluno: entram por um arquivo importado (JSON ou CSV)
 * e ficam no appData (nuvem) e no aparelho, nunca no código do site.
 */
(function () {
  'use strict';

  var STORE_KEY = 'studyPlannerBiblioteca';
  var selected = {};
  var filtro = '';
  var abertos = {};

  var esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var norm = function (s) {
    return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();
  };
  var urlOk = function (u) {
    u = String(u || '').trim();
    return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
  };
  var alerta = function (msg) { if (typeof window.customAlert === 'function') window.customAlert(msg); else alert(msg); };
  var confirma = function (msg, ok) { if (typeof window.customConfirm === 'function') window.customConfirm(msg, ok); else if (confirm(msg)) ok(); };
  var salvar = function () { if (typeof window.saveData === 'function') window.saveData(); };

  /* ---------- dados ---------- */
  function limparItem(x, i) {
    if (!x || typeof x !== 'object') return null;
    var materia = String(x.materia || '').trim(), assunto = String(x.assunto || '').trim();
    if (!materia || !assunto) return null;
    var mats = (Array.isArray(x.materiais) ? x.materiais : []).map(function (m) {
      return { nome: String((m && m.nome) || 'Material').trim().slice(0, 40), url: urlOk(m && m.url) };
    }).filter(function (m) { return m.url; });
    return {
      id: String(x.id || ('bib_' + i + '_' + norm(materia + assunto).replace(/[^a-z0-9]+/g, '').slice(0, 24))),
      materia: materia.slice(0, 120),
      assunto: assunto.slice(0, 300),
      materiais: mats,
      aula: urlOk(x.aula),
      resumo: urlOk(x.resumo),
      questoes: urlOk(x.questoes),
      origem: String(x.origem || '').trim().slice(0, 80)
    };
  }

  function lerGuardada() {
    try { var v = JSON.parse(localStorage.getItem(STORE_KEY) || 'null'); return v && Array.isArray(v.itens) ? v : null; } catch (e) { return null; }
  }

  // a biblioteca vale para todos os perfis: fica no aparelho e é copiada para o perfil aberto (que vai para a nuvem)
  function B() {
    var ad = window.appData;
    if (!ad) return { itens: [] };
    if (!ad.biblioteca || !Array.isArray(ad.biblioteca.itens) || !ad.biblioteca.itens.length) {
      var g = lerGuardada();
      if (g && g.itens.length) ad.biblioteca = { itens: g.itens, atualizada: g.atualizada || '' };
      else if (!ad.biblioteca || !Array.isArray(ad.biblioteca.itens)) ad.biblioteca = { itens: [] };
    }
    return ad.biblioteca;
  }

  function guardar(itens) {
    var b = { itens: itens, atualizada: new Date().toISOString() };
    window.appData.biblioteca = b;
    try { localStorage.setItem(STORE_KEY, JSON.stringify(b)); } catch (e) { console.warn('[Biblioteca] não deu para guardar no aparelho', e); }
    salvar();
  }

  /* ---------- importação ---------- */
  function parseCSV(txt) {
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < txt.length; i++) {
      var c = txt[i];
      if (q) {
        if (c === '"' && txt[i + 1] === '"') { cell += '"'; i++; }
        else if (c === '"') q = false;
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',' || c === ';') { row.push(cell); cell = ''; }
      else if (c === '\n') { row.push(cell); rows.push(row); row = []; cell = ''; }
      else if (c !== '\r') cell += c;
    }
    if (cell || row.length) { row.push(cell); rows.push(row); }
    return rows;
  }

  function itensDoCSV(txt) {
    var rows = parseCSV(txt.replace(/^﻿/, ''));
    if (!rows.length) return [];
    var head = rows[0].map(norm);
    var col = function (re) { for (var i = 0; i < head.length; i++) if (re.test(head[i])) return i; return -1; };
    var cMat = col(/^materia|disciplina/), cAss = col(/^assunto|topico/), cAula = col(/aula/), cRes = col(/resumo/),
      cQ = col(/quest/), cDrive = col(/drive|pdf|arquivo/);
    if (cMat < 0 || cAss < 0) return [];
    return rows.slice(1).map(function (r) {
      var mats = [];
      if (cDrive >= 0) String(r[cDrive] || '').split(/\s*\|\s*|\s+/).forEach(function (u) { if (urlOk(u)) mats.push({ nome: 'PDF', url: u }); });
      return { materia: r[cMat], assunto: r[cAss], materiais: mats, aula: r[cAula], resumo: r[cRes], questoes: r[cQ] };
    });
  }

  window.bibImportar = function (input) {
    var f = input && input.files && input.files[0];
    if (!f) return;
    if (f.size > 2 * 1024 * 1024) { input.value = ''; return alerta('Esse arquivo é grande demais para a biblioteca (máximo 2 MB).'); }
    var r = new FileReader();
    r.onload = function () {
      input.value = '';
      var txt = String(r.result || ''), brutos = [];
      try {
        if (/^\s*[\[{]/.test(txt)) { var j = JSON.parse(txt); brutos = Array.isArray(j) ? j : (j.itens || []); }
        else brutos = itensDoCSV(txt);
      } catch (e) { return alerta('Não consegui ler esse arquivo. Use o arquivo da biblioteca (.json) ou uma planilha salva como CSV.'); }
      var novos = brutos.map(limparItem).filter(Boolean);
      if (!novos.length) return alerta('Não encontrei assuntos nesse arquivo. A planilha precisa das colunas Matéria e Assunto.');
      // junta com o que já existe: mesmo assunto da mesma matéria é atualizado
      var atuais = B().itens.slice(), idx = {};
      atuais.forEach(function (x, i) { idx[norm(x.materia) + '|' + norm(x.assunto)] = i; });
      var add = 0, upd = 0;
      novos.forEach(function (x) {
        var k = norm(x.materia) + '|' + norm(x.assunto);
        if (idx[k] !== undefined) { x.id = atuais[idx[k]].id; atuais[idx[k]] = x; upd++; }
        else { idx[k] = atuais.length; atuais.push(x); add++; }
      });
      guardar(atuais);
      render();
      alerta(add + ' assuntos novos na biblioteca' + (upd ? ' e ' + upd + ' atualizados.' : '.'));
    };
    r.readAsText(f, 'utf-8');
  };

  window.bibLimpar = function () {
    confirma('Apagar a biblioteca deste aparelho e deste perfil? Os assuntos que você já colocou no plano continuam lá.', function () {
      window.appData.biblioteca = { itens: [] };
      try { localStorage.removeItem(STORE_KEY); } catch (e) {}
      selected = {};
      salvar();
      render();
    });
  };

  /* ---------- seleção ---------- */
  function noPlano(x) {
    var s = (window.appData.subjects || []).find(function (s) { return norm(s.name) === norm(x.materia); });
    return !!(s && (s.topics || []).some(function (t) { return norm(t.name) === norm(x.assunto); }));
  }
  function visiveis() {
    var f = norm(filtro);
    return B().itens.filter(function (x) { return !f || norm(x.materia + ' ' + x.assunto).indexOf(f) >= 0; });
  }
  window.bibToggle = function (id, on) { if (on) selected[id] = 1; else delete selected[id]; atualizarBarra(); };
  window.bibToggleMateria = function (mat, on) {
    visiveis().forEach(function (x) { if (x.materia === mat) { if (on) selected[x.id] = 1; else delete selected[x.id]; } });
    render();
  };
  window.bibAbrirMateria = function (mat, el) { abertos[mat] = el.open; };
  window.bibFiltrar = function (v) { filtro = v; render(true); };
  window.bibLimparSelecao = function () { selected = {}; render(); };

  function atualizarBarra() {
    var n = Object.keys(selected).length, b = document.getElementById('bib-add-btn'), c = document.getElementById('bib-count');
    if (b) { b.disabled = !n; b.textContent = n ? 'Adicionar ao meu plano (' + n + ')' : 'Adicionar ao meu plano'; }
    if (c) c.textContent = n ? n + ' selecionado' + (n > 1 ? 's' : '') : 'nenhum selecionado';
  }

  /* ---------- adicionar ao plano ---------- */
  var CORES = ['#3b82f6', '#22c55e', '#f59e0b', '#ef4444', '#a855f7', '#06b6d4', '#ec4899', '#84cc16', '#f97316', '#14b8a6'];
  function genId(p) { return typeof window.generateId === 'function' ? window.generateId(p) : p + '_' + Math.random().toString(36).slice(2, 11); }

  function materiaisDoItem(x) {
    var m = x.materiais.slice();
    if (x.aula) m.push({ nome: 'Aula', url: x.aula });
    if (x.resumo) m.push({ nome: 'Resumo', url: x.resumo });
    if (x.questoes) m.push({ nome: 'Questões', url: x.questoes });
    return m;
  }

  window.bibAdicionar = function () {
    var ids = Object.keys(selected);
    if (!ids.length) return;
    var ad = window.appData, novasMat = 0, novos = 0, atualizados = 0;
    ad.subjects = ad.subjects || [];
    B().itens.forEach(function (x) {
      if (!selected[x.id]) return;
      var sub = ad.subjects.find(function (s) { return norm(s.name) === norm(x.materia); });
      if (!sub) {
        sub = { id: genId('sub'), name: x.materia, weight: 3, color: CORES[ad.subjects.length % CORES.length], hidden: false, topics: [] };
        ad.subjects.push(sub);
        novasMat++;
      }
      sub.topics = sub.topics || [];
      var mats = materiaisDoItem(x);
      var top = sub.topics.find(function (t) { return norm(t.name) === norm(x.assunto); });
      if (top) {
        var tem = {};
        (top.materiais || []).forEach(function (m) { tem[m.url] = 1; });
        top.materiais = (top.materiais || []).concat(mats.filter(function (m) { return !tem[m.url]; }));
        if (!top.link) top.link = x.questoes || (x.materiais[0] && x.materiais[0].url) || '';
        atualizados++;
      } else {
        sub.topics.push({
          id: genId('top'), name: x.assunto, editalCode: (sub.topics.length + 1) + '.0',
          teoHours: 2.0, revHours: 0.5, queHours: 1.0,
          phases: ['Teoria', 'Revisão', 'Questões'], currentPhaseIdx: 0, rounds: 0, status: 'pending',
          qTotal: 0, qCorrect: 0,
          link: x.questoes || (x.materiais[0] && x.materiais[0].url) || '',
          materiais: mats,
          skipTheory: false, markedForRever: false, reverPriority: 'high'
        });
        novos++;
      }
    });
    selected = {};
    salvar();
    if (typeof window.renderAll === 'function') window.renderAll();
    render();
    var partes = [];
    if (novos) partes.push(novos + ' assunto' + (novos > 1 ? 's' : '') + ' no plano');
    if (novasMat) partes.push(novasMat + ' matéria' + (novasMat > 1 ? 's' : '') + ' nova' + (novasMat > 1 ? 's' : ''));
    if (atualizados) partes.push(atualizados + ' que já estava' + (atualizados > 1 ? 'm' : '') + ' ganhou os links');
    alerta('Pronto: ' + partes.join(', ') + '. Ajuste pesos em Disciplinas & Pesos e as horas no Edital Verticalizado.');
  };

  /* ---------- botões de material (usados também no plano) ---------- */
  var ICONE = function (nome) {
    var n = norm(nome);
    return /aula/.test(n) ? '▶️' : /resumo/.test(n) ? '📝' : /quest/.test(n) ? '✏️' : /slide/.test(n) ? '🖼️' : '📄';
  };
  function botoes(lista, cls) {
    return lista.map(function (m) {
      return '<a class="' + cls + '" href="' + esc(m.url) + '" target="_blank" rel="noopener noreferrer">' + ICONE(m.nome) + ' ' + esc(m.nome) + '</a>';
    }).join('');
  }
  // lista de materiais de um assunto do plano (para Metas do Dia e Edital)
  window.bibLinksDoAssunto = function (t, cls) {
    var lista = (t && Array.isArray(t.materiais) ? t.materiais : []).map(function (m) { return { nome: m.nome, url: urlOk(m.url) }; }).filter(function (m) { return m.url; });
    var lk = urlOk(t && t.link);
    if (lk && !lista.some(function (m) { return m.url === lk; })) lista.push({ nome: 'Material', url: lk });
    return botoes(lista, cls || 'bib-link');
  };

  /* ---------- tela ---------- */
  function render(manterFoco) {
    var el = document.getElementById('view-pp-biblioteca');
    if (!el) return;
    var itens = B().itens;
    var head = '<div class="pp-head"><h2>📦 Biblioteca de Materiais</h2><p>Seus materiais guardados por assunto. Marque os assuntos que caem no próximo edital e adicione ao seu plano com os links prontos.</p></div>';
    var arquivo = '<input type="file" id="bib-file" accept=".json,.csv,application/json,text/csv" style="display:none" onchange="bibImportar(this)">';
    if (!itens.length) {
      el.innerHTML = head + arquivo +
        '<div class="pp-card pp-empty"><div class="big">📦</div><h3>Biblioteca vazia</h3>' +
        '<p class="pp-muted">Importe o arquivo da biblioteca (.json) ou a sua planilha de materiais salva como CSV, com as colunas Matéria, Assunto, Aula, Resumo, Questões e Link no Drive.</p>' +
        '<div class="pp-actions" style="justify-content:center"><button class="pp-btn main" onclick="document.getElementById(\'bib-file\').click()">📥 Importar materiais</button></div></div>';
      return;
    }
    var vis = visiveis(), grupos = {}, ordem = [];
    vis.forEach(function (x) { if (!grupos[x.materia]) { grupos[x.materia] = []; ordem.push(x.materia); } grupos[x.materia].push(x); });
    var origens = {};
    itens.forEach(function (x) { if (x.origem) origens[x.origem] = 1; });
    var noPlanoN = itens.filter(noPlano).length;

    var html = head + arquivo +
      '<div class="bib-bar pp-card">' +
        '<input type="search" id="bib-busca" placeholder="Buscar assunto ou matéria…" value="' + esc(filtro) + '" oninput="bibFiltrar(this.value)">' +
        '<div class="bib-bar-acoes"><span class="pp-muted" id="bib-count"></span>' +
        '<button class="pp-btn main" id="bib-add-btn" onclick="bibAdicionar()">Adicionar ao meu plano</button></div>' +
      '</div>' +
      '<p class="pp-muted bib-resumo">' + itens.length + ' assuntos em ' + Object.keys(itens.reduce(function (a, x) { a[x.materia] = 1; return a; }, {})).length + ' matérias · ' + noPlanoN + ' já no plano deste perfil</p>';

    if (!vis.length) html += '<div class="pp-card pp-empty"><p class="pp-muted">Nada encontrado para essa busca.</p></div>';
    ordem.forEach(function (mat) {
      var lista = grupos[mat], todos = lista.every(function (x) { return selected[x.id]; });
      var aberto = filtro ? true : !!abertos[mat];
      html += '<details class="bib-grupo pp-card"' + (aberto ? ' open' : '') + ' ontoggle="bibAbrirMateria(this.dataset.m,this)" data-m="' + esc(mat) + '">' +
        '<summary><b>' + esc(mat) + '</b><span class="pp-muted">' + lista.length + ' assunto' + (lista.length > 1 ? 's' : '') + '</span></summary>' +
        '<label class="bib-todos"><input type="checkbox"' + (todos ? ' checked' : '') + ' onchange="bibToggleMateria(this.dataset.m,this.checked)" data-m="' + esc(mat) + '"> Marcar todos desta matéria</label>';
      lista.forEach(function (x) {
        var ja = noPlano(x);
        html += '<div class="bib-item">' +
          '<label class="bib-check"><input type="checkbox"' + (selected[x.id] ? ' checked' : '') + ' onchange="bibToggle(\'' + esc(x.id) + '\',this.checked)">' +
          '<span>' + esc(x.assunto) + (ja ? ' <span class="pp-chip ok">✓ no plano</span>' : '') + '</span></label>' +
          '<div class="bib-links">' + (botoes(materiaisDoItem(x), 'bib-link') || '<span class="pp-muted">sem links</span>') + '</div>' +
        '</div>';
      });
      html += '</details>';
    });
    html += '<div class="pp-actions bib-rodape">' +
      '<button class="pp-btn" onclick="document.getElementById(\'bib-file\').click()">📥 Importar ou atualizar</button>' +
      '<button class="pp-btn" onclick="bibLimparSelecao()">Desmarcar tudo</button>' +
      '<button class="pp-btn" onclick="bibLimpar()">🗑️ Apagar biblioteca</button></div>' +
      (Object.keys(origens).length ? '<p class="pp-muted" style="font-size:11px;margin-top:10px">Origem dos materiais: ' + esc(Object.keys(origens).join(', ')) + '</p>' : '');
    el.innerHTML = html;
    atualizarBarra();
    if (manterFoco) {
      var b = document.getElementById('bib-busca');
      if (b) { b.focus(); b.setSelectionRange(b.value.length, b.value.length); }
    }
  }
  window.renderBiblioteca = function () { render(); };
})();
