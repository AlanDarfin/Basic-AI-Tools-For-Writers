# Security and privacy / Segurança e privacidade

Basic AI Tool for Writers uses the Obsidian vault APIs to read and write notes for writing, Longform projects, local snapshots and search. Vault enumeration is needed to build these indexes.

## Pandoc (integrated and optional)

Pandoc remains part of the main plugin and is **disabled by default**. On desktop only, it uses Node.js `child_process.spawn` with `shell: false` to run a local Pandoc executable and `node:fs` for temporary conversion files. Its executable setting must point to `pandoc` or `pandoc.exe`; no other executable name is permitted. It checks `app.isMobile` before loading Node APIs, creates the exported output via the vault API, and cleans up temporary files.

**Important:** this still grants the locally installed Pandoc process its normal operating-system permissions. A Pandoc conversion may access files or retrieve resources referenced by Markdown, depending on the input and Pandoc installation. Avoid using untrusted executables or exporting untrusted documents.

Community scanners can continue to report **Direct Filesystem Access** and **Shell Execution** because they detect Node APIs, even though the plugin does not invoke a system shell. These APIs are not hidden or obfuscated.

## Vault enumeration, clipboard and browser session state

Vault-wide enumeration is used for local file pickers, search, dashboard statistics and project indexes; enumeration itself does not transmit file paths or file contents. Clipboard access is used by explicit copy/paste actions and editor paste events. Basic reads Obsidian's existing `language` preference from local storage as a compatibility fallback; it does not write that preference. Session storage keeps temporary startup and hot-reload state (including view references/paths) within the current browser session, not manuscripts or credentials; persistent plugin preferences use Obsidian plugin data. These operations may continue to appear as recommendations in community scanners.

**Português:** a enumeração atende busca, índices e seletores locais; a área de transferência é usada em ações de copiar/colar. O Basic consulta o idioma do Obsidian no armazenamento local e usa estado temporário de sessão para inicialização e recarga. As preferências persistentes do plugin usam a API de dados do Obsidian.

## Optional online tools / Ferramentas online opcionais

AI, translation, grammar, online dictionaries and neural text-to-speech may transmit text you deliberately submit to their configured providers. Review each provider's privacy policy before sending sensitive manuscripts. Local notes and snapshots stay in your vault unless shared through a configured feature. User-invoked copy/paste tools may access the system clipboard.

IA, gramática, tradução, dicionários e TTS online podem transmitir o texto selecionado aos provedores configurados. O Pandoc integrado usa recursos de arquivos e processos somente no computador e pode acessar recursos locais/remotos durante a exportação. Acesse apenas serviços e executáveis confiáveis.

## Network disclosures

These request sites are bundled, but are **not automatically contacted when Obsidian opens**. Remote Zotero and iCalendar features are opt-in and require a configured library or HTTPS feed; automatic iCalendar refresh remains disabled by default.

| Feature / request | When it runs | Destination | Information sent |
| --- | --- | --- | --- |
| Unicode index download (`GET`) | User explicitly downloads the optional Unicode database | `www.unicode.org` | Download request; no manuscript text in the request |
| LanguageTool grammar check (`POST`) | Manual review, or after editing **while the Review tab is open in Grammar mode and auto-check is enabled** | Default `api.languagetool.org/v2/check`, or a custom HTTPS endpoint | The text/window being checked, language and optional LanguageTool API key/account name |
| AI model discovery (`GET`) | User requests or refreshes the list of available models | Selected provider's models endpoint, or local Ollama | Authorization key when configured; no manuscript text |
| AI requests (`POST`) | User invokes dictionary, translation, writing, assistant, proofreading or related AI features | Selected cloud provider, a custom HTTPS endpoint, or local Ollama | Word/text being processed, prompts, optional contextual manuscript/project information, and provider credentials |
| Dedicated translation APIs (`POST`) | Explicit text or Markdown translation, or an explicit test with a sample sentence | DeepL Free or Pro, Google Cloud Translation v2, Microsoft Azure Translator v3, or the configured LibreTranslate instance | Selected text or translatable parts of the note, language pair and the translator API key if applicable. No automatic fallback to another service. |
| Click Clack sound pack download (`GET`) | User explicitly chooses an individual sound pack or clicks Download all | Pinned `raw.githubusercontent.com/Acylation/obsidian-click-clack` WAV resources | Requests five public WAV files per pack; **no note text or vault content** |
| Photo search and download (`GET`) | User runs Image Inserter search or selects a result for local download | Wikimedia Commons or configured Pexels/Pixabay/Unsplash APIs, and their image CDNs | Search words, API key (where configured), IP address and requested image URL; **no manuscript text**. Image files are capped at 8 MiB and checked for recognized image signatures |
| Unsplash download tracking (`GET`) | User selects a result for local download from Unsplash, as required by its API | `api.unsplash.com/photos/*/download` | Unsplash Client-ID and photo download tracking, not note contents |
| iCalendar HTTPS subscriptions (`GET`, opt-in) | After user adds a feed URL and explicitly enables/synchronizes it; optional automatic refresh is **off by default** | User-configured public HTTPS calendar feed endpoint | The complete requested feed URL (which may contain a private access token), IP address; **no manuscript text**. Feed URLs are stored locally in vault plugin settings without encryption |
| Zotero Web API read-only (`GET`, opt-in) | Only after enabling API integration and clicking Import / Export; API key requested for each operation | `api.zotero.org` only | Numeric library ID, an ephemeral user-provided API key in an HTTP header (not saved), request path, IP address; Zotero bibliographic metadata is downloaded, not uploaded; no manuscript text |
| Visual Kit remote image import (`GET`, two opt-in paths) | Pasting rich Markdown or explicitly importing/pasting into an HTML note, only if downloads are allowed in Images & annotations | Original HTTP(S) image URL | The requested URL and IP address. No text from the note or clipboard is uploaded. HTML preview does not load remote images. |

**Additional transport:** the optional online speech synthesizer sends the requested reading text via a **WebSocket** connection to `speech.platform.bing.com` only after the user opts into that TTS option. WebSocket usage may not be counted among the direct `requestUrl` sites.

A configured AI or grammar provider may record transmitted text according to its own policies. Automatic grammar checking is off on fresh installations; existing installations retain their choice. When enabled, it uses a debounced editor-change trigger **inside the active Review/Grammar workflow**; it does not submit every note simply because a vault is opened. Turn off automatic grammar checks in the Review settings to avoid those background-on-edit submissions. For sensitive material, use local features and avoid enabling remote providers. These disclosures describe the current code paths, not a guarantee about external services or future code changes.

### Avisos de rede em português

As chamadas já existentes incluem: **download do índice Unicode** (solicitado pelo usuário; não envia o manuscrito), **verificação gramatical pelo LanguageTool** (envia o trecho analisado e pode acontecer automaticamente enquanto a aba Revisão/Gramática está ativa), **listagem de modelos de IA** (pode enviar a chave do provedor, mas não o manuscrito) **solicitações à IA** (enviam texto, prompts e eventualmente contexto de notas/projetos ao provedor escolhido) e **download de pacotes Click Clack** (só ao clicar em baixar; transfere cinco arquivos WAV por pacote, sem enviar textos do cofre). O **TTS online** também envia o texto de leitura ao serviço da Microsoft por WebSocket, após autorização.

O buscador de imagens (10.2) adicionou duas chamadas de rede: busca/download direto do Wikimedia Commons, Pexels, Pixabay ou Unsplash; e registro do download requerido pela API Unsplash. As pesquisas enviam as palavras digitadas e, conforme a fonte, uma chave de API. A seleção de miniaturas HTTPS e os cartões de resultados também pode informar seu IP ao servidor da imagem por carregamento normal do navegador, sem passar pelo proxy do plugin Image Inserter original. Não há pesquisa automática ao abrir o cofre. As chaves são guardadas nas configurações locais do plugin sem criptografia; avalie licenças e privacidade antes de usar.

Na versão 10.8, as integrações avançadas estão disponíveis com inicialização separada e podem ser desligadas nas configurações. Ao serem utilizadas, o importador Zotero enviará ID numérico de biblioteca e, quando fornecida, uma chave temporária por cabeçalho HTTPS ao servidor `api.zotero.org`; a chave **não** é salva no cofre. As assinaturas iCalendar HTTPS (10.7) baixam calendários somente após ativação. A URL do feed pode conter uma senha/token e fica salva localmente nas configurações sem criptografia; sincronização periódica começa **desativada**. Essas duas integrações não enviam o manuscrito e podem ser desligadas.

Em instalações novas, a revisão automática começa desligada; atualizações preservam a escolha existente. Quando ativada, ela funciona dentro do fluxo de Revisão/Gramática e pode ser desligada nas configurações. Os provedores remotos podem armazenar os dados conforme suas políticas. Não ative essas funções para textos confidenciais sem avaliar os riscos.

## Installed companion plugins / Plugins externos instalados (13.8.0)

Basic's runtime bridges do not copy or synchronize credentials. An external plugin owns its endpoint, account, transport and automatic schedules. Opening a native panel can activate that plugin's normal refresh behavior. Explicit sync, send, receive and processing commands retain the external plugin's effects; dropit's desktop processing can invoke programs configured by the user. Disabling a bridge removes Basic's connection, not the external plugin's background work.

Choosing **Ultimate Toolkit** as the speech provider forwards the requested text to its own player. Basic's **Allow Toolkit online speech** permission is off by default. The inspected Toolkit 2.9.17 uses `https://translate.google.com/translate_tts` for its online engine, despite its Edge label; reading text is sent in the request URL. Its device speech uses OS/browser voices with their own network requirements. Basic does not silently change providers when the selected one is unavailable.

Choosing the external **LanguageTool** checker delegates the current editor check to the installed plugin, using its own endpoint, account and note overrides. Its independent automatic checks can run while the Basic pane is closed and require disabling in that plugin if unwanted. Basic's built-in grammar client continues to use the endpoint described above.

**Português:** as conexões não copiam credenciais. Cada plugin externo controla endereço, conta, transporte e rotinas automáticas. Abrir um painel pode ativar a atualização nativa dele. Comandos de sincronização, envio, recebimento e processamento mantêm seus efeitos; o processamento desktop do dropit pode executar programas configurados pelo usuário. Desligar a conexão do Basic não interrompe rotinas externas.

O provedor de voz **Ultimate Toolkit** recebe o texto solicitado no seu próprio player. **Permitir voz online do Toolkit** começa desligado. O Toolkit 2.9.17 auditado usa `https://translate.google.com/translate_tts`, com o texto na URL, embora chame esse motor de Edge. Vozes do dispositivo dependem do sistema e podem usar rede. A escolha do corretor **LanguageTool externo** usa a conta, o endereço e as propriedades da nota do plugin instalado. A verificação automática dele pode continuar com o Basic fechado; desative-a no próprio plugin para interrompê-la.

## Vulnerability reporting / Reporte de vulnerabilidades

Use GitHub's private vulnerability reporting option, **if available**. Otherwise open a minimal issue requesting a private contact channel, without any exploit details, secrets or manuscript content. Never post personal vault data in public issues.

Não publique informações sensíveis ou detalhes de exploração em issues públicas.

## v12 unified toolkit / Toolkit unificado v12

The v12 additions do not introduce background network requests, local synchronization transports or third-party executables. The manual synchronization controls run commands of **separately installed and enabled** plugins only when the user invokes them. Their requests, credentials and schedules remain governed by their own settings; choosing one provider in Basic does **not** suspend other plugins' automatic jobs. Use only one background sync strategy for a vault and keep independent backups.

**Per-note encrypted files (opt-in):** Basic v12 can create NEW files with ciphertext only under `Basic Secure/`. It uses Web Crypto AES-256-GCM with a fresh random 96-bit IV, 128-bit random salt, PBKDF2-SHA256 with 310,000 iterations, and an authenticated version marker; the password and derived key are not saved by Basic. Decryption happens in a temporary read-only modal, and its textarea is cleared when the modal closes. Passwords are not recoverable. File names, directory structure, file existence, sizes, timestamps, plugin logs, device backups and metadata are **not hidden or encrypted**. This is not encrypted folder protection, a security audit, key management, or a guarantee against memory/screen capture. Do not add confidential source text to an ordinary Markdown note first if it must remain encrypted.

**Source-preserving edits:** the image annotator writes a new PNG instead of replacing existing images (the original can still show unredacted content). The task Workbench can toggle checkboxes but verifies the full source snapshot atomically before writing; the original read-only task navigator remains available. Copy/extract commands request a new Markdown file and replace the selected passage with a link only after successful creation and a source-state check. Image width changes require explicit confirmation. Folder focus only hides rows in the explorer UI; it never restricts filesystem access.

The original plugins are still needed for folder encryption/index isolation, dropit remote pairing/transfer, Git/FIT libraries and Syncthing API support. See `docs/V12_SCOPE.pt-BR.md` for exact coverage. Local speech uses the Web Speech voices made available by the browser/OS; those voices are not guaranteed offline by Basic.

### Embedded Visual Kit (desktop)

Image annotations, identical-file hashes and HTML notes are handled locally. Basic stores the Visual Kit preferences and optional hash index in its plugin data. The desktop rich-copy commands write to the system clipboard through Electron, and paste uses content provided by Obsidian’s clipboard event. Remote image downloads are off by default. Enable them under **Images & annotations → Visual Kit → HTML notes** only if you want Markdown and HTML paste/import to contact the original image URLs. The HTML preview uses a sandboxed frame with scripts and network access disabled.

No Android clipboard permissions or desktop APIs are added on mobile. The original screenshot and editable annotation data can still contain information covered by a redaction. Share the flattened PNG, not the originals or editable annotation file.

No Visual Kit integrado, imagens remotas ficam bloqueadas por padrão. As anotações, o índice de imagens idênticas e as notas HTML ficam no cofre ou nos dados locais do Basic.
