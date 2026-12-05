const loginView = document.getElementById('login-view');
const appView = document.getElementById('app-view');
const loginForm = document.getElementById('login-form');
const loginError = document.getElementById('login-error');
const userEmailSpan = document.getElementById('user-email');
const userRoleSpan = document.getElementById('user-role');

const ROLE_CONFIG = {
    ETUDIANT: {
        tabs: ['catalogue', 'notes'],
        defaultTab: 'notes',
        showRecettes: false,
        catalogueWrite: false,
        noteSaisie: false,
        noteDelib: false
    },
    COMPTABLE: {
        tabs: ['dashboard', 'paiements'],
        defaultTab: 'paiements',
        showRecettes: true,
        catalogueWrite: false,
        noteSaisie: false,
        noteDelib: false
    },
    DIRECTEUR_ETUDES: {
        tabs: ['dashboard', 'catalogue', 'notes'],
        defaultTab: 'dashboard',
        showRecettes: false,
        catalogueWrite: false,
        noteSaisie: false,
        noteDelib: true
    },
    SCOLARITE: {
        tabs: ['dashboard', 'catalogue', 'inscriptions', 'notes'],
        defaultTab: 'inscriptions',
        showRecettes: false,
        catalogueWrite: true,
        noteSaisie: true,
        noteDelib: false
    }
};

function getUserRole() {
    return (localStorage.getItem('user_role') || '').replace(/^ROLE_/, '');
}

function getRoleConfig() {
    return ROLE_CONFIG[getUserRole()] || ROLE_CONFIG.ETUDIANT;
}

function setDisplay(elOrId, visible) {
    const el = typeof elOrId === 'string' ? document.getElementById(elOrId) : elOrId;
    if (el) el.style.display = visible ? '' : 'none';
}

function appliquerPermissionsRole() {
    const cfg = getRoleConfig();

    // Onglets de navigation
    document.querySelectorAll('.tab-btn').forEach(btn => {
        setDisplay(btn, cfg.tabs.includes(btn.dataset.tab));
    });

    // Dashboard : carte Recettes totales (visible uniquement pour COMPTABLE)
    setDisplay('kpi-card-recettes', cfg.showRecettes);

    // Catalogue : formulaires de création & colonne Action (uniquement SCOLARITE)
    setDisplay('filiere-form', cfg.catalogueWrite);
    setDisplay('niveau-form', cfg.catalogueWrite);
    setDisplay('ue-form', cfg.catalogueWrite);
    setDisplay('th-filiere-action', cfg.catalogueWrite);

    // Notes : saisie (SCOLARITE) et délibération (DIRECTEUR_ETUDES)
    setDisplay('card-note-saisie', cfg.noteSaisie);
    setDisplay('card-note-delib', cfg.noteDelib);
    setDisplay('notes-actions-grid', cfg.noteSaisie || cfg.noteDelib);
}

const state = {
    filieres: [],
    niveaux: [],
    uePage: 0,
    ueTotalPages: 1,
    insPage: 0,
    insTotalPages: 1,
    etuPage: 0,
    etuTotalPages: 1
};

function fmtFcfa(val) {
    if (val === null || val === undefined) return '0 FCFA';
    return Number(val).toLocaleString('fr-FR') + ' FCFA';
}

function badgeClass(statut) {
    if (statut === 'SOLDEE' || statut === 'VALIDE' || statut === 'ADMIS') return 'badge ok';
    if (statut === 'EN_ATTENTE' || statut === 'EN_COURS') return 'badge warn';
    if (statut === 'NON_VALIDE' || statut === 'AJOURNE') return 'badge danger';
    return 'badge';
}

function setMsg(elId, text, isError = false) {
    const el = document.getElementById(elId);
    if (!el) return;
    el.textContent = text || '';
    el.className = 'status-msg' + (text ? (isError ? ' err' : ' ok') : '');
}

async function parseError(res) {
    try {
        const body = await res.json();
        if (body.message) return body.message;
        if (body.error) return body.error;
        if (typeof body === 'object') {
            return Object.entries(body).map(([k, v]) => `${k}: ${v}`).join(' | ');
        }
    } catch (_) { /* ignore */ }
    return `Erreur HTTP ${res.status}`;
}

async function apiFetch(url, options = {}) {
    const token = localStorage.getItem('jwt_token');
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(url, { ...options, headers });
    if (res.status === 401) {
        throw new Error('Session expirée ou non authentifié (401).');
    }
    if (res.status === 403) {
        throw new Error('Accès refusé pour votre rôle (403).');
    }
    if (!res.ok) {
        throw new Error(await parseError(res));
    }
    if (res.status === 204) return null;
    return res.json();
}

// ==================== AUTHENTIFICATION ====================
loginForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    loginError.textContent = '';

    const email = document.getElementById('email').value.trim();
    const motDePasse = document.getElementById('password').value;

    try {
        const res = await fetch('/api/auth/login', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email, motDePasse })
        });
        if (!res.ok) throw new Error('Identifiants incorrects.');

        const data = await res.json();
        localStorage.setItem('jwt_token', data.token);
        localStorage.setItem('user_email', data.email);
        localStorage.setItem('user_role', data.role || '');
        afficherApp();
    } catch (err) {
        loginError.textContent = err.message;
    }
});

document.getElementById('logout-btn').addEventListener('click', () => {
    localStorage.clear();
    appView.classList.add('hidden');
    loginView.classList.remove('hidden');
});

// ==================== NAVIGATION ONGLETS ====================
function activerOnglet(tabName) {
    const cfg = getRoleConfig();
    const role = getUserRole();
    const cible = cfg.tabs.includes(tabName) ? tabName : cfg.defaultTab;

    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === cible));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('hidden', p.id !== `tab-${cible}`));

    if (cible === 'dashboard' && role !== 'ETUDIANT') chargerDashboard();
    if (cible === 'catalogue') { chargerFilieres(); chargerNiveaux(); chargerUes(); }
    if (cible === 'inscriptions' && (role === 'SCOLARITE' || role === 'DIRECTEUR_ETUDES')) {
        chargerFilieres(); chargerNiveaux(); chargerInscriptions(); chargerEtudiants();
    }
    if (cible === 'paiements' && role === 'COMPTABLE') {
        chargerFilieres();
    }
    if (cible === 'notes') {
        if (cfg.noteSaisie) chargerUesSelect();
        if (role === 'SCOLARITE' || role === 'DIRECTEUR_ETUDES') chargerInscriptionsDatalist();
    }
}

document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => activerOnglet(btn.dataset.tab));
});

// ==================== 1. DASHBOARD ====================
async function chargerDashboard() {
    const msg = document.getElementById('dashboard-msg');
    msg.textContent = '';
    try {
        const s = await apiFetch('/api/dashboard');
        document.getElementById('kpi-etudiants').textContent = s.totalEtudiants ?? 0;
        document.getElementById('kpi-filieres').textContent = s.totalFilieres ?? 0;
        document.getElementById('kpi-inscriptions').textContent = s.totalInscriptions ?? 0;
        document.getElementById('kpi-recettes').textContent = fmtFcfa(s.totalRecettesFcfa);
        document.getElementById('kpi-attente').textContent = s.inscriptionsEnAttente ?? 0;
        document.getElementById('kpi-validees').textContent = s.inscriptionsValidees ?? 0;
        document.getElementById('kpi-soldees').textContent = s.inscriptionsSoldees ?? 0;
    } catch (err) {
        msg.textContent = err.message;
    }
}
document.getElementById('refresh-dashboard-btn').addEventListener('click', chargerDashboard);

// ==================== 2. CATALOGUE ====================
function remplirSelectFilieres() {
    const options = state.filieres.length
        ? state.filieres.map(f => `<option value="${f.id}">${f.code} — ${f.libelle}</option>`).join('')
        : '<option value="">Aucune filière</option>';
    ['ue-filiere', 'ins-filiere', 'impayes-filiere'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = options;
    });
}

function remplirSelectNiveaux() {
    const options = state.niveaux.length
        ? state.niveaux.map(n => `<option value="${n.id}">${n.code} — ${n.libelle} (${fmtFcfa(n.fraisScolarite)})</option>`).join('')
        : '<option value="">Aucun niveau</option>';
    ['ue-niveau', 'ins-niveau'].forEach(id => {
        const el = document.getElementById(id);
        if (el) el.innerHTML = options;
    });
}

async function chargerFilieres() {
    try {
        state.filieres = await apiFetch('/api/catalogue/filieres');
        remplirSelectFilieres();
        const canWrite = getRoleConfig().catalogueWrite;
        const tbody = document.getElementById('filieres-table');
        tbody.innerHTML = state.filieres.length
            ? state.filieres.map(f => `
                <tr>
                    <td>${f.id}</td>
                    <td><strong>${f.code}</strong></td>
                    <td>${f.libelle}</td>
                    ${canWrite ? `<td><button type="button" class="btn-danger" data-del-filiere="${f.id}">Supprimer</button></td>` : ''}
                </tr>`).join('')
            : `<tr><td colspan="${canWrite ? 4 : 3}" class="muted-label">Aucune filière enregistrée.</td></tr>`;

        tbody.querySelectorAll('[data-del-filiere]').forEach(btn => {
            btn.addEventListener('click', () => supprimerFiliere(btn.dataset.delFiliere));
        });
    } catch (err) {
        setMsg('filiere-msg', err.message, true);
    }
}

async function supprimerFiliere(id) {
    setMsg('filiere-msg', '');
    try {
        await apiFetch(`/api/catalogue/filieres/${id}`, { method: 'DELETE' });
        setMsg('filiere-msg', `Filière #${id} supprimée.`);
        chargerFilieres();
    } catch (err) {
        setMsg('filiere-msg', err.message, true);
    }
}

document.getElementById('filiere-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg('filiere-msg', '');
    try {
        await apiFetch('/api/catalogue/filieres', {
            method: 'POST',
            body: JSON.stringify({
                code: document.getElementById('filiere-code').value.trim(),
                libelle: document.getElementById('filiere-libelle').value.trim()
            })
        });
        e.target.reset();
        setMsg('filiere-msg', 'Filière ajoutée avec succès.');
        chargerFilieres();
    } catch (err) {
        setMsg('filiere-msg', err.message, true);
    }
});

async function chargerNiveaux() {
    try {
        state.niveaux = await apiFetch('/api/catalogue/niveaux');
        remplirSelectNiveaux();
        const tbody = document.getElementById('niveaux-table');
        tbody.innerHTML = state.niveaux.length
            ? state.niveaux.map(n => `
                <tr>
                    <td>${n.id}</td>
                    <td><strong>${n.code}</strong></td>
                    <td>${n.libelle}</td>
                    <td>${fmtFcfa(n.fraisScolarite)}</td>
                </tr>`).join('')
            : '<tr><td colspan="4" class="muted-label">Aucun niveau enregistré.</td></tr>';
    } catch (err) {
        setMsg('niveau-msg', err.message, true);
    }
}

document.getElementById('niveau-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg('niveau-msg', '');
    try {
        await apiFetch('/api/catalogue/niveaux', {
            method: 'POST',
            body: JSON.stringify({
                code: document.getElementById('niveau-code').value.trim(),
                libelle: document.getElementById('niveau-libelle').value.trim(),
                fraisScolarite: Number(document.getElementById('niveau-frais').value)
            })
        });
        e.target.reset();
        setMsg('niveau-msg', 'Niveau ajouté avec succès.');
        chargerNiveaux();
    } catch (err) {
        setMsg('niveau-msg', err.message, true);
    }
});

async function chargerUes() {
    const motCle = document.getElementById('ue-search').value.trim();
    const sort = document.getElementById('ue-sort').value;
    const params = new URLSearchParams({ page: state.uePage, size: 8, sort });
    if (motCle) params.set('motCle', motCle);

    try {
        const page = await apiFetch(`/api/catalogue/ues?${params.toString()}`);
        state.ueTotalPages = Math.max(page.totalPages || 1, 1);
        document.getElementById('ue-page-info').textContent = `Page ${state.uePage + 1} / ${state.ueTotalPages} (${page.totalElements} UE)`;
        document.getElementById('ue-prev').disabled = state.uePage <= 0;
        document.getElementById('ue-next').disabled = state.uePage >= state.ueTotalPages - 1;

        const tbody = document.getElementById('ues-table');
        tbody.innerHTML = page.content.length
            ? page.content.map(u => `
                <tr>
                    <td>${u.id}</td>
                    <td><strong>${u.codeUe}</strong></td>
                    <td>${u.libelle}</td>
                    <td>${u.credits}</td>
                    <td>${u.coefficient}</td>
                    <td><span class="badge">${u.semestre}</span></td>
                    <td>${u.filiere ? u.filiere.code : '—'}</td>
                    <td>${u.niveau ? u.niveau.code : '—'}</td>
                </tr>`).join('')
            : '<tr><td colspan="8" class="muted-label">Aucune UE trouvée.</td></tr>';
    } catch (err) {
        setMsg('ue-msg', err.message, true);
    }
}

document.getElementById('ue-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg('ue-msg', '');
    try {
        await apiFetch('/api/catalogue/ues', {
            method: 'POST',
            body: JSON.stringify({
                codeUe: document.getElementById('ue-code').value.trim(),
                libelle: document.getElementById('ue-libelle').value.trim(),
                credits: Number(document.getElementById('ue-credits').value),
                coefficient: Number(document.getElementById('ue-coeff').value),
                semestre: document.getElementById('ue-semestre').value,
                filiereId: Number(document.getElementById('ue-filiere').value),
                niveauId: Number(document.getElementById('ue-niveau').value)
            })
        });
        e.target.reset();
        document.getElementById('ue-credits').value = 4;
        document.getElementById('ue-coeff').value = 2;
        setMsg('ue-msg', 'UE créée avec succès.');
        state.uePage = 0;
        chargerUes();
    } catch (err) {
        setMsg('ue-msg', err.message, true);
    }
});

document.getElementById('ue-search-btn').addEventListener('click', () => { state.uePage = 0; chargerUes(); });
document.getElementById('ue-sort').addEventListener('change', () => { state.uePage = 0; chargerUes(); });
document.getElementById('ue-prev').addEventListener('click', () => { if (state.uePage > 0) { state.uePage--; chargerUes(); } });
document.getElementById('ue-next').addEventListener('click', () => { if (state.uePage < state.ueTotalPages - 1) { state.uePage++; chargerUes(); } });

// ==================== 3. INSCRIPTIONS & ÉTUDIANTS ====================
async function chargerInscriptionsDatalist() {
    const role = getUserRole();
    if (role !== 'SCOLARITE' && role !== 'DIRECTEUR_ETUDES') return;
    try {
        const page = await apiFetch('/api/inscriptions?page=0&size=50');
        const dl = document.getElementById('inscriptions-datalist');
        dl.innerHTML = page.content.map(i =>
            `<option value="${i.id}">${i.etudiant.matricule} — ${i.etudiant.nom} ${i.etudiant.prenom} (${i.filiere.code} / ${i.statut})</option>`
        ).join('');
    } catch (_) {
        // La saisie manuelle d'ID reste disponible
    }
}

async function chargerInscriptions() {
    const errEl = document.getElementById('inscriptions-list-msg');
    errEl.textContent = '';
    const annee = document.getElementById('ins-filter-annee').value.trim();
    const params = new URLSearchParams({ page: state.insPage, size: 8 });
    if (annee) params.set('annee', annee);

    try {
        const page = await apiFetch(`/api/inscriptions?${params.toString()}`);
        state.insTotalPages = Math.max(page.totalPages || 1, 1);
        document.getElementById('ins-page-info').textContent = `Page ${state.insPage + 1} / ${state.insTotalPages} (${page.totalElements})`;
        document.getElementById('ins-prev').disabled = state.insPage <= 0;
        document.getElementById('ins-next').disabled = state.insPage >= state.insTotalPages - 1;

        const tbody = document.getElementById('inscriptions-table');
        tbody.innerHTML = page.content.length
            ? page.content.map(i => `
                <tr>
                    <td><strong>#${i.id}</strong></td>
                    <td>${i.etudiant.matricule}</td>
                    <td>${i.etudiant.nom} ${i.etudiant.prenom}</td>
                    <td>${i.filiere.code} / ${i.niveau.code}</td>
                    <td>${i.anneeAcademique}</td>
                    <td>${fmtFcfa(i.montantTotal)}</td>
                    <td><span class="${badgeClass(i.statut)}">${i.statut}</span></td>
                </tr>`).join('')
            : '<tr><td colspan="7" class="muted-label">Aucune inscription trouvée.</td></tr>';

        chargerInscriptionsDatalist();
    } catch (err) {
        errEl.textContent = err.message;
    }
}

document.getElementById('inscription-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg('inscription-msg', '');
    try {
        const saved = await apiFetch('/api/inscriptions', {
            method: 'POST',
            body: JSON.stringify({
                nom: document.getElementById('ins-nom').value.trim(),
                prenom: document.getElementById('ins-prenom').value.trim(),
                dateNaissance: document.getElementById('ins-dob').value,
                telephone: document.getElementById('ins-tel').value.trim() || null,
                filiereId: Number(document.getElementById('ins-filiere').value),
                niveauId: Number(document.getElementById('ins-niveau').value),
                anneeAcademique: document.getElementById('ins-annee').value.trim()
            })
        });
        e.target.reset();
        document.getElementById('ins-annee').value = '2025-2026';
        setMsg('inscription-msg', `Inscription #${saved.id} créée — Matricule généré : ${saved.etudiant.matricule}`);
        state.insPage = 0;
        chargerInscriptions();
        chargerEtudiants();
    } catch (err) {
        setMsg('inscription-msg', err.message, true);
    }
});

document.getElementById('ins-filter-btn').addEventListener('click', () => { state.insPage = 0; chargerInscriptions(); });
document.getElementById('ins-prev').addEventListener('click', () => { if (state.insPage > 0) { state.insPage--; chargerInscriptions(); } });
document.getElementById('ins-next').addEventListener('click', () => { if (state.insPage < state.insTotalPages - 1) { state.insPage++; chargerInscriptions(); } });

async function chargerEtudiants() {
    const errEl = document.getElementById('etudiants-list-msg');
    errEl.textContent = '';
    const motCle = document.getElementById('etu-search').value.trim();
    const params = new URLSearchParams({ page: state.etuPage, size: 8 });
    if (motCle) params.set('motCle', motCle);

    try {
        const page = await apiFetch(`/api/inscriptions/etudiants?${params.toString()}`);
        state.etuTotalPages = Math.max(page.totalPages || 1, 1);
        document.getElementById('etu-page-info').textContent = `Page ${state.etuPage + 1} / ${state.etuTotalPages} (${page.totalElements})`;
        document.getElementById('etu-prev').disabled = state.etuPage <= 0;
        document.getElementById('etu-next').disabled = state.etuPage >= state.etuTotalPages - 1;

        const tbody = document.getElementById('etudiants-table');
        tbody.innerHTML = page.content.length
            ? page.content.map(e => `
                <tr>
                    <td>${e.id}</td>
                    <td><strong>${e.matricule}</strong></td>
                    <td>${e.nom} ${e.prenom}</td>
                    <td>${e.dateNaissance || '—'}</td>
                    <td>${e.telephone || '—'}</td>
                </tr>`).join('')
            : '<tr><td colspan="5" class="muted-label">Aucun étudiant trouvé.</td></tr>';
    } catch (err) {
        errEl.textContent = err.message;
    }
}

document.getElementById('etu-search-btn').addEventListener('click', () => { state.etuPage = 0; chargerEtudiants(); });
document.getElementById('etu-prev').addEventListener('click', () => { if (state.etuPage > 0) { state.etuPage--; chargerEtudiants(); } });
document.getElementById('etu-next').addEventListener('click', () => { if (state.etuPage < state.etuTotalPages - 1) { state.etuPage++; chargerEtudiants(); } });

// ==================== 4. PAIEMENTS ====================
document.getElementById('paiement-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg('paiement-msg', '');
    const receiptBox = document.getElementById('paiement-receipt');
    receiptBox.classList.add('hidden');

    try {
        const saved = await apiFetch('/api/paiements', {
            method: 'POST',
            body: JSON.stringify({
                inscriptionId: Number(document.getElementById('pay-inscription-id').value),
                montant: Number(document.getElementById('pay-montant').value),
                modePaiement: document.getElementById('pay-mode').value
            })
        });
        setMsg('paiement-msg', `Paiement enregistré avec succès (${saved.numeroRecu}).`);
        receiptBox.innerHTML = `
            <div class="result-grid">
                <div><span class="muted-label">Reçu :</span><br><strong>${saved.numeroRecu}</strong></div>
                <div><span class="muted-label">Montant :</span><br><strong>${fmtFcfa(saved.montant)}</strong></div>
                <div><span class="muted-label">Mode :</span><br><strong>${saved.modePaiement}</strong></div>
                <div><span class="muted-label">Nouveau statut :</span><br><span class="${badgeClass(saved.inscription?.statut)}">${saved.inscription?.statut || 'OK'}</span></div>
            </div>`;
        receiptBox.classList.remove('hidden');
        e.target.reset();
        if (document.getElementById('impayes-filiere').value) {
            chargerImpayes();
        }
    } catch (err) {
        setMsg('paiement-msg', err.message, true);
    }
});

async function chargerImpayes() {
    setMsg('impayes-msg', '');
    const filiereId = document.getElementById('impayes-filiere').value;
    if (!filiereId) return;

    try {
        const list = await apiFetch(`/api/paiements/impayes/filiere/${filiereId}`);
        const tbody = document.getElementById('impayes-table');
        tbody.innerHTML = list.length
            ? list.map(row => `
                <tr>
                    <td>#${row.inscriptionId}</td>
                    <td><strong>${row.matricule}</strong></td>
                    <td>${row.etudiant}</td>
                    <td>${fmtFcfa(row.dejaPaye)} / ${fmtFcfa(row.montantTotal)}</td>
                    <td><strong>${fmtFcfa(row.resteAPayer)}</strong></td>
                    <td><span class="${badgeClass(row.statut)}">${row.statut}</span></td>
                    <td><button type="button" class="btn-ghost small" data-fill-pay="${row.inscriptionId}" data-reste="${row.resteAPayer}">Payer</button></td>
                </tr>`).join('')
            : '<tr><td colspan="7" class="muted-label">Aucun impayé pour cette filière.</td></tr>';

        tbody.querySelectorAll('[data-fill-pay]').forEach(btn => {
            btn.addEventListener('click', () => {
                document.getElementById('pay-inscription-id').value = btn.dataset.fillPay;
                document.getElementById('pay-montant').value = btn.dataset.reste;
            });
        });
    } catch (err) {
        setMsg('impayes-msg', err.message, true);
    }
}
document.getElementById('impayes-load-btn').addEventListener('click', chargerImpayes);

// ==================== 5. NOTES, DÉLIBÉRATIONS & RELEVÉS ====================
async function chargerUesSelect() {
    try {
        const page = await apiFetch('/api/catalogue/ues?page=0&size=100&sort=codeUe,asc');
        const sel = document.getElementById('note-ue-id');
        sel.innerHTML = page.content.length
            ? page.content.map(u => `<option value="${u.id}">[${u.semestre}] ${u.codeUe} — ${u.libelle} (coeff ${u.coefficient})</option>`).join('')
            : '<option value="">Aucune UE disponible</option>';
    } catch (err) {
        setMsg('note-msg', err.message, true);
    }
}

document.getElementById('note-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg('note-msg', '');
    try {
        const saved = await apiFetch('/api/notes', {
            method: 'POST',
            body: JSON.stringify({
                inscriptionId: Number(document.getElementById('note-inscription-id').value),
                ueId: Number(document.getElementById('note-ue-id').value),
                noteCc: Number(document.getElementById('note-cc').value),
                noteExamen: Number(document.getElementById('note-examen').value)
            })
        });
        setMsg('note-msg', `Note enregistrée — Moyenne UE : ${saved.moyenneUe}/20 (${saved.statutValidation}).`);
    } catch (err) {
        setMsg('note-msg', err.message, true);
    }
});

document.getElementById('delib-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg('delib-msg', '');
    const box = document.getElementById('delib-result');
    box.classList.add('hidden');

    const inscriptionId = document.getElementById('delib-inscription-id').value;
    const semestre = document.getElementById('delib-semestre').value;

    try {
        const res = await apiFetch(`/api/notes/deliberer/${inscriptionId}/${semestre}`, { method: 'POST' });
        setMsg('delib-msg', 'Délibération effectuée avec succès.');
        box.innerHTML = `
            <div class="result-grid">
                <div><span class="muted-label">Matricule :</span><br><strong>${res.matricule}</strong></div>
                <div><span class="muted-label">Semestre :</span><br><strong>${res.semestre}</strong></div>
                <div><span class="muted-label">Moyenne :</span><br><strong>${res.moyenneSemestre} / 20</strong></div>
                <div><span class="muted-label">Crédits :</span><br><strong>${res.creditsAcquis} / ${res.creditsTotaux}</strong></div>
                <div><span class="muted-label">Décision :</span><br><span class="${badgeClass(res.decision)}">${res.decision}</span></div>
            </div>`;
        box.classList.remove('hidden');
    } catch (err) {
        setMsg('delib-msg', err.message, true);
    }
});

document.getElementById('releve-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    setMsg('releve-msg', '');
    const container = document.getElementById('releve-container');
    container.classList.add('hidden');

    const inscriptionId = document.getElementById('releve-inscription-id').value;
    const semestre = document.getElementById('releve-semestre').value;

    try {
        const r = await apiFetch(`/api/notes/releve/${inscriptionId}/${semestre}`);
        document.getElementById('releve-header').innerHTML = `
            <div class="result-grid">
                <div><span class="muted-label">Étudiant :</span><br><strong>${r.nom} ${r.prenom}</strong> (${r.matricule})</div>
                <div><span class="muted-label">Parcours :</span><br><strong>${r.filiere} — ${r.niveau}</strong></div>
                <div><span class="muted-label">Période :</span><br><strong>${r.anneeAcademique} / ${r.semestre}</strong></div>
                <div><span class="muted-label">Moyenne semestrielle :</span><br><strong>${r.moyenneSemestre} / 20</strong></div>
                <div><span class="muted-label">Crédits acquis :</span><br><strong>${r.creditsAcquis}</strong></div>
            </div>`;

        const tbody = document.getElementById('releve-table');
        tbody.innerHTML = r.notes && r.notes.length
            ? r.notes.map(n => `
                <tr>
                    <td><strong>${n.codeUe}</strong></td>
                    <td>${n.libelle}</td>
                    <td>${n.credits}</td>
                    <td>${n.coefficient}</td>
                    <td>${n.noteCc}</td>
                    <td>${n.noteExamen}</td>
                    <td><strong>${n.moyenneUe}</strong></td>
                    <td><span class="${badgeClass(n.statut)}">${n.statut}</span></td>
                </tr>`).join('')
            : '<tr><td colspan="8" class="muted-label">Aucune note enregistrée pour ce semestre.</td></tr>';

        container.classList.remove('hidden');
    } catch (err) {
        setMsg('releve-msg', err.message, true);
    }
});

// ==================== INITIALISATION ====================
function afficherApp() {
    const role = getUserRole();
    if (!role) {
        localStorage.clear();
        appView.classList.add('hidden');
        loginView.classList.remove('hidden');
        return;
    }
    userEmailSpan.textContent = localStorage.getItem('user_email');
    if (userRoleSpan) userRoleSpan.textContent = role;
    appliquerPermissionsRole();
    loginView.classList.add('hidden');
    appView.classList.remove('hidden');
    activerOnglet(getRoleConfig().defaultTab);
}

if (localStorage.getItem('jwt_token')) afficherApp();
