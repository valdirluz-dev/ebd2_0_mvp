# EBD 2.0 — API

API REST do **EBD 2.0**, sistema de apoio à Escola Bíblica Dominical. O back-end oferece recursos para gestão de alunos, acesso, calendário, frequência, visitantes, dracmas, rankings, loja, materiais e notificações. Foi desenvolvido com Java e Spring Boot, utiliza PostgreSQL e disponibiliza documentação interativa com Swagger UI durante o desenvolvimento.

<p align="center">
  <img src="https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white" alt="Java 21">
  <img src="https://img.shields.io/badge/Spring%20Boot-4.0.10-6DB33F?logo=springboot&logoColor=white" alt="Spring Boot 4.0.10">
  <img src="https://img.shields.io/badge/Maven-Wrapper-C71A36?logo=apachemaven&logoColor=white" alt="Maven Wrapper">
  <img src="https://img.shields.io/badge/PostgreSQL-16-4169E1?logo=postgresql&logoColor=white" alt="PostgreSQL 16">
  <img src="https://img.shields.io/badge/OpenAPI-Swagger-85EA2D?logo=swagger&logoColor=111827" alt="OpenAPI Swagger">
  <img src="https://img.shields.io/badge/status-em%20desenvolvimento-F59E0B" alt="Status em desenvolvimento">
</p>

> Projeto em desenvolvimento para apoiar a gestão de turmas e atividades da Escola Bíblica Dominical.

## Índice

- [Visão geral](#visão-geral)
- [Funcionalidades](#funcionalidades)
- [Arquitetura](#arquitetura)
- [Demonstração](#demonstração)
- [Requisitos](#requisitos)
- [Instalação e configuração](#instalação-e-configuração)
- [Execução](#execução)
- [API](#api)
- [Banco de dados](#banco-de-dados)
- [Tecnologias](#tecnologias)
- [Testes](#testes)
- [Estrutura](#estrutura)
- [Deploy](#deploy)
- [Contribuição](#contribuição)
- [Autor e licença](#autor-e-licença)

## Visão geral

O EBD 2.0 fornece uma API versionada sob `/api/v1` para os fluxos de alunos e professores. O acesso é stateless e baseado em JWT; as permissões são aplicadas conforme o perfil autenticado. Os dados principais e as migrações ficam no PostgreSQL. Materiais e imagens binárias são armazenados por uma conexão de banco configurada separadamente.

A aplicação está organizada por módulos e camadas:

- **Controller**: expõe recursos HTTP, valida entradas e aplica autorização.
- **Service**: implementa regras de negócio e operações transacionais.
- **Repository**: acessa os dados no PostgreSQL.
- **DTOs**: definem os formatos de entrada e saída da API.
- **Comum**: concentra segurança, CORS, tratamento de erros e verificações de saúde.
- **Flyway**: aplica as migrações do banco na inicialização.

## Funcionalidades

- Login, renovação de tokens, logout e troca de senha.
- Cadastro e gestão de alunos, perfis, fotos e sessões.
- Calendário com períodos, aulas, eventos e operações de realocação/cancelamento.
- Registro de frequência, critérios e justificativas.
- Gestão de visitantes e decisões relacionadas.
- Saldo, extrato e lançamentos de dracmas.
- Rankings, desempenho, badges e encerramento de períodos.
- Catálogo, acesso à loja e fluxo de pedidos.
- Cadastro e consulta de materiais, incluindo arquivos e imagens.
- Upload e gerenciamento de imagens compartilhadas.
- Notificações, mensagens de sugestão, versículos e auditoria.
- Temas individuais, inventário e catálogos administrativos de UI Kits.
- Parâmetros configuráveis e estatísticas da turma.
- Respostas de erro padronizadas, validação de entrada e endpoints de saúde.
- Documentação OpenAPI/Swagger habilitada nos perfis locais e desabilitada em produção.

## Arquitetura

```mermaid
flowchart LR
    Cliente[Cliente web ou móvel] --> API[API REST<br/>Spring Boot]
    API --> Seguranca[Spring Security<br/>JWT e perfis]
    API --> Modulos[Controllers e Services]
    Modulos --> Dados[Spring Data JPA / Hibernate]
    Dados --> Principal[(PostgreSQL principal)]
    Dados --> Materiais[(PostgreSQL de materiais)]
    API --> Migracoes[Flyway]
    Migracoes --> Principal
    Migracoes --> Materiais
```

O `docker-compose.yml` disponibiliza o PostgreSQL local. A aplicação conecta a dois data sources — principal e materiais — que precisam usar bancos separados, pois cada um tem suas próprias migrações Flyway. Em desenvolvimento, os dois bancos podem ficar na mesma instância PostgreSQL. Cada banco tem seu próprio `EntityManagerFactory` e `TransactionManager`; o pool principal mantém máximo 10 conexões e o de materiais, máximo 2. O Flyway aplica primeiro as migrações principais e depois as de materiais. O Hibernate usa `ddl-auto=validate`; o esquema continua sendo controlado pelas migrações existentes.

A persistência da API usa Spring Data JPA/Hibernate, sem `JdbcTemplate` ou `JdbcClient` no código de produção. Consultas nativas ficam restritas a recursos específicos do PostgreSQL ou agregações complexas, como locks explícitos, funções, `RETURNING`, JSONB, arrays, janelas e consultas sobre views. Arquivos e imagens binárias são carregados apenas para acesso individual, não em listagens.

## Demonstração

Não há screenshots versionados neste repositório. Com a aplicação iniciada no perfil local, explore e teste as rotas pela [Swagger UI](http://localhost:8080/swagger-ui.html). A especificação OpenAPI fica em [openapi.json](http://localhost:8080/v3/api-docs).

### Login

O login recebe `nomeUsuario` e `senha`. O serviço devolve tokens de acesso e renovação:

```bash
curl -i -X POST http://localhost:8080/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "nomeUsuario": "seu.usuario",
    "senha": "sua-senha"
  }'
```

Para chamadas autenticadas, envie o token de acesso no cabeçalho `Authorization`:

```bash
curl http://localhost:8080/api/v1/me \
  -H "Authorization: Bearer <accessToken>"
```

O primeiro professor é criado na inicialização quando ainda não existe um professor no banco. Defina `PROFESSOR_USERNAME`, `PROFESSOR_NOME` e `PROFESSOR_SENHA_TEMPORARIA` no ambiente local. A senha temporária deve ser alterada após o primeiro acesso; não reutilize valores de desenvolvimento em produção.

## Requisitos

- JDK 21.
- Docker e Docker Compose, para PostgreSQL local e testes de integração com Testcontainers.
- Maven não é necessário quando se usa o Maven Wrapper incluído.
- Porta `55432` disponível para o PostgreSQL local e porta `8080` disponível para a API.

Confira as versões:

```bash
java -version
docker --version
docker compose version
```

## Instalação e configuração

Clone o repositório e entre na pasta da aplicação:

```bash
git clone https://github.com/valdirluz-dev/ebd2_0_mvp.git
cd ebd2_0_mvp/ebd2-api
```

Crie o arquivo local de variáveis de ambiente:

```bash
cp .env.example .env
```

O `.env` não é versionado. Revise os valores de desenvolvimento e configure também as variáveis do data source de materiais. Para usar um segundo banco na instância local criada pelo Compose, acrescente ao `.env`:

```dotenv
MATERIAIS_DATABASE_URL=jdbc:postgresql://localhost:55432/ebd2_materiais
MATERIAIS_DATABASE_USER=ebd2
MATERIAIS_DATABASE_PASSWORD=senha-local-ficticia
```

Use um segredo `JWT_SECRET` aleatório com pelo menos 32 caracteres. Em ambientes compartilhados ou de produção, configure credenciais próprias e fortes para banco e professor inicial; não use os valores fictícios locais.

## Execução

Inicie o PostgreSQL:

```bash
docker compose up -d db
```

Crie o banco local de materiais (ajuste o usuário se você alterou `DATABASE_USER`):

```bash
docker compose exec db createdb -U ebd2 ebd2_materiais
```

Carregue as variáveis do `.env` no shell e inicie a API:

```bash
set -a
. ./.env
set +a
./mvnw spring-boot:run
```

O Flyway executa as migrações dos dois bancos durante a inicialização. A API ficará disponível em `http://localhost:8080`.

Para verificar a disponibilidade da aplicação e do banco:

```bash
curl http://localhost:8080/health
curl http://localhost:8080/health/ready
```

`/health` verifica se a aplicação está respondendo; `/health/ready` também verifica a conexão com o banco principal.

Para empacotar e executar o JAR:

```bash
./mvnw clean package
java -jar target/ebd2-api-0.0.1-SNAPSHOT.jar
```

## API

Todas as rotas de negócio usam o prefixo `/api/v1`. A tabela resume os principais grupos; consulte Swagger UI para parâmetros, formatos de payload e permissões de cada operação.

| Grupo                | Exemplos de rotas                                                                | Descrição                                                             |
| -------------------- | -------------------------------------------------------------------------------- | --------------------------------------------------------------------- |
| Autenticação         | `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `GET /me`         | Login, rotação de tokens e sessão do usuário                          |
| Alunos               | `GET /alunos`, `POST /alunos`, `PATCH /me`, `GET /perfis/{alunoId}`              | Cadastro, consulta e perfil                                           |
| Calendário           | `GET /calendario`, `GET /aulas`, `GET /periodos`, `POST /eventos`                | Aulas, períodos e eventos                                             |
| Frequência           | `GET /aulas/{aulaId}/frequencias`, `PUT /aulas/{aulaId}/frequencias`             | Consulta e registro de frequência                                     |
| Justificativas       | `POST /frequencias/{frequenciaId}/justificativas`, `GET /justificativas`         | Envio e análise de justificativas                                     |
| Visitantes e dracmas | `POST /visitas`, `GET /alunos/{alunoId}/saldo`, `GET /alunos/{alunoId}/extrato`  | Visitas, saldo e extrato                                              |
| Rankings             | `GET /rankings/dracmas`, `GET /rankings/desempenho`                              | Consulta de rankings                                                  |
| Loja e pedidos       | `GET /produtos`, `POST /pedidos`, `GET /pedidos`                                 | Catálogo e ciclo de pedidos                                           |
| Materiais            | `GET /materiais`, `POST /materiais`, `GET /materiais/{id}/conteudo`              | Catálogo e conteúdo de materiais                                      |
| Notificações         | `GET /notificacoes`, `POST /notificacoes/{id}/ler`                               | Caixa de entrada e leitura                                            |
| Imagens              | `POST /imagens`, `GET /imagens/{id}`                                             | Upload público e URLs compartilhadas por produtos, perfis e materiais |
| Temas e UI Kits      | `GET /temas`, `POST /temas/{id}/comprar`, `GET /alunos/meus-temas`                | Catálogo, compra, inventário e ativação de temas visuais               |
| Administração        | `GET /auditoria`, `GET /estatisticas/turma`, `GET /parametros`                   | Auditoria, indicadores e parâmetros                                   |
| Comunicações         | `GET /mensagens-sugestao`, `POST /versiculos/lote`, `POST /aniversario/resgatar` | Sugestões, versículos e resgate de aniversário                        |

Rotas protegidas exigem `Authorization: Bearer <accessToken>`. Algumas consultas públicas, como calendário, rankings, catálogo de produtos e materiais, não exigem token; operações de escrita e dados restritos exigem autenticação e autorização por perfil.

### Temas visuais

Temas são produtos digitais (`produto.tipo = DIGITAL`) associados a metadados técnicos em `tema_ui_kit`; essa associação os classifica como UI Kits sem criar outro fluxo comercial. O primeiro registro, `promessa_estrelas`, custa 10 dracmas.

- `GET /api/v1/temas` e `GET /api/v1/temas/{temaId}`: catálogo e detalhes públicos.
- `GET /api/v1/temas/{temaId}/manifest`: manifesto visual com o identificador técnico, configuração e referências de assets.
- `POST /api/v1/temas/{temaId}/comprar` (ALUNO): compra unitária pelo fluxo existente de dracmas; o servidor valida preço, disponibilidade, saldo e posse anterior.
- `GET /api/v1/alunos/meus-temas` (ALUNO): inventário permanente, criado pelo registro de item do pedido.
- `GET /api/v1/alunos/tema-ativo` (ALUNO): tema ativo ou `{ "tema": null, "ativadoEm": null }`.
- `PUT /api/v1/alunos/tema-ativo` (ALUNO): `{ "temaId": "<UUID do produto>" }`; só ativa um tema adquirido.
- `DELETE /api/v1/alunos/tema-ativo` (ALUNO): desativa e retorna ao visual padrão.
- `POST /api/v1/temas` (PROFESSOR): cadastra produto e manifesto juntos; os dados comerciais ficam em `produto` e os técnicos em `tema_ui_kit`.

Para cadastrar outro tema, o professor envia a imagem de apresentação pelo fluxo existente e cria o tema com `POST /api/v1/temas`, incluindo `nome`, `descricao`, `precoDracmas`, `imagemPreviewUrl` e o objeto `manifesto` (com `id`, cores, versão e referências de assets). O frontend interpreta o manifesto e resolve seus assets; o backend não aplica estilos nem altera regras de gamificação.

Erros da API incluem timestamp, status HTTP, código, mensagem, caminho, erros de validação e detalhes, conforme aplicável:

```json
{
  "timestamp": "2026-08-20T12:00:00Z",
  "status": 400,
  "error": "BAD_REQUEST",
  "codigo": "VALIDACAO",
  "message": "Um ou mais campos são inválidos",
  "path": "/api/v1/auth/login",
  "erros": [
    {
      "campo": "nomeUsuario",
      "mensagem": "Informe um nome de usuário"
    }
  ],
  "detalhes": {}
}
```

O conteúdo de `erros` varia conforme a validação que falhou.

## Banco de dados

- **Banco principal**: PostgreSQL 16; URL JDBC padrão local `jdbc:postgresql://localhost:55432/ebd2`.
- **Banco de materiais**: banco separado, configurado por `MATERIAIS_DATABASE_URL`, `MATERIAIS_DATABASE_USER` e `MATERIAIS_DATABASE_PASSWORD`.
- **Migrações**: Flyway aplica `src/main/resources/db/migration` no banco principal e `src/main/resources/db/migration-materiais` no banco de materiais.
- **Persistência**: Spring Data JPA/Hibernate com unidades de persistência e gerenciadores transacionais separados; Hibernate valida o schema e não o gera.
- **Persistência de arquivos e imagens**: conteúdo binário fica no data source de materiais; registros e metadados são tratados pela API.

No desenvolvimento local, o Compose mantém os dados em um volume nomeado. Para parar o contêiner sem remover os dados:

```bash
docker compose down
```

## Tecnologias

- **Java 21** e **Spring Boot 4.0.10**.
- **Spring Web**, **Spring Security**, **Spring Data JPA** e **Bean Validation**.
- **PostgreSQL 16** e **Flyway**.
- **JWT** com Spring Security OAuth2 JOSE.
- **SpringDoc OpenAPI 3.3.0** para Swagger UI e especificação OpenAPI.
- **Maven Wrapper** para build e dependências.
- **JUnit 5**, Spring Boot Test e **Testcontainers** para testes.
- **Docker** para execução local do banco e empacotamento da API.

## Testes

Execute os testes pelo Maven Wrapper:

```bash
./mvnw test
```

Os testes de integração que usam Testcontainers precisam de Docker disponível e operacional.

## Estrutura

```text
ebd2_0_mvp/
├── README.md
└── ebd2-api/
    ├── Dockerfile
    ├── docker-compose.yml
    ├── render.yaml
    ├── pom.xml
    ├── .env.example
    ├── docs/
    ├── src/
    │   ├── main/
    │   │   ├── java/br/com/ebd2/
    │   │   │   ├── acesso/       # autenticação e sessões
    │   │   │   ├── calendario/   # períodos, aulas e eventos
    │   │   │   ├── frequencia/   # frequência e critérios
    │   │   │   ├── usuario/      # alunos e perfis
    │   │   │   ├── visita/       # visitantes e dracmas
    │   │   │   ├── loja/         # produtos e pedidos
    │   │   │   ├── material/     # materiais
    │   │   │   ├── ranking/      # rankings e desempenho
    │   │   │   └── comum/        # configuração, segurança e erros
    │   │   └── resources/
    │   │       ├── application*.yml
    │   │       └── db/           # migrações Flyway
    │   └── test/java/br/com/ebd2/
    └── mvnw
```

Além dos módulos ilustrados, há módulos de auditoria, badges, notificações, estatísticas, justificativas, imagens, sugestões, versículos e aniversários.

## Deploy

O repositório inclui um `Dockerfile` multi-stage para construir e executar a API e um `render.yaml` para configurar o serviço web no Render. Configure no ambiente de deploy, no mínimo, as variáveis de banco, `JWT_SECRET`, `API_URL_PUBLICA` e `CORS_ORIGENS`, além das credenciais do data source de materiais e do primeiro professor quando necessário.

Em produção:

- Use `SPRING_PROFILES_ACTIVE=prod`.
- Configure segredos e credenciais diretamente no provedor de deploy; não os registre no repositório.
- Informe em `CORS_ORIGENS` apenas as origens autorizadas, sem curingas.
- O Swagger e o endpoint OpenAPI ficam desabilitados pelo perfil de produção.
- Use `/health` como health check do serviço.

Build local da imagem:

```bash
docker build -t ebd2-api ./ebd2-api
```

## Contribuição

1. Faça um fork e crie uma branch para a mudança.
2. Siga os contratos e decisões documentados em `ebd2-api/docs/`.
3. Adicione ou atualize testes para o comportamento alterado.
4. Execute `./mvnw test` com Docker disponível para os testes de integração.
5. Abra um Pull Request descrevendo o contexto e as alterações.

## Autor e licença

**Autor:** [Valdir Zeferino Lourenço da Luz](https://github.com/valdirluz-dev)

Este repositório não contém um arquivo de licença. Até que uma licença seja adicionada, o código deve ser considerado **sem licença explícita**.

---

Projeto desenvolvido para apoiar a gestão de atividades da Escola Bíblica Dominical.
