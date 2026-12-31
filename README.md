# IPTG — Culto da Virada 2027

Aplicação de projeção da Igreja Pentecostal Templo da Glória. Evento de 31/12/2026 para 01/01/2027 — horário de Brasília (UTC−03:00). A identidade utiliza marfim, champagne, oliva e dourado, sem logotipo circular.

## Começar agora (Windows, sem instalar dependências)

1. No GitHub Desktop, selecione este repositório e clique em **Fetch origin** e **Pull origin**.
2. Em **Repository → Show in Explorer**, abra `index.html` no Edge ou Chrome.
3. Clique em **Abrir telão**; se o navegador bloquear pop-ups, permita a abertura.
4. Arraste a janela do telão para o segundo monitor, clique nela e pressione F11 (ou use o botão de tela cheia). O modo navegador não oferece seleção nativa de monitores.
5. No painel, use **Ensaio · 10s** e confirme a celebração e a revelação. Retorne para **Automático** antes do culto.

O modo navegador é uma alternativa offline, sem dependências. Não feche o painel enquanto estiver projetando.

## Aplicativo desktop (Electron)

Instale Node.js LTS no Windows; no terminal da pasta do projeto:

```powershell
npm ci
npm test
npm start
npm run dist:win
```

O instalador e a versão portátil são gerados em `dist/`. A instalação/compilação exige internet para baixar as dependências. A aplicação pronta funciona offline. O instalador não é assinado; verifique a origem dos arquivos antes de executar. O workflow Windows no GitHub Actions permite gerar os artefatos sem instalar ferramentas localmente.

## Operação

- No modo **Automático**, a cena segue o horário absoluto do evento. Antes das 22h30, a recepção conta até o início. A partir das 22h30, o relógio pequeno conta até 2027; às 23h55, a contagem cresce; os últimos 10 segundos aparecem em destaque; às 00h00 entra a celebração, e 15 s depois o tema **O Ano do Crescimento**.
- A celebração 1.1.0 começa com uma revelação cinematográfica do ano em palco escuro; em seguida, a arte clara de Feliz 2027 aparece com uma coreografia de fogos, fontes, luz e confetes renderizados em tempo real. Não é necessário baixar ou reproduzir vídeos. A duração continua configurável e a opção de animações desliga os efeitos.
- Em **Manual**, selecione qualquer cena. Os cronômetros continuam usando o relógio real; a cena não muda sem comando.
- Em **Ensaio**, a simulação é isolada do horário real. Não altera o relógio do Windows.
- **Suspender** oculta a janela no Electron (no navegador fecha a saída). Abra o sistema de louvores normalmente; depois pressione **Retomar**. A projeção volta no tempo correto. No modo navegador, selecione novamente o monitor caso necessário.
- **Tela preta** é um corte de emergência: não pausa o relógio nem altera a cena.
- O painel permite selecionar a próxima cena na prévia e usar **Enviar ao vivo**. O botão **Automático** devolve o controle à sequência do relógio.
- Mensagens e versículos são inseridos manualmente e não requerem internet. A arte não contém letras de louvores.
- A configuração de horários usa o formato HH:mm:ss no fuso UTC−03:00 (datas do evento). As alterações são salvas localmente.

## Pré-culto — checklist essencial

1. Sincronize o relógio do Windows (Configurações → Hora e idioma → Data e hora).
2. Configure os monitores como **Estender estas telas** (Win+P), não Duplicar.
3. Teste cada cena e o contraste real no telão.
4. Teste a suspensão, abra o software de louvores e teste a retomada.
5. Desative suspensão de energia durante o evento. Mantenha o notebook ligado à tomada.
6. Teste sem internet e execute o ensaio completo. Retorne ao modo Automático; verifique o relógio no painel.
7. Tenha uma cópia das artes como contingência.

## Desenvolvimento

- `src/engine.js`: regras puras de agenda, relógio e validação.
- `src/stage.js` e `src/style.css`: cenas, tipografia e efeitos.
- `src/operator.js`: mesa de controle, prévia, estado, comandos.
- `main.js` e `preload.js`: janelas Electron, monitores e IPC restrito.
- `tests/`: testes determinísticos da agenda.
- `docs/OPERACAO.md`: roteiro de ensaio e contingência.

Não existem contas, servidores externos, credenciais ou telemetria. As artes são locais e foram fornecidas/criadas para esse evento. A licença eventualmente aplicada ao código não implica autorização para reutilizar a identidade da igreja fora do evento.

## Artes e testes

A recepção utiliza a arte aprovada sem o logotipo preto (convertida para WebP). A tela do culto deriva dela sem a saudação de recepção. Celebração, palco e tema receberam remoção localizada da logo; as contagens usam texto dinâmico sobre cenários da mesma coleção. A versão final dos demais cenários deve ser conferida no telão da igreja. Os fundos raster têm 1672×941; a saída é responsiva 16:9, com texto e efeitos renderizados na resolução do monitor (inclusive Full HD/4K), sem afirmar que as imagens de fundo são nativamente 4K.

Para executar a suíte completa em um computador com navegador instalado pelo Playwright:

```powershell
npm ci
npx playwright install chromium
npm test
npm run check
npm run test:browser
npm run test:desktop
```

O teste de segundo monitor físico, alternância com o software real de louvores e qualidade de leitura na igreja precisam ser feitos presencialmente.

## Prévia da versão

Capturas reais da interface em ensaio, com relógio simulado:

![Mesa de operação](docs/previa.webp)

![Arte ao vivo e cronômetro discreto](docs/telao.webp)

![Últimos segundos](docs/contagem.webp)

## Efeitos sonoros da virada (v1.2.1)

- Um toque suave e harmônico, sem aumento de intensidade ou mudança de tom, acompanha cada número da contagem final; explosões com cauda de estalos acompanham as principais explosões da animação.
- Efeitos originais incorporados localmente em MP3; não há dependência de internet, trilha musical ou locução.
- **Som do telão**: ligue/desligue os efeitos e ajuste o volume de 0 a 100% (padrão 45%). A configuração é salva neste computador. O som não é reproduzido nos monitores de prévia.
- Antes do culto, abra a janela do telão. Se o navegador pedir, clique em **Ativar som do telão** na própria janela; faça o **Ensaio · 10s** e confira o nível na mesa de áudio. Depois volte a **Automático**.
- Tela preta, suspensão, fechamento ou fim da celebração interrompem os efeitos. A animação desativada também interrompe novos efeitos dos fogos.
- O áudio sai pelo dispositivo padrão do sistema operacional, portanto selecione a saída ligada à mesa de som da igreja no Windows.
