# Auditoria de nomenclatura e consolidação

## Diagnóstico

O código-fonte JavaScript está distribuído em diretórios por responsabilidade, mas o manifesto ainda usa identificadores históricos como `src/v3/...` até `src/v13/...` como marcadores de origem para o bundle. Isso faz a arquitetura parecer mais fragmentada do que realmente é.

A limpeza precisa distinguir nomes internos de build de contratos públicos. Os marcadores podem ser migrados; IDs de comandos, chaves de settings, IDs de views e identificadores de integrações externas precisam de migração compatível ou permanecer estáveis.

## Política de nomes

- Arquivos: substantivos e responsabilidades, sem versão de lançamento.
- Funções: verbo + domínio/ação, sem prefixo de versão histórica.
- Diretórios: domínio funcional.
- Testes: comportamento ou contrato testado, não versão que introduziu o recurso.
- Build markers: nomes temporários e explícitos, nunca confundidos com caminhos ou nomes de módulos.
- Terceiros: atribuição e licenças nos avisos próprios, não espalhadas em comentários de arquitetura.

## Não fazer automaticamente

- Não renomear IDs de comandos do Obsidian.
- Não renomear chaves persistidas sem migração de dados.
- Não remover nomes de plugins externos usados para detectar conflitos.
- Não remover diretórios vendor, avisos ou licenças enquanto código derivado estiver incluído.
- Não reordenar o manifesto por ordem alfabética: a ordem atual pode conter sobrescritas intencionais.

## Critério para concluir

Cada renomeação deve atualizar referências, testes, gerador, bundle compilado, documentação e mapas de auditoria no mesmo conjunto de alterações. A validação final deve reconstruir o pacote e provar que os recursos e contratos públicos continuam presentes.
