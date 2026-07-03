(function () {
  "use strict";

  const config = window.APP_CONFIG || {};
  const ownerEmail = (config.ownerEmail || "bietgicungshare@gmail.com").trim();
  const gasUrl = (config.googleAppsScriptUrl || "").trim();
  const form = document.querySelector("[data-lead-form]");
  const emailInput = document.querySelector("[data-email-input]");
  const formMessage = document.querySelector("[data-form-message]");
  const submitButton = document.querySelector("[data-submit-button]");
  const iframe = document.querySelector("[data-response-frame]");
  const toast = document.querySelector("[data-toast]");
  const menuToggle = document.querySelector("[data-menu-toggle]");
  const mobileMenu = document.querySelector("[data-mobile-menu]");
  const header = document.querySelector("[data-header]");
  const utmKeys = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];
  const submitLabels = {
    idle: "GỬI GMAIL CỦA TÔI",
    sending: "ĐANG GỬI...",
    success: "ĐÃ GỬI THÀNH CÔNG",
    error: "THỬ LẠI"
  };

  let pendingSubmissionId = "";
  let isSubmitting = false;
  let submitTimer = 0;
  let hasReportedMissingEndpoint = false;

  initHeader();
  initMobileMenu();
  initLeadButtons();
  initLeadForm();
  initFallback();
  initDialogs();
  initReveal();
  initCover();
  captureUtm();

  if (!gasUrl) {
    reportMissingEndpoint();
  }

  function initHeader() {
    const update = () => {
      header.classList.toggle("is-scrolled", window.scrollY > 8);
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
  }

  function initMobileMenu() {
    if (!menuToggle || !mobileMenu) return;

    menuToggle.addEventListener("click", () => {
      const willOpen = menuToggle.getAttribute("aria-expanded") !== "true";
      setMenuOpen(willOpen);
    });

    mobileMenu.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", () => setMenuOpen(false));
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
      }
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 1080) {
        setMenuOpen(false);
      } else if (menuToggle.getAttribute("aria-expanded") === "true") {
        syncMenuHeight();
      }
    });
  }

  function setMenuOpen(isOpen) {
    menuToggle.setAttribute("aria-expanded", String(isOpen));
    menuToggle.setAttribute("aria-label", isOpen ? "Đóng menu" : "Mở menu");
    mobileMenu.hidden = !isOpen;
    mobileMenu.classList.toggle("is-open", isOpen);
    document.body.classList.toggle("menu-open", isOpen);
    if (isOpen) {
      syncMenuHeight();
    } else {
      document.documentElement.style.setProperty("--mobile-menu-height", "0px");
    }
  }

  function syncMenuHeight() {
    const height = mobileMenu.getBoundingClientRect().height + 14;
    document.documentElement.style.setProperty("--mobile-menu-height", `${height}px`);
  }

  function initLeadButtons() {
    document.querySelectorAll("[data-lead-open]").forEach((button) => {
      button.addEventListener("click", () => {
        setMenuOpen(false);
        track("lead_form_open");
        openLeadForm();
      });
    });
  }

  function openLeadForm() {
    const target = document.querySelector("#dat-mua");
    if (!target || !emailInput) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    target.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
    window.setTimeout(() => emailInput.focus({ preventScroll: true }), reducedMotion ? 80 : 560);
  }

  function initLeadForm() {
    if (!form || !emailInput || !submitButton) return;

    form.addEventListener("submit", (event) => {
      event.preventDefault();
      submitLead();
    });

    emailInput.addEventListener("input", () => {
      if (!isSubmitting && submitButton.textContent !== submitLabels.idle) {
        setSubmitState("idle");
        setMessage("");
      }
    });

    window.addEventListener("message", handleIframeMessage);
  }

  function submitLead() {
    if (isSubmitting) return;

    const normalizedEmail = normalizeEmail(emailInput.value);
    emailInput.value = normalizedEmail;
    track("lead_submit_attempt");

    if (!normalizedEmail) {
      setMessage("Vui lòng nhập địa chỉ email của bạn.", "error");
      emailInput.focus();
      return;
    }

    if (!isValidEmail(normalizedEmail)) {
      setMessage("Địa chỉ email chưa đúng định dạng.", "error");
      emailInput.focus();
      return;
    }

    if (!gasUrl) {
      reportMissingEndpoint();
      setSubmitState("error");
      setMessage("Hiện chưa thể lưu email. Bạn có thể dùng phương án gửi “ok” qua Gmail bên dưới.", "error");
      track("lead_submit_error", { reason: "missing_google_apps_script_url" });
      return;
    }

    pendingSubmissionId = createSubmissionId();
    fillHiddenField("submission_id", pendingSubmissionId);
    utmKeys.forEach((key) => fillHiddenField(key, getStoredUtm(key)));
    fillHiddenField("page_url", window.location.href);
    fillHiddenField("referrer", document.referrer || "");

    form.action = gasUrl;
    form.target = "lead-response-frame";
    isSubmitting = true;
    setSubmitState("sending");
    setMessage("");

    window.clearTimeout(submitTimer);
    submitTimer = window.setTimeout(() => {
      if (!isSubmitting) return;
      isSubmitting = false;
      pendingSubmissionId = "";
      setSubmitState("error");
      setMessage("Hiện chưa thể lưu email. Bạn có thể dùng phương án gửi “ok” qua Gmail bên dưới.", "error");
      track("lead_submit_error", { reason: "timeout" });
    }, 18000);

    HTMLFormElement.prototype.submit.call(form);
  }

  function handleIframeMessage(event) {
    const data = normalizeMessageData(event.data);
    if (!data || data.app !== "bgcs-lead-form") return;
    if (!isAllowedResponseOrigin(event.origin)) return;
    if (!pendingSubmissionId || data.submissionId !== pendingSubmissionId) return;
    if (data.status !== "success" && data.status !== "error") return;

    window.clearTimeout(submitTimer);
    isSubmitting = false;

    if (data.status === "success") {
      setSubmitState("success");
      setMessage("Đã nhận được email của bạn. Mình sẽ liên hệ lại qua địa chỉ này để gửi thông tin đặt mua.", "success");
      track("lead_submit_success");
    } else {
      setSubmitState("error");
      setMessage("Hiện chưa thể lưu email. Bạn có thể dùng phương án gửi “ok” qua Gmail bên dưới.", "error");
      track("lead_submit_error", { reason: data.reason || "server_error" });
    }

    pendingSubmissionId = "";
  }

  function normalizeMessageData(raw) {
    if (raw && typeof raw === "object") return raw;
    if (typeof raw !== "string") return null;
    try {
      return JSON.parse(raw);
    } catch (error) {
      return null;
    }
  }

  function isAllowedResponseOrigin(origin) {
    if (!origin || !gasUrl) return false;

    try {
      const expectedOrigin = new URL(gasUrl).origin;
      const messageHost = new URL(origin).hostname;

      return (
        origin === expectedOrigin ||
        messageHost === "script.google.com" ||
        messageHost === "script.googleusercontent.com" ||
        messageHost.endsWith(".googleusercontent.com")
      );
    } catch (error) {
      return false;
    }
  }

  function setSubmitState(state) {
    submitButton.textContent = submitLabels[state] || submitLabels.idle;
    submitButton.disabled = state === "sending" || state === "success";
  }

  function setMessage(message, type) {
    formMessage.textContent = message || "";
    formMessage.classList.toggle("is-success", type === "success");
  }

  function normalizeEmail(value) {
    return String(value || "").trim().toLowerCase();
  }

  function isValidEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  function fillHiddenField(name, value) {
    const input = form.querySelector(`[data-hidden="${name}"]`);
    if (input) input.value = value || "";
  }

  function createSubmissionId() {
    if (window.crypto && window.crypto.randomUUID) {
      return window.crypto.randomUUID();
    }
    return `lead_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`;
  }

  function captureUtm() {
    const params = new URLSearchParams(window.location.search);
    utmKeys.forEach((key) => {
      const value = params.get(key);
      if (value) {
        safeSessionSet(key, value.trim().slice(0, 200));
      }
    });
  }

  function getStoredUtm(key) {
    return safeSessionGet(key) || "";
  }

  function safeSessionSet(key, value) {
    try {
      window.sessionStorage.setItem(`bgcs_${key}`, value);
    } catch (error) {
      window[`bgcs_${key}`] = value;
    }
  }

  function safeSessionGet(key) {
    try {
      return window.sessionStorage.getItem(`bgcs_${key}`) || window[`bgcs_${key}`] || "";
    } catch (error) {
      return window[`bgcs_${key}`] || "";
    }
  }

  function reportMissingEndpoint() {
    if (hasReportedMissingEndpoint) return;
    hasReportedMissingEndpoint = true;
    console.info("Google Apps Script URL chưa được cấu hình.");
  }

  function initFallback() {
    const ownerEmailNode = document.querySelector("[data-owner-email]");
    const copyButton = document.querySelector("[data-copy-email]");
    const gmailLink = document.querySelector("[data-gmail-link]");
    const mailtoLink = document.querySelector("[data-mailto-link]");
    const subject = "Đặt mua tài liệu 79 Ý Tưởng Khởi Nghiệp";
    const body = "ok";

    if (ownerEmailNode) ownerEmailNode.textContent = ownerEmail;
    if (gmailLink) {
      gmailLink.href = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(ownerEmail)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      gmailLink.addEventListener("click", () => track("gmail_fallback_click"));
    }
    if (mailtoLink) {
      mailtoLink.href = `mailto:${ownerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      mailtoLink.addEventListener("click", () => track("gmail_fallback_click", { method: "mailto" }));
    }
    if (copyButton) {
      copyButton.addEventListener("click", async () => {
        await copyText(ownerEmail);
        showToast("Đã sao chép địa chỉ email");
        track("email_copy_click");
      });
    }
  }

  async function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return;
      } catch (error) {
        // Fall back to the selection-based copy path when browser permission blocks Clipboard API.
      }
    }
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.top = "-1000px";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    textarea.remove();
  }

  function showToast(message) {
    if (!toast) return;
    toast.textContent = message;
    toast.hidden = false;
    window.clearTimeout(showToast.timer);
    showToast.timer = window.setTimeout(() => {
      toast.hidden = true;
    }, 2600);
  }

  function initDialogs() {
    const openButtons = document.querySelectorAll("[data-open-modal]");
    const closeButtons = document.querySelectorAll("[data-close-modal]");

    openButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const dialog = document.getElementById(button.getAttribute("data-open-modal"));
        if (dialog && typeof dialog.showModal === "function") {
          dialog.showModal();
        }
      });
    });

    closeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const dialog = button.closest("dialog");
        if (dialog) dialog.close();
      });
    });

    document.querySelectorAll("dialog").forEach((dialog) => {
      dialog.addEventListener("click", (event) => {
        if (event.target === dialog) {
          dialog.close();
        }
      });
    });
  }

  function initReveal() {
    const elements = document.querySelectorAll(".reveal");
    if (!elements.length) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      elements.forEach((element) => element.classList.add("is-visible"));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12 }
    );

    elements.forEach((element) => observer.observe(element));
  }

  function initCover() {
    const root = document.querySelector("[data-cover-root]");
    const realCover = document.querySelector("[data-real-cover]");
    if (!root || !realCover) return;

    const probe = new Image();
    probe.onload = () => {
      realCover.src = "assets/cover.webp";
      realCover.hidden = false;
      root.classList.add("has-real-cover");
    };
    probe.onerror = () => {
      root.classList.remove("has-real-cover");
    };
    probe.src = "assets/cover.webp";
  }

  function track(eventName, payload) {
    const eventPayload = Object.assign({ event: eventName }, payload || {});
    if (Array.isArray(window.dataLayer)) {
      window.dataLayer.push(eventPayload);
    }
  }
})();
