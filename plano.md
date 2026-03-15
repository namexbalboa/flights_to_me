# Plano Detalhado - Flights To Me

## 1. Visao Geral do Projeto

Aplicacao hibrida para monitoramento automatizado de passagens aereas com foco em encontrar os menores precos para voos de/para Sao Paulo. O sistema consiste em:

- **Frontend**: Aplicacao desktop Electron com interface dark theme
- **Backend**: API REST com NestJS + TypeORM
- **Scraping Engine**: Playwright com evasao anti-bot
- **Banco de Dados**: PostgreSQL (ja existente no servidor)
- **Execucao**: Scraping diario as 03:00 via node-cron

**Sem sistema de notificacoes externas** (sem Telegram, sem email). Todos os resultados sao consultados diretamente pelo painel Electron.

---

## 2. Stack Tecnologica Definida

| Camada | Tecnologia | Versao/Detalhe |
|---|---|---|
| Runtime | Node.js | v24 LTS |
| Frontend | Electron | LTS especifica (v32 LTS) |
| UI Framework | React + Tailwind CSS + shadcn/ui | Ultimas estaveis |
| Backend | NestJS | Ultima estavel |
| ORM | TypeORM | Ultima estavel |
| Banco de Dados | PostgreSQL | Servidor 192.168.0.8 |
| Scraping | Playwright + playwright-extra + stealth-plugin | Ultima estavel |
| Agendamento | node-cron | 1x/dia as 03:00 |
| CAPTCHA | 2Captcha ou Anti-Captcha (servico externo) | API key configuravel |
| Gerenciador de Pacotes | yarn | v1 classic ou berry |
| Process Manager | PM2 | Para API + scraping no servidor |
| Instalador Electron | electron-builder | Formato mais simples (.exe NSIS) |

---

## 3. Infraestrutura

### 3.1 Servidor Ubuntu (192.168.0.8)
- **Node.js 24** ja instalado
- **PostgreSQL** ja rodando, database `flights`, usuario `svelten`, senha `svelten`
- **PM2** para gerenciar processos da API e do scraping
- Sem necessidade de Docker
- Sem necessidade de backup automatico
- Sem health check

### 3.2 Maquina de Desenvolvimento (Windows)
- Electron app instalado localmente
- Comunica com a API no servidor via rede local
- Sem autenticacao na API (rede local confiavel)

---

## 4. Modelagem do Banco de Dados

### 4.1 Diagrama de Tabelas

```
airports
├── id (PK, int, auto-increment)
├── iata_code (varchar(3), unique, not null) -- Ex: GRU, CDG, JFK
├── name (varchar(255), not null) -- Ex: Guarulhos International
├── city (varchar(100), not null) -- Ex: Sao Paulo
├── country (varchar(100), not null) -- Ex: Brasil
├── is_international (boolean, default false)
├── created_at (timestamp)
└── updated_at (timestamp)

alerts
├── id (PK, int, auto-increment)
├── name (varchar(255), not null) -- Ex: "SP para Praias"
├── is_active (boolean, default true) -- Toggle ativo/inativo
├── price_limit (decimal(10,2), not null) -- Limite configuravel por alerta
├── max_stops (int, default 1) -- 0=direto, 1=ate 1 escala
├── search_months_ahead (int, default 2) -- Quantos meses buscar
├── created_at (timestamp)
└── updated_at (timestamp)

alert_origins (many-to-many)
├── id (PK, int, auto-increment)
├── alert_id (FK -> alerts.id)
└── airport_id (FK -> airports.id)

alert_destinations (many-to-many) -- pode referenciar aeroportos OU grupos
├── id (PK, int, auto-increment)
├── alert_id (FK -> alerts.id)
├── airport_id (FK -> airports.id, nullable) -- destino avulso
└── group_id (FK -> destination_groups.id, nullable) -- OU grupo inteiro

alert_schedules
├── id (PK, int, auto-increment)
├── alert_id (FK -> alerts.id)
├── direction (enum: 'outbound', 'return') -- ida ou volta
├── day_of_week (int, 0-6) -- 0=domingo, 5=sexta, 6=sabado
├── time_start (time) -- Ex: 18:00
├── time_end (time) -- Ex: 09:00
├── created_at (timestamp)
└── updated_at (timestamp)

flights
├── id (PK, int, auto-increment)
├── alert_id (FK -> alerts.id)
├── origin_iata (varchar(3), not null)
├── destination_iata (varchar(3), not null)
├── departure_date (date, not null)
├── departure_time (time, not null)
├── arrival_time (time, not null)
├── airline (varchar(100))
├── stops (int, default 0)
├── direction (enum: 'outbound', 'return')
├── created_at (timestamp)
└── updated_at (timestamp)

prices
├── id (PK, int, auto-increment)
├── flight_id (FK -> flights.id)
├── price (decimal(10,2), not null)
├── currency (varchar(3), default 'BRL')
├── source (varchar(50), not null) -- 'google_flights' ou 'skyscanner'
├── agency (varchar(100)) -- Ex: MaxMilhas, 123Milhas
├── booking_url (text)
├── scraped_at (timestamp, not null)
├── created_at (timestamp)
└── updated_at (timestamp)

app_settings
├── id (PK, int, auto-increment)
├── key (varchar(100), unique, not null) -- Ex: 'default_origin_airports'
├── value (text, not null) -- JSON string. Ex: '["GRU","CGH","VCP"]'
├── description (varchar(255))
├── created_at (timestamp)
└── updated_at (timestamp)

destination_groups
├── id (PK, int, auto-increment)
├── name (varchar(100), not null, unique) -- Ex: "Praias do Nordeste"
├── description (varchar(255)) -- Ex: "Destinos de praia no litoral nordestino"
├── icon (varchar(50)) -- Emoji ou icone identificador. Ex: "beach", "mountain"
├── created_at (timestamp)
└── updated_at (timestamp)

destination_group_airports (many-to-many)
├── id (PK, int, auto-increment)
├── group_id (FK -> destination_groups.id, ON DELETE CASCADE)
└── airport_id (FK -> airports.id)

scraping_logs
├── id (PK, int, auto-increment)
├── alert_id (FK -> alerts.id, nullable)
├── source (varchar(50)) -- 'google_flights', 'skyscanner'
├── status (enum: 'success', 'error', 'captcha', 'blocked')
├── message (text, nullable)
├── duration_ms (int)
├── flights_found (int, default 0)
├── executed_at (timestamp)
└── created_at (timestamp)
```

### 4.2 Relacionamentos

- Um **alert** tem muitas **origins** (aeroportos de origem) via `alert_origins`
- Um **alert** tem muitos **destinations** via `alert_destinations`, que pode apontar para:
  - Um **airport** avulso (airport_id preenchido, group_id null)
  - Um **destination_group** inteiro (group_id preenchido, airport_id null) — na hora do scraping, expande todos os aeroportos do grupo
- Um **destination_group** tem muitos **airports** via `destination_group_airports`
- Um **alert** tem muitos **alert_schedules** (janelas de horario por dia da semana)
- Um **alert** tem muitos **flights** encontrados
- Um **flight** tem muitos **prices** (historico de precos por fonte)
- **app_settings** armazena configuracoes globais como aeroportos de origem padrao
- Logs de scraping ficam em **scraping_logs** para auditoria

### 4.3 Seed de Aeroportos

#### Aeroportos Nacionais (seed)
| IATA | Cidade | Nome |
|------|--------|------|
| GRU | Sao Paulo | Guarulhos International |
| CGH | Sao Paulo | Congonhas |
| VCP | Campinas/SP | Viracopos |
| GIG | Rio de Janeiro | Galeao |
| SDU | Rio de Janeiro | Santos Dumont |
| BSB | Brasilia | Presidente Juscelino Kubitschek |
| CNF | Belo Horizonte | Confins |
| SSA | Salvador | Deputado Luis Eduardo Magalhaes |
| REC | Recife | Guararapes |
| FOR | Fortaleza | Pinto Martins |
| POA | Porto Alegre | Salgado Filho |
| CWB | Curitiba | Afonso Pena |
| FLN | Florianopolis | Hercilio Luz |
| NAT | Natal | Augusto Severo |
| MCZ | Maceio | Zumbi dos Palmares |
| BEL | Belem | Val de Cans |
| MAO | Manaus | Eduardo Gomes |
| VIX | Vitoria | Eurico de Aguiar Salles |
| CGB | Cuiaba | Marechal Rondon |
| GYN | Goiania | Santa Genoveva |
| XAP | Chapeco | Serafin Enoss Bertaso |
| IGU | Foz do Iguacu | Cataratas |
| JPA | Joao Pessoa | Presidente Castro Pinto |
| AJU | Aracaju | Santa Maria |
| SLZ | Sao Luis | Marechal Cunha Machado |
| THE | Teresina | Senador Petronio Portella |

#### Aeroportos Internacionais Badalados e Baratos (seed)
| IATA | Cidade | Pais | Regiao |
|------|--------|------|--------|
| EZE | Buenos Aires | Argentina | America do Sul |
| SCL | Santiago | Chile | America do Sul |
| LIM | Lima | Peru | America do Sul |
| BOG | Bogota | Colombia | America do Sul |
| MVD | Montevideu | Uruguai | America do Sul |
| ASU | Assuncao | Paraguai | America do Sul |
| CUZ | Cusco | Peru | America do Sul |
| CTG | Cartagena | Colombia | America do Sul |
| CAN | Cancun | Mexico | America do Norte |
| MIA | Miami | EUA | America do Norte |
| MCO | Orlando | EUA | America do Norte |
| JFK | Nova York | EUA | America do Norte |
| LIS | Lisboa | Portugal | Europa |
| OPO | Porto | Portugal | Europa |
| MAD | Madrid | Espanha | Europa |
| BCN | Barcelona | Espanha | Europa |
| FCO | Roma | Italia | Europa |
| CDG | Paris | Franca | Europa |
| AMS | Amsterdam | Holanda | Europa |
| DUB | Dublin | Irlanda | Europa |
| BKK | Bangkok | Tailandia | Asia |
| HND | Toquio | Japao | Asia |
| ICN | Seul | Coreia do Sul | Asia |
| DPS | Bali | Indonesia | Asia |
| CMB | Colombo | Sri Lanka | Asia |
| IST | Istambul | Turquia | Europa/Asia |
| CAI | Cairo | Egito | Africa |
| CPT | Cidade do Cabo | Africa do Sul | Africa |
| RAK | Marrakech | Marrocos | Africa |
| TBS | Tbilisi | Georgia | Europa/Asia |

### 4.4 Seed de Grupos de Destino

Grupos tematicos pre-cadastrados com seus aeroportos. O usuario pode criar, editar e excluir grupos pelo app.

#### Grupo 1: Praias do Nordeste
| icon: beach |
| Descricao: Destinos de praia no litoral nordestino brasileiro |
| Aeroportos: SSA, REC, FOR, NAT, MCZ, JPA, AJU, SLZ |

#### Grupo 2: Capitais do Sudeste
| icon: city |
| Descricao: Principais capitais da regiao sudeste |
| Aeroportos: GIG, SDU, CNF, VIX |

#### Grupo 3: Sul do Brasil
| icon: mountain |
| Descricao: Destinos no sul do pais |
| Aeroportos: POA, CWB, FLN, IGU |

#### Grupo 4: Vizinhos Baratos (America do Sul)
| icon: plane |
| Descricao: Paises vizinhos com passagens acessiveis |
| Aeroportos: EZE, SCL, MVD, ASU, LIM, BOG |

#### Grupo 5: Colombia Completa
| icon: coffee |
| Descricao: Principais destinos na Colombia |
| Aeroportos: BOG, CTG |

#### Grupo 6: Europa Portuguesa
| icon: flag |
| Descricao: Destinos em Portugal (voos diretos do Brasil) |
| Aeroportos: LIS, OPO |

#### Grupo 7: Europa Classica
| icon: landmark |
| Descricao: Capitais europeias mais procuradas |
| Aeroportos: LIS, OPO, MAD, BCN, FCO, CDG, AMS, DUB, IST |

#### Grupo 8: EUA Turistico
| icon: star |
| Descricao: Destinos mais populares nos Estados Unidos |
| Aeroportos: MIA, MCO, JFK |

#### Grupo 9: Asia Barata
| icon: temple |
| Descricao: Destinos asiaticos com bom custo-beneficio |
| Aeroportos: BKK, DPS, CMB |

#### Grupo 10: Caribe e Mexico
| icon: palm |
| Descricao: Destinos de praia no Caribe e Mexico |
| Aeroportos: CAN, CTG |

#### Grupo 11: Africa Acessivel
| icon: globe |
| Descricao: Destinos africanos com voos acessiveis |
| Aeroportos: CPT, CAI, RAK |

#### Grupo 12: Norte do Brasil
| icon: leaf |
| Descricao: Amazonia e destinos no norte |
| Aeroportos: BEL, MAO |

### 4.5 Seed de Configuracoes (app_settings)

| key | value | description |
|-----|-------|-------------|
| `default_origin_airports` | `["GRU","CGH","VCP"]` | Aeroportos de origem padrao para novos alertas (editavel pelo app) |
| `scraping_interval_minutes` | `30` | Intervalo em minutos entre cada busca individual |

---

## 5. Arquitetura do Projeto

### 5.1 Estrutura de Pastas (Monorepo)

```
flights_to_me/
├── package.json              # Root workspace
├── yarn.lock
├── plano.md
│
├── apps/
│   ├── api/                  # NestJS Backend
│   │   ├── src/
│   │   │   ├── main.ts
│   │   │   ├── app.module.ts
│   │   │   ├── config/
│   │   │   │   ├── database.config.ts
│   │   │   │   └── app.config.ts
│   │   │   ├── modules/
│   │   │   │   ├── airports/
│   │   │   │   │   ├── airport.entity.ts
│   │   │   │   │   ├── airport.module.ts
│   │   │   │   │   ├── airport.controller.ts
│   │   │   │   │   ├── airport.service.ts
│   │   │   │   │   └── dto/
│   │   │   │   ├── destination-groups/
│   │   │   │   │   ├── destination-group.entity.ts
│   │   │   │   │   ├── destination-group.module.ts
│   │   │   │   │   ├── destination-group.controller.ts
│   │   │   │   │   ├── destination-group.service.ts
│   │   │   │   │   └── dto/
│   │   │   │   ├── settings/
│   │   │   │   │   ├── app-setting.entity.ts
│   │   │   │   │   ├── settings.module.ts
│   │   │   │   │   ├── settings.controller.ts
│   │   │   │   │   ├── settings.service.ts
│   │   │   │   │   └── dto/
│   │   │   │   ├── alerts/
│   │   │   │   │   ├── alert.entity.ts
│   │   │   │   │   ├── alert-schedule.entity.ts
│   │   │   │   │   ├── alert.module.ts
│   │   │   │   │   ├── alert.controller.ts
│   │   │   │   │   ├── alert.service.ts
│   │   │   │   │   └── dto/
│   │   │   │   ├── flights/
│   │   │   │   │   ├── flight.entity.ts
│   │   │   │   │   ├── price.entity.ts
│   │   │   │   │   ├── flight.module.ts
│   │   │   │   │   ├── flight.controller.ts
│   │   │   │   │   ├── flight.service.ts
│   │   │   │   │   └── dto/
│   │   │   │   └── scraping/
│   │   │   │       ├── scraping-log.entity.ts
│   │   │   │       ├── scraping.module.ts
│   │   │   │       ├── scraping.service.ts
│   │   │   │       ├── scraping.scheduler.ts
│   │   │   │       ├── targets/
│   │   │   │       │   ├── google-flights.scraper.ts
│   │   │   │       │   └── skyscanner.scraper.ts
│   │   │   │       ├── evasion/
│   │   │   │       │   ├── stealth.config.ts
│   │   │   │       │   ├── session-manager.ts
│   │   │   │       │   └── human-simulation.ts
│   │   │   │       └── captcha/
│   │   │   │           └── captcha-solver.service.ts
│   │   │   ├── database/
│   │   │   │   ├── migrations/
│   │   │   │   └── seeds/
│   │   │   │       ├── airports-national.seed.ts
│   │   │   │       ├── airports-international.seed.ts
│   │   │   │       ├── destination-groups.seed.ts
│   │   │   │       └── app-settings.seed.ts
│   │   │   └── shared/
│   │   │       ├── enums/
│   │   │       └── utils/
│   │   ├── nest-cli.json
│   │   ├── tsconfig.json
│   │   └── package.json
│   │
│   └── desktop/              # Electron Frontend
│       ├── src/
│       │   ├── main/         # Electron main process
│       │   │   ├── main.ts
│       │   │   └── preload.ts
│       │   └── renderer/     # React app
│       │       ├── index.html
│       │       ├── main.tsx
│       │       ├── App.tsx
│       │       ├── api/
│       │       │   └── client.ts          # HTTP client para a API
│       │       ├── components/
│       │       │   ├── ui/                # shadcn/ui components
│       │       │   ├── layout/
│       │       │   │   ├── Sidebar.tsx
│       │       │   │   └── Header.tsx
│       │       │   ├── alerts/
│       │       │   │   ├── AlertCard.tsx
│       │       │   │   ├── AlertList.tsx
│       │       │   │   ├── AlertForm.tsx
│       │       │   │   ├── SchedulePicker.tsx    # Estilo Outlook recorrente
│       │       │   │   └── AirportSearch.tsx     # Busca por sigla IATA
│       │       │   ├── destination-groups/
│       │       │   │   ├── GroupCard.tsx
│       │       │   │   ├── GroupList.tsx
│       │       │   │   ├── GroupForm.tsx
│       │       │   │   └── GroupAirportPicker.tsx # Selecao de aeroportos do grupo
│       │       │   ├── settings/
│       │       │   │   └── OriginSettings.tsx    # Config de aeroportos de origem
│       │       │   └── flights/
│       │       │       ├── FlightResults.tsx
│       │       │       └── PriceTag.tsx          # Valores em verde claro
│       │       ├── pages/
│       │       │   ├── Dashboard.tsx              # Cards com resumo
│       │       │   ├── CreateAlert.tsx
│       │       │   ├── EditAlert.tsx
│       │       │   ├── AlertDetail.tsx
│       │       │   ├── DestinationGroups.tsx       # Lista de grupos
│       │       │   ├── CreateGroup.tsx             # Criar grupo
│       │       │   ├── EditGroup.tsx               # Editar grupo
│       │       │   └── Settings.tsx                # Config de origens padrao
│       │       ├── hooks/
│       │       ├── styles/
│       │       │   └── globals.css         # Tailwind + tema dark
│       │       └── lib/
│       │           └── utils.ts
│       ├── electron-builder.yml
│       ├── tailwind.config.ts
│       ├── tsconfig.json
│       ├── vite.config.ts
│       └── package.json
│
└── packages/
    └── shared/               # Tipos compartilhados (opcional)
        ├── types/
        └── package.json
```

### 5.2 Fluxo de Comunicacao

```
[Electron Desktop App]  <--HTTP-->  [NestJS API (PM2)]  <--TypeORM-->  [PostgreSQL]
     (Windows local)                  (192.168.0.8)                    (192.168.0.8)
                                           |
                                     [node-cron]
                                           |
                                     [Playwright]
                                      /        \
                            [Google Flights]  [Skyscanner]
```

---

## 6. API Endpoints (REST)

### 6.1 Airports
| Metodo | Rota | Descricao |
|--------|------|-----------|
| GET | `/airports` | Lista todos os aeroportos |
| GET | `/airports?search=GRU` | Busca por sigla IATA ou nome |
| GET | `/airports?type=national` | Filtra nacionais/internacionais |

### 6.2 Destination Groups (CRUD)
| Metodo | Rota | Descricao |
|--------|------|-----------|
| GET | `/destination-groups` | Lista todos os grupos com contagem de aeroportos |
| GET | `/destination-groups/:id` | Detalhe do grupo com lista de aeroportos |
| POST | `/destination-groups` | Cria novo grupo com aeroportos |
| PUT | `/destination-groups/:id` | Atualiza grupo (nome, descricao, aeroportos) |
| DELETE | `/destination-groups/:id` | Remove grupo (CASCADE em destination_group_airports) |

### 6.3 Settings
| Metodo | Rota | Descricao |
|--------|------|-----------|
| GET | `/settings` | Lista todas as configuracoes |
| GET | `/settings/:key` | Busca configuracao por chave |
| PUT | `/settings/:key` | Atualiza valor de uma configuracao |

### 6.4 Alerts (CRUD)
| Metodo | Rota | Descricao |
|--------|------|-----------|
| GET | `/alerts` | Lista todos os alertas com menor preco atual |
| GET | `/alerts/:id` | Detalhe do alerta com voos encontrados |
| POST | `/alerts` | Cria novo alerta (destinos podem ser airports ou groups) |
| PUT | `/alerts/:id` | Atualiza alerta |
| PATCH | `/alerts/:id/toggle` | Ativa/desativa alerta |
| DELETE | `/alerts/:id` | Remove alerta |

### 6.5 Flights/Prices
| Metodo | Rota | Descricao |
|--------|------|-----------|
| GET | `/alerts/:id/flights` | Voos encontrados para um alerta |
| GET | `/alerts/:id/best-price` | Menor preco atual do alerta |

### 6.6 Scraping
| Metodo | Rota | Descricao |
|--------|------|-----------|
| GET | `/scraping/logs` | Logs de execucao do scraping |
| POST | `/scraping/run` | Dispara scraping manual (para debug) |

---

## 7. Frontend - Interface Electron

### 7.1 Tema Visual
- **Base**: Dark theme inspirado no VSCode
- **Fundo principal**: `#1e1e1e`
- **Fundo secundario (cards/sidebars)**: `#252526`
- **Bordas**: `#3c3c3c`
- **Texto principal**: `#d4d4d4`
- **Texto secundario**: `#808080`
- **Azul destaque (VSCode blue)**: `#007acc`
- **Verde para valores/precos**: `#4ec9b0`
- **Hover/interacao**: `#2a2d2e`

### 7.2 Tela Principal (Dashboard)
- Abre diretamente sem login/autenticacao
- Grid de cards responsivo (desktop-first)
- Cada card mostra:
  - Nome do alerta
  - Origens -> Destinos (siglas IATA)
  - Menor preco encontrado (em verde claro, fonte grande)
  - Data do voo mais barato
  - Companhia aerea
  - Badge "Ativo"/"Inativo"
  - Ultimo scraping executado (timestamp)
- Botao "Novo Alerta" no topo
- Cards clicaveis para ver detalhes

### 7.3 Tela de Criacao/Edicao de Alerta
Layout inspirado no Outlook para reuniao recorrente:

**Secao 1 - Informacoes Basicas**
- Nome do alerta (texto livre)
- Limite de preco (input numerico em R$)
- Maximo de escalas (select: Direto / Ate 1 escala)

**Secao 2 - Aeroportos**
- Campo de busca com autocomplete para origens (busca por IATA ou nome)
- Campo de busca com autocomplete para destinos
- Suporta multiplos destinos no mesmo alerta
- Chips/tags mostrando aeroportos selecionados

**Secao 3 - Janela de Horarios (Estilo Outlook Recorrente)**
- Template padrao pre-carregado:
  - IDA: Sexta apos 18:00 / Sabado ate 09:00
  - VOLTA: Domingo apos 18:00 / Segunda ate 10:00
- Opcao de personalizar:
  - Selecao visual de dias da semana (checkboxes estilo Outlook)
  - Time pickers para hora inicio e hora fim
  - Separado por "Ida" e "Volta"

**Secao 4 - Acoes**
- Botao "Salvar" (azul destaque)
- Botao "Cancelar" (outline)

### 7.4 Tela de Grupos de Destino (CRUD dedicado)
Tela acessivel pelo menu lateral/header, separada dos alertas.

**Lista de Grupos**
- Grid de cards, cada card mostra:
  - Icone do grupo (beach, mountain, city, etc.)
  - Nome do grupo (ex: "Praias do Nordeste")
  - Descricao curta
  - Quantidade de aeroportos no grupo
  - Chips com as siglas IATA dos aeroportos (ex: SSA, REC, FOR...)
- Botao "Novo Grupo" no topo
- Cada card tem botoes de editar e excluir

**Criacao/Edicao de Grupo**
- Campo: Nome do grupo (obrigatorio, unico)
- Campo: Descricao (opcional)
- Seletor de icone (dropdown com opcoes: beach, mountain, city, plane, coffee, flag, landmark, star, temple, palm, globe, leaf)
- Seletor de aeroportos:
  - Campo de busca com autocomplete (por IATA ou nome da cidade)
  - Lista dos aeroportos selecionados com chips removiveis
  - Filtro rapido: "Nacionais" / "Internacionais" / "Todos"
- Botao Salvar / Cancelar

**Uso nos Alertas**
- Na tela de criacao de alerta, o campo de destinos agora tem duas opcoes:
  - "Aeroportos" -> busca individual como antes
  - "Grupos" -> dropdown/autocomplete dos grupos cadastrados
  - Pode misturar: selecionar 1 grupo + 2 aeroportos avulsos no mesmo alerta
- Quando um grupo e selecionado, mostra um chip com o nome do grupo e a contagem de aeroportos

### 7.5 Tela de Configuracoes
Tela simples acessivel pelo menu/header.

**Aeroportos de Origem Padrao**
- Campo de busca com autocomplete (mesmo componente AirportSearch)
- Chips mostrando as origens atuais (ex: GRU, CGH, VCP)
- Botao Salvar que atualiza `app_settings.default_origin_airports`
- Ao criar um novo alerta, as origens sao pre-preenchidas com este valor

**Intervalo de Scraping**
- Input numerico para minutos entre buscas (padrao: 30)
- Salva em `app_settings.scraping_interval_minutes`

### 7.6 Tela de Detalhe do Alerta
- Informacoes completas do alerta
- Lista de voos encontrados ordenados por preco
- Cada voo mostra: data, horario, companhia, escalas, preco (verde), link para compra
- Toggle ativo/inativo
- Botoes editar/excluir

---

## 8. Scraping Engine - Detalhamento

### 8.1 Agendamento
- **Frequencia**: 1 vez por dia as 03:00 (via node-cron)
- **Expressao cron**: `0 3 * * *`
- **Intervalo entre buscas**: 30 minutos entre cada busca individual (configuravel via `app_settings.scraping_interval_minutes`)
- **Comportamento**: Busca TODOS os alertas ativos e executa scraping sequencialmente, respeitando o intervalo de 30 min entre cada busca. Se houver 6 alertas, o ciclo completo leva ~3 horas (03:00 - 06:00)

### 8.2 Algoritmo de Datas
Para cada alerta ativo:
1. Calcular todas as datas possiveis nos proximos **2 meses**
2. Filtrar apenas os dias da semana configurados no `alert_schedules`
3. Gerar pares ida/volta validos
4. Montar URLs de busca para cada par

### 8.3 Aeroportos de Origem
- **Parametrizados no banco** via tabela `app_settings` (chave `default_origin_airports`)
- Padrao inicial: **GRU, CGH, VCP** (Sao Paulo)
- Editavel a qualquer momento pela tela de Configuracoes no Electron, sem precisar mexer em codigo
- Cada alerta usa as origens definidas em `alert_origins`, que por padrao herda de `app_settings` na criacao
- O scraping resolve os aeroportos de origem de cada alerta individualmente

### 8.4 Alvo A: Google Flights
- **Tecnica**: Manipulacao de URL direta
  - URL pattern: `https://www.google.com/travel/flights?q=Flights+to+{DEST}+from+{ORIG}+on+{DATE}`
- **Extracao**: Preco "A partir de", companhia, horarios
- **Vantagem**: Rapido, menos bloqueios
- **Filtro**: Validar janela de horario e numero de escalas

### 8.5 Alvo B: Skyscanner
- **Tecnica**: Navegacao com Playwright, aguardar carregamento completo
- **Extracao**: Preco, companhia, horario, agencia vendedora, link
- **Agencias de interesse**: MaxMilhas, 123Milhas, Decolar, etc.
- **CAPTCHA**: Integrar 2Captcha/Anti-Captcha via API quando detectado

### 8.6 Estrategia de Evasao Anti-Bot
- **playwright-extra + stealth-plugin**: Camuflar `navigator.webdriver`, WebGL, hardware fingerprint
- **User-Agent rotativo**: Pool de User-Agents reais, rotacionado por execucao
- **IP residencial**: Vantagem natural (IP de casa, nao cloud)
- **Frequencia baixa**: 1x/dia as 03:00, bem abaixo do limite de deteccao
- **Persistencia de sessao**: Salvar `storageState` (cookies + localStorage) entre execucoes
- **Simulacao humana**:
  - `page.waitForTimeout()` com valores aleatorios (800ms - 3000ms) entre acoes
  - Scroll suave antes de extrair dados
  - Movimentos de mouse aleatorios opcionais

### 8.7 Fluxo de Execucao Completo
```
1. [03:00] Cron dispara scraping.scheduler.ts
2. Ler configuracao `scraping_interval_minutes` do banco (padrao: 30)
3. Busca todos os alertas com is_active = true
4. Para cada alerta (sequencial, com intervalo de 30 min entre alertas):
   a. Resolver destinos:
      - Se alert_destination aponta para airport_id -> usar direto
      - Se alert_destination aponta para group_id -> expandir todos os aeroportos do grupo
   b. Resolver origens do alert_origins
   c. Gerar array de datas (proximos 2 meses, filtrado por dias da semana)
   d. Para cada par de aeroportos (origem/destino):
      i.   Carregar storageState salvo (se existir)
      ii.  Abrir browser Playwright (headless: true)
      iii. [Google Flights] Montar URL -> navegar -> extrair dados
      iv.  Delay aleatorio (2-5 min entre buscas do MESMO alerta)
      v.   [Skyscanner] Montar URL -> navegar -> resolver CAPTCHA se necessario -> extrair
      vi.  Filtrar resultados:
           - Preco <= limite do alerta?
           - Dentro da janela de horario?
           - Escalas <= max_stops?
      vii. Salvar voos e precos no banco (deduplicar por voo+fonte)
      viii.Se preco menor que anterior, atualizar registro
      ix.  Salvar storageState atualizado
      x.   Registrar log em scraping_logs
   e. Fechar browser
   f. >>> AGUARDAR 30 MINUTOS antes do proximo alerta <<<
5. Encerrar processo

Exemplo de timeline com 4 alertas:
  03:00 - Alerta 1 (Praias Nordeste)
  03:30 - Alerta 2 (Europa Classica)
  04:00 - Alerta 3 (Vizinhos Baratos)
  04:30 - Alerta 4 (EUA Turistico)
  ~05:00 - Fim do ciclo
```

---

## 9. Ordem de Desenvolvimento (Fases)

### FASE 1 - Backend Core (Semana 1-2)

#### 1.1 Setup do Projeto
- [ ] Inicializar monorepo com yarn workspaces
- [ ] Criar projeto NestJS em `apps/api`
- [ ] Configurar TypeORM com PostgreSQL (192.168.0.8, db: flights, user: svelten)
- [ ] Configurar variavel de ambiente (.env)

#### 1.2 Entidades e Migrations
- [ ] Criar entity `Airport`
- [ ] Criar entity `DestinationGroup` + `DestinationGroupAirport` (many-to-many)
- [ ] Criar entity `AppSetting`
- [ ] Criar entity `Alert` com relacionamentos (origens + destinos que aceitam airport OU group)
- [ ] Criar entity `AlertSchedule`
- [ ] Criar entity `Flight`
- [ ] Criar entity `Price`
- [ ] Criar entity `ScrapingLog`
- [ ] Gerar e rodar migrations

#### 1.3 Seeds
- [ ] Seed de aeroportos nacionais (26 aeroportos)
- [ ] Seed de aeroportos internacionais (30 aeroportos)
- [ ] Seed de grupos de destino (12 grupos tematicos com aeroportos vinculados)
- [ ] Seed de app_settings (default_origin_airports, scraping_interval_minutes)

#### 1.4 CRUD Endpoints
- [ ] Module/Controller/Service de Airports (GET + search)
- [ ] Module/Controller/Service de DestinationGroups (CRUD completo)
- [ ] Module/Controller/Service de Settings (GET + PUT)
- [ ] Module/Controller/Service de Alerts (CRUD completo + toggle, destinos aceitam airport_id ou group_id)
- [ ] Module/Controller/Service de Flights (GET por alerta)
- [ ] DTOs e validacao com class-validator

### FASE 2 - Scraping Engine (Semana 3-4)

#### 2.1 Infraestrutura de Scraping
- [ ] Instalar e configurar Playwright + stealth plugin
- [ ] Implementar `session-manager.ts` (salvar/carregar storageState)
- [ ] Implementar `human-simulation.ts` (delays, scroll, mouse)
- [ ] Implementar `stealth.config.ts` (pool de User-Agents, configs)

#### 2.2 Google Flights Scraper
- [ ] Implementar `google-flights.scraper.ts`
- [ ] Montagem dinamica de URLs
- [ ] Extracao de: preco, companhia, horarios, escalas
- [ ] Filtragem por janela de horario e escalas

#### 2.3 Skyscanner Scraper
- [ ] Implementar `skyscanner.scraper.ts`
- [ ] Navegacao completa com Playwright
- [ ] Extracao de: preco, companhia, horarios, agencia, link
- [ ] Integrar servico de CAPTCHA (2Captcha/Anti-Captcha)

#### 2.4 Orquestrador e Agendamento
- [ ] Implementar `scraping.service.ts` (logica de negocio)
- [ ] Implementar `scraping.scheduler.ts` (cron 0 3 * * *)
- [ ] Ler `scraping_interval_minutes` do banco e aplicar intervalo de 30 min entre alertas
- [ ] Resolver destinos: expandir destination_groups em lista de aeroportos individuais
- [ ] Resolver origens do `alert_origins` (parametrizado, nao hardcoded)
- [ ] Algoritmo de geracao de datas
- [ ] Deduplicacao de voos e precos no banco
- [ ] Registro de logs em scraping_logs
- [ ] Endpoint POST `/scraping/run` para execucao manual

### FASE 3 - Frontend Electron (Semana 5-6)

#### 3.1 Setup do Electron
- [ ] Criar projeto Electron + Vite + React em `apps/desktop`
- [ ] Configurar Tailwind CSS com tema dark (cores VSCode)
- [ ] Instalar e configurar shadcn/ui
- [ ] Configurar HTTP client (axios/fetch) para comunicar com API

#### 3.2 Componentes Base
- [ ] Layout principal (header + area de conteudo)
- [ ] Componentes shadcn/ui necessarios (Button, Card, Input, Select, Badge, Dialog)
- [ ] Componente `PriceTag` (verde claro para valores)
- [ ] Componente `AirportSearch` (autocomplete por IATA ou nome)

#### 3.3 Dashboard (Tela Principal)
- [ ] Grid de `AlertCard` com resumo
- [ ] Exibir: nome, aeroportos, menor preco (verde), data, companhia, status
- [ ] Botao "Novo Alerta"
- [ ] Click no card abre detalhe

#### 3.4 CRUD de Grupos de Destino (tela dedicada)
- [ ] Tela de listagem com cards (icone, nome, descricao, aeroportos)
- [ ] `GroupForm` - criacao/edicao de grupo
- [ ] `GroupAirportPicker` - selecao de aeroportos com filtro nacional/internacional
- [ ] Confirmacao de exclusao (aviso se grupo esta em uso por alertas)

#### 3.5 Tela de Configuracoes
- [ ] Componente `OriginSettings` - editar aeroportos de origem padrao
- [ ] Input de intervalo de scraping em minutos
- [ ] Salvar/carregar de `app_settings` via API

#### 3.6 CRUD de Alertas
- [ ] Tela de criacao com layout Outlook recorrente
- [ ] `SchedulePicker` - selecao visual de dias + horarios
- [ ] Template padrao pre-carregado + personalizacao
- [ ] Selecao de destinos: aeroportos individuais OU grupos (ou ambos)
- [ ] Origens pre-preenchidas com `default_origin_airports` do banco
- [ ] Tela de edicao (reuso do form)
- [ ] Toggle ativo/inativo
- [ ] Confirmacao de exclusao

#### 3.7 Tela de Detalhe
- [ ] Informacoes completas do alerta
- [ ] Se destino e grupo, mostrar nome do grupo + aeroportos expandidos
- [ ] Lista de voos ordenados por preco
- [ ] Link para compra em cada voo

### FASE 4 - Integracao e Deploy (Semana 7)

#### 4.1 Deploy do Backend
- [ ] Configurar PM2 ecosystem.config.js
- [ ] Deploy da API no servidor Ubuntu
- [ ] Deploy do scheduler/scraping no servidor
- [ ] Testar execucao do cron

#### 4.2 Build do Electron
- [ ] Configurar electron-builder
- [ ] Gerar instalador .exe
- [ ] Testar instalacao na maquina Windows
- [ ] Testar comunicacao com API na rede local

#### 4.3 Testes e Ajustes
- [ ] Testar scraping completo (Google Flights + Skyscanner)
- [ ] Validar evasao anti-bot
- [ ] Testar CRUD completo via Electron
- [ ] Ajustar seletores CSS se necessario (sites mudam)

---

## 10. Configuracoes Importantes

### 10.1 Variavel de Ambiente (.env da API)
```env
# Database
DB_HOST=192.168.0.8
DB_PORT=5432
DB_NAME=flights
DB_USER=svelten
DB_PASS=svelten

# Scraping
SCRAPING_CRON=0 3 * * *
SCRAPING_HEADLESS=true
SCRAPING_DELAY_MIN_MS=800
SCRAPING_DELAY_MAX_MS=3000
SCRAPING_BETWEEN_ALERTS_MINUTES=30

# CAPTCHA
CAPTCHA_SERVICE=2captcha
CAPTCHA_API_KEY=<sua-chave-aqui>

# App
API_PORT=3000
```

### 10.2 PM2 Ecosystem
```javascript
// ecosystem.config.js
module.exports = {
  apps: [
    {
      name: 'flights-api',
      script: 'dist/main.js',
      cwd: '/home/user/flights_to_me/apps/api',
      instances: 1,
      autorestart: true,
      max_memory_restart: '500M',
      env: {
        NODE_ENV: 'production'
      }
    }
  ]
};
```

### 10.3 Electron Config
```yaml
# electron-builder.yml
appId: com.flights-to-me.desktop
productName: Flights To Me
directories:
  output: dist-electron
win:
  target: nsis
nsis:
  oneClick: true
  perMachine: false
```

---

## 11. Decisoes Tecnicas Resumidas

| Decisao | Escolha | Motivo |
|---------|---------|--------|
| Notificacoes | Nenhuma (sem Telegram/email) | Consulta direto no app |
| Autenticacao API | Nenhuma | Rede local confiavel |
| Frequencia scraping | 1x/dia 03:00, 30 min entre alertas | Minimiza risco de bloqueio, espalha carga |
| Origem padrao | GRU + CGH + VCP (parametrizado no banco) | Editavel pela tela de Configuracoes sem mexer em codigo |
| Escalas | Direto ou 1 escala | Padrao razoavel |
| Historico precos | Nao (apenas menor atual) | Simplicidade |
| Health check | Nao | Desnecessario para uso pessoal |
| Backup | Nao | Dados recriados pelo scraping |
| Multi-destinos | Sim, no mesmo alerta | Flexibilidade (ex: "qualquer praia") |
| Grupos de destino | CRUD dedicado + 12 seeds tematicos | Reusar conjuntos de destinos entre alertas |
| CAPTCHA | 2Captcha/Anti-Captcha | Servico externo confiavel |
| Logs | No banco (scraping_logs) | Consulta facil |
| Toggle alerta | Sim | Pausar sem deletar |
