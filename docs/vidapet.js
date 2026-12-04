// Configure com a URL do projeto e a chave pública (anon/publishable) do Supabase.
// Nunca coloque a chave service_role neste arquivo ou no navegador.
const SUPABASE_URL = "COLE_A_URL_DO_PROJETO_AQUI";
const SUPABASE_ANON_KEY = "COLE_A_CHAVE_PUBLICA_AQUI";

const appointmentForm = document.getElementById("appointment-form");
const formStatus = document.getElementById("form-status");
const submitButton = appointmentForm?.querySelector("button[type='submit']");
const dateField = document.getElementById("preferred-date");

const isConfigured =
    SUPABASE_URL.startsWith("https://") &&
    !SUPABASE_URL.includes("COLE_A_") &&
    SUPABASE_ANON_KEY.length > 20 &&
    !SUPABASE_ANON_KEY.includes("COLE_A_");

let supabaseClient = null;
if (isConfigured && window.supabase?.createClient) {
    supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
}

function setMinimumDate() {
    if (!dateField) return;
    const localDate = new Date(Date.now() - new Date().getTimezoneOffset() * 60000)
        .toISOString()
        .slice(0, 10);
    dateField.min = localDate;
}
setMinimumDate();

if (formStatus && !supabaseClient) {
    formStatus.textContent = isConfigured
        ? "Não foi possível carregar o Supabase. Confira sua conexão com a internet e tente novamente."
        : "Falta configurar a URL e a chave pública do Supabase em vidapet.js. Enquanto isso, fale com a gente pelo WhatsApp.";
}

appointmentForm?.addEventListener("submit", async (event) => {
    event.preventDefault();
    formStatus.classList.remove("is-success", "is-error");

    if (!supabaseClient) {
        formStatus.textContent = "O banco ainda não está configurado. Para agendar agora, use o WhatsApp (11) 91453-0967.";
        formStatus.classList.add("is-error");
        return;
    }

    const formData = new FormData(appointmentForm);
    const phone = String(formData.get("phone") || "").trim();
    const phoneDigits = phone.replace(/\D/g, "");
    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
        formStatus.textContent = "Confira o número do WhatsApp com DDD e tente novamente.";
        formStatus.classList.add("is-error");
        return;
    }

    const appointment = {
        customer_name: String(formData.get("customer_name") || "").trim(),
        phone,
        pet_name: String(formData.get("pet_name") || "").trim() || null,
        service: String(formData.get("service") || ""),
        preferred_date: String(formData.get("preferred_date") || "") || null
    };

    submitButton.disabled = true;
    submitButton.textContent = "Enviando...";
    formStatus.textContent = "Enviando seu pedido com segurança...";

    try {
        const { error } = await supabaseClient
            .from("appointments")
            .insert(appointment);

        if (error) throw error;

        appointmentForm.reset();
        setMinimumDate();
        formStatus.textContent = "Pedido registrado! A VidaPet precisa confirmar o horário com você pelo WhatsApp.";
        formStatus.classList.add("is-success");
    } catch (error) {
        formStatus.textContent = "Não foi possível registrar agora. Tente novamente ou fale com a VidaPet pelo WhatsApp.";
        formStatus.classList.add("is-error");
        console.error("Falha ao registrar o pedido de agendamento.", error);
    } finally {
        submitButton.disabled = false;
        submitButton.innerHTML = 'Enviar pedido <span aria-hidden="true">→</span>';
    }
});
