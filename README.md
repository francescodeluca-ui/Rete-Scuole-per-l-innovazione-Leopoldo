# Rete Scuole per l'Innovazione Leopoldo — Gestionale Magazzino & Ciclo Ordini

Applicazione web sviluppata presso l'**ISIS Leopoldo II di Lorena** per digitalizzare e semplificare la gestione dei magazzini scolastici, il controllo delle scorte, il flusso delle richieste di acquisto e l'imputazione al Programma Annuale.

Il software è rilasciato in **riuso gratuito per le Pubbliche Amministrazioni** ai sensi degli **artt. 68 e 69 del Codice dell'Amministrazione Digitale (D.Lgs. 82/2005)** nell'ambito della *Rete Scuole per l'Innovazione Leopoldo*.

---

## Funzionalità principali

* **Gestione Multi-Magazzino e Plessi:** Monitoraggio delle giacenze suddivise per sede, plesso o laboratorio (es. Cancelleria, Igiene/Sanificazione, Informatica, Laboratori Scientifici, Azienda Agraria, Cucina/Sala, Primo Soccorso D.Lgs. 81/08).
* **Flusso di lavoro per ruoli (Workflow autorizzativo):**
  1. **Magazziniere / Referente di plesso:** Segnala il fabbisogno, effettua lo scarico dei beni, verifica i Documenti di Trasporto (DDT) al ricevimento merci e carica la giacenza.
  2. **Ufficio Acquisti:** Riceve le richieste di reintegro, quantifica la spesa (imponibile + IVA), gestisce i preventivi/fornitori MePA, inserisce il **CIG** ed emette l'ordine.
  3. **DSGA (Direttore dei Servizi Generali e Amministrativi):** Verifica la regolarità contabile, appone il visto, imputa la spesa ai capitoli del Programma Annuale (es. `A.1.1`, `A.2.1`, `A.3.1`, `G.1.1`) e autorizza l'impegno.
  4. **Dirigente Scolastico (DS):** Supervisiona l'andamento del Programma Annuale, le determine a contrarre e l'approvazione degli acquisti.
  5. **Editor / Amministratore:** Gestione completa di utenti, anagrafica fornitori, catalogo e configurazione dei plessi.
* **Controllo Budget e Programma Annuale:** Monitoraggio in tempo reale dello stanziato, dell'impegnato e del speso suddiviso per aggregati e voci di spesa scolastica.
* **Anagrafica Fornitori & MePA:** Archivio centralizzato dei fornitori accreditati con Partita IVA, contatti, categorie merceologiche e codici MePA/Consip.

---

## Stack Tecnologico

* **Frontend:** React + TypeScript
* **Stile:** Tailwind CSS
* **Architettura:** Single Page Application (SPA) modulare basata su ruoli (`UserRole`)

---

## Installazione e Avvio Locale

1. **Clona il repository:**
   ```bash
   git clone [https://github.com/francescodeluca-ui/Rete-Scuole-per-l-innovazione-Leopoldo.git](https://github.com/francescodeluca-ui/Rete-Scuole-per-l-innovazione-Leopoldo.git)
   cd Rete-Scuole-per-l-innovazione-Leopoldo
