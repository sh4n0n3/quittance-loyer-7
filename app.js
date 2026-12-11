const STORAGE_VALID_COUNT_KEY = "quittance_valid_password_count";
const STORAGE_SAVED_PASSWORD_KEY = "quittance_saved_password";
const REQUIRED_VALID_ATTEMPTS_FOR_STORAGE = 3;

function getValidPasswordCount() {
  const raw = Number(localStorage.getItem(STORAGE_VALID_COUNT_KEY) || "0");
  return Number.isFinite(raw) && raw > 0 ? Math.floor(raw) : 0;
}

function recordValidPassword(password) {
  const nextCount = getValidPasswordCount() + 1;
  localStorage.setItem(STORAGE_VALID_COUNT_KEY, String(nextCount));
  if (nextCount >= REQUIRED_VALID_ATTEMPTS_FOR_STORAGE) {
    localStorage.setItem(STORAGE_SAVED_PASSWORD_KEY, password);
  }
}

async function verifyPasswordOnServer(password) {
  const res = await fetch("/api/auth", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "same-origin",
    body: JSON.stringify({ password }),
  });
  return res.ok;
}

async function checkActiveSession() {
  try {
    const res = await fetch("/api/session", {
      method: "GET",
      credentials: "same-origin",
    });
    return res.ok;
  } catch {
    return false;
  }
}

function mountGeneratorApp() {
  const appContainer = document.querySelector("#root .app");
  if (!appContainer) return;

  // 1. LOGEMENTS ET COLOCATAIRES STATIQUES (injectés uniquement après authentification)
  const LOGEMENTS = [
    {
      id: "mermoz",
      label: "4 RUE DE L’UKRAINE 31100 TOULOUSE, RES. FLORE II, BAT. F, APP. 338",
      adressePdf: "4 RUE DE L’UKRAINE 31100 TOULOUSE, RES. FLORE II, BAT. F, APP. 338",
    },
    {
      id: "fronton",
      label: "125 AVENUE DE FRONTON 31200 TOULOUSE, RES. Le Floréal, BAT. B, APP. 18",
      adressePdf: "125 AVENUE DE FRONTON 31200 TOULOUSE, RES. Le Floréal, BAT. B, APP. 18",
    },
    {
      id: "Logement_3",
      label: "Logement_3",
      adressePdf: "Logemetnt_3",
    },
  ];

  const COLOCATAIRES = [
    // Coloc Mermoz
    { id: "2", logementId: "mermoz", nom: "Mr. Dilshard Mohamed SALY (parti 281226)", chambre: "Chambre 2" },
    { id: "3", logementId: "mermoz", nom: "Mme Camille HERRERA", chambre: "Chambre 1" },
    { id: "4", logementId: "mermoz", nom: "Mr. Melas Mahudo KOTIN", chambre: "Chambre 4" },
    { id: "5", logementId: "mermoz", nom: "Mr. Olajide Ziqrulahi LATEEF", chambre: "Chambre 3" },

    // Coloc Fronton
    { id: "7", logementId: "fronton", nom: "Mme. Naomi PAREDES", chambre: "Chambre 1" },
    { id: "8", logementId: "fronton", nom: "Mr. Teddy Jean SARKIS", chambre: "Chambre 2" },
    { id: "9", logementId: "fronton", nom: "Mme. Toni Elisabeth KUMMERMEHR", chambre: "Chambre 3" },
    { id: "10", logementId: "fronton", nom: "Mme. Naïs BRUNETTI", chambre: "Chambre 4" },
  ];

  const LOGO_DATA_URL = "";
  const SIGNATURE_DATA_URL = "";

  const JOURS = Array.from({ length: 31 }, (_, idx) => String(idx + 1));

  const MOIS = [
    "Janvier",
    "Février",
    "Mars",
    "Avril",
    "Mai",
    "Juin",
    "Juillet",
    "Août",
    "Septembre",
    "Octobre",
    "Novembre",
    "Décembre",
  ];

  const MOIS_NUMERO = new Map([
    ["Janvier", "01"],
    ["Février", "02"],
    ["Mars", "03"],
    ["Avril", "04"],
    ["Mai", "05"],
    ["Juin", "06"],
    ["Juillet", "07"],
    ["Août", "08"],
    ["Septembre", "09"],
    ["Octobre", "10"],
    ["Novembre", "11"],
    ["Décembre", "12"],
  ]);

  appContainer.innerHTML = `
    <div class="form-container">
      <h1>Génération de Quittance de Loyer</h1>
      <div id="error-message" class="error-message" role="alert" hidden></div>

      <form id="quittance-form" novalidate>
        <div class="form-group">
          <label for="logement">Logement <span class="tip" data-tip="Déduit de ?locataire de l'url (ou choix dans la liste)." tabindex="0">ⓘ</span></label>
          <select id="logement" name="logement" required></select>
        </div>

        <div class="form-group">
          <label for="locataire">Locataire <span class="tip" data-tip="?locataire dans l'url (ou choix dans la liste)." tabindex="0">ⓘ</span></label>
          <select id="locataire" name="locataire" required></select>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="jour">Jour du virement <span class="tip" data-tip="JJ de ?date dans l'url (ou choix dans la liste)." tabindex="0">ⓘ</span></label>
            <select id="jour" name="jour" required></select>
          </div>

          <div class="form-group">
            <label for="moisVirement">Mois du virement <span class="tip" data-tip="MM de ?date dans l'url (ou choix dans la liste)." tabindex="0">ⓘ</span></label>
            <select id="moisVirement" name="moisVirement" required></select>
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="moisQuittance">Mois de la quittance <span class="tip" data-tip="idem MM du virement (ou liste)." tabindex="0">ⓘ</span></label>
            <select id="moisQuittance" name="moisQuittance" required></select>
          </div>

          <div class="form-group">
            <label for="anneeQuittance">Année de la quittance <span class="tip" data-tip="idem AAAA du virement (ou liste)." tabindex="0">ⓘ</span></label>
            <input type="text" id="anneeQuittance" name="anneeQuittance" required />
          </div>
        </div>

        <div class="form-row">
          <div class="form-group">
            <label for="loyerTotal">Loyer total (charges comprises) <span class="tip" data-tip="?montant de l'url (et modifiable)." tabindex="0">ⓘ</span></label>
            <input type="number" id="loyerTotal" name="loyerTotal" value="500" min="1" step="1" required />
          </div>

          <div class="form-group">
            <label for="charges">Montant des charges <span class="tip" data-tip="Fixé à 95€ (et modifiable)." tabindex="0">ⓘ</span></label>
            <input type="number" id="charges" name="charges" value="95" min="0" step="1" required />
          </div>
        </div>

        <button type="submit" id="submit-button" class="submit-button">
          Générer la quittance (PDF)
        </button>
      </form>
    </div>
  `;

  function getJsPDFConstructor() {
    if (window.jspdf && typeof window.jspdf.jsPDF === "function") {
      return window.jspdf.jsPDF;
    }
    if (typeof window.jsPDF === "function") {
      return window.jsPDF;
    }
    throw new Error("La bibliothèque jsPDF n'est pas chargée");
  }

  function pxToMm(px) {
    return (px * 25.4) / 96;
  }

  function ajouterTexteDecoupe(doc, texte, x, y, maxWidth, lineHeight) {
    const lignes = doc.splitTextToSize(texte, maxWidth);
    lignes.forEach((ligne, idx) => {
      doc.text(ligne, x, y + idx * lineHeight);
    });
    return y + lineHeight * lignes.length;
  }

  async function genererQuittancePdf(data) {
    const jsPDF = getJsPDFConstructor();
    const doc = new jsPDF({
      orientation: "portrait",
      unit: "mm",
      format: "a4",
    });

    const pageWidth = doc.internal.pageSize.getWidth();
    const marginX = 16;
    const gapY = 6;
    const lineHeight = 7;
    let cursorY = 15;

    const advanceY = (height) => (cursorY += height + gapY);
    const centerX = (x, width) => x + width / 2;

    const bailleurWidth = 75;
    const bailleurHeight = 50;
    const bailleurX = pageWidth - marginX - bailleurWidth;
    const headerBoxHeight = 6;

    doc.setLineWidth(0.2);
    doc.rect(bailleurX, cursorY, bailleurWidth, bailleurHeight);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text("Bailleur", centerX(bailleurX, bailleurWidth), cursorY + 5, { align: "center" });

    const bailleurHeaderLineY = cursorY + headerBoxHeight + 1;
    doc.setLineWidth(0.2);
    doc.line(bailleurX, bailleurHeaderLineY, bailleurX + bailleurWidth, bailleurHeaderLineY);
    doc.setLineWidth(0.2);

    let logoRenderedHeight = 0;
    if (LOGO_DATA_URL) {
      const natW = pxToMm(193);
      const natH = pxToMm(91);
      const maxW = bailleurWidth - 10;
      const maxH = bailleurHeight - headerBoxHeight - 12;
      const scale = Math.min(maxW / natW, maxH / natH) * 0 + 1;
      const drawW = natW * scale;
      const drawH = natH * scale;
      const drawX = bailleurX + (bailleurWidth - drawW) / 2;
      const drawY = bailleurHeaderLineY + 3;
      doc.addImage(LOGO_DATA_URL, "PNG", drawX, drawY, drawW, drawH);
      logoRenderedHeight = drawH;
    }

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.text("SIRET 934 269 598 00017", centerX(bailleurX, bailleurWidth), bailleurHeaderLineY + logoRenderedHeight + 6, {
      align: "center",
    });
    doc.text(
      "21 RUE JEAN PALAPRAT 31000 TOULOUSE",
      centerX(bailleurX, bailleurWidth),
      bailleurHeaderLineY + logoRenderedHeight + 12,
      { align: "center", maxWidth: bailleurWidth - 4 }
    );

    advanceY(bailleurHeight);

    const minColocWidth = 60;
    const maxRightColocWidth = bailleurX - marginX - 4;
    const paddingColoc = 6;

    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    const colocTitle = "Colocataire Destinataire";
    const colocTitleWidth = doc.getTextWidth(colocTitle);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const colocLinesWidth = [
      String(data.locataire || ""),
      String(data.logement || ""),
      String(data.chambre || ""),
    ].map((txt) => doc.getTextWidth(txt || ""));
    const maxLineWidth = Math.max(...colocLinesWidth, 0);

    let colocWidth = Math.max(minColocWidth, Math.max(colocTitleWidth, maxLineWidth) + paddingColoc);
    if (colocWidth > maxRightColocWidth) colocWidth = maxRightColocWidth;
    const maxPageColocWidth = pageWidth - marginX * 2 - bailleurWidth - 4;
    if (colocWidth > maxPageColocWidth) colocWidth = maxPageColocWidth;

    const colocHeight = 45;
    const colocX = marginX;

    doc.rect(colocX, cursorY, colocWidth + 3, colocHeight);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(colocTitle, centerX(colocX, colocWidth), cursorY + 5, { align: "center" });

    const colocHeaderLineY = cursorY + headerBoxHeight + 1;
    doc.setLineWidth(0.2);
    doc.line(colocX, colocHeaderLineY, colocX + colocWidth + 3, colocHeaderLineY);
    doc.setLineWidth(0.2);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    let colocTextY = colocHeaderLineY + 4;
    const colocTextX = colocX + 3;
    const colocTextMaxWidth = colocWidth - 6;

    colocTextY = ajouterTexteDecoupe(doc, String(data.locataire || ""), colocTextX, colocTextY, colocTextMaxWidth, lineHeight);
    colocTextY = ajouterTexteDecoupe(doc, String(data.logement || ""), colocTextX, colocTextY, colocTextMaxWidth, lineHeight);
    doc.text(String(data.chambre || ""), colocTextX, colocTextY, { maxWidth: colocTextMaxWidth });

    advanceY(colocHeight);

    const bannerX = marginX;
    const bannerWidth = pageWidth - marginX * 2;
    const bannerHeight = 18;

    doc.rect(bannerX, cursorY, bannerWidth, bannerHeight);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(14);
    doc.text("QUITTANCE DE LOYER", centerX(bannerX, bannerWidth), cursorY + 7, { align: "center" });

    doc.setFontSize(11);
    const periodeLabel = `Loyer DU 1 ${data.moisQuittance} ${data.anneeQuittance} AU 31 ${data.moisQuittance} ${data.anneeQuittance}`;
    doc.text(periodeLabel, centerX(bannerX, bannerWidth), cursorY + 13, {
      align: "center",
      maxWidth: bannerWidth - 10,
    });

    advanceY(bannerHeight);

    const leftColWidth = 110;
    const rightColWidth = bannerWidth - leftColWidth;
    const bodyHeight = 105;

    doc.rect(bannerX, cursorY, leftColWidth, bodyHeight);
    doc.rect(bannerX + leftColWidth, cursorY, rightColWidth, bodyHeight);

    let leftY = cursorY + 10;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);

    const loyerTotal = Number(data.loyerTotal || 0);
    const charges = Number(data.charges || 0);
    const loyerNu = loyerTotal - charges;
    const dateVirement = `${data.jourVirement || ""} ${data.moisVirement || ""} ${data.anneeQuittance || ""}`;
    const dateDuJour = new Date().toLocaleDateString("fr-FR", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });

    doc.text(`Reçu de : ${data.locataire || ""}`, bannerX + 3, leftY);
    leftY += lineHeight;
    doc.text(`La somme de : ${loyerTotal.toFixed(2)} €`, bannerX + 3, leftY);
    leftY += lineHeight;
    doc.text(`Le : ${dateVirement}`, bannerX + 3, leftY);
    leftY += lineHeight;
    doc.text("Pour le loyer et les charges des locaux sis à :", bannerX + 3, leftY);
    leftY += lineHeight;
    leftY = ajouterTexteDecoupe(doc, String(data.logement || ""), bannerX + 3, leftY, leftColWidth - 6, lineHeight);
    doc.text(String(data.chambre || ""), bannerX + 3, leftY);
    leftY += lineHeight;
    doc.text(`En paiement du terme du mois de ${data.moisQuittance} ${data.anneeQuittance}`, bannerX + 3, leftY);
    leftY += lineHeight;
    doc.text(`Fait à Toulouse le ${dateDuJour}`, bannerX + 3, leftY);
    leftY += lineHeight;

    if (SIGNATURE_DATA_URL) {
      doc.addImage(SIGNATURE_DATA_URL, "JPEG", bannerX + 7, leftY - 6, 40, 21);
    }

    doc.text("Signature du bailleur :", bannerX + 3, leftY);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(7);
    doc.text("Représentant SCI CAPITALIS IMMOBILIER", bannerX + 8, leftY + 10);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    let rightY = cursorY + 10;
    const detailX = bannerX + leftColWidth + 3;

    doc.text("Détail", detailX, rightY);
    rightY += lineHeight;
    doc.text(`- Loyer nu : ${loyerNu.toFixed(2)} €`, detailX, rightY);
    rightY += lineHeight;
    doc.text(`- Charges : ${charges.toFixed(2)} €`, detailX, rightY);
    rightY += lineHeight;
    doc.text(`Montant total du terme : ${loyerTotal.toFixed(2)} €`, detailX, rightY);
    rightY += lineHeight;
    doc.text(`- Paiement locataire : ${loyerTotal.toFixed(2)} €`, detailX, rightY);
    rightY += lineHeight;
    doc.text("- Solde à payer : 0 €", detailX, rightY);

    advanceY(bodyHeight);

    doc.rect(bannerX, cursorY, bannerWidth, 18);
    doc.setFont("helvetica", "italic");
    doc.setFontSize(9);

    const mention1 = "Le paiement de la présente n'emporte pas présomption de paiement des termes antérieurs.";
    const mention2 = "Cette quittance ou ce reçu annule tous les reçus qui auraient pu être donnés.";

    doc.text(mention1, centerX(bannerX, bannerWidth), cursorY + 6, {
      align: "center",
      maxWidth: bannerWidth - 6,
    });
    doc.text(mention2, centerX(bannerX, bannerWidth), cursorY + 12, {
      align: "center",
      maxWidth: bannerWidth - 6,
    });

    const moisNum = MOIS_NUMERO.get(data.moisQuittance) || "01";
    const locataireSlug = (data.locataire || "locataire").replace(/[^a-zA-Z0-9]/g, "-");
    const filename = `quittance-${locataireSlug}-${data.anneeQuittance}-${moisNum}.pdf`;
    doc.save(filename);
  }

  function parserDatePaiement(dateStr) {
    if (!dateStr) return null;
    const match = dateStr.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!match) return null;

    const jourNum = Number(match[1]);
    const moisNum = Number(match[2]);
    const annee = match[3];

    if (jourNum < 1 || jourNum > 31 || moisNum < 1 || moisNum > 12) {
      return null;
    }

    return {
      jour: String(jourNum),
      moisNom: MOIS[moisNum - 1],
      annee,
    };
  }

  function appliquerParametresUrl({
    logementSelect,
    locataireSelect,
    jourSelect,
    moisVirementSelect,
    moisQuittanceSelect,
    anneeInput,
    loyerTotalInput,
    chargesInput,
    mettreAJourColocataires,
  }) {
    const params = new URLSearchParams(window.location.search);
    if ([...params.keys()].length === 0) return;

    const logementParam = params.get("logement");
    if (logementParam) {
      const logementTrouve = LOGEMENTS.find(
        (l) => l.id.toLowerCase() === logementParam.trim().toLowerCase() || l.label === logementParam.trim()
      );
      if (logementTrouve) {
        logementSelect.value = logementTrouve.id;
        mettreAJourColocataires(logementTrouve.id);
      }
    }

    const locataireParam = params.get("locataire");
    if (locataireParam) {
      const normaliser = (str) =>
        String(str || "")
          .normalize("NFD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .trim();

      const q = normaliser(locataireParam);
      const candidatsBase = logementSelect.value
        ? COLOCATAIRES.filter((c) => c.logementId === logementSelect.value)
        : COLOCATAIRES;

      const trouverDansListe = (liste) => {
        let match = liste.find(
          (c) => normaliser(c.id) === q || normaliser(c.nom) === q
        );
        if (match) return match;

        match = liste.find((c) => {
          const mots = normaliser(c.nom).split(/[^a-z0-9]+/).filter(Boolean);
          return mots.includes(q);
        });
        if (match) return match;

        if (q.length >= 3) {
          match = liste.find((c) => normaliser(c.nom).includes(q));
          if (match) return match;
        }

        return null;
      };

      let colocTrouve = trouverDansListe(candidatsBase);
      if (!colocTrouve && logementSelect.value) {
        colocTrouve = trouverDansListe(COLOCATAIRES);
      }

      if (colocTrouve) {
        if (logementSelect.value !== colocTrouve.logementId) {
          logementSelect.value = colocTrouve.logementId;
          mettreAJourColocataires(colocTrouve.logementId);
        }
        locataireSelect.value = String(colocTrouve.id);
      }
    }

    const dateParam = params.get("date") || params.get("datePaiement");
    const parsedDate = parserDatePaiement(dateParam);
    if (parsedDate) {
      jourSelect.value = parsedDate.jour;
      moisVirementSelect.value = parsedDate.moisNom;
      moisQuittanceSelect.value = parsedDate.moisNom;
      anneeInput.value = parsedDate.annee;
    }

    const montantParam = params.get("montant") ?? params.get("loyerTotal");
    if (montantParam !== null && montantParam.trim() !== "" && !Number.isNaN(Number(montantParam))) {
      loyerTotalInput.value = String(Number(montantParam));
    }

    const chargesParam = params.get("charges");
    if (chargesParam !== null && chargesParam.trim() !== "" && !Number.isNaN(Number(chargesParam))) {
      chargesInput.value = String(Number(chargesParam));
    }
  }

  const formEl = document.getElementById("quittance-form");
  const errorEl = document.getElementById("error-message");
  const logementSelect = document.getElementById("logement");
  const locataireSelect = document.getElementById("locataire");
  const jourSelect = document.getElementById("jour");
  const moisVirementSelect = document.getElementById("moisVirement");
  const moisQuittanceSelect = document.getElementById("moisQuittance");
  const anneeInput = document.getElementById("anneeQuittance");
  const loyerTotalInput = document.getElementById("loyerTotal");
  const chargesInput = document.getElementById("charges");
  const submitBtn = document.getElementById("submit-button");

  function setError(message) {
    if (message) {
      errorEl.textContent = message;
      errorEl.hidden = false;
    } else {
      errorEl.textContent = "";
      errorEl.hidden = true;
    }
  }

  function setLoading(isLoading) {
    submitBtn.disabled = isLoading;
    submitBtn.textContent = isLoading ? "Génération en cours..." : "Générer la quittance (PDF)";
  }

  function fillSelect(selectEl, options, getValue, getLabel, placeholder = "-- Sélectionner --") {
    selectEl.innerHTML = "";
    const emptyOpt = document.createElement("option");
    emptyOpt.value = "";
    emptyOpt.textContent = placeholder;
    selectEl.appendChild(emptyOpt);

    for (const item of options) {
      const opt = document.createElement("option");
      opt.value = getValue(item);
      opt.textContent = getLabel(item);
      selectEl.appendChild(opt);
    }
    selectEl.value = "";
  }

  function mettreAJourColocatairesPourLogement(logementId) {
    if (!logementId) {
      fillSelect(locataireSelect, [], () => "", () => "", "-- Choisir d'abord un logement --");
      return;
    }
    const filtres = COLOCATAIRES.filter((c) => c.logementId === logementId);
    fillSelect(
      locataireSelect,
      filtres,
      (c) => String(c.id),
      (c) => `${c.nom} (${c.chambre})`,
      "-- Sélectionner un locataire --"
    );
  }

  fillSelect(logementSelect, LOGEMENTS, (l) => l.id, (l) => l.label, "-- Sélectionner un logement --");
  mettreAJourColocatairesPourLogement("");

  fillSelect(jourSelect, JOURS, (x) => x, (x) => x, "-- Jour --");
  fillSelect(moisVirementSelect, MOIS, (x) => x, (x) => x, "-- Mois --");
  fillSelect(moisQuittanceSelect, MOIS, (x) => x, (x) => x, "-- Mois --");
  anneeInput.value = "";
  loyerTotalInput.value = "";

  logementSelect.addEventListener("change", () => {
    setError("");
    mettreAJourColocatairesPourLogement(logementSelect.value);
  });

  appliquerParametresUrl({
    logementSelect,
    locataireSelect,
    jourSelect,
    moisVirementSelect,
    moisQuittanceSelect,
    anneeInput,
    loyerTotalInput,
    chargesInput,
    mettreAJourColocataires: mettreAJourColocatairesPourLogement,
  });

  formEl.addEventListener("submit", async (event) => {
    event.preventDefault();
    setError("");

    const logementObj = LOGEMENTS.find((l) => l.id === logementSelect.value);
    const logementTexte = logementObj ? logementObj.adressePdf : "";
    const locataireId = locataireSelect.value;
    const jourVirement = jourSelect.value;
    const moisVirement = moisVirementSelect.value;
    const moisQuittance = moisQuittanceSelect.value;
    const anneeQuittance = anneeInput.value.trim();
    const loyerTotal = Number(loyerTotalInput.value);
    const charges = Number(chargesInput.value);

    if (!logementTexte || !locataireId || !jourVirement || !moisVirement || !moisQuittance || !anneeQuittance) {
      setError("Veuillez remplir tous les champs requis");
      return;
    }

    if (loyerTotal <= 0 || charges <= 0) {
      setError("Les montants doivent être positifs");
      return;
    }

    if (charges >= loyerTotal) {
      setError("Le montant des charges doit être inférieur au loyer total");
      return;
    }

    setLoading(true);
    try {
      const coloc = COLOCATAIRES.find((c) => String(c.id) === String(locataireId));
      if (!coloc) {
        throw new Error("Locataire non trouvé");
      }

      await genererQuittancePdf({
        locataire: coloc.nom,
        logement: logementTexte,
        jourVirement,
        moisVirement,
        moisQuittance,
        anneeQuittance,
        loyerTotal,
        charges,
        chambre: coloc.chambre,
      });
    } catch (err) {
      console.error("Erreur:", err);
      setError(err instanceof Error ? err.message : "Erreur lors de la génération du PDF");
    } finally {
      setLoading(false);
    }
  });
}

document.addEventListener("DOMContentLoaded", async () => {
  const authForm = document.getElementById("auth-form");
  const passwordInput = document.getElementById("access-password");
  const authSubmit = document.getElementById("auth-submit");
  const authError = document.getElementById("auth-error");

  function setAuthError(msg) {
    if (!authError) return;
    if (msg) {
      authError.textContent = msg;
      authError.hidden = false;
    } else {
      authError.textContent = "";
      authError.hidden = true;
    }
  }

  // 1) Vérifie si une session cookie valide existe déjà
  const hasSession = await checkActiveSession();
  if (hasSession) {
    mountGeneratorApp();
    return;
  }

  // 2) Si 3 mots de passe corrects ont déjà été validés, tente automatiquement avec le mot de passe enregistré
  const savedPassword = localStorage.getItem(STORAGE_SAVED_PASSWORD_KEY);
  if (savedPassword && getValidPasswordCount() >= REQUIRED_VALID_ATTEMPTS_FOR_STORAGE) {
    const okSaved = await verifyPasswordOnServer(savedPassword);
    if (okSaved) {
      mountGeneratorApp();
      return;
    }
  }

  if (!authForm || !passwordInput || !authSubmit) return;

  authForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    setAuthError("");

    const password = passwordInput.value;
    if (!password) {
      setAuthError("Veuillez saisir le mot de passe");
      return;
    }

    authSubmit.disabled = true;
    authSubmit.textContent = "Vérification...";

    try {
      const ok = await verifyPasswordOnServer(password);
      if (!ok) {
        setAuthError("Mot de passe incorrect");
        return;
      }

      recordValidPassword(password);
      mountGeneratorApp();
    } catch {
      setAuthError("Erreur de connexion au serveur");
    } finally {
      if (authSubmit) {
        authSubmit.disabled = false;
        authSubmit.textContent = "Déverrouiller";
      }
    }
  });
});
