#Mini CRM — Gerenciamento de Clientes e Serviços

Projeto acadêmico feito apenas com HTML5, CSS3 e JavaScript puro. Sem frameworks, bibliotecas, backend ou login. Os dados ficam salvos no navegador (`localStorage`).

#Funcionalidades

- Cadastrar, editar e excluir clientes (nome, telefone e e-mail)
- Pesquisar clientes pelo nome (ignora maiúsculas e acentos)
- Registrar serviços de um cliente (descrição, valor e status)
- Alterar o status: pendente, em andamento ou concluído
- Filtrar serviços por status
- Indicadores: total de clientes, total de serviços e faturamento dos serviços concluídos
- Mensagens de sucesso e de erro
- Ao excluir um cliente, o sistema pede confirmação e remove também os serviços dele

#Estrutura


mini-crm/
├── index.html   # estrutura da página
├── style.css    # visual e responsividade
├── script.js    # lógica do sistema
└── README.md


#Como executar

1. Baixe a pasta `mini-crm`.
2. Dê dois cliques em `index.html` (abre no navegador).

Não precisa instalar nada.


#Como os dados são armazenados

- O programa mantém dois arrays: `clientes` e `servicos`.
- Cada serviço guarda o `clienteId` do cliente a que pertence.
- A cada alteração, os dois arrays são salvos no `localStorage` como um único texto JSON, na chave `miniCrmDados`.
- Ao abrir a página, `carregarDados()` lê esse texto, converte de volta com `JSON.parse` e confere cada item. Itens inválidos são ignorados e o usuário é avisado.
- Se o JSON estiver quebrado, o sistema começa vazio, avisa o usuário e guarda uma cópia do texto original na chave `miniCrmDados-backup`.
- Os dados ficam só neste navegador e neste computador. Limpar os dados do navegador apaga tudo.

#Como os eventos funcionam

- `submit` dos formulários: valida os campos, altera o array, salva e redesenha a tela. O `preventDefault()` evita que a página recarregue.
- `click` nos botões Editar e Excluir: cada botão é criado com seu próprio `addEventListener`, já ligado ao id do cliente ou do serviço.
- `change` do seletor de status de cada serviço e do filtro de status.
- `input` do campo de busca: a lista de clientes é filtrada a cada letra digitada.

#Como o DOM é atualizado

1. Qualquer alteração muda primeiro os arrays.
2. Depois `renderizarTudo()` redesenha indicadores, lista de clientes, lista de serviços e o seletor de clientes.
3. Cada função de renderização esvazia a tabela antes de recriar as linhas. Por isso nada aparece duplicado.
4. Os textos digitados pelo usuário são sempre inseridos com `textContent` (ou `new Option`), nunca com `innerHTML`. Assim, um nome como `<b>teste</b>` aparece como texto e não vira HTML.

#Validações

- Nome: mínimo de 2 caracteres.
- Telefone: DDD + número (10 ou 11 dígitos).
- E-mail: formato válido e sem repetição entre clientes.
- Serviço: cliente escolhido, descrição com mínimo de 3 caracteres, valor maior que zero e até R$ 1.000.000,00.

#Cenários de teste

| # | Cenário | Resultado esperado | Situação |
|---|---------|--------------------|----------|
| 1 | Cadastrar cliente com dados válidos | Cliente aparece na tabela, contador sobe, mensagem de sucesso | Aprovado |
| 2 | Cadastrar com nome vazio, telefone ou e-mail inválido, e-mail repetido | Cadastro bloqueado com mensagem de erro | Aprovado |
| 3 | Editar um cliente | Tabela atualizada, sem linha duplicada, formulário volta ao modo cadastro | Aprovado |
| 4 | Pesquisar "joao" para achar "João" e depois pesquisar algo inexistente | Lista filtrada; aviso quando não há resultado | Aprovado |
| 5 | Registrar serviços com status diferentes | Contador de serviços sobe; faturamento soma só os concluídos | Aprovado |
| 6 | Registrar serviço com valor negativo, zero, vazio, descrição curta ou sem cliente | Cadastro bloqueado com mensagem de erro | Aprovado |
| 7 | Alterar o status de um serviço e usar o filtro | Faturamento recalculado; filtro mostra só o status escolhido | Aprovado |
| 8 | Atualizar a página (F5) | Clientes e serviços continuam na tela | Aprovado |
| 9 | Excluir um serviço (com confirmação) | Serviço some e o contador diminui | Aprovado |
| 10 | Excluir cliente: cancelar e depois confirmar | Cancelar não muda nada; confirmar remove o cliente e seus serviços | Aprovado |
| 11 | Dados corrompidos no localStorage (JSON quebrado, `null`, itens inválidos, serviço sem cliente) | A página abre normalmente e avisa sobre o problema | Aprovado |
| 12 | Digitar HTML no nome ou na descrição (`<img ...>`, `<b>`) | Aparece como texto, sem executar nada | Aprovado |
| 13 | Filtrar e renderizar várias vezes seguidas | Nenhuma linha duplicada | Aprovado |
| 14 | Somar 0,10 + 0,20 em serviços concluídos | Faturamento de R$ 0,30 (sem erro de arredondamento) | Aprovado |
| 15 | Abrir em tela de celular, tablet e computador | Layout se adapta; tabelas viram cartões no celular | Pendente: conferir manualmente |
| 16 | Teste visual em Chrome, Firefox e Edge | Aparência e botões iguais | Pendente: conferir manualmente |

Os cenários 1 a 14 foram executados automaticamente num navegador simulado (jsdom). Os cenários 15 e 16 dependem de olhar a tela de verdade: abra o `index.html`, aperte F12, ative o modo dispositivo e teste larguras como 360px, 768px e 1280px.

#Possíveis melhorias

- Editar um serviço já registrado (hoje só é possível trocar o status ou excluir)
- Exportar e importar os dados em arquivo
- Paginação das tabelas