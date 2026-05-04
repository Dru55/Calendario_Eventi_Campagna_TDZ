import { useState, useEffect } from "react";

const SHEET_URL =
  "https://script.google.com/macros/s/AKfycbxuElElUM8Ki3GMP9tViegi8cBHkQw7UNhsZxgqOJcsIlWjAqzWeFN8tml04hQ7Chut/exec";

const PROVINCE = [
  "Agrigento",
  "Caltanissetta",
  "Catania",
  "Enna",
  "Messina",
  "Palermo",
  "Ragusa",
  "Siracusa",
  "Trapani",
];
const TARGET_PROV = 10;
const TARGET_TOT = 100;
const TOTAL_ORGS = 60;

const PROV_GRID = [
  { name: "Trapani", c: 1, r: 1, cs: 1, rs: 1 },
  { name: "Palermo", c: 2, r: 1, cs: 1, rs: 1 },
  { name: "Messina", c: 4, r: 1, cs: 1, rs: 1 },
  { name: "Agrigento", c: 1, r: 2, cs: 1, rs: 1 },
  { name: "Caltanissetta", c: 2, r: 2, cs: 1, rs: 1 },
  { name: "Enna", c: 3, r: 2, cs: 1, rs: 1 },
  { name: "Catania", c: 4, r: 2, cs: 1, rs: 1 },
  { name: "Ragusa", c: 2, r: 3, cs: 1, rs: 1 },
  { name: "Siracusa", c: 3, r: 3, cs: 2, rs: 1 },
];

function heatBg(count, max) {
  if (count === 0) return { bg: "#EDE5D8", fg: "#9A8C7E" };
  const t = Math.min(count / Math.max(max, 1), 1);
  if (t < 0.4) return { bg: "#F4A87A", fg: "#5C2A0A" };
  if (t < 0.75) return { bg: "#E06B30", fg: "#fff" };
  return { bg: "#B83218", fg: "#fff" };
}

const EMPTY = {
  org: "",
  provincia: "",
  comune: "",
  data: "",
  tipo: "",
  referente: "",
  contatto: "",
  note: "",
};

const css = `
  @import url('https://fonts.googleapis.com/css2?family=Syne:wght@400;500;600;700;800&display=swap');
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { font-family: 'Syne', sans-serif; }
  .tab { padding: 10px 18px; font-size: 12px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; border: none; background: transparent; cursor: pointer; border-bottom: 2px solid transparent; color: #9A8C7E; transition: all .15s; }
  .tab.on { color: #C13B24; border-bottom-color: #C13B24; }
  .tab:hover:not(.on) { color: #1A1210; }
  .card { background: #fff; border-radius: 10px; padding: 22px 24px; }
  .input { display:block; width:100%; border:1.5px solid #E0D8CE; border-radius:6px; padding:9px 12px; font-size:13px; font-family:'Syne',sans-serif; background:#FDFAF6; outline:none; transition:border .15s; }
  .input:focus { border-color: #C13B24; }
  .input.err { border-color: #C13B24; background:#FFF5F3; }
  .lbl { font-size:11px; font-weight:700; text-transform:uppercase; letter-spacing:.1em; color:#7A6E65; margin-bottom:5px; display:block; margin-top:18px; }
  .btn { background:#C13B24; color:#fff; border:none; border-radius:6px; padding:11px 26px; font-size:13px; font-weight:700; letter-spacing:.08em; text-transform:uppercase; cursor:pointer; transition:background .15s; font-family:'Syne',sans-serif; }
  .btn.sec { background:#fff; color:#C13B24; border:1.5px solid #C13B24; }
  .btn.sec:hover { background:#FFF5F3; }
  .btn:hover { background:#9B2E1A; }
  .btn:disabled { opacity:.5; cursor:not-allowed; }
  .badge { display:inline-block; padding:2px 9px; border-radius:20px; font-size:11px; font-weight:700; }
  .prow { background:#FDFAF6; border-radius:6px; padding:12px 16px; margin-bottom:8px; border-left:3px solid #E0D8CE; }
  .prow.fut { border-left-color:#C13B24; }
  .toast { position:fixed; bottom:20px; right:20px; background:#2D6A4F; color:#fff; padding:12px 22px; border-radius:8px; font-weight:700; font-size:13px; z-index:9999; animation: fadein .3s; }
  .toast.err { background:#C13B24; }
  @keyframes fadein { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
  .prov-cell { cursor:pointer; border-radius:8px; display:flex; flex-direction:column; align-items:center; justify-content:center; padding:10px 6px; border:2px solid transparent; transition:all .15s; min-height:72px; }
  .prov-cell:hover { transform:scale(1.04); box-shadow:0 3px 12px rgba(0,0,0,.12); }
  .prov-cell.sel { border-color:#C13B24; box-shadow:0 0 0 3px rgba(193,59,36,.18); }
  .progress { height:4px; border-radius:2px; background:#E0D8CE; margin-top:8px; overflow:hidden; }
  .progress-bar { height:4px; border-radius:2px; background:#C13B24; transition:width .4s; }
  th { text-align:left; padding:8px 10px; font-size:11px; text-transform:uppercase; letter-spacing:.08em; color:#9A8C7E; border-bottom:2px solid #E0D8CE; font-weight:700; }
  td { padding:10px 10px; font-size:13px; border-bottom:1px solid #F0E8DE; vertical-align:middle; }
  tr:hover td { background:#FDFAF6; }
  select.input { appearance:none; }
  .spinner { display:inline-block; width:14px; height:14px; border:2px solid #fff; border-top-color:transparent; border-radius:50%; animation:spin .7s linear infinite; vertical-align:middle; margin-right:6px; }
  @keyframes spin { to { transform: rotate(360deg); } }
`;

export default function App() {
  const [tab, setTab] = useState("registra");
  const [events, setEvents] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState(null);
  const [selProv, setSelProv] = useState(null);
  const [filterList, setFilterList] = useState("tutti");

  const showToast = (msg, err = false) => {
    setToast({ msg, err });
    setTimeout(() => setToast(null), 3500);
  };

  useEffect(() => {
    (async () => {
      try {
        const r = await fetch(SHEET_URL);
        const data = await r.json();
        if (Array.isArray(data)) setEvents(data);
      } catch {
        showToast("Errore caricamento dati. Riprova.", true);
      }
      setLoading(false);
    })();
  }, []);

  const validate = () => {
    const e = {};
    if (!form.org.trim()) e.org = true;
    if (!form.provincia) e.provincia = true;
    if (!form.comune.trim()) e.comune = true;
    if (!form.data) e.data = true;
    if (!form.tipo.trim()) e.tipo = true;
    if (!form.referente.trim()) e.referente = true;
    if (!form.contatto.trim()) e.contatto = true;
    return e;
  };

  const submit = async () => {
    const e = validate();
    if (Object.keys(e).length) {
      setErrors(e);
      return;
    }
    setSaving(true);
    const newEvent = {
      ...form,
      id: Date.now(),
      ts: new Date().toLocaleString("it-IT", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
    };
    try {
      await fetch(SHEET_URL, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newEvent),
      });
      setEvents((prev) => [...prev, newEvent]);
      setForm(EMPTY);
      setErrors({});
      showToast("✓ Evento registrato nel calendario condiviso!");
    } catch {
      showToast("Errore durante il salvataggio. Riprova.", true);
    }
    setSaving(false);
  };

  const today = new Date().toISOString().slice(0, 10);
  const byProv = Object.fromEntries(
    PROVINCE.map((p) => [p, events.filter((e) => e.provincia === p)])
  );
  const maxProv = Math.max(...Object.values(byProv).map((v) => v.length), 1);
  const orgs = [...new Set(events.map((e) => e.org))].sort();
  const orgCount = Object.fromEntries(
    orgs.map((o) => [o, events.filter((e) => e.org === o).length])
  );
  const covered = PROVINCE.filter((p) => byProv[p].length > 0).length;
  const upcoming30 = events.filter(
    (e) =>
      e.data >= today &&
      e.data <= new Date(Date.now() + 30 * 864e5).toISOString().slice(0, 10)
  ).length;

  const filteredEvs = (
    filterList === "futuri"
      ? events.filter((e) => e.data >= today)
      : filterList === "passati"
      ? events.filter((e) => e.data < today)
      : events
  ).sort((a, b) => a.data.localeCompare(b.data));

  const f = (k, v) => setForm((p) => ({ ...p, [k]: v }));

  if (loading)
    return (
      <div
        style={{
          background: "#F7F3EC",
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontFamily: "'Syne',sans-serif",
          color: "#9A8C7E",
          fontSize: 14,
        }}
      >
        <style>{css}</style>
        <div style={{ textAlign: "center" }}>
          <div
            style={{
              width: 32,
              height: 32,
              border: "3px solid #E0D8CE",
              borderTopColor: "#C13B24",
              borderRadius: "50%",
              animation: "spin .7s linear infinite",
              margin: "0 auto 12px",
            }}
          />
          Caricamento calendario…
        </div>
      </div>
    );

  return (
    <div
      style={{
        background: "#F7F3EC",
        minHeight: "100vh",
        fontFamily: "'Syne',sans-serif",
        color: "#1A1210",
      }}
    >
      <style>{css}</style>

      {/* HEADER */}
      <div
        style={{
          background: "#1F1F1F",
          color: "#fff",
          padding: "14px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
        }}
      >
        <div>
          <div
            style={{
              fontSize: 10,
              letterSpacing: ".18em",
              textTransform: "uppercase",
              opacity: 0.5,
              marginBottom: 2,
            }}
          >
            PattoxRestare · Campagna 2026
          </div>
          <div
            style={{ fontSize: 17, fontWeight: 800, letterSpacing: "-.01em" }}
          >
            Calendario eventi territoriali
          </div>
        </div>
        <div style={{ textAlign: "right" }}>
          <div
            style={{
              fontSize: 26,
              fontWeight: 800,
              color: "#E06B30",
              lineHeight: 1,
            }}
          >
            {events.length}
            <span style={{ fontSize: 12, fontWeight: 500, opacity: 0.6 }}>
              {" "}
              / {TARGET_TOT}
            </span>
          </div>
          <div
            style={{
              fontSize: 10,
              opacity: 0.4,
              textTransform: "uppercase",
              letterSpacing: ".1em",
            }}
          >
            eventi registrati
          </div>
        </div>
      </div>

      {/* TABS */}
      <div
        style={{
          background: "#fff",
          borderBottom: "1px solid #E0D8CE",
          paddingLeft: 16,
          display: "flex",
        }}
      >
        {[
          ["registra", "📋 Registra"],
          ["dashboard", "📊 Dashboard"],
          ["province", "🗺 Province"],
        ].map(([k, l]) => (
          <button
            key={k}
            className={`tab ${tab === k ? "on" : ""}`}
            onClick={() => setTab(k)}
          >
            {l}
          </button>
        ))}
      </div>

      <div
        style={{ maxWidth: 880, margin: "0 auto", padding: "16px 16px 40px" }}
      >
        {/* ── REGISTRA ── */}
        {tab === "registra" && (
          <div className="card" style={{ marginTop: 16 }}>
            <div style={{ marginBottom: 20 }}>
              <h2 style={{ fontSize: 17, fontWeight: 800 }}>
                Registra un nuovo evento
              </h2>
              <p style={{ fontSize: 13, color: "#9A8C7E", marginTop: 4 }}>
                Compila il form per aggiungere un incontro al calendario
                condiviso della campagna.
              </p>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: "0 24px",
              }}
            >
              {/* Organizzazione */}
              <div style={{ gridColumn: "1/-1" }}>
                <label className="lbl">Organizzazione *</label>
                <input
                  className={`input${errors.org ? " err" : ""}`}
                  placeholder="Nome dell'organizzazione aderente"
                  value={form.org}
                  onChange={(e) => f("org", e.target.value)}
                />
              </div>

              {/* Provincia */}
              <div>
                <label className="lbl">Provincia *</label>
                <select
                  className={`input${errors.provincia ? " err" : ""}`}
                  value={form.provincia}
                  onChange={(e) => f("provincia", e.target.value)}
                >
                  <option value="">— seleziona —</option>
                  {PROVINCE.map((p) => (
                    <option key={p}>{p}</option>
                  ))}
                </select>
              </div>

              {/* Comune */}
              <div>
                <label className="lbl">Comune *</label>
                <input
                  className={`input${errors.comune ? " err" : ""}`}
                  placeholder="Es. Caltanissetta"
                  value={form.comune}
                  onChange={(e) => f("comune", e.target.value)}
                />
              </div>

              {/* Data */}
              <div>
                <label className="lbl">Data *</label>
                <input
                  type="date"
                  className={`input${errors.data ? " err" : ""}`}
                  value={form.data}
                  onChange={(e) => f("data", e.target.value)}
                />
              </div>

              {/* Tipo di evento */}
              <div>
                <label className="lbl">Tipo di evento *</label>
                <input
                  className={`input${errors.tipo ? " err" : ""}`}
                  placeholder="Es. Assemblea, Festival..."
                  value={form.tipo}
                  onChange={(e) => f("tipo", e.target.value)}
                />
              </div>

              {/* Referente organizzativo — ora obbligatorio */}
              <div>
                <label className="lbl">Referente organizzativo *</label>
                <input
                  className={`input${errors.referente ? " err" : ""}`}
                  placeholder="Nome e cognome"
                  value={form.referente}
                  onChange={(e) => f("referente", e.target.value)}
                />
              </div>

              {/* Contatto — nuovo campo obbligatorio */}
              <div>
                <label className="lbl">Contatto *</label>
                <input
                  className={`input${errors.contatto ? " err" : ""}`}
                  placeholder="Numero di telefono"
                  value={form.contatto}
                  onChange={(e) => f("contatto", e.target.value)}
                />
              </div>

              {/* Note — non obbligatorio, con nuovo placeholder */}
              <div style={{ gridColumn: "1/-1" }}>
                <label className="lbl">Note</label>
                <textarea
                  className="input"
                  style={{ resize: "vertical", minHeight: 72 }}
                  placeholder="Di cosa hai bisogno per realizzarlo?"
                  value={form.note}
                  onChange={(e) => f("note", e.target.value)}
                />
              </div>
            </div>

            <div
              style={{
                marginTop: 22,
                display: "flex",
                alignItems: "center",
                gap: 14,
              }}
            >
              <button className="btn" onClick={submit} disabled={saving}>
                {saving ? (
                  <>
                    <span className="spinner" />
                    Salvataggio…
                  </>
                ) : (
                  "Registra evento"
                )}
              </button>
              {Object.keys(errors).length > 0 && (
                <span style={{ fontSize: 12, color: "#C13B24" }}>
                  Compila i campi obbligatori (*)
                </span>
              )}
            </div>
          </div>
        )}

        {/* ── DASHBOARD ── */}
        {tab === "dashboard" && (
          <div style={{ marginTop: 16 }}>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(4,1fr)",
                gap: 12,
                marginBottom: 16,
              }}
            >
              {[
                {
                  l: "eventi totali",
                  v: `${events.length} / ${TARGET_TOT}`,
                  pct: events.length / TARGET_TOT,
                },
                {
                  l: "province coperte",
                  v: `${covered} / 9`,
                  pct: covered / 9,
                },
                {
                  l: "organizzazioni attive",
                  v: `${orgs.length} / ${TOTAL_ORGS}`,
                  pct: orgs.length / TOTAL_ORGS,
                },
                { l: "prossimi 30 giorni", v: upcoming30, pct: null },
              ].map((s) => (
                <div
                  key={s.l}
                  className="card"
                  style={{ borderTop: "3px solid #C13B24" }}
                >
                  <div style={{ fontSize: 24, fontWeight: 800 }}>{s.v}</div>
                  <div
                    style={{
                      fontSize: 10,
                      color: "#9A8C7E",
                      textTransform: "uppercase",
                      letterSpacing: ".09em",
                      marginTop: 2,
                    }}
                  >
                    {s.l}
                  </div>
                  {s.pct !== null && (
                    <div className="progress">
                      <div
                        className="progress-bar"
                        style={{ width: `${Math.min(s.pct * 100, 100)}%` }}
                      />
                    </div>
                  )}
                </div>
              ))}
            </div>

            <div className="card" style={{ marginBottom: 14 }}>
              <h3
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: ".09em",
                  marginBottom: 12,
                }}
              >
                Organizzazioni attive — {orgs.length} su {TOTAL_ORGS}
              </h3>
              {orgs.length === 0 ? (
                <p style={{ color: "#9A8C7E", fontSize: 13 }}>
                  Nessuna organizzazione ha ancora registrato eventi.
                </p>
              ) : (
                <div
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 8,
                    marginBottom: 10,
                  }}
                >
                  {[...orgs]
                    .sort((a, b) => orgCount[b] - orgCount[a])
                    .map((o) => (
                      <div
                        key={o}
                        style={{
                          background: "#F7F3EC",
                          borderRadius: 20,
                          padding: "5px 14px",
                          fontSize: 12,
                          display: "flex",
                          alignItems: "center",
                          gap: 7,
                        }}
                      >
                        <span style={{ fontWeight: 600 }}>{o}</span>
                        <span
                          style={{
                            background: "#C13B24",
                            color: "#fff",
                            borderRadius: 20,
                            padding: "1px 8px",
                            fontSize: 11,
                            fontWeight: 800,
                          }}
                        >
                          {orgCount[o]}
                        </span>
                      </div>
                    ))}
                </div>
              )}
              <div style={{ fontSize: 12, color: "#9A8C7E", marginTop: 4 }}>
                ⚠ {TOTAL_ORGS - orgs.length} organizzazioni su {TOTAL_ORGS} non
                hanno ancora registrato nessun evento.
              </div>
            </div>

            <div className="card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginBottom: 14,
                }}
              >
                <h3
                  style={{
                    fontSize: 13,
                    fontWeight: 700,
                    textTransform: "uppercase",
                    letterSpacing: ".09em",
                  }}
                >
                  Lista eventi
                </h3>
                <div style={{ display: "flex", gap: 6 }}>
                  {[
                    ["tutti", "Tutti"],
                    ["futuri", "Futuri"],
                    ["passati", "Passati"],
                  ].map(([k, l]) => (
                    <button
                      key={k}
                      onClick={() => setFilterList(k)}
                      style={{
                        padding: "4px 12px",
                        fontSize: 11,
                        fontWeight: 700,
                        textTransform: "uppercase",
                        letterSpacing: ".06em",
                        borderRadius: 4,
                        border: `1.5px solid ${
                          filterList === k ? "#C13B24" : "#E0D8CE"
                        }`,
                        background: filterList === k ? "#C13B24" : "#fff",
                        color: filterList === k ? "#fff" : "#9A8C7E",
                        cursor: "pointer",
                      }}
                    >
                      {l}
                    </button>
                  ))}
                </div>
              </div>

              {filteredEvs.length === 0 ? (
                <p style={{ color: "#9A8C7E", fontSize: 13 }}>
                  Nessun evento in questo filtro.
                </p>
              ) : (
                filteredEvs.map((ev) => (
                  <div
                    className={`prow${ev.data >= today ? " fut" : ""}`}
                    key={ev.id}
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "flex-start",
                    }}
                  >
                    <div style={{ flex: 1 }}>
                      <div
                        style={{
                          display: "flex",
                          gap: 8,
                          alignItems: "center",
                          marginBottom: 4,
                          flexWrap: "wrap",
                        }}
                      >
                        <span style={{ fontWeight: 700, fontSize: 14 }}>
                          {ev.comune}, {ev.provincia}
                        </span>
                        <span
                          className="badge"
                          style={{ background: "#FEE8E2", color: "#C13B24" }}
                        >
                          {ev.tipo}
                        </span>
                        {ev.data < today && (
                          <span
                            className="badge"
                            style={{ background: "#F0EAE0", color: "#9A8C7E" }}
                          >
                            passato
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: 12, color: "#9A8C7E" }}>
                        <strong style={{ color: "#1A1210" }}>{ev.org}</strong>
                        {ev.referente && ` · ${ev.referente}`}
                        {ev.contatto && ` · ${ev.contatto}`}
                        {ev.note && ` · ${ev.note}`}
                      </div>
                    </div>
                    <div
                      style={{
                        textAlign: "right",
                        marginLeft: 14,
                        flexShrink: 0,
                      }}
                    >
                      <div style={{ fontWeight: 700, fontSize: 13 }}>
                        {ev.data}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ── PROVINCE ── */}
        {tab === "province" && (
          <div style={{ marginTop: 16 }}>
            <div className="card" style={{ marginBottom: 14 }}>
              <h3
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: ".09em",
                  marginBottom: 4,
                }}
              >
                Mappa copertura
              </h3>
              <p style={{ fontSize: 12, color: "#9A8C7E", marginBottom: 22 }}>
                Obiettivo minimo: 10 eventi per provincia · Clicca una provincia
                per il dettaglio
              </p>

              <div
                style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(4,1fr)",
                  gridTemplateRows: "repeat(3,80px)",
                  gap: 10,
                  maxWidth: 500,
                  margin: "0 auto 20px",
                }}
              >
                {[
                  { c: 3, r: 1 },
                  { c: 1, r: 3 },
                ].map((p, i) => (
                  <div
                    key={`ph${i}`}
                    style={{ gridColumn: `${p.c}`, gridRow: `${p.r}` }}
                  />
                ))}
                {PROV_GRID.map((p) => {
                  const cnt = byProv[p.name]?.length || 0;
                  const { bg, fg } = heatBg(cnt, maxProv);
                  const isSel = selProv === p.name;
                  return (
                    <div
                      key={p.name}
                      className={`prov-cell${isSel ? " sel" : ""}`}
                      style={{
                        gridColumn: `${p.c} / span ${p.cs}`,
                        gridRow: `${p.r} / span ${p.rs}`,
                        background: bg,
                        color: fg,
                      }}
                      onClick={() =>
                        setSelProv(selProv === p.name ? null : p.name)
                      }
                    >
                      <div
                        style={{
                          fontSize: 10,
                          fontWeight: 700,
                          textTransform: "uppercase",
                          letterSpacing: ".06em",
                          textAlign: "center",
                          lineHeight: 1.2,
                        }}
                      >
                        {p.name}
                      </div>
                      <div
                        style={{
                          fontSize: 22,
                          fontWeight: 800,
                          marginTop: 3,
                          lineHeight: 1,
                        }}
                      >
                        {cnt}
                      </div>
                      <div style={{ fontSize: 9, opacity: 0.75, marginTop: 2 }}>
                        {cnt >= TARGET_PROV
                          ? "✓"
                          : `mancano ${TARGET_PROV - cnt}`}
                      </div>
                    </div>
                  );
                })}
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  gap: 16,
                  fontSize: 11,
                  color: "#9A8C7E",
                  alignItems: "center",
                }}
              >
                {[
                  ["#EDE5D8", "0"],
                  ["#F4A87A", "1-3"],
                  ["#E06B30", "4-9"],
                  ["#B83218", "10+ ✓"],
                ].map(([c, l]) => (
                  <div
                    key={l}
                    style={{ display: "flex", alignItems: "center", gap: 5 }}
                  >
                    <div
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: 3,
                        background: c,
                      }}
                    />
                    <span>{l}</span>
                  </div>
                ))}
              </div>
            </div>

            {selProv && (
              <div className="card" style={{ marginBottom: 14 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    marginBottom: 10,
                  }}
                >
                  <h3 style={{ fontSize: 16, fontWeight: 800 }}>
                    Provincia di {selProv}
                  </h3>
                  <div
                    style={{ display: "flex", gap: 10, alignItems: "center" }}
                  >
                    <span style={{ fontSize: 13, color: "#9A8C7E" }}>
                      {byProv[selProv].length} / {TARGET_PROV} obiettivo
                    </span>
                    {byProv[selProv].length >= TARGET_PROV && (
                      <span
                        className="badge"
                        style={{ background: "#D4EDDA", color: "#2D6A4F" }}
                      >
                        ✓ Ok
                      </span>
                    )}
                  </div>
                </div>
                {byProv[selProv].length === 0 ? (
                  <p style={{ color: "#9A8C7E", fontSize: 13 }}>
                    Nessun evento ancora registrato per questa provincia.
                  </p>
                ) : (
                  [...byProv[selProv]]
                    .sort((a, b) => a.data.localeCompare(b.data))
                    .map((ev) => (
                      <div
                        className={`prow${ev.data >= today ? " fut" : ""}`}
                        key={ev.id}
                        style={{
                          display: "flex",
                          justifyContent: "space-between",
                        }}
                      >
                        <div>
                          <div style={{ fontWeight: 700, fontSize: 13 }}>
                            {ev.comune}
                          </div>
                          <div style={{ fontSize: 12, color: "#9A8C7E" }}>
                            {ev.org} ·{" "}
                            <span
                              className="badge"
                              style={{
                                background: "#FEE8E2",
                                color: "#C13B24",
                              }}
                            >
                              {ev.tipo}
                            </span>
                          </div>
                        </div>
                        <div
                          style={{
                            fontWeight: 700,
                            fontSize: 13,
                            flexShrink: 0,
                            marginLeft: 12,
                          }}
                        >
                          {ev.data}
                        </div>
                      </div>
                    ))
                )}
              </div>
            )}

            <div className="card">
              <h3
                style={{
                  fontSize: 13,
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: ".09em",
                  marginBottom: 14,
                }}
              >
                Riepilogo per provincia
              </h3>
              <table style={{ width: "100%", borderCollapse: "collapse" }}>
                <thead>
                  <tr>
                    {[
                      "Provincia",
                      "Organizzazioni",
                      "Eventi",
                      "vs obiettivo (10)",
                      "Status",
                    ].map((h) => (
                      <th key={h}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {PROVINCE.map((p) => {
                    const cnt = byProv[p].length;
                    const ok = cnt >= TARGET_PROV;
                    const provOrgs = [...new Set(byProv[p].map((e) => e.org))]
                      .length;
                    return (
                      <tr
                        key={p}
                        style={{ cursor: "pointer" }}
                        onClick={() => {
                          setSelProv(p);
                          window.scrollTo({ top: 0, behavior: "smooth" });
                        }}
                      >
                        <td style={{ fontWeight: 700 }}>{p}</td>
                        <td>{provOrgs > 0 ? provOrgs : "—"}</td>
                        <td style={{ fontWeight: 700 }}>{cnt}</td>
                        <td>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                            }}
                          >
                            <div
                              style={{
                                flex: 1,
                                height: 5,
                                background: "#E0D8CE",
                                borderRadius: 3,
                                maxWidth: 80,
                              }}
                            >
                              <div
                                style={{
                                  height: 5,
                                  background: ok ? "#2D6A4F" : "#C13B24",
                                  borderRadius: 3,
                                  width: `${Math.min(
                                    (cnt / TARGET_PROV) * 100,
                                    100
                                  )}%`,
                                }}
                              />
                            </div>
                            <span style={{ fontSize: 11, color: "#9A8C7E" }}>
                              {cnt}/{TARGET_PROV}
                            </span>
                          </div>
                        </td>
                        <td>
                          <span
                            className="badge"
                            style={{
                              background: ok
                                ? "#D4EDDA"
                                : cnt > 0
                                ? "#FFF3CD"
                                : "#FCE8E4",
                              color: ok
                                ? "#2D6A4F"
                                : cnt > 0
                                ? "#7D5A00"
                                : "#8B1A0A",
                            }}
                          >
                            {ok
                              ? "✓ Ok"
                              : cnt > 0
                              ? `Mancano ${TARGET_PROV - cnt}`
                              : "Da iniziare"}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {toast && (
        <div className={`toast${toast.err ? " err" : ""}`}>{toast.msg}</div>
      )}
    </div>
  );
}
