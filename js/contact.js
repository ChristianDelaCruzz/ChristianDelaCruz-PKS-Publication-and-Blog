(function () {
  "use strict";

  /* ======================= EDIT THIS BLOCK =======================
     Leave a value empty ('') until you have it; the page shows
     "Not yet added" and nothing is faked.

     email / linkedin / github / facebook   your public details

     To make the form SEND messages, pick ONE service, create a free
     account there, then set provider and formKey:

       provider: 'formspree'   formKey: the form ID, the part after /f/
                               in https://formspree.io/f/xxxxxxxx
       provider: 'web3forms'   formKey: your Access Key (shown by the
                               service after you enter your email)
       provider: 'formsubmit'  formKey: the email address that should
                               receive the messages (no account needed,
                               but that address becomes visible in the
                               page source)

     These values are PUBLIC by design and safe in frontend code.
     Never put a password or a private/secret key here.

     Using another service? Leave provider empty and put its full
     https:// endpoint in formEndpoint instead.
     ================================================================ */
  var CONTACT = {
    email: "christian.delacruz201@gmail.com",
    linkedin: "https://www.linkedin.com/in/christian-dela-cruz-943346408/",
    github: "https://github.com/ChristianDelaCruzz",
    facebook: "https://www.facebook.com/christian.delacruz201",
    provider: "formsubmit",
    formKey: "christian.delacruz201@gmail.com",
    formEndpoint: "",
  };

  var LIMITS = { name: 80, email: 120, subject: 120, message: 1000 };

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

  /* Where the form is sent. Returns null when nothing is configured. */
  function destination() {
    var key = String(CONTACT.formKey || "").trim();
    var provider = String(CONTACT.provider || "")
      .toLowerCase()
      .trim();
    if (provider === "formspree" && /^[A-Za-z0-9]+$/.test(key)) {
      return {
        url: "https://formspree.io/f/" + key,
        extra: function () {
          return {};
        },
      };
    }
    if (provider === "web3forms" && /^[A-Za-z0-9-]+$/.test(key)) {
      return {
        url: "https://api.web3forms.com/submit",
        extra: function () {
          return { access_key: key, from_name: "Portfolio contact form" };
        },
      };
    }
    if (provider === "formsubmit" && isEmail(key)) {
      return {
        url: "https://formsubmit.co/ajax/" + key,
        extra: function (d) {
          return { _subject: d.subject, _captcha: "false" };
        },
      };
    }
    var custom = String(CONTACT.formEndpoint || "").trim();
    if (/^https:\/\//i.test(custom))
      return {
        url: custom,
        extra: function () {
          return {};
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
    if (!href) return; // stays as a clear "Not yet added" placeholder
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

  function check(f) {
    var v = f.el.value.trim();
    if (f.name === "name") {
      if (!v) return "Please enter your name.";
      if (v.length < 2) return "Your name should be at least 2 characters.";
    } else if (f.name === "email") {
      if (!v) return "Please enter your email address.";
      if (!isEmail(v))
        return "Please enter a valid email address, such as name@example.com.";
    } else if (f.name === "subject") {
      if (!v) return "Please add a subject.";
      if (v.length < 3) return "The subject should be at least 3 characters.";
    } else if (f.name === "message") {
      if (!v) return "Please write a message.";
      if (v.length < 10)
        return "Your message should be at least 10 characters.";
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
    var n = form.elements.message.value.length;
    counter.textContent = n + " / " + LIMITS.message;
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
    if (busy) return;
    if (form.elements._gotcha && form.elements._gotcha.value) return; // spam bot: do nothing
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

    // No delivery service connected: say so honestly. Never pretend a message was sent.
    if (!dest) {
      var html =
        "This form is not connected to a delivery service yet, so nothing was sent.";
      if (email) {
        var mail =
          "mailto:" +
          email +
          "?subject=" +
          encodeURIComponent(data.subject) +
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
    var payload = Object.assign({}, data, dest.extra(data));
    fetch(dest.url, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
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
              say("success", "Thank you. Your message was sent.");
              form.reset();
              fields.forEach(function (f) {
                f.touched = false;
                f.err.textContent = "";
                f.el.removeAttribute("aria-invalid");
              });
              updateCount();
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
      .catch(function () {
        say(
          "error",
          "Your message could not be sent. Please check your connection and try again.",
        );
      })
      .then(function () {
        setBusy(false);
      });
  });
})();
