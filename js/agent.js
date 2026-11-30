(() => {
    const root = document.createElement('div');
    root.id = 'gamaz-agent';

    root.innerHTML = `
        <button id="ga-open">💬 Asistente GAMAZ</button>

        <section hidden id="ga-panel">
            <header>
                Asistente GAMAZ · 24/7
                <button id="ga-close">×</button>
            </header>

            <div id="ga-log" aria-live="polite"></div>

            <small>
                No envíes contraseñas ni datos bancarios en texto.
                Los comprobantes adjuntos serán verificados antes de iniciar la activacion de tu servicio.
            </small>

            <form id="ga-form">
                <input id="ga-text" maxlength="1500"
                    placeholder="Escribe tu consulta" required>
                <button>Enviar</button>
            </form>

            <div class="ga-actions">
                <button id="ga-end" type="button">
                    Finalizar conversación
                </button>
                <button id="ga-human">Asesor humano</button>
                <button id="ga-receipt">Adjuntar comprobante</button>
            </div>

            <form id="ga-upload" hidden>
                <input name="name" placeholder="Nombre" maxlength="100">
                <input name="country" placeholder="País" maxlength="80">

                <select name="plan">
                    <option>Básico</option>
                    <option>Pro</option>
                    <option>Ultra</option>
                </select>

                <input name="file" type="file"
                    accept="image/jpeg,image/png,image/webp" required>

                <label>
                    <input type="checkbox" required>
                    Acepto revisar mi comprobante para verificar el pago.
                </label>

                <button>Registrar comprobante</button>
            </form>
        </section>
    `;

    document.body.append(root);

    const $ = s => root.querySelector(s);

    let session;
    let busy = false;
    let history = [];
    let opened = false;

    const storageKey = 'gamaz-chat-v1';

    // Recuperar conversación después de recargar la página.
    try {
        const saved = JSON.parse(
            sessionStorage.getItem(storageKey) || 'null'
        );

        if (saved) {
            session = saved.session;
            history = Array.isArray(saved.history)
                ? saved.history
                : [];

            opened = !!saved.opened;
        }
    } catch {}

    // Guardar conversación en la sesión del navegador.
    function save() {
        try {
            sessionStorage.setItem(
                storageKey,
                JSON.stringify({
                    session,
                    history,
                    opened
                })
            );
        } catch {}
    }

    // Comunicación con el backend.
    async function api(p, b) {
        const r = await fetch('/api/' + p, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(b)
        });

        const x = await r.json();

        if (!r.ok) {
            throw Error(x.error);
        }

        return x;
    }

    // Mostrar y guardar mensajes.
    function msg(t, who = 'bot', url, restore = false) {
        if (!restore) {
            history.push({ t, who, url });
            save();
        }

        const d = document.createElement('div');
        d.className = 'ga-msg ' + who;
        d.textContent = t;

        $('#ga-log').append(d);

        if (url) {
            const a = document.createElement('a');

            a.href = url;
            a.target = '_blank';
            a.rel = 'noopener';
            a.textContent = 'Continuar por WhatsApp';

            d.append(document.createElement('br'), a);
        }

        d.scrollIntoView({
            block: 'nearest'
        });
    }

    // Procesar solicitudes del agente.
    async function run(p, b) {
        if (busy) return;

        busy = true;

        try {
            if (!session) {
                session = await api('start', {});
                save();
            }

            const x = await api(p, {
                ...session,
                ...b
            });

            msg(x.text, 'bot', x.url);

        } catch (e) {
            msg(e.message || 'Error de conexión');
        } finally {
            busy = false;
        }
    }

    // Abrir chat.
    $('#ga-open').onclick = () => {
        opened = true;
        save();

        $('#ga-panel').hidden = false;
        $('#ga-open').hidden = true;
    };

    // Minimizar chat sin borrar la conversación.
    $('#ga-close').onclick = () => {
        opened = false;
        save();

        $('#ga-panel').hidden = true;
        $('#ga-open').hidden = false;
    };

    // Enviar mensaje.
    $('#ga-form').onsubmit = e => {
        e.preventDefault();

        if (busy) return;

        const t = $('#ga-text').value;

        $('#ga-text').value = '';

        msg(t, 'user');

        run('chat', {
            text: t
        });
    };

    // Solicitar asesor humano.
    $('#ga-human').onclick = () => {
        run('human', {});
    };

    // Mostrar formulario de comprobantes.
    $('#ga-receipt').onclick = () => {
        $('#ga-upload').hidden = !$('#ga-upload').hidden;
    };

    // Registrar comprobante.
    $('#ga-upload').onsubmit = async e => {
        e.preventDefault();

        if (busy) return;

        const f = new FormData(e.target);
        const file = f.get('file');

        if (file.size > 5000000) {
            msg('La captura debe pesar menos de 5 MB.');
            return;
        }

        const data = await new Promise((ok, no) => {
            const r = new FileReader();

            r.onload = () => ok(r.result);
            r.onerror = no;

            r.readAsDataURL(file);
        });

        await run('receipt', {
            image: data.split(',')[1],
            mime: file.type,
            name: f.get('name'),
            country: f.get('country'),
            plan: f.get('plan')
        });
    };

    // Mensaje de bienvenida.
    const greet = () => {
        msg('¡Hola! Soy el asistente de GAMAZ. ¿En qué puedo ayudarte acerca de nuestro servicio de Automatizacion de códigos Streaming?');
    };

    // Finalizar conversación y comenzar una nueva.
    $('#ga-end').onclick = () => {
        if (
            busy ||
            !confirm('¿Deseas finalizar esta conversación?')
        ) {
            return;
        }

        session = undefined;
        history = [];

        $('#ga-log').replaceChildren();
        $('#ga-text').value = '';
        $('#ga-upload').reset();
        $('#ga-upload').hidden = true;

        save();
        greet();
    };

    // Restaurar mensajes anteriores.
    if (history.length) {
        for (const m of history) {
            msg(m.t, m.who, m.url, true);
        }
    } else {
        greet();
    }

    // Restaurar el estado abierto del chat.
    if (opened) {
        $('#ga-open').click();
    }

})();

