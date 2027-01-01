// js/ui-tutorial.js — Finestra Tutorial Guidato interattiva on-top (20 slide, zero oscuramento, drag & resize desktop, pre-dimensionata smartphone)
(function () {
  'use strict';

  var S = (window.Survival = window.Survival || {});
  var U = (S.ui = S.ui || {});

  var currentSlideIdx = 0;
  var isOpen = false;
  var isMinimized = false;
  var initialized = false;
  var spotlightEl = null;
  var dragState = null;

  function creditsIcon() {
    return typeof U.creditsIconHtml === 'function' ? U.creditsIconHtml() : 'Crediti';
  }

  function ddIcon() {
    return typeof U.ddIconHtml === 'function' ? U.ddIconHtml() : 'Dd';
  }

  function ammoIcon() {
    return typeof U.ammoIconHtml === 'function' ? U.ammoIconHtml() : 'Munizioni';
  }

  function fuelIcon() {
    return typeof U.fuelIconHtml === 'function' ? U.fuelIconHtml() : 'Carburante';
  }

  function findPanelOf(selector) {
    var el = document.querySelector(selector);
    if (!el) {
      return null;
    }
    return el.closest('.panel, .module-card') || el;
  }

  function getSlides() {
    return [
      {
        kicker: 'Benvenuto',
        title: '🚀 Benvenuto in Survival On Space!',
        targetTab: 'ship',
        spotlight: function () { return document.getElementById('tab-bar'); },
        html:
          '<p class="tutorial-slide-lead">Preparati a partire: in <strong>Survival On Space</strong> ti aspetta una <strong>miriade di cose da fare</strong> tra azione, strategia, collezione ed esplorazione!</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Scala le difficoltà delle missioni:</strong> affronta spedizioni sempre più intense, potenzia il tuo personaggio e preparati ad <strong>abbattere il Boss</strong> di ogni pianeta!</li>' +
            '<li><strong>Loota, colleziona e organizza:</strong> raccogli tonnellate di oggetti, libri ed equipaggiamenti, poi <strong>organizza al meglio il tuo Zaino e la tua Stiva</strong> per essere pronto a ogni evenienza!</li>' +
            '<li><strong>Esplora nuovi corpi celesti nello spazio:</strong> viaggia tra nuovi pianeti e satelliti, scoprendo meteo unici, nemici inediti e ricompense sempre più ricche!</li>' +
            '<li><strong>Vivi nuove storie e incontra personaggi indimenticabili:</strong> visita le Locande Intergalattiche, svela segreti, completa l\'Almanacco delle Avventure e tanto altro ancora!</li>' +
          '</ul>' +
          '<div class="tutorial-callout">Questa finestra resta <strong>sempre in primo piano senza oscurare il gioco</strong>: puoi interagire liberamente dietro di essa, <strong>trascinarla</strong> dalla barra in alto e (su PC) <strong>ridimensionarla</strong> dall\'angolo in basso a destra! Riapribile sempre da <strong>⚙️ Opzioni → 📖 Documentazione</strong>.</div>'
      },
      {
        kicker: 'Gameplay',
        title: '🎮 Le 2 Modalità di Gameplay',
        targetTab: null,
        spotlight: null,
        html:
          '<p class="tutorial-slide-lead"><strong>Survival On Space</strong> è un gioco di sopravvivenza sci-fi RPG. È costituito da 2 modalità di gameplay che si alternano giocando: una parte più <em>cozy</em> gestionale ed esplorativa e una parte più frenetica di avventure suddivise in missioni.</p>' +
          '<p class="tutorial-slide-lead">Per la parte gestionale è possibile riordinare lo zaino e la stiva della nave spaziale prima di affrontare le missioni, esplorare luoghi speciali, viaggiare tra corpi celesti differenti nello spazio, leggere libri e tanto altro approfondendo la storyline.</p>' +
          '<p class="tutorial-slide-lead" style="margin-bottom:0;">Per la parte relativa alle missioni da affrontare, l\'idea di base è concretizzare quanto hai accumulato nella parte gestionale sconfiggendo creature aliene che stanno invadendo pianeti e corpi celesti, lootando oggetti consumabili ed equipaggiamenti sempre migliori a livelli di difficoltà crescenti; la parte ripetibile delle missioni di difficoltà più bassa è fondamentale per arrivare preparati alle difficoltà maggiori.</p>'
      },
      {
        kicker: 'Interfaccia',
        title: '📊 Barra Superiore (HUD) & Risorse',
        targetTab: null,
        spotlight: function () { return document.getElementById('hud-bar'); },
        html:
          '<p class="tutorial-slide-lead">La barra in alto resta sempre visibile e riassume lo stato del tuo personaggio e le valute principali:</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>❤️ Vita</strong> e <strong>🛡️ Scudo:</strong> i tuoi punti salute e la barriera che assorbe i danni per prima.</li>' +
            '<li><strong>⭐ Livello &amp; EXP:</strong> ogni alieno sconfitto conferisce esperienza per salire di livello e aumentare Vita e Scudo massimi.</li>' +
            '<li><strong>' + creditsIcon() + ' Crediti:</strong> valuta principale per potenziamenti, servizi e riparazioni.</li>' +
            '<li><strong>⚗️ Liquidi Plusvalenti:</strong> risorsa rara ottenibile completando serie di <strong>Global Score</strong> e premi speciali.</li>' +
            '<li><strong>' + fuelIcon() + ' Carburante:</strong> risorsa necessaria per affrontare i viaggi spaziali tra i diversi corpi celesti.</li>' +
            '<li><strong>⚫ Composto Organico:</strong> ottenuto al termine di ogni missione, utile per le riparazioni avanzate (es. alla Locanda).</li>' +
            '<li><strong>🔍 Punti Indizio:</strong> servono per svelare i drop nascosti nel briefing delle missioni.</li>' +
            '<li><strong>🫆 Punti Passepartout:</strong> attivano servizi speciali come l\'accesso al <strong>Magazzino Planetario</strong>.</li>' +
          '</ul>'
      },
      {
        kicker: 'Sezione Principale',
        title: '🗺️ Sezione Mappa',
        targetTab: 'map',
        spotlight: function () { return findPanelOf('.mission-option'); },
        html:
          '<p class="tutorial-slide-lead">Dalla <strong>Mappa</strong> osservi il corpo celeste attuale e scegli la prossima destinazione.</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Missioni disponibili (Difficoltà 1–4):</strong> ognuna mostra il livello di sfida e gli eventuali indicatori attivi (es. presenza di <strong>Meteo</strong>, <strong>Alieni Mutati</strong> o icone rapide <strong>⏩ / ⏭️</strong> di salto resoconto).</li>' +
            '<li><strong>Location Planetarie:</strong> strutture visitabili fuori missione come <strong>Locanda Intergalattica</strong>, <strong>Centro Meteorologico</strong>, <strong>Magazzino</strong>, <strong>Compounder</strong> e <strong>Lustrascarpe</strong>.</li>' +
            '<li><strong>Costo in ' + ddIcon() + ' degli Stivali:</strong> raggiungere una location consuma durabilità agli Stivali equipaggiati (alcune location sono gratuite, altre richiedono di sbloccarle prima).</li>' +
          '</ul>'
      },
      {
        kicker: 'Nave Spaziale · 1 di 3',
        title: '🎒 Zaino, Stiva & Trasferimenti',
        targetTab: 'ship',
        spotlight: function () { return document.querySelector('[data-inv-zone="backpack"]'); },
        html:
          '<p class="tutorial-slide-lead">Nella <strong>Nave Spaziale</strong> organizzi tutto ciò che porti in missione (<strong>Zaino</strong>) e tutto ciò che conservi a bordo (<strong>Stiva</strong>).</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Gestione peso (🟢):</strong> ogni oggetto ha un peso (anche decimale). Le munizioni e i componenti in Stiva non hanno limite di peso.</li>' +
            '<li><strong>Drag &amp; Drop rapido:</strong> trascina oggetti o munizioni tra Zaino e Stiva e scegli quanti spostarne con il selettore <strong>1️⃣ (uno) / ⏩ (tutti) / 🔢 (slider)</strong>.</li>' +
            '<li><strong>Controlli di lista:</strong>' +
              '<ul class="tutorial-list" style="margin-top:4px;">' +
                '<li><strong>' + ammoIcon() + ' Munizioni:</strong> mostra o nasconde la sezione dedicata alle Munizioni.</li>' +
                '<li><strong>🔗 Componenti:</strong> mostra o nasconde la sezione dedicata ai Componenti.</li>' +
                '<li><strong>🟢 Pesi:</strong> mostra o nasconde il peso accanto a ciascun oggetto.</li>' +
                '<li><strong>🔒 Blocco riordino:</strong> impedisce di modificare accidentalmente l\'ordine interno degli oggetti nella singola zona.</li>' +
                '<li><strong>🚮 Modalità scarto:</strong> attiva lo scarto sulla singola zona per poter buttare 1× di un oggetto a ogni click.</li>' +
              '</ul>' +
            '</li>' +
            '<li><strong>Hover unificato:</strong> passando il mouse su qualsiasi oggetto vedi sempre lo stesso riquadro con descrizione, effetti, peso e valore.</li>' +
          '</ul>'
      },
      {
        kicker: 'Nave Spaziale · 2 di 3',
        title: '👤 Equipaggiamento & Durabilità',
        targetTab: 'ship',
        spotlight: function () { return findPanelOf('#btn-toggle-storage-equip'); },
        html:
          '<p class="tutorial-slide-lead">Il pannello <strong>Equipaggiamento</strong> gestisce i 4 slot attivi del tuo esploratore:</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Casco:</strong> riduce l\'erosione ambientale causata dal meteo.</li>' +
            '<li><strong>Tuta:</strong> riduce i danni fisici subiti dagli alieni (consumando 1 ' + ddIcon() + ' per turno di combattimento).</li>' +
            '<li><strong>Stivali:</strong> permettono di spostarsi verso le Location sulla Mappa.</li>' +
            '<li><strong>Fucile:</strong> l\'arma principale mostrata anche nella mini-arena di combattimento.</li>' +
            '<li><strong>Deposito &amp; Riparazioni:</strong> apri il cassetto per equipaggiare, rimuovere o vendere i pezzi in eccesso; usa gli oggetti <strong>Riparatore</strong> per ripristinare la ' + ddIcon() + '.</li>' +
          '</ul>'
      },
      {
        kicker: 'Nave Spaziale · 3 di 3',
        title: '🧬 Moduli, Biblioteca & Rapporto Giornaliero',
        targetTab: 'ship',
        spotlight: function () { return findPanelOf('#btn-regen-chamber'); },
        html:
          '<p class="tutorial-slide-lead">Sempre nella <strong>Nave Spaziale</strong> trovi i moduli di supporto e i servizi rapidi di bordo:</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>🧬 Camera di Rigenerazione:</strong> ripristina al 100% Vita e Scudo e applica lo status <em>Riposato</em>. Fuori missione è inoltre attivo un leggero recupero passivo della Vita.</li>' +
            '<li><strong>🪂 Capsula Rifornimenti:</strong> eroga periodicamente munizioni e un oggetto consumabile casuale.</li>' +
            '<li><strong>🔬 Potenziamenti Stiva:</strong> espande la capienza massima della Stiva spendendo ' + creditsIcon() + '.</li>' +
            '<li><strong>📖 Biblioteca di bordo:</strong> custodisce tutti i libri raccolti e leggibili.</li>' +
            '<li><strong>📡 Rapporto Giornaliero:</strong> riscatta manualmente ogni giorno il bonus (a partire da <strong>+3 ' + ddIcon() + '</strong> agli Stivali).</li>' +
            '<li><strong>🗺️ Mappa &amp; ' + U.icon('modules', 'recap') + ' Resoconto:</strong> comandi rapidi per scegliere la prossima spedizione o rileggere il bottino dell\'ultima missione completata.</li>' +
            '<li><strong>📓 Diario di Bordo:</strong> raccoglie cutscene e dialoghi principali per rivivere i momenti salienti della storia in qualsiasi momento.</li>' +
          '</ul>'
      },
      {
        kicker: 'Guida Missione · 1 di 3',
        title: '🎯 Briefing di Periferia Contaminata (Difficoltà 1)',
        targetTab: 'map',
        spotlight: function () { return findPanelOf('.mission-option'); },
        html:
          '<p class="tutorial-slide-lead">Vediamo passo passo come affrontare la tua prima missione: <strong>Periferia Contaminata (Difficoltà 1)</strong> sulla Terra.</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>1. Seleziona la missione:</strong> apri la sezione <strong>🗺️ Mappa</strong> e seleziona <strong>Periferia Contaminata (Difficoltà 1)</strong>.</li>' +
            '<li><strong>2. Controlla il Briefing:</strong> leggi il numero di alieni, i danni stimati e controlla gli oggetti necessari.</li>' +
            '<li><strong>3. Prepara lo Zaino:</strong> usa il pulsante dedicato <strong>Preparazione Zaino</strong> per assicurarti di avere abbastanza <strong>Munizioni</strong>, curativi (es. Snack) e oggetti utili.</li>' +
            '<li><strong>4. Drop della missione:</strong> ogni riquadro mostra in alto a destra la <strong>% Drop</strong> e in basso a destra la <strong>quantità</strong>. Gli slot ancora nascosti si possono svelare usando i <strong>🔍 Punti Indizio</strong>.</li>' +
            '<li><strong>5. Avvia:</strong> premi il pulsante per entrare subito in combattimento!</li>' +
          '</ul>'
      },
      {
        kicker: 'Guida Missione · 2 di 3',
        title: '🔫 Combattimento, Mini-Arena & Sparo Automatico',
        targetTab: null,
        spotlight: null,
        html:
          '<p class="tutorial-slide-lead">Durante <strong>Periferia Contaminata (Difficoltà 1)</strong> — e in ogni altra spedizione — lo scontro si svolge a turni nella <strong>Mini-Arena</strong> animata:</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Sprite dinamici &amp; Meteo:</strong> il tuo esploratore riflette la Tuta e il Fucile equipaggiati, mentre lo sfondo mostra gli effetti meteorologici della zona.</li>' +
            '<li><strong>Pulsante SPARA:</strong> consuma 1 munizione e fa avanzare il turno attraverso la sequenza Status → Meteo → Danni → Colpo.</li>' +
            '<li><strong>Sparo Automatico (OFF / 1× / 2×):</strong> velocizza lo scontro; cliccare manualmente <strong>SPARA</strong> lo riporta subito su <strong>OFF</strong>. Si ferma anche automaticamente se la tua Vita scende sotto la soglia scelta in <strong>Opzioni</strong>.</li>' +
            '<li><strong>Uso oggetti:</strong> consumare un oggetto dallo Zaino in missione ha effetto immediato e <strong>non fa avanzare il turno</strong>.</li>' +
            '<li><strong>Fuga:</strong> se resti a 0 munizioni puoi usare un Caricatore oppure tentare la fuga con un tiro <code>1d20</code> (serve almeno 18).</li>' +
          '</ul>'
      },
      {
        kicker: 'Guida Missione · 3 di 3',
        title: '📦 Completamento, Cleanse & Resoconto Missione',
        targetTab: null,
        spotlight: null,
        html:
          '<p class="tutorial-slide-lead">Quando elimini l\'ultimo alieno di <strong>Periferia Contaminata (Difficoltà 1)</strong> compare il tasto <strong>Completa Missione</strong>:</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Cleanse prima del Resoconto:</strong> il gioco purifica tutti gli Status attivi in ordine da sinistra verso destra mostrando eventuali riepiloghi (es. <em>Riepilogo Meteo</em>).</li>' +
            '<li><strong>Resoconto Missione:</strong> una volta chiusi i cleanse, vedi le statistiche della spedizione e il carosello del bottino diviso in <strong>Zaino</strong>, <strong>Stiva</strong>, <strong>Bottino</strong> e <strong>A Terra</strong>.</li>' +
            '<li><strong>Fare spazio al volo:</strong> puoi trascinare qualsiasi oggetto nell\'area <strong>«Trascina qui un oggetto per usarlo»</strong> (con hover su Vita, Scudo, ' + ddIcon() + ' e risorse) per consumarlo e salvare ciò che altrimenti resterebbe a terra.</li>' +
            '<li><strong>Salto rapido:</strong> da <strong>Opzioni → Combattimento → ⏩ Salto Resoconto Missione</strong> puoi saltare automaticamente il riepilogo per le missioni desiderate.</li>' +
          '</ul>'
      },
      {
        kicker: 'Progressione',
        title: '🏆 Global Score',
        targetTab: 'map',
        spotlight: function () { return findPanelOf('.global-score-panel') || document.querySelectorAll('#tab-content .panel')[1] || null; },
        html:
          '<p class="tutorial-slide-lead">Il <strong>Global Score</strong> premia la costanza: completare ripetutamente la stessa missione e difficoltà riempie una serie da <strong>0 / 10</strong>.</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Come aumenta:</strong> ogni vittoria consecutiva sulla stessa missione (stesso corpo celeste e stessa difficoltà) aggiunge <strong>+1</strong> alla serie.</li>' +
            '<li><strong>Premio 10 / 10:</strong> raggiunti 10 completamenti di fila ottieni subito un bonus extra di <strong>⚗️ Liquidi Plusvalenti</strong> e <strong>' + creditsIcon() + ' Crediti</strong>, e la serie riparte da 0.</li>' +
            '<li><strong>Attenzione al reset:</strong> cambiare missione o difficoltà, oppure subire una sconfitta/fuga, azzera la serie in corso.</li>' +
            '<li>Quando la serie è a 0, il pannello mostra <em>«Non attivo»</em> finché non inizi una nuova sequenza.</li>' +
          '</ul>'
      },
      {
        kicker: 'Meccaniche di Stato',
        title: '⛩️ Status',
        targetTab: 'ship',
        spotlight: function () { return findPanelOf('#btn-open-status-glossary'); },
        html:
          '<p class="tutorial-slide-lead">Gli <strong>Status</strong> sono effetti temporanei positivi o negativi raccolti in una coda fino a <strong>10 slot indipendenti</strong> senza duplicati.</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Ordine &amp; overflow:</strong> entrano sempre da sinistra verso destra. Se riottieni uno Status già attivo, il precedente viene purificato e reinserito resettando la durata; se la coda è piena ne viene purificato uno casuale per fare spazio.</li>' +
            '<li><strong>3 tipologie:</strong> <em>Scadenza</em> (attivati al termine della durata o al cleanse), <em>Trigger</em> (attivati ad inizio turno in Fase 1) e <em>Passivi</em> (attivi continuamente finché presenti).</li>' +
            '<li><strong>Glossario &amp; Zoom HD:</strong> in fondo alla sezione <strong>Nave Spaziale</strong> trovi il pannello dedicato agli Status — vai a buttarci un occhio! Clicca sul pulsante <strong>' + U.icon('modules', 'status') + ' Glossario Status</strong> per consultare l\'anagrafica completa degli Status scoperti, e clicca qualsiasi icona Status per ingrandirla in alta definizione!</li>' +
          '</ul>'
      },
      {
        kicker: 'Ambiente',
        title: '🌡️ Meteo, Pallone Sonda & Centro Meteorologico',
        targetTab: 'map',
        spotlight: function () { return findPanelOf('[data-open-location="centro_ricerca_meteo"]'); },
        html:
          '<p class="tutorial-slide-lead">Nelle missioni più impegnative (come da Difficoltà 2 in poi) le condizioni meteorologiche alterano ogni turno di combattimento.</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Effetti possibili:</strong> Erosione aggiuntiva sul Casco, aumento della probabilità di mancare il bersaglio, bonus EXP e <strong>Oggetti Inibiti</strong> (temporaneamente non utilizzabili).</li>' +
            '<li><strong>Pallone Sonda Aerostatico:</strong> usalo in missione per applicare lo status dedicato e ottenere, al termine, il <strong>Riepilogo Meteo</strong> della zona.</li>' +
            '<li><strong>🏬 Centro Meteorologico:</strong> finanzia ricerche sulle condizioni scoperte per sbloccarne tutti i parametri e ottenere ricchi <strong>Premi Ricerca</strong> depositati direttamente nel <strong>Magazzino</strong>.</li>' +
            '<li><strong>Cooldown condiviso:</strong> avviare una ricerca mette in ricarica anche gli altri meteo fino allo scadere del timer.</li>' +
          '</ul>'
      },
      {
        kicker: 'Esplorazione Planetaria',
        title: '🗣️ Location & Locanda Intergalattica',
        targetTab: 'map',
        spotlight: function () { return document.querySelector('[data-map-section="explore"]'); },
        html:
          '<div class="tutorial-split">' +
            '<div>' +
              '<p class="tutorial-slide-lead">Sulla <strong>Mappa</strong> trovi diverse strutture utili per la spedizione e la storia:</p>' +
              '<ul class="tutorial-list">' +
                '<li><strong>🏬 Centro Meteorologico:</strong> studio del meteo e premi di ricerca.</li>' +
                '<li><strong>🏣 Magazzino:</strong> deposito planetario con munizioni illimitate (servizio di 30 min attivabile con <strong>🫆</strong>, timer in tempo reale).</li>' +
                '<li><img class="inline-ui-icon" src="assets/ui/lustrascarpe.png" alt="Lustrascarpe"> <strong>Lustrascarpe:</strong> applica lo status che protegge i tuoi Stivali.</li>' +
                '<li><strong>🗣️ Locanda Intergalattica:</strong> aperta dalle <strong>06:00 alle 00:00</strong> (orario reale). Parla con gli NPC nelle rispettive fasce orarie, sblocca segreti e storie, consulta l\'<strong>📒 Almanacco delle Avventure</strong> e usa i diversi servizi che troverai. Molti corpi celesti hanno una propria locanda con i propri personaggi caratteristici che portano avanti la propria <em>Storyline</em>.</li>' +
                '<li><em>Alcune location sono inizialmente nascoste e vanno sbloccate progredendo con la storia o andando avanti nel gioco.</em></li>' +
              '</ul>' +
            '</div>' +
            '<div>' +
              '<img class="tutorial-locanda-preview" src="assets/locations/locanda_earth.jpg" alt="Locanda Intergalattica">' +
              '<div class="tutorial-caption">Interno della Locanda Intergalattica (Terra)</div>' +
            '</div>' +
          '</div>'
      },
      {
        kicker: 'Collezione & Bonus',
        title: '📖 Biblioteca di Bordo & Libri',
        targetTab: 'ship',
        spotlight: function () { return findPanelOf('.library-list, [data-book-open]') || null; },
        html:
          '<p class="tutorial-slide-lead">Durante le missioni puoi rinvenire dei <strong>Libri</strong> rari legati al mondo di gioco e ai suoi personaggi.</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Bonus permanenti:</strong> ogni libro offre effetti utili (es. aumento probabilità/quantità di drop, bonus giornalieri o sblocco di nuove Location).</li>' +
            '<li><strong>Regola fondamentale:</strong> per attivare in modo permanente l\'effetto di un libro devi <strong>aprirlo e leggerlo almeno una volta</strong> dalla Biblioteca nella Nave Spaziale.</li>' +
            '<li><strong>Duplicati:</strong> trovare un libro che possiedi già viene convertito automaticamente in <strong>' + creditsIcon() + ' Crediti</strong> al completamento della missione.</li>' +
          '</ul>'
      },
      {
        kicker: 'Personalizzazione',
        title: '⚙️ Sezione Opzioni & Personalizzazione',
        targetTab: 'options',
        spotlight: function () { return findPanelOf('#btn-open-skip-recap'); },
        html:
          '<p class="tutorial-slide-lead">La sezione <strong>Opzioni</strong> raccoglie le impostazioni del tuo account e del comfort di gioco:</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>☁️ Account Cloud:</strong> verifica il Nickname attivo, forza un salvataggio con <strong>Salva su Cloud</strong> oppure effettua il logout.</li>' +
            '<li><strong>📖 Documentazione &amp; Tutorial:</strong> apri in ogni momento la guida ufficiale esterna oppure rivedi queste slide.</li>' +
            '<li><strong>🎛️ Controlli:</strong> scegli se visualizzare <strong>3 o 4 liste</strong> nel resoconto missione e il formato dell\'orario (<strong>0–24</strong> oppure <strong>12h AM/PM</strong>).</li>' +
            '<li><strong>🔫 Combattimento:</strong> imposta la visibilità iniziale di Munizioni e Pesi, la velocità iniziale dello Sparo Automatico, la soglia di Vita per fermarlo, la sezione da aprire a fine missione e il <strong>⏩ Salto Resoconto Missione</strong>.</li>' +
          '</ul>'
      },
      {
        kicker: 'Comodità',
        title: '📱 Controlli Rapidi & Modalità Smartphone',
        targetTab: 'options',
        spotlight: function () { return findPanelOf('[data-set-loot-cols]'); },
        html:
          '<p class="tutorial-slide-lead">Il gioco è pensato per essere comodo sia da desktop sia da dispositivo mobile:</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Drag &amp; Drop veloce:</strong> su PC trascina oggetti e munizioni liberamente tra Zaino, Stiva, Magazzino, Compounder e Resoconto Missione.</li>' +
            '<li><strong>Blocco riordino (🔒):</strong> attiva il lucchetto su Zaino, Stiva o Magazzino per evitare spostamenti accidentali dell\'ordine interno.</li>' +
            '<li><strong>Modalità Smartphone automatica:</strong> sugli schermi touch si attiva in automatico (visibile come flag di sola lettura in <strong>Opzioni</strong>). Un <em>tap</em> apre il tooltip informativo e un secondo <em>tap</em> seleziona/sposta l\'oggetto o ingrandisce l\'icona Status.</li>' +
          '</ul>'
      },
      {
        kicker: 'Progressi',
        title: '📊 Statistiche Complete A–Z',
        targetTab: 'options',
        spotlight: function () { return findPanelOf('#btn-open-stats'); },
        html:
          '<p class="tutorial-slide-lead">Tieni sotto controllo il percorso del tuo esploratore in ogni momento.</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Riepilogo rapido:</strong> nella scheda <strong>⚙️ Opzioni</strong> vedi subito gli indicatori essenziali (missioni completate e morti).</li>' +
            '<li><strong>Elenco completo A–Z:</strong> cliccando su <strong>Consulta Statistiche Complete</strong> si apre una finestra in ordine alfabetico con indice laterale rapido.</li>' +
            '<li><strong>Dati di base tracciati:</strong> vittorie per difficoltà, alieni eliminati, visite alle location, risorse raccolte o spese, ricerche effettuate e altre metriche essenziali.</li>' +
          '</ul>' +
          '<div class="tutorial-callout">La lista delle statistiche non è statica: <strong>viene ampliata di continuo con ogni nuovo aggiornamento</strong> del gioco man mano che vengono introdotte nuove meccaniche e contenuti.</div>'
      },
      {
        kicker: 'Sicurezza Progressi',
        title: '💾 Salvataggio Automatico & Cloud',
        targetTab: 'options',
        spotlight: function () { return document.querySelector('.cloud-panel'); },
        html:
          '<p class="tutorial-slide-lead">Con un account <strong>Cloud</strong> i tuoi progressi sono sincronizzati in sicurezza e accessibili da qualsiasi dispositivo.</p>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Salvataggio automatico:</strong> si attiva sugli eventi principali, tra cui completamento missione, sconfitta/fuga, moduli nave, Rapporto Giornaliero, servizi e scelte della Locanda, ricerche/premi meteo, sblocco Magazzino, sintesi al Compounder e cambio Nickname.</li>' +
            '<li><strong>Salvataggio manuale Cloud:</strong> in <strong>⚙️ Opzioni</strong> hai sempre il pulsante <strong>☁️ Salva su Cloud</strong> per forzare una sincronizzazione immediata quando vuoi.</li>' +
          '</ul>' +
          '<div class="tutorial-callout tutorial-callout-warn"><strong>⚠️ Attenzione:</strong> riordinare gli oggetti in <strong>Magazzino, Zaino o Stiva</strong> oppure utilizzare un normale <strong>oggetto di inventario</strong> (ad eccezione degli oggetti <em>Passepartout</em> e <em>Chip Cambio Identità</em>) <strong>non</strong> attiva il salvataggio automatico. Ricorda di premere <strong>«☁️ Salva su Cloud»</strong> in <strong>Opzioni</strong> dopo queste operazioni! O magari completa una missione visto che fa scattare il salvataggio automatico dei progressi.</div>'
      },
      {
        kicker: 'Guida Completa',
        title: '📖 Documentazione Ufficiale',
        targetTab: 'options',
        spotlight: function () { return findPanelOf('#btn-open-tutorial'); },
        html:
          '<p class="tutorial-slide-lead">Per approfondire numeri, probabilità, ricette e meccaniche hai sempre a disposizione la <strong>Documentazione Ufficiale</strong> generata direttamente dai dati reali del gioco.</p>' +
          '<div class="tutorial-docs-grid">' +
            '<div class="tutorial-docs-tile">⭐ Livelli</div>' +
            '<div class="tutorial-docs-tile">⌛ Sequenza Turno</div>' +
            '<div class="tutorial-docs-tile">🚀 Nave Spaziale</div>' +
            '<div class="tutorial-docs-tile">📖 Libri</div>' +
            '<div class="tutorial-docs-tile">⛩️ Status</div>' +
            '<div class="tutorial-docs-tile">🎒 Oggetti</div>' +
            '<div class="tutorial-docs-tile">👤 Equipaggiamento</div>' +
            '<div class="tutorial-docs-tile">🌡️ Condizioni Meteo</div>' +
            '<div class="tutorial-docs-tile">📍 Location</div>' +
            '<div class="tutorial-docs-tile">🗺️ Missioni</div>' +
            '<div class="tutorial-docs-tile">👽 Alieni</div>' +
            '<div class="tutorial-docs-tile">💾 Salvataggi</div>' +
            '<div class="tutorial-docs-tile">🏆 Global Score</div>' +
          '</div>' +
          '<ul class="tutorial-list">' +
            '<li><strong>Ricerca globale:</strong> la barra in alto trova al volo qualsiasi Status, oggetto, libro, meteo, location o missione.</li>' +
            '<li><strong>Link incrociati &amp; fonti espandibili:</strong> clicca sui nomi sottolineati per saltare subito alla scheda collegata (con il pulsante <strong>← Torna indietro</strong> per rientrare), apri le frecce <strong>▾</strong> per vedere tutte le fonti e clicca le icone Status per lo zoom HD.</li>' +
            '<li>Puoi aprirla in ogni momento anche da <strong>⚙️ Opzioni → 📖 Documentazione</strong>.</li>' +
          '</ul>' +
          '<div class="tutorial-cta-row">' +
            '<a class="btn btn-primary btn-sm" href="docs/" target="_blank" rel="noopener noreferrer">📖 Apri Documentazione Ufficiale</a>' +
          '</div>'
      }
    ];
  }

  function clearSpotlight() {
    if (spotlightEl && spotlightEl.classList) {
      spotlightEl.classList.remove('tutorial-spotlight-ring');
    }
    spotlightEl = null;
  }

  function applySpotlight(el) {
    clearSpotlight();
    if (!el || !el.classList) {
      return;
    }
    spotlightEl = el;
    el.classList.add('tutorial-spotlight-ring');
    if (typeof el.scrollIntoView === 'function') {
      try {
        el.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      } catch (err) {
        // Ignora errori scroll on older browsers
      }
    }
  }

  function syncSlideBackdrop(slide) {
    if (!slide) {
      clearSpotlight();
      return;
    }
    var inMission = Boolean(S.state && S.state.mission && S.state.mission.active);
    if (!inMission && slide.targetTab && S.state && S.state.ui && S.state.ui.activeTab !== slide.targetTab) {
      if (typeof S.setActiveTab === 'function') {
        var res = S.setActiveTab(slide.targetTab);
        if (res && res.ok && typeof U.renderActiveTab === 'function') {
          U.renderActiveTab();
        }
      }
    }
    if (typeof slide.spotlight === 'function' && (!inMission || slide.targetTab === null)) {
      window.setTimeout(function () {
        if (!isOpen) {
          return;
        }
        var target = null;
        try {
          target = slide.spotlight();
        } catch (err) {
          target = null;
        }
        applySpotlight(target);
      }, 40);
    } else {
      clearSpotlight();
    }
  }

  function ensureCardDom() {
    var root = document.getElementById('tutorial-root');
    if (!root) {
      return null;
    }
    var card = root.querySelector('.tutorial-float-card');
    if (card) {
      return card;
    }
    root.innerHTML = (
      '<div class="tutorial-float-card">' +
        '<div class="tutorial-float-header" data-tutorial-drag-handle="1">' +
          '<div class="tutorial-float-title-wrap">' +
            '<span class="tutorial-drag-grip" aria-hidden="true">⠿</span>' +
            '<h2 class="tutorial-float-title" id="tutorial-float-title">🎓 Tutorial</h2>' +
          '</div>' +
          '<div class="tutorial-float-head-actions">' +
            '<button type="button" class="btn btn-ghost btn-sm tutorial-min-btn" id="tutorial-min-btn" data-tutorial-toggle-min="1" title="Riduci o espandi finestra" aria-label="Riduci finestra">−</button>' +
            '<button type="button" class="btn btn-ghost btn-sm modal-close-labeled" id="tutorial-close-btn" data-tutorial-close="1" aria-label="Salta tutorial">Salta</button>' +
          '</div>' +
        '</div>' +
        '<div class="tutorial-float-body" id="tutorial-float-body">' +
          '<div class="tutorial-slide-scroll" id="tutorial-slide-scroll"></div>' +
          '<div class="tutorial-pager" id="tutorial-pager"></div>' +
        '</div>' +
      '</div>'
    );
    return root.querySelector('.tutorial-float-card');
  }

  function renderSlideContent(idx) {
    var card = ensureCardDom();
    if (!card) {
      return;
    }
    var slides = getSlides();
    var total = slides.length;
    currentSlideIdx = Math.max(0, Math.min(total - 1, S.toInt(idx, 0)));
    var slide = slides[currentSlideIdx];
    var isFirst = currentSlideIdx === 0;
    var isLast = currentSlideIdx === total - 1;

    card.classList.toggle('is-minimized', isMinimized);

    var titleEl = card.querySelector('#tutorial-float-title');
    if (titleEl) {
      titleEl.textContent = '🎓 Tutorial · ' + (currentSlideIdx + 1) + ' / ' + total;
    }
    var minBtn = card.querySelector('#tutorial-min-btn');
    if (minBtn) {
      minBtn.textContent = isMinimized ? '+' : '−';
      minBtn.setAttribute('aria-label', isMinimized ? 'Espandi finestra' : 'Riduci finestra');
    }
    var closeBtn = card.querySelector('#tutorial-close-btn');
    if (closeBtn) {
      var closeLabel = isLast ? 'Chiudi' : 'Salta';
      closeBtn.textContent = closeLabel;
      closeBtn.setAttribute('aria-label', closeLabel);
    }

    var scrollEl = card.querySelector('#tutorial-slide-scroll');
    if (scrollEl) {
      scrollEl.innerHTML = (
        '<div class="tutorial-slide-kicker">' + U.escapeHtml(slide.kicker) + ' · ' + (currentSlideIdx + 1) + ' / ' + total + '</div>' +
        '<h3 class="tutorial-slide-heading">' + U.escapeHtml(slide.title) + '</h3>' +
        slide.html
      );
      scrollEl.scrollTop = 0;
    }

    var pagerEl = card.querySelector('#tutorial-pager');
    if (pagerEl) {
      var dotsHtml = '';
      var i;
      for (i = 0; i < total; i += 1) {
        dotsHtml += (
          '<button type="button" class="tutorial-dot' + (i === currentSlideIdx ? ' is-current' : '') + '"' +
            ' data-tutorial-goto="' + i + '" aria-label="Vai alla slide ' + (i + 1) + '"></button>'
        );
      }
      pagerEl.innerHTML = (
        '<button type="button" class="btn btn-ghost btn-sm" data-tutorial-step="-1"' + (isFirst ? ' disabled' : '') + '>◀ Indietro</button>' +
        '<div class="tutorial-pager-center">' +
          '<span class="tutorial-counter mono">' + (currentSlideIdx + 1) + ' / ' + total + '</span>' +
          '<div class="tutorial-dots" role="navigation" aria-label="Pagine tutorial">' + dotsHtml + '</div>' +
        '</div>' +
        (isLast
          ? '<button type="button" class="btn btn-primary btn-sm" data-tutorial-close="1">🚀 Inizia!</button>'
          : '<button type="button" class="btn btn-primary btn-sm" data-tutorial-step="1">Avanti ▶</button>')
      );
    }

    syncSlideBackdrop(slide);
  }

  function openTutorialModal(startIdx) {
    var root = document.getElementById('tutorial-root');
    if (!root) {
      return;
    }
    initTutorialUI();
    isOpen = true;
    isMinimized = false;
    root.classList.remove('hidden');
    renderSlideContent(startIdx || 0);
  }

  function closeTutorialModal() {
    var root = document.getElementById('tutorial-root');
    if (!isOpen && (!root || root.classList.contains('hidden'))) {
      return;
    }
    isOpen = false;
    dragState = null;
    clearSpotlight();
    if (root) {
      root.classList.add('hidden');
    }
    if (typeof S.markTutorialSeen === 'function') {
      S.markTutorialSeen();
    }
  }

  function isTutorialOpen() {
    return isOpen;
  }

  function maybeAutoOpenTutorial() {
    if (!S.state || S.state.tutorialSeen === true) {
      return false;
    }
    if (S.cloudState && S.cloudState.overlayVisible) {
      return false;
    }
    if (isOpen) {
      return false;
    }
    if (S.uiState && S.uiState.activeModalKind) {
      return false;
    }
    if (S.state.mission && S.state.mission.active) {
      return false;
    }
    var mw = (S.state.stats && S.state.stats.missionsWon) || {};
    var totalWins = S.toInt(mw[1], 0) + S.toInt(mw[2], 0) + S.toInt(mw[3], 0) + S.toInt(mw[4], 0);
    if (S.toInt(S.state.player && S.state.player.level, 1) > 1 || totalWins > 0) {
      return false;
    }
    openTutorialModal(0);
    return true;
  }

  function clampCardPosition(card, left, top) {
    var rect = card.getBoundingClientRect();
    var w = rect.width || 360;
    var h = rect.height || 60;
    var maxL = Math.max(4, window.innerWidth - w - 4);
    var maxT = Math.max(4, window.innerHeight - h - 4);
    return {
      left: Math.max(4, Math.min(maxL, left)),
      top: Math.max(4, Math.min(maxT, top))
    };
  }

  function handleRootClick(e) {
    var stepBtn = e.target.closest('[data-tutorial-step]');
    if (stepBtn) {
      renderSlideContent(currentSlideIdx + S.toInt(stepBtn.getAttribute('data-tutorial-step'), 0));
      return;
    }
    var gotoBtn = e.target.closest('[data-tutorial-goto]');
    if (gotoBtn) {
      renderSlideContent(S.toInt(gotoBtn.getAttribute('data-tutorial-goto'), 0));
      return;
    }
    if (e.target.closest('[data-tutorial-toggle-min]')) {
      isMinimized = !isMinimized;
      var card = document.querySelector('#tutorial-root .tutorial-float-card');
      if (card) {
        card.classList.toggle('is-minimized', isMinimized);
        var minBtn = card.querySelector('#tutorial-min-btn');
        if (minBtn) {
          minBtn.textContent = isMinimized ? '+' : '−';
          minBtn.setAttribute('aria-label', isMinimized ? 'Espandi finestra' : 'Riduci finestra');
        }
        if (card.style.left && card.style.top) {
          var clamped = clampCardPosition(card, parseFloat(card.style.left), parseFloat(card.style.top));
          card.style.left = clamped.left + 'px';
          card.style.top = clamped.top + 'px';
        }
      }
      return;
    }
    if (e.target.closest('[data-tutorial-close]')) {
      closeTutorialModal();
    }
  }

  function handleDragPointerDown(e) {
    var handle = e.target.closest('[data-tutorial-drag-handle]');
    if (!handle || e.target.closest('button')) {
      return;
    }
    if (typeof U.isSmartphoneMode === 'function' && U.isSmartphoneMode()) {
      return;
    }
    if (window.innerWidth <= 680) {
      return;
    }
    var card = handle.closest('.tutorial-float-card');
    if (!card) {
      return;
    }
    var rect = card.getBoundingClientRect();
    card.style.right = 'auto';
    card.style.bottom = 'auto';
    card.style.left = rect.left + 'px';
    card.style.top = rect.top + 'px';
    handle.classList.add('is-dragging');
    dragState = {
      card: card,
      handle: handle,
      pointerId: e.pointerId,
      offsetX: e.clientX - rect.left,
      offsetY: e.clientY - rect.top
    };
    e.preventDefault();
  }

  function handleDragPointerMove(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) {
      return;
    }
    var pos = clampCardPosition(dragState.card, e.clientX - dragState.offsetX, e.clientY - dragState.offsetY);
    dragState.card.style.left = pos.left + 'px';
    dragState.card.style.top = pos.top + 'px';
  }

  function handleDragPointerUp(e) {
    if (!dragState || e.pointerId !== dragState.pointerId) {
      return;
    }
    dragState.handle.classList.remove('is-dragging');
    dragState = null;
  }

  function initTutorialUI() {
    if (initialized) {
      return;
    }
    var root = document.getElementById('tutorial-root');
    if (!root) {
      return;
    }
    initialized = true;
    root.addEventListener('click', handleRootClick);
    root.addEventListener('pointerdown', handleDragPointerDown);
    window.addEventListener('pointermove', handleDragPointerMove);
    window.addEventListener('pointerup', handleDragPointerUp);
    window.addEventListener('pointercancel', handleDragPointerUp);
  }

  U.initTutorialUI = initTutorialUI;
  U.openTutorialModal = openTutorialModal;
  U.closeTutorialModal = closeTutorialModal;
  U.maybeAutoOpenTutorial = maybeAutoOpenTutorial;
  U.isTutorialOpen = isTutorialOpen;
})();
