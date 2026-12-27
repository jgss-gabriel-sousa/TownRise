---
name: atomic-commits
description: >-
  Organiza e realiza commits Git em pequenos incrementos atômicos com títulos curtos
  e semânticos (Conventional Commits). Ative sempre que concluir uma unidade lógica
  de trabalho, antes de trocar de tarefa/subfase ou quando o usuário pedir para
  commitar alterações no repositório.
---

# Commits Atômicos (Conventional Commits) — TownRise

Este procedimento garante um histórico Git limpo, fácil de revisar, reverter e bissectar, mantendo cada commit focado em uma única unidade lógica.

## Regras de atomicidade

1. **Um objetivo coeso por commit:** cada commit deve resolver exatamente uma tarefa lógica (ex.: uma correção de bug, uma refatoração isolada, um ajuste de UI ou uma atualização de documentação).
2. **Não misture escopos sem relação:** separe correções de simulação, ajustes de CSS/HTML, remoção/adição de assets e alterações em `.agents/` em commits distintos.
3. **Staging explícito:** nunca use `git add -A` ou `git add .` sem inspecionar o diff antes. Adicione apenas os arquivos pertencentes à unidade atual.
4. **Separe hunks quando necessário:** se um mesmo arquivo acumular mudanças de unidades lógicas diferentes, divida o staging por trecho (`git add -p` quando interativo ou aplicando patch seletivo).
5. **Higiene:** nunca inclua arquivos temporários, logs, scripts de scratch, backups locais ou segredos/tokens.

## Padrão de mensagem (Conventional Commits)

```text
<tipo>(<escopo>): <título curto>
```

- **Escopo** é opcional, mas recomendado quando torna o contexto imediato.
- **Título curto:** até 72 caracteres (idealmente 50–60), em minúsculas, modo imperativo e sem ponto final.
- **Corpo (opcional):** adicione apenas quando a motivação, o impacto ou uma decisão não forem evidentes pelo diff (separado por uma linha em branco).

### Tipos permitidos

| Tipo | Uso |
|---|---|
| `feat` | Nova funcionalidade visível ou mecânica de jogo |
| `fix` | Correção de bug ou invariante quebrada |
| `refactor` | Reestruturação interna sem alterar comportamento externo |
| `perf` | Otimização de desempenho |
| `style` | Formatação ou estilo visual/CSS sem mudança de lógica |
| `docs` | Documentação (`README.md`, `AGENTS.md`, `.agents/`, comentários) |
| `test` | Adição ou ajuste de testes e scripts de verificação |
| `chore` | Limpeza, remoção de código/assets mortos ou manutenção |
| `build` | Empacotamento, dependências ou configuração de build |
| `ci` | Workflows e automações de CI/CD |

### Escopos sugeridos no TownRise

`save`, `pops`, `buildings`, `events`, `audio`, `ui`, `data`, `agents`

## Procedimento passo a passo

1. **Inspecione o estado do repositório:**
   ```powershell
   git status --short
   git diff --stat
   git diff
   ```
2. **Planeje os commits atômicos** em ordem lógica:
   - Base / utilitários compartilhados primeiro;
   - Correções ou funcionalidades independentes em seguida (uma unidade por commit);
   - Documentação e tooling por último.
3. **Valide antes de commitar:**
   - Ao alterar `data/*.js`, `index.html`, `styles/`, `img/` ou `songs/`, execute:
     ```powershell
     node .agents/skills/audit-assets-and-data/scripts/check-integrity.mjs
     ```
   - Execute também os testes/checagens aplicáveis à unidade alterada.
4. **Faça staging explícito e revise o que entrará no commit:**
   ```powershell
   git add <arquivo1> <arquivo2>
   git diff --cached --stat
   ```
5. **Realize o commit:**
   ```powershell
   git commit -m "<tipo>(<escopo>): <título curto>"
   ```
   - Não use `--no-verify`.
   - Não use `--amend`, `git rebase` ou `git push` sem solicitação explícita do usuário.
6. **Repita** os passos 4 e 5 para cada unidade lógica restante.

## Verificação pós-commit

Confirme que o histórico ficou limpo e que não sobraram alterações indevidas no staging ou working tree:

```powershell
git log -n 5 --oneline
git status --short
```

## Exemplos

### Bons
- `fix(save): escape village names and version save schema`
- `fix(pops): rebalance profession sliders after deaths`
- `fix(events): evaluate rareness and multipliers at runtime`
- `fix(audio): defer playback until user gesture and unify volume`
- `chore(ui): remove duplicate options id and unused combat css`
- `docs(agents): add atomic-commits skill`

### Evitar
- `update files` (vago, sem tipo nem contexto)
- `fix: phase 0 fixes, refactor audio, remove barracks and update docs` (grande demais, mistura vários escopos)
- `Feat(Save): Fixed save/load bug.` (fora da convenção: maiúsculas, passado e ponto final)
