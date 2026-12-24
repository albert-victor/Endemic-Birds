(function () {
  "use strict";

  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let playTimer = null;

  function wrapChar(ch, index) {
    const outer = document.createElement("span");
    outer.className = "kc";
    const inner = document.createElement("span");
    inner.className = "kc__i";
    inner.style.setProperty("--i", String(index));
    inner.textContent = ch;
    outer.appendChild(inner);
    return outer;
  }

  function splitHeroTitle(el) {
    if (!el?.hasAttribute("data-hero-split")) return;
    if (el.querySelector(".kc")) return;
    let n = 0;

    function walk(node) {
      [...node.childNodes].forEach((ch) => {
        if (ch.nodeType === 3) {
          const frag = document.createDocumentFragment();
          [...ch.nodeValue].forEach((c) => {
            if (c === " " || c === "\n") {
              frag.appendChild(document.createTextNode(c === "\n" ? " " : c));
              return;
            }
            frag.appendChild(wrapChar(c, n++));
          });
          node.replaceChild(frag, ch);
        } else if (ch.nodeType === 1) {
          walk(ch);
        }
      });
    }

    walk(el);
    el.classList.add("is-split", "is-split-chars");
  }

  function playTitleIn(title, lead) {
    if (!title) return;
    clearTimeout(playTimer);
    document.body.classList.remove("hx-hero-split-ready");
    title.classList.remove("is-in");
    lead?.classList.remove("is-lead-in");

    if (reduce) {
      title.classList.add("is-in");
      lead?.classList.add("is-lead-in");
      document.body.classList.add("hx-hero-split-ready");
      return;
    }

    playTimer = window.setTimeout(() => {
      title.classList.add("is-in");
      document.body.classList.add("hx-hero-split-ready");
      if (lead) {
        window.setTimeout(() => lead.classList.add("is-lead-in"), 520);
      }
    }, 340);

    window.setTimeout(() => {
      if (!title.classList.contains("is-in")) title.classList.add("is-in");
      if (lead && !lead.classList.contains("is-lead-in")) lead.classList.add("is-lead-in");
    }, 5000);
  }

  function afterCopyPaint(title, lead) {
    if (!title?.hasAttribute("data-hero-split")) return;
    document.body.classList.add("has-hero-split-motion");
    splitHeroTitle(title);
    playTitleIn(title, lead);
  }

  window.EndemicHeroSplit = { afterCopyPaint };
})();