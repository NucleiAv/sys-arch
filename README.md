# Boxes and Arrows

System design, architecture, infrastructure, network protocols and secure architecture with risk and GRC, from zero to mastery, in plain words. Built and curated by <a href="https://anmol-vats-portfolio.vercel.app/" target="_blank" rel="noopener">Anmol Vats</a>.

**Website.** https://nucleiav.github.io/sys-arch/

## What is in here

| Part | What you get | Where |
| --- | --- | --- |
| Start here | 9 short steps, from what a system is to how an architect thinks, with a scale simulator and a practice step at the end. | [`basics.html`](basics.html) |
| Concepts | 78 lessons in 9 levels, numbered 1.1 to 9.6. Design versus architecture, how a request travels, REST, GraphQL, gRPC, real time APIs, latency and tail latency, estimation, scaling, databases, transactions and deadlocks, connection pooling, query plans and search, caching, sharding, consistency, queues, Kafka in depth, idempotency, distributed locks, service discovery, event sourcing and CQRS, consensus, failure, observability, security, microservices, service mesh, multi-region and stream processing. Each level ends with a practice page. | [`learn/`](learn/) |
| Secure architecture, risk and GRC | Level 6 of Concepts, 11 lessons that follow one product, a connected infant incubator. Security principles, cryptography and access control, security requirements and standards, secure by design, threat modeling with STRIDE, controls, risk management, secure development and testing, patches and incidents in the field, laws and GRC, and the security architect's role with a release decision report. Every other lesson and design also has a security lens section. | [`learn/s01.html`](learn/s01.html) |
| Infra | 28 lessons in 6 levels. Git, branches, GitHub and pull requests, GitHub Actions, Linux, Docker, Compose, Kubernetes, AWS, networks and storage, serverless, Terraform, safe deploys, branching strategies and repository security, Ansible, secrets with HashiCorp Vault, supply chain security with SBOMs, Sigstore and SLSA, Prometheus, Grafana and OpenTelemetry with SLO alerts and chaos engineering, platform engineering with GitOps, and a full API level, HTTP by hand with curl and jq, OpenAPI with Spectral and oasdiff, Postman from first request to tests, scripts, Newman and the Postman CLI in CI, mocks and monitors, OAuth 2.0 with PKCE and JWT validation, gateways with rate limits and versioning, and API security testing with the OWASP API Top 10. Practice includes commands, Dockerfiles, YAML and Terraform to read and fix. Each level ends with a practice page. | [`infra/`](infra/) |
| Cloud | A full AWS and cloud track with its own landing page and progress tracker. 29 lessons, 5 tier designs and 9 practice pages in 9 levels. Cloud foundations, regions and the shared responsibility model, IAM and Organizations, KMS, VPCs, hybrid links and the edge, compute, storage, databases, serverless, containers, observability, disaster recovery, cost and FinOps, security services and posture, attack paths and incident response, landing zones and compliance, AWS beside Azure and Google Cloud, the Solutions Architect exam method, secure designs for tier 0 to tier 4 apps, and Azure in depth, identity, networking, compute, data, operations and security, and AI services. The landing page lists free hands on labs to build, defend and legally attack. | [`cloud-track.html`](cloud-track.html) |
| Algorithms | 35 data structure and algorithm topics, from Big-O, arrays and hashing to trees, heaps, tries, graphs, shortest paths, sorting, binary search, backtracking, greedy and dynamic programming. Every animation is generated from a real run of the algorithm in Python at build time, with key facts, code, real system uses, interview prompts and practice. | [`algorithms.html`](algorithms.html) |
| Protocols | 62 protocols animated packet by packet, with a network view, a sequence view, a current step panel, a packet inspector with fields and hex, playback speed and practice questions for each protocol. On wide screens the step panel and inspector sit beside the animation. | [`protocols.html`](protocols.html) |
| Payments and money | Level 7 of Concepts, 7 lessons. Card authorize, capture and webhooks, wallets with a double entry ledger, UPI and the pending state, sagas and inventory holds, reconciliation, offline payments and fraud detection. | [`learn/pay-gateway.html`](learn/pay-gateway.html) |
| AI, LLM and agent systems | Level 8 of Concepts, 18 lessons. ML systems from data to live models, serving LLMs with tokens, GPUs and a model gateway, RAG and vector search with permission aware retrieval, agents and tool use with MCP, evals and guardrails, threats from the OWASP LLM Top 10, securing agents that run on their own, AI governance with NIST AI RMF, ISO/IEC 42001 and the EU AI Act, MCP in depth, agent memory, agentic design patterns and multi-agent systems, plus context engineering and structured output, LLM cost with routing, caching and batching, better retrieval with hybrid search, reranking and contextual chunks, adapting models with LoRA, DPO and distillation, agent loops with verifiers, durable execution and eval gates, and voice and computer use agents. | [`learn/ai-ml.html`](learn/ai-ml.html) |
| AI for operations | Level 9 of Concepts, 5 lessons. AIOps data and noise reduction, anomaly detection and root cause, forecasting and safe self healing, then MLOps from data versioning, experiment tracking and model registries to continuous training, serving and drift. | [`learn/aiops-data.html`](learn/aiops-data.html) |
| Design it | The method, then 23 full design tasks, from a link shortener to an AI chat app, a peer to peer network, a discussion forum, a secure medical device platform, a job scheduler, photo sharing, maps and routing, a shopping cart, a logging system and a secure platform for autonomous AI agents. | [`design/`](design/) |
| Interview | Every interview question in one bank with a filter and a random question button. Write an answer and get feedback on the key points you covered. | [`interview.html`](interview.html) |
| The plan | 17 weeks, about 6 hours a week, mixing all parts. Ticks save in your browser. | [`plan.html`](plan.html) |
| Library | Books, docs, practice sites, specifications and engineering blogs. | [`library.html`](library.html) |

Every lesson has the idea in one minute, a step by step walk through that builds one idea at a time with a Try it question after each step, an animated diagram, key words, how it works, real life scenarios, trade-offs, common mistakes, a security lens, a practice quiz, practice interview questions, a practice desk and references. Practice includes spot the bug, spot the risk or GRC issue, name the benefit, pick the mitigation and find a workaround. Answer options and dropdowns are shuffled each time a page loads. Pages about building something have a Design checklist of what to include and keep in mind, from `content/checklists.yaml`. Each written question can name a practice tool in its YAML with `tool: sketch` (draw a system as boxes and arrows), `tool: tables` (draw database tables and how they link) `tool: endpoints` (list the calls of an API) or `tool: sequence` (show what happens step by step over time). The rule is the same on every track. Sketch for designing a system with several parts, tables for storing or modelling data, endpoints for designing an API, sequence for what happens step by step, and none for explain, compare or plan questions. Design tasks default to a sketch. Feedback shows hints first, each linked to the part of the lesson that teaches it, and the model answer only when you ask for it. On wide screens the feedback sits beside your answer.

## How the pages are made

Every page is generated from YAML. Edit the content, then rebuild.

```
content/basics.yaml              Start here steps
content/learn/_order.yaml        levels and lesson order for Concepts
content/learn/*.yaml             concept lessons, level 6 security lessons (s01 to s11), level 7 payment lessons (pay-*), level 8 AI lessons (ai-*), level 9 AIOps and MLOps lessons (aiops-*, mlops-*) and level practice pages (p1 to p9)
content/infra/_order.yaml        levels and lesson order for Infra
content/infra/*.yaml             infra lessons and level practice pages (ip1 to ip6)
content/cloud/_order.yaml        levels and lesson order for Cloud
content/cloud/_landing.yaml      text, labs and resources for the cloud landing page
content/cloud/*.yaml             cloud lessons (cl-*), tier designs (ct0 to ct4), Azure lessons (az-*) and level practice pages (cp1 to cp9)
content/design/*.yaml            design tasks d00 to d23
content/protocols/*.yaml         protocol animations, one list per file
content/protocols/_page.yaml     help text under the protocol explorer
content/algos/*.yaml             algorithm topics, grouped by category, each naming a demo
content/algos/_page.yaml         help text under the algorithms explorer
content/checklists.yaml          design checklists and which pages show them
content/interview.yaml, plan.yaml, library.yaml, home.yaml
tools/build.py                   turns the YAML into HTML pages, SVG diagrams, assets/js/protocol-data.js and assets/js/algo-data.js
tools/algos.py                   runs each algorithm on a small input and records the animation frames
tools/check_yaml.py              reports YAML syntax errors in one line each
tools/check_content.py           checks scenes, quizzes and practice rounds for missing or wrong answers
tools/check_code.py              checks every code block is written as its language really is, Python compiles, JSON and YAML parse, braces balance and nest with indentation
tools/check_style.py             checks the writing rules
tools/check_answers.py           checks every model answer hits all its key points, and every key point is taught on its page
tools/check_placement.py         flags practice questions that may belong in another lesson, for review by hand
tools/fix_yaml_quotes.py         quotes YAML values that contain ": " by mistake
```

Rebuild with Python 3.12 or later and PyYAML.

```
pip install pyyaml
python tools/check_yaml.py
python tools/check_style.py
python tools/build.py
python tools/check_content.py
python tools/check_answers.py
python tools/check_code.py
```

### Content format

- Text uses a small markup. `**bold**`, `` `code` ``, `[text](url)`, lists with `- ` or `1. `, tables with `| a | b |`, headings with `### `, code blocks with three backticks, and boxes that start with `!plain`, `!warn`, `!eli5`, `!key`, `!fact` or `!tip`.
- Diagrams are described in YAML (`flow`, `cycle`, `layers`, `split`) and drawn as SVG at build time.
- Lesson scenes are blocks on an isometric grid (`nodes` with `x` and `y`) and `steps` that light blocks (`on`), move packets (`flow`), add badges (`mark`), hide blocks (`show`) and update stat cards (`stats`).
- Questions are `mcq`, `fill` (use `____` for the blank), `num` (with `tol` and `unit`), `sort`, `open` and interview questions with `keys`, a model answer `a` and extra feedback `fb`. An interview question can set `tool` to `sketch`, `tables`, `endpoints` or `sequence`. A `sequence` question also lists `steps`, each `[label, [keywords], hint]` with an optional `any` when its place in the order does not matter. The pad's Check my steps button and the Feedback tab compare the learner's rows with these steps in order, with no AI model. Any question can show code or config in `info`.
- A level practice page has `kind: practice` and `rounds`, like a practice desk.
- `security` adds a Security lens section to a lesson, or a Security and abuse section to a design.

### Algorithm format

Each topic in `content/algos/*.yaml` has an `id`, `name`, `full`, `cat` (basics, linear, trees, graphs or techniques), `demo`, `title`, `lede`, `facts`, `overview`, `quiz` and `refs`. `demo` names a function in `tools/algos.py`. That function runs the real algorithm on a small input and returns frames for one of four views, `arr` for arrays and bars, `grid` for tables and boards, `graph` for trees, lists and graphs, and `buckets` for hash tables. The build checks every frame for the writing rules and valid highlight kinds.

### Protocol format

```
- id: tcp
  name: TCP
  full: Transmission Control Protocol
  layer: 4
  cat: core            # core, app, security or data
  transport: IP
  port: "any"
  title: ...
  lede: ...
  overview: |          # markup
  nodes:
    client: [Label, sub label such as an IP, icon, x, y]
  links: [[client, net], [net, srv]]
  steps:
    - t: Step title
      tag: handshake
      d: What happens, in plain words.
      f: {Field: value}                 # shown in the current step panel
      p:                                # packets, in order
        - [from, to, "label", kind, {fields: {Name: value}, raw: "text bytes", hex: "optional real wire bytes"}]
      good: A tip.
  quiz: [...]
  refs: [...]
```

The hex view shows `hex` bytes when given, the bytes of `raw` for text protocols, and otherwise each field value encoded as bytes, colour coded per field. Packet kinds are `req`, `res`, `ctl`, `sec`, `data` and `bad`. Icons are laptop, phone, user, camera, tv, router, switch, ap, cloud, globe, gateway, server, web, mail, folder, terminal, dns, clock, proxy, db, queue, lock, key, shield and plc. In the network view a packet travels along the shortest path of links between its two nodes.

### Writing rules

Plain, simple English for a beginner, following ASD-STE100 Simplified Technical English for most sentences. Short sentences, active voice, one idea per sentence. No em dashes, no emojis and no colons in prose. `check_style.py` fails on dashes, emojis and colons, and reports how many sentences have 20 words or fewer.

## Run it on your machine

No build step is needed to view it. From the repository folder:

```
python -m http.server 8000
```

Open `http://localhost:8000`.

## Host it on GitHub Pages

1. Push this repository to GitHub.
2. Open **Settings**, then **Pages**.
3. Under **Build and deployment**, set **Source** to **Deploy from a branch**.
4. Select the `main` branch and the `/ (root)` folder, then save.
5. The site appears at `https://<user>.github.io/sys-arch/` after a minute or two.

## Credits

- Site, lessons, designs, protocol animations, diagrams, practice and model answers. [Anmol Vats](https://anmol-vats-portfolio.vercel.app/).
- Inspired by and pointing to [System Design Simulator](https://systemdesignsimulator.org/), [Designed to Scale](https://designed-to-scale.vercel.app/), [Protocol Explorer](https://protocolexplorer.org/), [SimuVeda](https://sysdesign.simuveda.in/) and the [Advent of System Design](https://www.devmaxx.dev/advent). No code or text from those sites is used.
- Same look and engine as [Prompt to Patch](https://nucleiav.github.io/ai-cyber/).
- Protocol facts follow the IETF RFCs and vendor documentation linked on each protocol.
- All linked books, papers, posts and tools belong to their authors.
