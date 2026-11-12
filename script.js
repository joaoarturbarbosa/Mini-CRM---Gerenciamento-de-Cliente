"use strict";

/* =====================================================
   MINI CRM — clientes e serviços
   Dados: dois arrays (clientes e servicos) salvos no localStorage.
   Fluxo: evento -> valida -> altera array -> salva -> redesenha a tela.
   ===================================================== */

// ---------- Constantes ----------
const CHAVE_STORAGE = "miniCrmDados";
const STATUS = {
  "pendente": "Pendente",
  "em-andamento": "Em andamento",
  "concluido": "Concluído"
};
const VALOR_MAXIMO = 1000000;

// ---------- Dados (estado do programa) ----------
// Cliente: { id, nome, telefone (só dígitos), email }
// Serviço: { id, clienteId, descricao, valor (número), status }
let clientes = [];
let servicos = [];
let idClienteEmEdicao = null; // null = cadastrando; senão guarda o id do cliente editado
let temporizadorMensagem = null;

// ---------- Elementos da página ----------
const caixaMensagem = document.getElementById("mensagem");

const totalClientes = document.getElementById("total-clientes");
const totalServicos = document.getElementById("total-servicos");
const faturamento = document.getElementById("faturamento");
const faturamentoDetalhe = document.getElementById("faturamento-detalhe");

const formCliente = document.getElementById("form-cliente");
const tituloFormCliente = document.getElementById("titulo-form-cliente");
const campoNome = document.getElementById("cliente-nome");
const campoTelefone = document.getElementById("cliente-telefone");
const campoEmail = document.getElementById("cliente-email");
const botaoSalvarCliente = document.getElementById("botao-salvar-cliente");
const botaoCancelarEdicao = document.getElementById("botao-cancelar-edicao");
const campoBusca = document.getElementById("busca-cliente");
const tabelaClientes = document.getElementById("tabela-clientes");
const corpoClientes = document.getElementById("corpo-clientes");
const clientesVazio = document.getElementById("clientes-vazio");

const formServico = document.getElementById("form-servico");
const selectCliente = document.getElementById("servico-cliente");
const campoDescricao = document.getElementById("servico-descricao");
const campoValor = document.getElementById("servico-valor");
const selectStatusNovo = document.getElementById("servico-status");
const filtroStatus = document.getElementById("filtro-status");
const tabelaServicos = document.getElementById("tabela-servicos");
const corpoServicos = document.getElementById("corpo-servicos");
const servicosVazio = document.getElementById("servicos-vazio");


/* =====================================================
   FUNÇÕES AUXILIARES
   ===================================================== */

// Cria um id único para cada registro.
function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Mostra uma mensagem de sucesso ou erro e a esconde depois de 5 segundos.
// Usamos textContent (e não innerHTML), então o texto nunca é lido como HTML.
function mostrarMensagem(texto, tipo) {
  caixaMensagem.textContent = texto;
  caixaMensagem.className = "mensagem " + tipo; // "sucesso" ou "erro"
  caixaMensagem.hidden = false;

  clearTimeout(temporizadorMensagem);
  temporizadorMensagem = setTimeout(function () {
    caixaMensagem.hidden = true;
  }, 5000);
}

// Deixa o texto em minúsculas e sem acentos, para a busca achar "João" digitando "joao".
function normalizarTexto(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
}

function somenteDigitos(texto) {
  return texto.replace(/\D/g, "");
}

function formatarTelefone(digitos) {
  if (digitos.length === 11) {
    return "(" + digitos.slice(0, 2) + ") " + digitos.slice(2, 7) + "-" + digitos.slice(7);
  }
  if (digitos.length === 10) {
    return "(" + digitos.slice(0, 2) + ") " + digitos.slice(2, 6) + "-" + digitos.slice(6);
  }
  return digitos;
}

function formatarMoeda(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function buscarClientePorId(id) {
  return clientes.find(function (c) { return c.id === id; });
}

function contarServicosDoCliente(idCliente) {
  return servicos.filter(function (s) { return s.clienteId === idCliente; }).length;
}


/* =====================================================
   VALIDAÇÃO
   Cada função devolve um texto de erro, ou "" se estiver tudo certo.
   ===================================================== */

function validarCliente(nome, telefone, email, idIgnorado) {
  if (nome.length < 2) {
    return "Informe o nome do cliente (mínimo 2 caracteres).";
  }
  const digitos = somenteDigitos(telefone);
  if (digitos.length !== 10 && digitos.length !== 11) {
    return "Telefone inválido. Use DDD + número, por exemplo (85) 98765-4321.";
  }
  const modeloEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!modeloEmail.test(email)) {
    return "E-mail inválido. Use o formato nome@exemplo.com.";
  }
  const emailJaExiste = clientes.some(function (c) {
    return c.email === email.toLowerCase() && c.id !== idIgnorado;
  });
  if (emailJaExiste) {
    return "Já existe um cliente cadastrado com este e-mail.";
  }
  return "";
}

function validarServico(clienteId, descricao, textoValor, status) {
  if (clientes.length === 0) {
    return "Cadastre um cliente antes de registrar um serviço.";
  }
  if (clienteId === "" || !buscarClientePorId(clienteId)) {
    return "Escolha o cliente deste serviço.";
  }
  if (descricao.length < 3) {
    return "Informe a descrição do serviço (mínimo 3 caracteres).";
  }
  if (textoValor.trim() === "") {
    return "Informe o valor do serviço.";
  }
  const valor = Number(textoValor);
  if (isNaN(valor) || !isFinite(valor)) {
    return "O valor deve ser um número.";
  }
  if (valor <= 0) {
    return "O valor deve ser maior que zero.";
  }
  if (valor > VALOR_MAXIMO) {
    return "O valor máximo permitido é " + formatarMoeda(VALOR_MAXIMO) + ".";
  }
  if (!Object.keys(STATUS).includes(status)) {
    return "Escolha um status válido.";
  }
  return "";
}


/* =====================================================
   LOCALSTORAGE
   ===================================================== */

function salvarDados() {
  try {
    const texto = JSON.stringify({ clientes: clientes, servicos: servicos });
    localStorage.setItem(CHAVE_STORAGE, texto);
    return true;
  } catch (erro) {
    mostrarMensagem("Não foi possível salvar os dados neste navegador.", "erro");
    return false;
  }
}

// Confere se um item lido do localStorage tem o formato esperado.
function clienteValido(c) {
  return c !== null && typeof c === "object" &&
    typeof c.id === "string" && c.id !== "" &&
    typeof c.nome === "string" && c.nome.trim() !== "" &&
    typeof c.telefone === "string" &&
    typeof c.email === "string";
}

function servicoValido(s) {
  return s !== null && typeof s === "object" &&
    typeof s.id === "string" && s.id !== "" &&
    typeof s.clienteId === "string" &&
    typeof s.descricao === "string" && s.descricao.trim() !== "" &&
    typeof s.valor === "number" && isFinite(s.valor) && s.valor >= 0 &&
    Object.keys(STATUS).includes(s.status);
}

function carregarDados() {
  let texto = null;
  try {
    texto = localStorage.getItem(CHAVE_STORAGE);
  } catch (erro) {
    mostrarMensagem("Este navegador bloqueou o armazenamento local. Os dados não serão salvos.", "erro");
    return;
  }

  if (texto === null) {
    return; // primeira vez: não há nada salvo
  }

  try {
    const dados = JSON.parse(texto);
    if (dados === null || !Array.isArray(dados.clientes) || !Array.isArray(dados.servicos)) {
      throw new Error("Formato inesperado");
    }

    clientes = dados.clientes.filter(clienteValido);
    // Só ficam os serviços válidos cujo cliente ainda existe.
    servicos = dados.servicos.filter(servicoValido).filter(function (s) {
      return buscarClientePorId(s.clienteId) !== undefined;
    });

    const descartados = (dados.clientes.length - clientes.length) +
                        (dados.servicos.length - servicos.length);
    if (descartados > 0) {
      mostrarMensagem(descartados + " registro(s) inválido(s) foram ignorados ao carregar os dados.", "erro");
      salvarDados();
    }
  } catch (erro) {
    // JSON quebrado: guarda uma cópia do texto original e começa vazio.
    try {
      localStorage.setItem(CHAVE_STORAGE + "-backup", texto);
    } catch (e) {
      // se não der para guardar a cópia, seguimos mesmo assim
    }
    clientes = [];
    servicos = [];
    mostrarMensagem("Os dados salvos estavam corrompidos e foram descartados. Começando do zero.", "erro");
  }
}


/* =====================================================
   DESENHAR A TELA (renderização)
   Regra: sempre limpar o container antes de recriar os itens.
   Assim nada aparece duplicado.
   ===================================================== */

function criarCelula(rotulo, texto) {
  const td = document.createElement("td");
  td.setAttribute("data-label", rotulo);
  td.textContent = texto; // textContent = seguro contra HTML inserido pelo usuário
  return td;
}

function criarBotao(texto, classes, rotuloAcessivel, aoClicar) {
  const botao = document.createElement("button");
  botao.type = "button";
  botao.className = classes;
  botao.textContent = texto;
  botao.setAttribute("aria-label", rotuloAcessivel);
  botao.addEventListener("click", aoClicar);
  return botao;
}

function renderizarIndicadores() {
  totalClientes.textContent = clientes.length;
  totalServicos.textContent = servicos.length;

  // Somamos em centavos para evitar erros de arredondamento (0,1 + 0,2 em JS não dá 0,3).
  let totalCentavos = 0;
  let concluidos = 0;
  for (let i = 0; i < servicos.length; i++) {
    if (servicos[i].status === "concluido") {
      totalCentavos += Math.round(servicos[i].valor * 100);
      concluidos++;
    }
  }
  faturamento.textContent = formatarMoeda(totalCentavos / 100);
  faturamentoDetalhe.textContent = concluidos + (concluidos === 1 ? " serviço concluído" : " serviços concluídos");
}

function renderizarSelectClientes() {
  const selecionado = selectCliente.value; // lembra a escolha atual

  selectCliente.innerHTML = "";
  selectCliente.appendChild(new Option("Escolha um cliente", ""));
  for (let i = 0; i < clientes.length; i++) {
    // new Option(texto, valor) define o texto de forma segura
    selectCliente.appendChild(new Option(clientes[i].nome, clientes[i].id));
  }

  selectCliente.value = selecionado; // se o cliente não existe mais, volta para "Escolha um cliente"
}

function renderizarClientes() {
  const termo = normalizarTexto(campoBusca.value.trim());
  const lista = clientes.filter(function (c) {
    return normalizarTexto(c.nome).includes(termo);
  });

  corpoClientes.innerHTML = ""; // limpa antes de recriar

  for (let i = 0; i < lista.length; i++) {
    const cliente = lista[i];
    const linha = document.createElement("tr");

    linha.appendChild(criarCelula("Nome", cliente.nome));
    linha.appendChild(criarCelula("Telefone", formatarTelefone(cliente.telefone)));
    linha.appendChild(criarCelula("E-mail", cliente.email));
    linha.appendChild(criarCelula("Serviços", contarServicosDoCliente(cliente.id)));

    const celulaAcoes = document.createElement("td");
    celulaAcoes.className = "acoes";
    celulaAcoes.appendChild(criarBotao("Editar", "botao botao-secundario botao-pequeno",
      "Editar " + cliente.nome, function () { iniciarEdicao(cliente.id); }));
    celulaAcoes.appendChild(criarBotao("Excluir", "botao botao-perigo botao-pequeno",
      "Excluir " + cliente.nome, function () { excluirCliente(cliente.id); }));
    linha.appendChild(celulaAcoes);

    corpoClientes.appendChild(linha);
  }

  // Mostra a tabela ou uma mensagem de lista vazia
  tabelaClientes.hidden = lista.length === 0;
  clientesVazio.hidden = lista.length !== 0;
  if (clientes.length === 0) {
    clientesVazio.textContent = "Nenhum cliente cadastrado. Use o formulário para cadastrar o primeiro.";
  } else if (lista.length === 0) {
    clientesVazio.textContent = "Nenhum cliente encontrado para essa pesquisa.";
  }
}

function renderizarServicos() {
  const filtro = filtroStatus.value;
  const lista = servicos.filter(function (s) {
    return filtro === "todos" || s.status === filtro;
  });

  corpoServicos.innerHTML = ""; // limpa antes de recriar

  for (let i = 0; i < lista.length; i++) {
    const servico = lista[i];
    const cliente = buscarClientePorId(servico.clienteId);
    const nomeCliente = cliente ? cliente.nome : "Cliente removido";
    const linha = document.createElement("tr");

    linha.appendChild(criarCelula("Cliente", nomeCliente));
    linha.appendChild(criarCelula("Descrição", servico.descricao));
    linha.appendChild(criarCelula("Valor", formatarMoeda(servico.valor)));

    // Coluna de status: um <select> para trocar o status direto na linha
    const celulaStatus = document.createElement("td");
    celulaStatus.setAttribute("data-label", "Status");
    const selectStatus = document.createElement("select");
    selectStatus.className = "status status-" + servico.status;
    selectStatus.setAttribute("aria-label", "Status do serviço: " + servico.descricao);
    for (const chave in STATUS) {
      selectStatus.appendChild(new Option(STATUS[chave], chave));
    }
    selectStatus.value = servico.status;
    selectStatus.addEventListener("change", function () {
      alterarStatus(servico.id, selectStatus.value);
    });
    celulaStatus.appendChild(selectStatus);
    linha.appendChild(celulaStatus);

    const celulaAcoes = document.createElement("td");
    celulaAcoes.className = "acoes";
    celulaAcoes.appendChild(criarBotao("Excluir", "botao botao-perigo botao-pequeno",
      "Excluir serviço " + servico.descricao, function () { excluirServico(servico.id); }));
    linha.appendChild(celulaAcoes);

    corpoServicos.appendChild(linha);
  }

  tabelaServicos.hidden = lista.length === 0;
  servicosVazio.hidden = lista.length !== 0;
  if (servicos.length === 0) {
    servicosVazio.textContent = "Nenhum serviço registrado ainda.";
  } else if (lista.length === 0) {
    servicosVazio.textContent = "Nenhum serviço com esse status.";
  }
}

// Redesenha tudo. Chamada depois de qualquer alteração nos dados.
function renderizarTudo() {
  renderizarIndicadores();
  renderizarSelectClientes();
  renderizarClientes();
  renderizarServicos();
}


/* =====================================================
   AÇÕES — CLIENTES
   ===================================================== */

function limparFormularioCliente() {
  formCliente.reset();
  idClienteEmEdicao = null;
  tituloFormCliente.textContent = "Novo cliente";
  botaoSalvarCliente.textContent = "Cadastrar cliente";
  botaoCancelarEdicao.hidden = true;
}

function iniciarEdicao(id) {
  const cliente = buscarClientePorId(id);
  if (!cliente) {
    return;
  }
  idClienteEmEdicao = id;
  campoNome.value = cliente.nome;
  campoTelefone.value = formatarTelefone(cliente.telefone);
  campoEmail.value = cliente.email;

  tituloFormCliente.textContent = "Editar cliente";
  botaoSalvarCliente.textContent = "Salvar alterações";
  botaoCancelarEdicao.hidden = false;
  campoNome.focus();
}

function salvarCliente(evento) {
  evento.preventDefault(); // impede a página de recarregar

  const nome = campoNome.value.trim();
  const telefone = campoTelefone.value.trim();
  const email = campoEmail.value.trim();

  const erro = validarCliente(nome, telefone, email, idClienteEmEdicao);
  if (erro !== "") {
    mostrarMensagem(erro, "erro");
    return;
  }

  const dadosLimpos = {
    nome: nome,
    telefone: somenteDigitos(telefone),
    email: email.toLowerCase()
  };

  let mensagem;
  if (idClienteEmEdicao !== null) {
    const cliente = buscarClientePorId(idClienteEmEdicao);
    cliente.nome = dadosLimpos.nome;
    cliente.telefone = dadosLimpos.telefone;
    cliente.email = dadosLimpos.email;
    mensagem = "Cliente atualizado com sucesso.";
  } else {
    clientes.push({
      id: gerarId(),
      nome: dadosLimpos.nome,
      telefone: dadosLimpos.telefone,
      email: dadosLimpos.email
    });
    mensagem = "Cliente cadastrado com sucesso.";
  }

  limparFormularioCliente();
  campoBusca.value = ""; // limpa a busca para o cliente salvo aparecer na lista
  if (salvarDados()) {
    mostrarMensagem(mensagem, "sucesso");
  }
  renderizarTudo();
}

function excluirCliente(id) {
  const cliente = buscarClientePorId(id);
  if (!cliente) {
    return;
  }

  const quantidade = contarServicosDoCliente(id);
  let pergunta = 'Excluir o cliente "' + cliente.nome + '"?';
  if (quantidade > 0) {
    pergunta += "\nOs " + quantidade + " serviço(s) deste cliente também serão removidos.";
  }
  if (!window.confirm(pergunta)) {
    return;
  }

  // filter devolve um novo array sem o item removido
  clientes = clientes.filter(function (c) { return c.id !== id; });
  servicos = servicos.filter(function (s) { return s.clienteId !== id; });

  if (idClienteEmEdicao === id) {
    limparFormularioCliente();
  }
  if (salvarDados()) {
    mostrarMensagem("Cliente excluído com sucesso.", "sucesso");
  }
  renderizarTudo();
}


/* =====================================================
   AÇÕES — SERVIÇOS
   ===================================================== */

function salvarServico(evento) {
  evento.preventDefault();

  const clienteId = selectCliente.value;
  const descricao = campoDescricao.value.trim();
  const textoValor = campoValor.value;
  const status = selectStatusNovo.value;

  const erro = validarServico(clienteId, descricao, textoValor, status);
  if (erro !== "") {
    mostrarMensagem(erro, "erro");
    return;
  }

  servicos.push({
    id: gerarId(),
    clienteId: clienteId,
    descricao: descricao,
    valor: Math.round(Number(textoValor) * 100) / 100,
    status: status
  });

  formServico.reset();
  if (salvarDados()) {
    mostrarMensagem("Serviço registrado com sucesso.", "sucesso");
  }
  renderizarTudo();
}

function alterarStatus(id, novoStatus) {
  const servico = servicos.find(function (s) { return s.id === id; });
  if (!servico || !Object.keys(STATUS).includes(novoStatus)) {
    return;
  }
  servico.status = novoStatus;
  if (salvarDados()) {
    mostrarMensagem("Status alterado para " + STATUS[novoStatus] + ".", "sucesso");
  }
  renderizarTudo(); // se um filtro estiver ativo, o serviço pode sair da lista
}

function excluirServico(id) {
  const servico = servicos.find(function (s) { return s.id === id; });
  if (!servico) {
    return;
  }
  if (!window.confirm('Excluir o serviço "' + servico.descricao + '"?')) {
    return;
  }
  servicos = servicos.filter(function (s) { return s.id !== id; });
  if (salvarDados()) {
    mostrarMensagem("Serviço excluído com sucesso.", "sucesso");
  }
  renderizarTudo();
}


/* =====================================================
   EVENTOS
   ===================================================== */

formCliente.addEventListener("submit", salvarCliente);
botaoCancelarEdicao.addEventListener("click", function () {
  limparFormularioCliente();
  mostrarMensagem("Edição cancelada.", "sucesso");
});
campoBusca.addEventListener("input", renderizarClientes);

formServico.addEventListener("submit", salvarServico);
filtroStatus.addEventListener("change", renderizarServicos);


/* =====================================================
   INÍCIO
   ===================================================== */

carregarDados();
renderizarTudo();