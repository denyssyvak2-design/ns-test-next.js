(function () {
    var CONTACT_API_URL = window.CONTACT_API_URL || "http://localhost:8000/api/contact";

    function getFormData(form) {
        var nameInput = form.querySelector('input[type="text"]');
        var emailInput = form.querySelector('input[type="email"]');
        var subjectInput = form.querySelector("select");
        var messageInput = form.querySelector("textarea");

        return {
            name: nameInput ? nameInput.value.trim() : "",
            email: emailInput ? emailInput.value.trim() : "",
            subject: subjectInput ? subjectInput.value.trim() : "",
            message: messageInput ? messageInput.value.trim() : ""
        };
    }

    function ensureStatusNode(form) {
        var statusNode = form.querySelector(".contact-form-status");
        if (statusNode) return statusNode;

        statusNode = document.createElement("p");
        statusNode.className = "contact-form-status";
        statusNode.setAttribute("aria-live", "polite");
        statusNode.style.marginTop = "14px";
        statusNode.style.fontSize = "14px";
        statusNode.style.lineHeight = "1.4";
        form.appendChild(statusNode);
        return statusNode;
    }

    function setStatus(form, message, isError) {
        var statusNode = ensureStatusNode(form);
        statusNode.textContent = message;
        statusNode.style.color = isError ? "#b91c1c" : "#166534";
    }

    function setSubmittingState(form, isSubmitting) {
        var submitButton = form.querySelector('button[type="submit"]');
        if (!submitButton) return;

        if (!submitButton.dataset.originalLabel) {
            submitButton.dataset.originalLabel = submitButton.textContent;
        }

        submitButton.disabled = isSubmitting;
        submitButton.textContent = isSubmitting ? "Sending..." : submitButton.dataset.originalLabel;
        submitButton.style.opacity = isSubmitting ? "0.8" : "";
        submitButton.style.cursor = isSubmitting ? "wait" : "";
    }

    async function handleSubmit(event) {
        var form = event.target;
        if (!form || !form.classList || !form.classList.contains("contact-form")) return;

        event.preventDefault();
        setSubmittingState(form, true);
        setStatus(form, "", false);

        try {
            var payload = getFormData(form);
            var response = await fetch(CONTACT_API_URL, {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    "Accept": "application/json"
                },
                body: JSON.stringify(payload)
            });

            var data = await response.json().catch(function () {
                return { message: "Unexpected server response." };
            });

            if (!response.ok || !data.success) {
                setStatus(form, data.message || "Could not send the message.", true);
                return;
            }

            form.reset();
            setStatus(form, data.message || "Your message has been sent.", false);
        } catch (error) {
            setStatus(form, "Connection to the server failed. Try again later.", true);
        } finally {
            setSubmittingState(form, false);
        }
    }

    function init() {
        document.addEventListener("submit", handleSubmit);
    }

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", init);
    } else {
        init();
    }
})();
