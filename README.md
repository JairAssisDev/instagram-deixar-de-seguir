# Deixar de seguir quem não te segue de volta (Instagram)

Script que roda **no seu próprio navegador**, na página do Instagram em que você já está logado. Ele:

1. Descobre sozinho quem você segue e **não te segue de volta**.
2. Mostra essa lista com caixinhas, para você desmarcar quem quer continuar seguindo.
3. Deixa de seguir os marcados, devagar e com pausas, para evitar bloqueio.

Você não precisa instalar nada nem passar sua senha para ninguém.

> ⚠️ **Aviso:** os Termos de Uso do Instagram não permitem automação. O script usa um ritmo lento para reduzir o risco, mas o Instagram pode bloquear temporariamente a ação de deixar de seguir (normalmente de 12 a 48 horas). Use por sua conta e risco.

---

## Passo a passo

### 1. Abra o Instagram no computador

Entre em <https://www.instagram.com> pelo **Chrome**, **Edge** ou **Brave**, logado na sua conta.

### 2. Copie o script

1. Abra o arquivo [`deixar-de-seguir.js`](deixar-de-seguir.js) aqui no GitHub.
2. Clique no botão **Copy raw file** (ícone de duas folhas, no canto superior direito do código).

> Copie sempre por esse botão. Se você selecionar o texto com o mouse ou abrir no Bloco de Notas, pode faltar um pedaço ou os acentos podem quebrar, e o script dá erro.

### 3. Abra o Console

Na aba do Instagram, aperte **F12** (ou **Ctrl + Shift + J**) e clique na aba **Console**.

### 4. Cole e rode

Clique na linha do Console, aperte **Ctrl + V** e depois **Enter**.

Vai aparecer um painel preto no canto inferior direito da página.

#### O Console não deixou colar?

Na primeira vez, o Chrome mostra um aviso assim:

> Warning: Don't paste code into the DevTools Console that you don't understand…

Faça isto:

1. Digite exatamente o comando abaixo e aperte **Enter**:

   ```
   allow pasting
   ```

   (No Chrome em português pode aparecer em português. Digite o que o aviso pedir, por exemplo `permitir colar`.)

2. Cole o script de novo (**Ctrl + V**) e aperte **Enter**.

#### Ainda não funcionou? Use um Snippet

Use este caminho se a colagem continuar bloqueada ou se o código chegar quebrado:

1. No DevTools, abra a aba **Sources** (Fontes).
2. Na lateral esquerda, clique em **Snippets** (talvez esteja atrás do `»`).
3. Clique em **+ New snippet**, cole o script e salve com **Ctrl + S**.
4. Rode com **Ctrl + Enter**, ou clique com o botão direito no snippet e escolha **Run**.

O snippet fica salvo no navegador. Nas próximas vezes, basta rodar de novo.

### 5. Use o painel

| Botão | O que faz |
|---|---|
| **1. Verificar** | Baixa quem você segue e quem te segue, e monta a lista de quem não te segue de volta. Demora de alguns segundos a 1 minuto. |
| Lista com caixinhas | **Marcado = vai deixar de seguir.** Desmarque quem você quer manter, como amigos, marcas e artistas. Tem busca e os botões **Todos** e **Nenhum**. |
| **Ritmo** | **Seguro** (padrão): 25 a 50 s entre cada um, pausa de 10 min a cada 15, até 100 por dia. **Rápido**: 12 a 25 s, pausa de 5 min a cada 20, até 150 por dia (mais risco). |
| **2. Ensinar** | Veja abaixo. |
| **3. Iniciar** | Começa a deixar de seguir. |
| **Pausar** | Para quando quiser. |

### 6. O passo "Ensinar" (feito só uma vez por sessão)

O Instagram muda com frequência a forma interna de deixar de seguir. Por isso o script aprende a chamada com o próprio Instagram:

1. Clique em **2. Ensinar**.
2. **Sem recarregar a página** (nada de F5 nem de digitar endereço), deixe de seguir **uma** pessoa da lista pelo próprio Instagram:
   clique no seu perfil → **Seguindo** → botão **Seguindo** ao lado de alguém marcado → **Deixar de seguir**.
3. Quando aparecer **✔ Aprendido** no painel, clique em **3. Iniciar**.

### 7. Deixe rodando

- Mantenha a aba aberta. Ela pode ficar em segundo plano.
- O progresso fica salvo no navegador. Se fechar a aba ou passar do limite do dia, volte amanhã e repita os passos 4 a 6. Quem você já deixou de seguir não aparece de novo.

---

## Por que tantas pausas?

O Instagram **não publica um limite oficial** de unfollows. Os números que circulam vêm de testes da comunidade:

- Contas com mais de 6 meses aguentam algo entre **100 e 150 por dia**. Contas novas, bem menos.
- Passar do limite costuma gerar um bloqueio temporário de **12 a 48 horas**, que fica maior se acontecer de novo.

O que limita a velocidade total é o **teto diário**. Mesmo sem pausa nenhuma, você chegaria ao limite em minutos e teria que esperar até o dia seguinte. As pausas servem para o padrão parecer mais com o de uma pessoa usando o app.

Para mudar os números, edite os `PRESETS` no começo do arquivo.

## Problemas comuns

| Mensagem no painel | O que fazer |
|---|---|
| `Não achei o login` | Abra `instagram.com`, faça login e rode o script de novo. |
| `Instagram limitou as ações` | Você foi bloqueado temporariamente. Pare e tente de novo depois de algumas horas, ou no dia seguinte. |
| `A chamada aprendida não funcionou` | Recarregue a página (F5), cole o script e refaça os passos de Verificar e Ensinar. |
| Não aparece `✔ Aprendido` | Confirme que não recarregou a página entre colar o script e deixar de seguir. Veja as linhas cinza `POST visto:` no painel. |
| Erro de sintaxe (`SyntaxError`, `Unexpected token`) ao colar | O código foi copiado pela metade ou com caracteres quebrados. Copie de novo pelo botão **Copy raw file**, ou use o Snippet. |

## Privacidade

Tudo roda no seu navegador e conversa apenas com o próprio `instagram.com`, usando a sessão em que você já está logado. Nada é enviado para outro lugar. O progresso fica salvo no `localStorage` do navegador.
