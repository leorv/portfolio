// Extra material for each project. Titles, primary images and links come from the cards.
window.LRV_CASES = {
  mais: {
    stack: [".NET", "CQRS", "EF Core", "Dapper", "PostgreSQL", "Angular / Ionic", "Docker"],
    extraImage: "mais-construcoes-01.webp",
    pt: {
      lead: "Na prefeitura, eu precisava explicar de onde vinha o preço de cada serviço e conferir quanto já tinha sido executado. Ao desenvolver o Mais Construções, transformei essas duas perguntas em regras de negócio.",
      sections: [
        {
          demo: "bdi",
          title: "Como preservar o preço de um serviço?",
          text: "Ao incluir uma composição de uma base como SINAPI ou CDHU, gravo uma cópia dos valores usados no orçamento. Uma atualização do catálogo não altera silenciosamente o preço escolhido. A planilha soma os serviços diretos e os subgrupos uma única vez, sem arredondamentos intermediários no cálculo do BDI.",
          evidence: "Teste de domínio · Duas unidades de R$ 15 somam R$ 30. Com 20% de benefícios e despesas indiretas (BDI), o serviço, a meta e o orçamento de teste chegam ao mesmo total de R$ 36.",
        },
        {
          title: "Como impedir uma medição acima do saldo?",
          text: "O usuário pode informar quantidade ou percentual. Converto ambos para a mesma unidade e verifico o saldo de cada serviço antes de aplicar o lote. Uma medição encerrada fica protegida contra novas alterações.",
          evidence: "Exemplo · De 10 m² contratados, 2 m² já foram medidos. Se alguém lançar mais 9 m², o sistema recusa o lote inteiro e preserva os lançamentos anteriores.",
        },
        {
          title: "O que muda no banco ao renomear um grupo?",
          text: "Uma alteração de nome não precisa regravar serviços, preços nem ajustes manuais. Limitei a escrita ao nó alterado e tratei o conflito entre edições concorrentes da mesma planilha.",
          evidence: "Teste de integração · Um interceptor do EF Core conta os comandos SQL enviados ao PostgreSQL. Ao renomear o grupo, o teste exige um único UPDATE nos nós e nenhum UPDATE nos serviços, preços salvos ou ajustes.",
        },
      ],
      extraCaption: "Painel de acompanhamento de obras e medições",
    },
    en: {
      lead: "In municipal engineering I had to explain where each unit price came from and verify how much work had been completed. I turned those questions into business rules in Mais Construções.",
      sections: [
        {
          demo: "bdi",
          title: "How do you preserve a quoted price?",
          text: "When an estimator selects a cost breakdown from a catalog such as SINAPI or CDHU, I store a snapshot of the values used. Updating the catalog cannot silently reprice the estimate. The calculation counts direct items and nested groups once and avoids intermediate rounding when applying the markup.",
          evidence: "Domain test · Two units at R$15 cost R$30. With a 20% markup for overhead and profit (BDI), the item, its parent and the test estimate all total R$36.",
        },
        {
          title: "How much work can be claimed?",
          text: "Users enter a quantity or a percentage. I convert both to the same unit and check each remaining balance before applying the batch. Closed progress reports can no longer be edited.",
          evidence: "Example · If 2 of 10 contracted square meters have already been claimed, a claim for another 9 fails. The entire batch is rejected and previous entries remain intact.",
        },
        {
          title: "What gets written when a group is renamed?",
          text: "A name change should leave services, price snapshots and manual overrides untouched. I limited writes to the edited node and handled competing edits to the same estimate.",
          evidence: "Integration test · An EF Core interceptor counts SQL statements sent to PostgreSQL. The test expects one UPDATE on budget nodes and no updates to services, price snapshots or overrides.",
        },
      ],
      extraCaption: "Dashboard tracking construction projects and progress claims",
    },
  },
  comex: {
    stack: [".NET 8", "Clean Architecture", "DDD", "MySQL", "SQL Server", "REST", "Web scraping", "Azure Pipelines"],
    pt: {
      lead: "Dediquei janeiro de 2026 ao desenvolvimento de um robô que consulta a Receita Federal, integra serviços de comércio exterior e leva os dados ao sistema principal da e.Mix.",
      sections: [
        {
          title: "Da consulta ao sistema principal",
          text: "O robô cria jobs para as consultas automáticas e organiza o processamento em pipelines. O trabalho incluiu consumir APIs REST e extrair dados de páginas web. A etapa final integra os resultados ao sistema que a equipe já utiliza.",
        },
        {
          title: "Onde ficam as regras de negócio?",
          text: "Usei Clean Architecture para separar a coordenação das consultas dos detalhes de acesso a APIs, páginas e bancos de dados. Apliquei conceitos de DDD nas partes com regras de negócio próprias. Assim, uma mudança no formato de uma página pode ser tratada na camada de integração.",
        },
        {
          title: "Dados e entrega",
          text: "Trabalhei com MySQL e SQL Server para a integração de dados e usei Azure Pipelines no processo de entrega da aplicação .NET 8.",
          evidence: "Projeto proprietário · A imagem é uma ilustração conceitual. Os dados, o código e a infraestrutura da empresa permanecem privados.",
        },
      ],
    },
    en: {
      lead: "Throughout January 2026 I built a bot that queries Brazil’s Federal Revenue Service, integrates with foreign trade services and brings the results into the main e.Mix application.",
      sections: [
        {
          title: "From query to application",
          text: "The bot creates jobs for automated queries and coordinates processing through pipelines. I worked with REST APIs and web scraping to collect data. The final step integrates the results into the system the team already uses.",
        },
        {
          title: "Where do business rules belong?",
          text: "I used Clean Architecture to separate query orchestration from the mechanics of accessing APIs, web pages and databases. I applied selected domain-driven design concepts to the parts with their own business rules. Changes to a page format can then be handled in the integration layer.",
        },
        {
          title: "Data and delivery",
          text: "I worked with MySQL and SQL Server for data integration and used Azure Pipelines to deliver the .NET 8 application.",
          evidence: "Proprietary work · The illustration is conceptual. Company data, source code and infrastructure remain private.",
        },
      ],
    },
  },
  financas: {
    stack: ["Angular", "TypeScript", "Angular Material", "ECharts", "PDF", "CSV"],
    extraImage: "meu-bolso-02.webp",
    pt: {
      lead: "Queria acompanhar receitas e despesas sem enviar o histórico financeiro a um servidor. No Meu Bolso, cadastro, filtros, gráficos e relatórios funcionam no próprio navegador.",
      sections: [
        {
          title: "O que muda quando os dados ficam no dispositivo?",
          text: "A pessoa pode usar o app sem conexão e retomar o trabalho após recarregar a página. Como os dados ficam no navegador, limpar o armazenamento local pode apagar o histórico. Implementei importação e exportação para permitir cópias de segurança e troca de dispositivo.",
        },
        {
          title: "Quanto do saldo já se realizou?",
          text: "Separei lançamentos pagos dos previstos. O relatório em PDF registra o período e os filtros aplicados. Transferências e pagamentos de fatura ficam fora das despesas por categoria para evitar contar o mesmo gasto duas vezes.",
        },
      ],
      extraCaption: "Resumo mensal em PDF com saldos e despesas por categoria",
    },
    en: {
      lead: "I wanted to track income and expenses without sending financial records to a server. Meu Bolso handles data entry, filtering, charts and reports in the browser.",
      sections: [
        {
          title: "What does local storage mean for users?",
          text: "People can work offline and return to their records after a reload. Clearing browser storage can erase the history, so I added import and export for backups and transfers between devices.",
        },
        {
          title: "How much of the balance has actually cleared?",
          text: "I separated paid transactions from forecasts. The PDF report records the date range and active filters. Category totals exclude transfers and credit card bill payments to avoid counting the same expense twice.",
        },
      ],
      extraCaption: "Monthly PDF showing balances and expenses by category",
    },
  },
  clips: {
    video: "clips-demo.mp4",
    poster: "clips-demo.jpg",
    stack: ["Python", "PyQt5", "PyInstaller", "GitHub Actions"],
    pt: {
      lead: "O desafio era criar uma companhia de desktop que reagisse ao usuário sem capturar a tela, ler o teclado ou precisar de conexão.",
      sections: [
        {
          title: "Interação local",
          text: "Usei janelas transparentes do PyQt5 e animações de sprites. Os olhos acompanham o cursor e, após 35 segundos sem movimento do mouse, o mascote adormece. O usuário pode arrastá-lo e salvar suas preferências.",
        },
        {
          title: "Distribuição",
          text: "Empacotei o interpretador, as bibliotecas e a arte com PyInstaller. O GitHub Actions gera executáveis para Windows 10 e 11 e Linux com X11.",
        },
      ],
    },
    en: {
      lead: "I wanted a desktop companion that could respond to the user without capturing the screen, reading keystrokes or connecting to a server.",
      sections: [
        {
          title: "Local interaction",
          text: "I used transparent PyQt5 windows and animated sprites. The eyes follow the cursor and the mascot falls asleep after 35 seconds without mouse movement. Users can drag the character and save preferences.",
        },
        {
          title: "Distribution",
          text: "I bundled the interpreter, libraries and artwork with PyInstaller. GitHub Actions builds executables for Windows 10 and 11 and Linux with X11.",
        },
      ],
    },
  },
  reviews: {
    extraImage: "reviews-catalog.webp",
    stack: ["Next.js", "React", "TypeScript", "tRPC", "Supabase", "PostgreSQL", "n8n", "Mastra", "OpenAI"],
    pt: {
      lead: "Uma nota média de quatro estrelas diz pouco sobre a câmera ou a bateria de um celular. Coloquei o resumo acima dos comentários para que o leitor possa conferir o que os clientes disseram sobre cada detalhe.",
      sections: [
        {
          title: "Como as avaliações chegam à página?",
          text: "O n8n envia os produtos à API. Qualquer pessoa pode consultar o catálogo. Quem entra na conta pode dar uma nota de uma a cinco estrelas e escrever um comentário. Os dados ficam no PostgreSQL do Supabase.",
        },
        {
          title: "Quando vale a pena gerar um novo resumo?",
          text: "Na primeira visita a um produto com avaliações, o agente do Mastra processa as notas e os comentários em lotes, se necessário. Usei o cache do Next.js para reutilizar o resultado. Se o produto ainda não tem avaliações, a aplicação nem chama a OpenAI.",
        },
      ],
      extraCaption: "Catálogo com fotos e preços dos produtos",
    },
    en: {
      lead: "A four-star average tells shoppers little about a phone’s camera or battery. I placed the summary above the original reviews so readers can check what customers said about each feature.",
      sections: [
        {
          title: "How do reviews reach the product page?",
          text: "An n8n workflow sends products to the API. Anyone can browse the catalog. Signed-in users can leave a one-to-five-star rating and a comment. The app stores the data in PostgreSQL on Supabase.",
        },
        {
          title: "When should the app generate a summary?",
          text: "On the first visit to a product with reviews, the Mastra agent processes ratings and comments in batches when needed. I used the Next.js cache to reuse the result. Products with no reviews skip the OpenAI call entirely.",
        },
      ],
      extraCaption: "Product catalog with photos and prices",
    },
  },
};
