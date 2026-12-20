'use strict';
/* Cards shown by Basic's What's new settings section. Labels only; no values. */
function writerWhatsNewCards(){
 return [
  ['review','Revisão gramatical mais legível','Clearer grammar review',
   'Categoria e trecho destacado na dica, cartões com cor de gravidade e popovers externos adaptados a telas estreitas.',
   'Category and highlighted excerpt in the suggestion, severity-tinted cards and external popovers that fit narrow screens.'],
  ['editorAdvanced','Transformações de texto na barra','Text transforms in the toolbar',
   'Remover duplicatas, aparar espaços, dividir/juntar linhas e converter listas/tabelas como botões opcionais da barra de formatação.',
   'Remove duplicates, trim spaces, split/merge lines and convert lists/tables as optional formatting toolbar buttons.'],
  ['whatsNew','Integrações ao vivo','Live integrations',
   'Copilot e Companion aparecem como comandos opcionais, desligados por padrão, para chat rápido e conclusão no editor.',
   'Copilot and Companion appear as optional, off-by-default commands for Quick Chat and in-editor completion.'],
  ['review','Ponte com o LanguageTool','LanguageTool bridge',
   'Escolha entre o corretor integrado e plugins LanguageTool instalados separadamente, sem mudar o texto automaticamente.',
   'Choose between the built-in checker and separately installed LanguageTool plugins, without changing text automatically.'],
  ['general','Painel mais fácil de navegar','Easier settings navigation',
   'Busca agrupada por categoria, atalhos de favoritos/recentes e um resumo das novidades.',
   'Search grouped by category, favorite/recent shortcuts and a summary of recent changes.'],
  ['variants','Alternativas mais seguras','Safer writing variants',
   'Limites explícitos para alternativas de IA, original preservado na revisão e chave própria para desligar a geração com IA.',
   'Explicit AI alternative boundaries, original text preserved in review and a separate switch to disable AI generation.'],
  ['snapshots','Histórico mais previsível','More predictable history',
   'Sem snapshots automáticos duplicados e prévia da versão salva antes de restaurar, com aviso honesto sobre o backup.',
   'No duplicate automatic snapshots and a saved-version preview before restoring, with an accurate backup notice.']
 ];
}
function writerV13RenderWhatsNew(plugin,panel,showTab){
 panel.createEl('p',{cls:'dictionary-muted',text:writerUi(
  'Cada cartão abre a seção correspondente. Nenhuma opção é alterada por aqui.',
  'Each card opens the relevant section. Nothing is changed here.')});
 const card=(section,pt,en,descPt,descEn)=>{
  new Setting(panel).setName(writerUi(pt,en)).setDesc(writerUi(descPt,descEn))
   .addButton(b=>b.setButtonText(writerUi('Abrir','Open')).onClick(()=>showTab(section)));
 };
 card('review',
  'Revisão gramatical mais legível','Clearer grammar review',
  'Categoria e trecho destacado na dica, cartões com cor de gravidade e popovers externos adaptados a telas estreitas.',
  'Category and highlighted excerpt in the suggestion, severity-tinted cards and external popovers that fit narrow screens.');
 card('editorAdvanced',
  'Transformações de texto na barra','Text transforms in the toolbar',
  'Remover duplicatas, aparar espaços, dividir/juntar linhas e converter listas/tabelas como botões opcionais da barra de formatação.',
  'Remove duplicates, trim spaces, split/merge lines and convert lists/tables as optional formatting toolbar buttons.');
 card('whatsNew',
  'Integrações ao vivo','Live integrations',
  'Copilot e Companion aparecem como comandos opcionais, desligados por padrão, para chat rápido e conclusão no editor.',
  'Copilot and Companion appear as optional, off-by-default commands for Quick Chat and in-editor completion.');
 card('review',
  'Ponte com o LanguageTool','LanguageTool bridge',
  'Escolha entre o corretor integrado e plugins LanguageTool instalados separadamente, sem mudar o texto automaticamente.',
  'Choose between the built-in checker and separately installed LanguageTool plugins, without changing text automatically.');
 card('general',
  'Painel mais fácil de navegar','Easier settings navigation',
  'Busca agrupada por categoria, atalhos de favoritos/recentes e um resumo das novidades.',
  'Search grouped by category, favorite/recent shortcuts and a summary of recent changes.');
 card('variants',
  'Alternativas mais seguras','Safer writing variants',
  'Limites explícitos para alternativas de IA, original preservado na revisão e chave própria para desligar a geração com IA.',
  'Explicit AI alternative boundaries, original text preserved in review and a separate switch to disable AI generation.');
 card('snapshots',
  'Histórico mais previsível','More predictable history',
  'Sem snapshots automáticos duplicados e prévia da versão salva antes de restaurar, com aviso honesto sobre o backup.',
  'No duplicate automatic snapshots and a saved-version preview before restoring, with an accurate backup notice.');
}
