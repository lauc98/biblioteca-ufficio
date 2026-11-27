
/* =========================================
   1. COLLEGAMENTO A SUPABASE
========================================= */

const SUPABASE_URL = "https://haghkpwaulzuiwtkgjfv.supabase.co";

const SUPABASE_KEY = "sb_publishable_kHRIP3CTKyUbZB05QPFPwg_KTFqEs9f";

const db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);


/* =========================================
   2. VARIABILI GENERALI
========================================= */

let libri = [];
let filtroAttuale = "tutti";


/* =========================================
   3. ELEMENTI HTML
========================================= */

const listaLibri = document.getElementById("lista-libri");

const totaleLibri = document.getElementById("totale-libri");
const libriDisponibili = document.getElementById("libri-disponibili");
const libriPrestati = document.getElementById("libri-prestati");

const ricerca = document.getElementById("ricerca");

const modal = document.getElementById("modal-aggiungi");
const formLibro = document.getElementById("form-libro");


/* =========================================
   4. FUNZIONI DI SUPPORTO
========================================= */

function escapeHTML(testo) {

    return String(testo ?? "").replace(/[&<>"']/g, carattere => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[carattere]);

}


function formattaData(data) {

    if (!data) return "";

    return new Date(data).toLocaleDateString("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric"
    });

}


function immagineSicura(url) {

    try {

        const indirizzo = new URL(url);

        if (
            indirizzo.protocol === "https:" ||
            indirizzo.protocol === "http:"
        ) {
            return indirizzo.href;
        }

    } catch (errore) {

        return null;

    }

    return null;

}


/* =========================================
   5. CARICAMENTO DEI LIBRI
========================================= */

async function caricaLibri() {

    listaLibri.innerHTML = "<p>Caricamento...</p>";

    const { data, error } = await db
        .from("libri")
        .select("*")
        .order("creato_il", { ascending: false });

    if (error) {

        console.error(error);

        listaLibri.innerHTML =
            "<p>Errore nel caricamento dei libri. Controlla la connessione.</p>";

        return;

    }

    libri = data;

    aggiornaBiblioteca();

}


/* =========================================
   6. AGGIORNAMENTO DELLA PAGINA
========================================= */

function aggiornaBiblioteca() {

    totaleLibri.textContent = libri.length;

    const disponibili = libri.filter(
        libro => !libro.preso_da
    ).length;

    const prestati = libri.filter(
        libro => libro.preso_da
    ).length;

    libriDisponibili.textContent = disponibili;
    libriPrestati.textContent = prestati;


    const parola = ricerca.value.toLowerCase();

    let libriFiltrati = libri.filter(libro => {

        const corrispondeRicerca =
            libro.titolo.toLowerCase().includes(parola) ||
            (libro.autore || "").toLowerCase().includes(parola);

        const corrispondeFiltro =
            filtroAttuale === "tutti" ||
            (filtroAttuale === "disponibile" && !libro.preso_da) ||
            (filtroAttuale === "prestito" && libro.preso_da);

        return corrispondeRicerca && corrispondeFiltro;

    });


    if (libriFiltrati.length === 0) {

        listaLibri.innerHTML =
            "<p>Non ci sono libri da visualizzare.</p>";

        return;

    }


    listaLibri.innerHTML = libriFiltrati.map(libro => {

        const inPrestito = Boolean(libro.preso_da);

        const copertina = immagineSicura(libro.immagine_url);

        return `

            <article class="book-card">

                ${copertina
                    ? `<img class="book-cover"
                            src="${escapeHTML(copertina)}"
                            alt="Copertina di ${escapeHTML(libro.titolo)}">`
                    : `<div class="book-cover book-placeholder">📖</div>`
                }

                <h3>${escapeHTML(libro.titolo)}</h3>

                <p>${escapeHTML(libro.autore || "Autore non indicato")}</p>

                <p>Proprietario: ${escapeHTML(libro.proprietario)}</p>

                <span class="book-status ${inPrestito ? "borrowed" : "available"}">
                    ${inPrestito ? "In prestito" : "Disponibile"}
                </span>

                ${inPrestito ? `
                    <p class="borrow-info">
                        In possesso di: <strong>${escapeHTML(libro.preso_da)}</strong>
                    </p>

                    <p class="borrow-info">
                        Dal: ${formattaData(libro.data_prestito)}
                    </p>
                ` : ""}

                <div class="book-actions">

                    ${inPrestito ? `
                        <button class="btn-return"
                            data-action="restituisci"
                            data-id="${escapeHTML(libro.id)}">
                            Restituisci
                        </button>
                    ` : `
                        <button class="btn-primary"
                            data-action="presta"
                            data-id="${escapeHTML(libro.id)}">
                            Prendi in prestito
                        </button>
                    `}

                    <button class="btn-delete"
                        data-action="elimina"
                        data-id="${escapeHTML(libro.id)}">
                        Elimina
                    </button>

                </div>

            </article>

        `;

    }).join("");


    listaLibri.querySelectorAll("img.book-cover").forEach(img => {

        img.addEventListener("error", () => {

            const placeholder = document.createElement("div");

            placeholder.className = "book-cover book-placeholder";
            placeholder.textContent = "📖";

            img.replaceWith(placeholder);

        });

    });

}


/* =========================================
   7. AGGIUNTA DI UN LIBRO
========================================= */

document.getElementById("btn-aggiungi")
    .addEventListener("click", () => {

        modal.classList.remove("hidden");

    });


document.getElementById("btn-annulla")
    .addEventListener("click", () => {

        modal.classList.add("hidden");
        formLibro.reset();

    });


formLibro.addEventListener("submit", async (evento) => {

    evento.preventDefault();

    const nuovoLibro = {

        titolo: document.getElementById("titolo").value.trim(),

        autore: document.getElementById("autore").value.trim(),

        proprietario: document.getElementById("proprietario").value.trim(),

        immagine_url:
            document.getElementById("immagine").value.trim() || null

    };


    const { error } = await db
        .from("libri")
        .insert([nuovoLibro]);

    if (error) {

        alert("Errore durante l'aggiunta del libro.");
        console.error(error);

        return;

    }

    alert("Libro aggiunto alla biblioteca!");

    formLibro.reset();
    modal.classList.add("hidden");

    await caricaLibri();

});


/* =========================================
   8. PRESTITO, RESTITUZIONE ED ELIMINAZIONE
========================================= */

listaLibri.addEventListener("click", async (evento) => {

    const pulsante = evento.target.closest("button[data-action]");

    if (!pulsante) return;

    const id = pulsante.dataset.id;
    const azione = pulsante.dataset.action;

    const libro = libri.find(elemento => elemento.id === id);

    if (!libro) return;


    // PRESTITO

    if (azione === "presta") {

        const nome = prompt("Come ti chiami?");

        if (!nome || !nome.trim()) return;

        const { data, error } = await db
            .from("libri")
            .update({
                preso_da: nome.trim(),
                data_prestito: new Date().toISOString()
            })
            .eq("id", id)
            .is("preso_da", null)
            .select()
            .maybeSingle();

        if (error) {

            alert("Errore durante il prestito.");
            console.error(error);

            return;

        }

        if (!data) {

            alert("Questo libro è già stato preso da un'altra persona.");

            await caricaLibri();

            return;

        }

        await caricaLibri();

    }


    // RESTITUZIONE

    if (azione === "restituisci") {

        const conferma = confirm(
            `Confermi la restituzione di "${libro.titolo}"?`
        );

        if (!conferma) return;

        const { error } = await db
            .from("libri")
            .update({
                preso_da: null,
                data_prestito: null
            })
            .eq("id", id)
            .not("preso_da", "is", null);

        if (error) {

            alert("Errore durante la restituzione.");
            console.error(error);

            return;

        }

        await caricaLibri();

    }


    // ELIMINAZIONE

    if (azione === "elimina") {

        let messaggio =
            `Vuoi davvero eliminare "${libro.titolo}" dalla biblioteca?`;

        if (libro.preso_da) {

            messaggio +=
                `\n\nATTENZIONE: il libro è attualmente in possesso di ${libro.preso_da}.`;

        }

        messaggio += "\n\nL'eliminazione è definitiva.";

        const conferma = confirm(messaggio);

        if (!conferma) return;

        const { error } = await db
            .from("libri")
            .delete()
            .eq("id", id);

        if (error) {

            alert("Errore durante l'eliminazione.");
            console.error(error);

            return;

        }

        await caricaLibri();

    }

});


/* =========================================
   9. RICERCA
========================================= */

ricerca.addEventListener("input", () => {

    aggiornaBiblioteca();

});


/* =========================================
   10. FILTRI
========================================= */

document.querySelectorAll(".filter").forEach(pulsante => {

    pulsante.addEventListener("click", () => {

        document.querySelectorAll(".filter").forEach(elemento => {

            elemento.classList.remove("active");

        });

        pulsante.classList.add("active");

        filtroAttuale = pulsante.dataset.filter;

        aggiornaBiblioteca();

    });

});


/* =========================================
   11. AGGIORNAMENTI IN TEMPO REALE
========================================= */

db.channel("biblioteca-aggiornamenti")
    .on(
        "postgres_changes",
        {
            event: "*",
            schema: "public",
            table: "libri"
        },
        () => {

            caricaLibri();

        }
    )
    .subscribe();


/* =========================================
   12. AVVIO DELLA BIBLIOTECA
========================================= */

caricaLibri();
