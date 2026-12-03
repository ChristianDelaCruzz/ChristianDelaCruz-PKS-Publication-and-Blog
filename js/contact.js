(function () {
  "use strict";

  /* ======================= EDIT THIS BLOCK =======================
     Leave a value empty ('') until you have it; the page shows
     "Not yet added" and nothing is faked.

     email / linkedin / github / facebook   your public details

     Form delivery (current setup: FormSubmit)
       provider: 'formsubmit'  formKey: the email address that receives
                               messages. Activation is required the first
                               time: FormSubmit emails that address a
                               confirmation link to click.

     These values are PUBLIC by design and safe in frontend code.
     Never put a password or a private/secret key here.
     ================================================================ */
  var CONTACT = {
    email: "christian.delacruz201@gmail.com",
    linkedin: "https://www.linkedin.com/in/christian-dela-cruz-943346408/",
    github: "https://github.com/ChristianDelaCruzz",
    facebook: "https://www.facebook.com/christian.delacruz201",
    provider: "formsubmit",
    formKey: "christian.delacruz201@gmail.com",
    formEndpoint: "",
    // EmailJS (optional, for the branded HTML email). Set provider to "emailjs"
    // and fill these in from your EmailJS dashboard. All three are public values.
    serviceId: "",
    templateId: "",
    publicKey: "",
  };

  var LIMITS = { name: 80, email: 120, subject: 120, message: 1000 };
  var REQUEST_TIMEOUT_MS = 20000;
  var DEFAULT_EMAIL_SUBJECT = "New Contact Inquiry — PKS Portfolio";

  function webUrl(v) {
    v = String(v || "").trim();
    if (!v) return "";
    if (!/^https?:\/\//i.test(v)) v = "https://" + v;
    try {
      var u = new URL(v);
      return /^https?:$/.test(u.protocol) ? u.href : "";
    } catch (e) {
      return "";
    }
  }
  function isEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || "").trim());
  }
  /* Email subject line, per the brief */
  function emailSubject(subject) {
    var s = String(subject || "").trim();
    return s ? "New Contact Inquiry: " + s : DEFAULT_EMAIL_SUBJECT;
  }
  /* Readable submission time in the Philippines */
  function stamp() {
    try {
      return new Date().toLocaleString("en-PH", {
        timeZone: "Asia/Manila",
        dateStyle: "medium",
        timeStyle: "short",
      });
    } catch (e) {
      return new Date().toString();
    }
  }

  /* Where the form is sent. Returns null when nothing is configured. */
  function destination() {
    var ejs = CONTACT;
    if (
      String(CONTACT.provider || "")
        .toLowerCase()
        .trim() === "emailjs" &&
      ejs.serviceId &&
      ejs.templateId &&
      ejs.publicKey
    ) {
      return {
        url: "https://api.emailjs.com/api/v1.0/email/send",
        body: function (d, base) {
          return {
            service_id: String(ejs.serviceId).trim(),
            template_id: String(ejs.templateId).trim(),
            user_id: String(ejs.publicKey).trim(),
            template_params: {
              name: base.name,
              email: base.email,
              subject: base.subject,
              message: base.message,
              submitted_at: base.submitted_at,
              reply_to: base.email,
              email_subject: emailSubject(d.subject),
            },
          };
        },
      };
    }
    var key = String(CONTACT.formKey || "").trim();
    var provider = String(CONTACT.provider || "")
      .toLowerCase()
      .trim();
    if (provider === "formsubmit" && isEmail(key)) {
      return {
        url: "https://formsubmit.co/ajax/" + key,
        body: function (d, base) {
          return Object.assign(base, {
            _subject: emailSubject(d.subject),
            _replyto: d.email,
            _template: "table",
            _captcha: "false",
          });
        },
      };
    }
    var custom = String(CONTACT.formEndpoint || "").trim();
    if (/^https:\/\//i.test(custom))
      return {
        url: custom,
        body: function (d, base) {
          return base;
        },
      };
    return null;
  }
  var dest = destination();

  /* ---------- 1. Contact channels ---------- */
  var email = isEmail(CONTACT.email) ? CONTACT.email.trim() : "";
  document.querySelectorAll(".ct-card[data-key]").forEach(function (card) {
    var key = card.getAttribute("data-key");
    var link = card.querySelector(".ct-card__link");
    var out = card.querySelector(".ct-card__value");
    var href = "",
      shown = "";
    if (key === "email") {
      if (email) {
        href = "mailto:" + email;
        shown = email;
      }
    } else {
      href = webUrl(CONTACT[key]);
      shown = href.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
    }
    if (!href) return;
    link.href = href;
    link.removeAttribute("aria-disabled");
    if (key !== "email") {
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      var vh = document.createElement("span");
      vh.className = "ct-vh";
      vh.textContent = " (opens in a new tab)";
      link.appendChild(vh);
    }
    out.textContent = shown;
    card.classList.remove("is-empty");
    var copy = card.querySelector(".ct-copy");
    if (copy) copy.hidden = false;
  });

  var copyBtn = document.querySelector(".ct-copy");
  if (copyBtn && email) {
    copyBtn.addEventListener("click", function () {
      function done() {
        copyBtn.classList.add("is-done");
        copyBtn.setAttribute("aria-label", "Email address copied");
        setTimeout(function () {
          copyBtn.classList.remove("is-done");
          copyBtn.setAttribute("aria-label", "Copy email address");
        }, 2000);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(email).then(done, function () {});
      } else {
        var t = document.createElement("textarea");
        t.value = email;
        t.style.position = "fixed";
        t.style.opacity = "0";
        document.body.appendChild(t);
        t.select();
        try {
          document.execCommand("copy");
          done();
        } catch (e) {}
        document.body.removeChild(t);
      }
    });
  }

  /* ---------- 2. Form ---------- */
  var form = document.getElementById("ct-form");
  if (!form) return;
  var status = document.getElementById("ct-status");
  var notice = document.getElementById("ct-notice");
  var send = form.querySelector(".ct-send");
  var sendLabel = form.querySelector(".ct-send__label");
  var counter = document.getElementById("ct-count");
  var fields = ["name", "email", "subject", "message"].map(function (n) {
    return {
      name: n,
      el: form.elements[n],
      err: document.getElementById("ct-" + n + "-e"),
      touched: false,
    };
  });
  var busy = false;

  if (notice) notice.hidden = !!dest;

  /* Only what is genuinely needed is required. Subject is optional. */
  function check(f) {
    var v = f.el.value.trim();
    if (f.name === "name") {
      if (!v) return "Please enter your name.";
      if (v.length > LIMITS.name)
        return "Please keep your name under " + LIMITS.name + " characters.";
    } else if (f.name === "email") {
      if (!v) return "Please enter your email address.";
      if (!isEmail(v))
        return "Please enter a valid email address, such as name@example.com.";
      if (v.length > LIMITS.email)
        return (
          "Please keep your email address under " +
          LIMITS.email +
          " characters."
        );
    } else if (f.name === "subject") {
      if (v.length > LIMITS.subject)
        return (
          "Please keep the subject under " + LIMITS.subject + " characters."
        );
    } else if (f.name === "message") {
      if (!v) return "Please write a message.";
      if (v.length > LIMITS.message)
        return (
          "Please keep your message under " + LIMITS.message + " characters."
        );
    }
    return "";
  }
  function show(f) {
    var msg = check(f);
    f.err.textContent = msg;
    if (msg) f.el.setAttribute("aria-invalid", "true");
    else f.el.removeAttribute("aria-invalid");
    return !msg;
  }
  function updateCount() {
    counter.textContent =
      form.elements.message.value.length + " / " + LIMITS.message;
  }
  function say(kind, html) {
    status.className = "ct-status is-on is-" + kind;
    status.innerHTML = html;
    status.setAttribute("role", kind === "error" ? "alert" : "status");
  }
  function clearStatus() {
    status.className = "ct-status";
    status.textContent = "";
  }
  function setBusy(on) {
    busy = on;
    form.classList.toggle("is-busy", on);
    form.setAttribute("aria-busy", String(on));
    send.disabled = on;
    sendLabel.textContent = on ? "Sending…" : "Send message";
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      }[c];
    });
  }
  function resetForm() {
    form.reset();
    fields.forEach(function (f) {
      f.touched = false;
      f.err.textContent = "";
      f.el.removeAttribute("aria-invalid");
    });
    updateCount();
  }

  fields.forEach(function (f) {
    f.el.addEventListener("blur", function () {
      f.touched = true;
      if (f.el.value.trim() || f.err.textContent) show(f);
    });
    f.el.addEventListener("input", function () {
      if (f.name === "message") updateCount();
      if (f.touched || f.err.textContent) show(f);
    });
  });
  updateCount();

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    if (busy) return; // prevents duplicate submissions while a request is running
    if (form.elements._gotcha && form.elements._gotcha.value) return; // honeypot: ignore bots
    clearStatus();

    var firstBad = null;
    fields.forEach(function (f) {
      f.touched = true;
      if (!show(f) && !firstBad) firstBad = f;
    });
    if (firstBad) {
      firstBad.el.focus();
      say("error", "Please fix the highlighted fields and try again.");
      return;
    }

    var data = {
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      subject: form.elements.subject.value.trim(),
      message: form.elements.message.value.trim(),
    };

    if (!dest) {
      var html =
        "This form is not connected to a delivery service yet, so nothing was sent.";
      if (email) {
        var mail =
          "mailto:" +
          email +
          "?subject=" +
          encodeURIComponent(emailSubject(data.subject)) +
          "&body=" +
          encodeURIComponent(
            data.message + "\n\n" + data.name + "\n" + data.email,
          );
        html +=
          ' You can <a href="' +
          esc(mail) +
          '">open your email app with this message ready</a> instead.';
      }
      say("info", html);
      return;
    }

    setBusy(true);
    say("info", "Sending your message…");

    var payload = dest.body(data, {
      name: data.name,
      email: data.email,
      subject: data.subject || "No subject provided",
      message: data.message,
      submitted_at: stamp(),
    });

    var ctrl =
      typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (ctrl) ctrl.abort();
    }, REQUEST_TIMEOUT_MS);

    fetch(dest.url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: ctrl ? ctrl.signal : undefined,
    })
      .then(function (res) {
        return res
          .json()
          .catch(function () {
            return null;
          })
          .then(function (j) {
            var rejected = j && (j.success === false || j.success === "false");
            if (res.ok && !rejected) {
              say("success", "Thank you. Your message has been sent.");
              resetForm(); // only cleared after confirmed delivery
              return;
            }
            var detail =
              j &&
              ((j.errors &&
                j.errors
                  .map(function (x) {
                    return x.message;
                  })
                  .join(" ")) ||
                j.message);
            say(
              "error",
              esc(
                detail ||
                  "Your message could not be sent. Please try again in a moment.",
              ),
            );
          });
      })
      .catch(function (err) {
        if (err && err.name === "AbortError") {
          say(
            "error",
            "The request took too long. Please check your connection and try again.",
          );
        } else {
          say(
            "error",
            "Your message could not be sent. Please check your connection and try again.",
          );
        }
      })
      .then(function () {
        clearTimeout(timer);
        setBusy(false); // button restored after the request finishes
      });
  });
})();
