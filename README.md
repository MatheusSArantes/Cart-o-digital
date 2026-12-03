# Cartão digital de Matheus Sodré Arantes

Site de uma página só que funciona como cartão de visita digital. Num evento ou numa reunião, o Matheus mostra o QR code no celular; a pessoa escaneia e cai nesta página, onde pode:

* salvar o contato direto na agenda do celular (vCard com foto);
* falar com ele por WhatsApp, ligação, e-mail ou LinkedIn;
* se apresentar num formulário curto, que monta a mensagem e abre o WhatsApp ou o e-mail **da própria pessoa** para ela enviar.

Endereço: https://matheussarantes.github.io/Cart-o-digital/

Hospedagem no GitHub Pages, só com arquivos estáticos: não há framework, dependência nem etapa de build. O que está nesta pasta é exatamente o que vai ao ar.

## Arquivos

* `index.html`: a página inteira, com CSS e JavaScript embutidos.
* `contato.vcf`: o contato no formato vCard 3.0, com foto. É o que o botão "Salvar contato" abre.
* `foto.jpg`: a foto do topo, 288 x 288 px (3 vezes os 96 px exibidos), JPEG progressivo.
* `on-it-mascara.svg`: a assinatura reduzida "on it." da Ouronova, em vetor (traçada a partir do guia de identidade visual): o quadrado com as letras vazadas. É a máscara da logo da tela de abertura e o desenho do centro do QR code. Se ela mudar, troque também o nome do arquivo, para nenhum celular reaproveitar a versão antiga guardada.
* `foto-grande.jpg`: a foto inteira, sem o recorte redondo (960 x 1280 px), que abre ampliada quando alguém toca na foto. Só é baixada nessa hora.
* `logo-ouronova.png` e `logo-ouronova-negativo.png`: logo da Ouronova ao lado da foto, colorida no tema claro e negativa no escuro (444 x 85 px, 3 vezes os 148 px exibidos).
* `favicon.svg`: ícone da aba com o monograma MA; troca de cor quando o navegador está no tema escuro.
* `apple-touch-icon.png`: ícone de 180 x 180 px usado quando alguém adiciona a página à tela de início do iPhone.
* `og.png`: imagem da prévia do link no WhatsApp e nas redes (1200 x 630 px).
* `qr.svg`: QR code do endereço do site, mostrado pelo botão "QR code".
* `fonts/`: Plus Jakarta Sans, fonte variável com pesos de 200 a 800, servida pelo próprio site.
* `ferramentas/gerar-imagens.js`: gera de novo `og.png`, `apple-touch-icon.png`, `favicon.svg`, `qr.svg` e os fundos de tela.
* `README.md`: este guia.
* `.nojekyll`: arquivo vazio que faz o GitHub Pages publicar os arquivos como estão, sem passar pelo Jekyll.

Os fundos de tela com o QR code (`fundo-de-tela-iphone.png` e `fundo-de-tela-android.png`) não fazem parte do site e ficam fora do repositório. Veja "Imagens e fundos de tela".

## Como atualizar os dados

Os dados ficam em `index.html` e em `contato.vcf`. Use a busca do editor com o texto atual para achar cada ponto.

### Nome

Em `index.html`:

* no `<head>`: `<title>`, `<meta name="description">`, `og:title` e `og:image:alt`;
* o `alt` da foto: `Foto de Matheus Sodré Arantes`;
* o título `<h1 class="nome">`. O nome fica numa linha só: o tamanho da letra acompanha a largura da tela, calculado pela variável `--k` do CSS (a largura do nome em "em" na fonte do título, com uns 4% de folga). Se o nome mudar, meça de novo e ajuste `--k`;
* a constante `NOME` no script, usada pelo botão Compartilhar.

As saudações usam o primeiro nome ("Olá, Matheus!"):

* no link do WhatsApp em "Fale comigo", o texto vai codificado no endereço: `?text=Ol%C3%A1%2C%20Matheus!%20Vim%20pelo%20seu%20cart%C3%A3o%20digital.`;
* no link de e-mail, o assunto: `?subject=Ol%C3%A1%2C%20Matheus`;
* na função `compor()` do script: `'Olá, Matheus! Sou '`.

Para codificar um texto novo, rode no console do navegador, por exemplo, `encodeURIComponent("Olá, Matheus! Vim pelo seu cartão digital.")`.

Em `contato.vcf`: `N` (sobrenome;nome;nome do meio;;) e `FN`.

Depois, gere de novo o `og.png` e os fundos de tela, que mostram o nome (e também `favicon.svg` e `apple-touch-icon.png`, se as iniciais mudarem).

### Empresa e logo

* No site, a empresa aparece pela logo ao lado da foto (`<span class="logo">` em `index.html`). Ela vem do guia de identidade visual da Ouronova (assinatura principal sem tagline): a versão colorida, com letras pretas, aparece no tema claro e a negativa, com letras brancas, no escuro. Nos dois casos o quadrado é vermelho. Não altere cores nem proporções; para trocar, exporte as duas versões em PNG com fundo transparente, 444 x 85 px, e mantenha os nomes dos arquivos.
* Também em `index.html`: `og:description` e `og:image:alt`. No `contato.vcf`: `ORG`.
* Para mostrar um cargo, coloque um `<p>` com o texto logo abaixo do `<h1 class="nome">` e acrescente a linha `TITLE:` no `contato.vcf`, logo depois de `ORG`.
* O `og.png` mostra a empresa em texto (`--subtitle`); gere de novo se ela mudar.

### Telefone

* WhatsApp em "Fale comigo": `https://wa.me/5521976122069?text=...` (código do país, DDD e número com o 9, só dígitos, sem o +);
* Ligar: `tel:+5521976122069` e o texto visível, dividido em `<span class="nw">+55 (21)</span>` e `<span class="nw">97612-2069</span>` para o número só quebrar depois do DDD;
* formulário "Se apresente": `action="https://wa.me/5521976122069"` e o comentário logo acima dele;
* a constante `WHATSAPP` no script;
* `contato.vcf`: `TEL;TYPE=CELL,VOICE:+5521976122069`.

### E-mail

* "Fale comigo": `mailto:matheus.sodre.arantes@gmail.com?subject=...` e o texto visível, que tem `<wbr>` antes dos pontos e da arroba para quebrar bem em telas estreitas;
* a constante `EMAIL` no script;
* `contato.vcf`: `EMAIL;TYPE=INTERNET,HOME:`.

### LinkedIn

* `index.html`: o `href` `https://www.linkedin.com/in/matheussodr%C3%A9arantes` (o "é" vai codificado como `%C3%A9`, sem parâmetros de rastreamento) e o texto visível `linkedin.com/in/matheussodréarantes`;
* `contato.vcf`: `X-SOCIALPROFILE;TYPE=linkedin:`.

### Frase do rodapé

* `index.html`: `<p class="assina">`, no fim da página (hoje, "É um prazer conhecer você").

### Endereço do site

* `index.html`: `og:url`, `og:image`, o texto do diálogo do QR `<p class="dlg-url">` e a constante `SITE`;
* `contato.vcf`: `URL:`;
* depois, gere de novo `qr.svg`, `og.png` e os fundos de tela, porque o QR muda.

### Regras do contato.vcf

* UTF-8 sem BOM e quebras de linha CRLF (padrão Windows). No VS Code, confira "CRLF" no canto inferior direito.
* Nenhuma linha passa de 75 bytes. Uma linha maior continua na seguinte, que começa com um espaço; é assim que estão a linha do LinkedIn e a da foto.
* Dentro de textos, escreva `\,`, `\;` e `\\` no lugar de vírgula, ponto e vírgula e barra invertida (no `N`, o `;` separa as partes e fica como está).
* A foto (`PHOTO`) vem por último, logo antes de `END:VCARD`.

## Trocar a foto

A foto aparece em quatro lugares: `foto.jpg` (o site), `foto-grande.jpg` (a foto ampliada), a linha `PHOTO` do `contato.vcf` (a agenda de quem salva o contato) e o `og.png` (a prévia do link).

1. Comece com uma foto quadrada, com o rosto no centro. O site sempre mostra a foto recortada em círculo, então os cantos não aparecem. Guarde o original fora do repositório.
2. Na raiz do repositório, rode o comando abaixo trocando `minha-foto.jpg` pelo caminho da foto. Ele precisa de Python 3 com Pillow (`pip install pillow`) e funciona no Terminal do macOS, no Linux e no Git Bash do Windows. No Windows, se `python3` não existir, troque por `py -3` (ou `python`).

   ```bash
   python3 -c '
   import base64, io, re, sys
   from PIL import Image, ImageOps
   im = ImageOps.exif_transpose(Image.open(sys.argv[1])).convert("RGB")
   g = im.copy(); g.thumbnail((1280, 1280)); g.save("foto-grande.jpg", quality=78, optimize=True, progressive=True)
   lado = min(im.size)
   im = im.crop(((im.width - lado) // 2, (im.height - lado) // 2, (im.width + lado) // 2, (im.height + lado) // 2))
   im.resize((288, 288), Image.LANCZOS).save("foto.jpg", quality=84, optimize=True, progressive=True)
   b = io.BytesIO()
   im.resize((320, 320), Image.LANCZOS).save(b, "JPEG", quality=85, optimize=True)
   s = "PHOTO;ENCODING=b;TYPE=JPEG:" + base64.b64encode(b.getvalue()).decode()
   bloco = "\r\n ".join([s[:75]] + [s[i:i + 74] for i in range(75, len(s), 74)]) + "\r\n"
   v = open("contato.vcf", "rb").read().decode("utf-8")
   v = re.sub(r"PHOTO;[^\r\n]*\r\n(?: [^\r\n]*\r\n)*", lambda m: bloco, v)
   open("contato.vcf", "wb").write(v.encode("utf-8"))
   ' minha-foto.jpg
   ```

   Ele grava `foto-grande.jpg` (a foto inteira, com até 1280 px no lado maior; depois ajuste `width` e `height` do `<img id="foto-grande">` em `index.html` para as medidas novas), `foto.jpg` (288 x 288 px, JPEG progressivo) e troca só a linha `PHOTO` do `contato.vcf` (320 x 320 px em base64, já dividida em linhas de 75 bytes com CRLF). Se a foto não for quadrada, ele corta o centro.
3. Gere de novo o `og.png` com a foto nova (próxima seção), passando `--photo` com a foto original ou com a própria `foto.jpg`.

## Imagens e fundos de tela

`ferramentas/gerar-imagens.js` desenha as imagens no Chromium, com as fontes de `fonts/` e as cores lidas de `index.html`. Ele só cria imagens: nunca altera `index.html` nem `contato.vcf`.

Dependências:

* Node.js 18 ou mais novo;
* Playwright com Chromium: `npm install -g playwright` e depois `npx playwright install chromium`;
* Python 3 com segno, que gera o QR code: `pip install segno`.

Comando, na raiz do repositório:

```bash
node ferramentas/gerar-imagens.js --site . --wallpapers ../fundos-de-tela --name "Matheus Sodré Arantes" --subtitle "Ouronova" --initials "MA" --url "https://matheussarantes.github.io/Cart-o-digital/" --photo foto.jpg
```

* `--site`: a pasta do site (aqui, `.`). Recebe `og.png`, `apple-touch-icon.png`, `favicon.svg` e `qr.svg`.
* `--wallpapers`: pasta para os fundos de tela. Precisa ficar fora do repositório; o script recusa uma pasta dentro do site para os fundos não serem publicados.
* `--name`, `--subtitle`, `--initials` e `--url`: nome completo, linha abaixo do nome (hoje, só a empresa), iniciais do monograma e endereço que vai no QR.
* `--photo` (opcional): foto quadrada, em JPEG ou PNG, que vira o destaque em círculo do `og.png`. Sem ela, o `og.png` usa o monograma.

Rode de novo sempre que mudar nome, cargo, empresa, endereço, iniciais, foto ou as cores de `index.html`. O script confere se o QR saiu com correção H e avisa se o `og.png` passar de 300 KB (acima disso o WhatsApp pode não mostrar a prévia) ou se algum texto dos fundos invadir a área do relógio ou dos botões.

O que ele gera:

* `og.png` (1200 x 630 px): papel claro, a foto no selo de anel duplo, o nome, a linha da empresa e o rótulo "Cartão digital". A composição é centralizada, então a foto continua inteira se o WhatsApp mostrar só um quadrado do meio.
* `apple-touch-icon.png` (180 x 180 px, opaco) e `favicon.svg`: o monograma.
* `qr.svg`: QR do `--url` com correção H (recupera até 30% do código), margem de 4 módulos, módulos #111111 sobre #ffffff e o "on it." preto colado por cima, no centro, com letras brancas sólidas, uma borda branca bem fina (0,3 do tamanho de um quadradinho do QR) e cerca de 35% da largura do QR (18% da área do código, com a borda). Esse tamanho foi escolhido testando a leitura com dois leitores (zxing e OpenCV), com desfoque, giro, perspectiva, compressão e pouco contraste: o zxing leu todos os casos até 37% da largura; a partir de 39% o QR para de ler. Os fundos de tela usam o mesmo desenho.
* `fundo-de-tela-iphone.png` (1179 x 2556 px) e `fundo-de-tela-android.png` (1080 x 2400 px): fundos escuros para a tela de bloqueio, sem foto. O QR fica num bloco branco com uns 62% da largura, entre 45% e 80% da altura, abaixo do relógio e acima dos botões do sistema; o nome vem em cima, e embaixo a frase "Aponte a câmera e salve meu contato" e o endereço.

Para usar um fundo de tela: no iPhone, Ajustes > Papel de Parede > Adicionar Novo Papel de Parede > Fotos; no Android, toque e segure na tela inicial e escolha Papel de parede (o caminho muda conforme o fabricante). Aplique na tela de bloqueio: basta acender a tela para alguém escanear, sem desbloquear o celular.

O WhatsApp guarda a prévia de cada link por um tempo. Depois de trocar o `og.png`, links já enviados podem continuar com a imagem antiga.

## Privacidade

* A página tem `noindex, nofollow`: pede para não aparecer em buscadores, então chega a ela quem tem o link ou o QR code. Não há `robots.txt` bloqueando o site, porque isso impediria o WhatsApp de montar a prévia do link.
* Nada sobre o visitante é guardado num servidor próprio: sem cookies e sem analytics. No próprio celular ficam só a escolha de tema (`localStorage`, se a pessoa tocar no botão do canto), a marca de que já curtiu (`localStorage`) e a marca de que a abertura já apareceu naquela aba (`sessionStorage`). O formulário só monta o texto no navegador; quem envia é o WhatsApp ou o e-mail do visitante, e o que ele digita não passa pelo site.
* Ao abrir, nenhuma requisição externa: fontes, ícones, fotos e QR code saem do próprio site. A única exceção é o contador de curtidas: quando a pessoa chega ao fim da página, o site consulta o total no Abacus (abacus.jasoncameron.dev), e ao curtir envia +1. Nenhum nome nem dado do formulário vai junto; o serviço só vê o que qualquer acesso a um site mostra, como o IP. Os links que a pessoa toca (WhatsApp, LinkedIn) levam para fora sem informar de onde ela veio (`referrer` desligado).
* Telefone e e-mail são públicos por escolha: o cartão existe para que liguem e escrevam, então qualquer pessoa com o link vê esses dados e pode salvá-los. O repositório do GitHub Pages também é público. Coloque aqui só dados que podem ser públicos.
* A logo da Ouronova segue o guia de identidade visual da empresa (versões oficiais, sem alterar cores nem proporções). As demais cores e a fonte do site não são da marca; o verde-petróleo não é cor da Ouronova.

## Publicação no GitHub Pages

O site fica no repositório público `MatheusSArantes/Cart-o-digital` e vai ao ar em https://matheussarantes.github.io/Cart-o-digital/ (com HTTPS).

* A branch publicada é a `gh-pages`. A `main` guarda exatamente o mesmo conteúdo.
* Para atualizar: faça o commit na `main` e envie para as duas branches com `git push origin main main:gh-pages`. Em um ou dois minutos a nova versão está no ar.
* Se a publicação parar, confira em Settings > Pages se a origem está em "Deploy from a branch", branch `gh-pages`, pasta `/ (root)`.
* Os caminhos internos são relativos (`contato.vcf`, `foto.jpg`, `fonts/...`), por isso o site funciona dentro da subpasta `/Cart-o-digital/`. Se o repositório mudar de nome, o endereço muda junto: atualize a URL em `index.html` (meta `og:url` e `og:image`, constante `SITE` e janela do QR code) e em `contato.vcf` (linha `URL`), e gere de novo o QR code e os fundos de tela com `ferramentas/gerar-imagens.js`. O QR code antigo deixa de funcionar.

O GitHub Pages entrega o `.vcf` como `text/x-vcard`. No iPhone, tocar em "Salvar contato" abre direto a tela "Criar Novo Contato"; por isso o link não tem o atributo `download`, que faria o arquivo só ser baixado.

Antes de divulgar, teste no celular: o botão "Salvar contato", cada contato de "Fale comigo", o formulário com e sem nome, o "Compartilhar" e o "QR code", nos temas claro e escuro.

## Comportamentos que valem saber

* Sem JavaScript, os botões de contato continuam funcionando. O formulário mostra só o campo de mensagem e envia o texto para o WhatsApp (um aviso pede para incluir o nome nela). Ficam escondidos os campos de nome e empresa, o botão de e-mail, o botão de tema e os botões Compartilhar e QR code do rodapé.
* O WhatsApp do formulário abre com `window.open(url, '_blank')` seguido de `w.opener = null`, e cai para `location.href` só quando o navegador bloqueia a janela (retorno `null`). É um desvio consciente da forma literal `window.open(url, '_blank', 'noopener')`: com o recurso 'noopener' o retorno é sempre `null`, então não daria para saber se a janela abriu, e o plano B abriria o WhatsApp duas vezes. Pelo mesmo motivo não há temporizadores, que podem abrir o wa.me em dobro quando o navegador abre a aba em segundo plano.
* Em telas baixas, como a do iPhone SE, o topo encolhe para o WhatsApp caber na primeira tela.
* O site segue o tema do celular (claro ou escuro). O botão pequeno do canto, com sol ou lua, troca o tema (uma cópia dele fica na barra fixa do topo e acompanha a rolagem), e a logo muda junto (colorida no claro, negativa no escuro); a escolha fica guardada naquele aparelho e vale nas próximas visitas.
* Ao rolar a página, quando o nome sai da tela, aparece no topo uma barra fixa no estilo da Ouronova: fundo preto da marca, foto pequena, nome e a logo negativa (letras brancas e quadrado vermelho), nos dois temas. Embaixo dela, uma faixa fina com as cores da paleta (cinza, vermelho, azul-marinho e verde-água) se preenche conforme a página rola, e enquanto ela aparece a barra do navegador no Android também fica preta. Um toque nela volta ao início, e o botão de tema dela funciona como o do cabeçalho. Foto, nome e logo da barra são só visuais; ela não aparece sem JavaScript.
* Tocar na foto abre a foto inteira ampliada, com fundo escuro. Fecha pelo X no canto superior direito, tocando fora da foto ou com Esc. Sem JavaScript, o toque abre o arquivo `foto-grande.jpg`.
* Abertura: na primeira visita em cada aba, aparece por 2,5 segundos a logo "on it." da Ouronova, com uma contagem 3, 2, 1 num anel que gira e esvazia. Os números, o anel e o sumiço da tela são animações CSS que começam juntas no primeiro quadro desenhado, então o 3, o 2 e o 1 ficam o mesmo tempo na tela mesmo se o celular demorar para mostrar a página; o sumiço (0,3 s) acontece dentro do tempo do 1. A logo e o anel têm a mesma cor, sorteada a cada abertura entre as combinações do guia legíveis no tema: no claro, vermelho, azul-marinho ou preto; no escuro, vermelho, verde-água ou cinza. As letras da logo são vazadas, como no guia (`on-it-mascara.svg` é usada como máscara). O anel e o coração das curtidas continuam animados mesmo quando o celular pede menos animação. Um toque pula. Ela não se repete na mesma aba (por exemplo, ao voltar do WhatsApp) e não aparece sem JavaScript. Para tirar, apague no `<head>` a linha que adiciona a classe `abrindo`.
* Curtidas: no fim da página, "Gostou?" com um coração. Ao tocar, o coração pulsa, solta faíscas com as cores da marca e o total sobe. Cada aparelho conta uma vez (fica marcado no `localStorage`). O total fica no Abacus, um serviço gratuito de contagem sem cadastro, na chave `matheussarantes-cartao/curtidas` (para ver o total: https://abacus.jasoncameron.dev/get/matheussarantes-cartao/curtidas). O número mostrado é o total do Abacus mais 15 (`CURTIDAS_DE_PARTIDA` no script): o cartão começou em 16 com a primeira curtida. Com o serviço fora do ar, aparece só o coração.
* Um toque duplo rápido em "Enviar pelo WhatsApp" ou "Enviar por e-mail" abre o destino uma vez só.
* "Compartilhar" usa o menu de compartilhamento do celular. Sem ele, copia o link e avisa "Link copiado"; se nem copiar der, mostra o endereço.

## Créditos

* Plus Jakarta Sans: The Plus Jakarta Sans Project Authors, SIL Open Font License 1.1.
* Ícones: Tabler Icons, licença MIT.
