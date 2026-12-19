import { difference } from "./metric";
import React, { useState, useEffect } from "react";
import { createRoot } from "react-dom/client";
import axios from "axios";
import {
  LayoutDashboard,
  UserRound,
  Target,
  Compass,
  FileText,
  BookOpen,
  MessagesSquare,
  Download,
  Moon,
  Menu,
  ArrowRight,
  LogOut,
} from "lucide-react";
import {
  Bell,
  Info,
  ChartBar,
  PanelLeft,
  CheckCircle,
  Clock,
  Settings,
  Eye,
  EyeOff,
  ListChecks,
} from "lucide-react";
import "@fontsource/lora/latin-600.css";
import "@fontsource/dm-sans/latin-400.css";
import "@fontsource/dm-sans/latin-600.css";
import "@fontsource/ibm-plex-mono/latin-500.css";
import "./style.css";
const api = axios.create({ baseURL: "/api" });
const brand = (
  <strong>
    <svg
      width="34"
      height="34"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
    >
      <path d="M29 10A14 14 0 1 0 29 26L38 36M10 23L16 17L20 20L33 7M24 7H33V16" />
    </svg>
    <span>CareerLens AI</span>
  </strong>
);
const pages = [
  "Overview",
  "My profile",
  "Assessments",
  "Prediction lab",
  "Career roadmap",
  "Resume matcher",
  "Career assistant",
  "Reports",
  "Employability",
  "Skill gaps",
  "Notifications",
  "Settings",
  "About project",
];
const icons = [
  LayoutDashboard,
  UserRound,
  BookOpen,
  Target,
  Compass,
  FileText,
  MessagesSquare,
  Download,
  ChartBar,
  ListChecks,
  Bell,
  Settings,
  Info,
];
const labels = { ssc_p: "10th %", hsc_p: "12th %", degree_p: "Degree %" };
const disclaimer =
  "Historical campus sample · 215 MBA students. Uncertain outside this cohort. Associations only. No employment guarantee or hiring decisions.";
function Meter({
  name,
  value,
  hint,
}: {
  name: string;
  value?: number;
  hint: string;
}) {
  return (
    <div>
      <small>{name}</small>
      <b>{value == null ? "Pending" : value + "%"}</b>
      <progress max={100} value={value ?? 0} />
      <small>{hint}</small>
    </div>
  );
}
function Chart({ values }: { values: any }) {
  return (
    <div className="chart">
      {Object.entries(values).map(([key, v]) => (
        <div key={key}>
          <span>{key}</span>
          <progress max={100} value={Number(v)} />
          <b>{v == null ? "Pending" : String(v) + "%"}</b>
        </div>
      ))}
    </div>
  );
}
function History({ items }: { items: any[] }) {
  const [filter, choose] = useState("");
  const [reverse, flip] = useState(false);
  const rows = items.filter(
    (i) =>
      (i.score != null || i.probability != null) &&
      (!filter || filter === i.kind),
  );
  return (
    <>
      <div className="row">
        <select
          aria-label="Assessment type"
          value={filter}
          onChange={(e) => choose(e.target.value)}
        >
          {["", "Prediction", "Technical", "Aptitude", "Interview"].map((k) => (
            <option key={k} value={k}>
              {k || "All assessments"}
            </option>
          ))}
        </select>
        <button className="quiet" onClick={() => flip(!reverse)}>
          {reverse ? "Oldest" : "Newest"} first
        </button>
      </div>
      {!rows.length ? (
        "No assessments in this view."
      ) : (
        <table>
          <thead>
            <tr>
              <th>Date</th>
              <th>Assessment</th>
              <th>Result</th>
            </tr>
          </thead>
          <tbody>
            {(reverse ? rows.reverse() : rows).map((i, j) => (
              <tr key={j}>
                <td>{i.date.replace("T", " ")}</td>
                <td>{i.kind}</td>
                <td>
                  <progress
                    aria-label={i.kind}
                    max={100}
                    value={i.score ?? i.probability}
                  />{" "}
                  {i.score ?? i.probability}%
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
function App() {
  const [compact, collapse] = useState(false);
  const [visible, show] = useState(false);

  const [s, set] = useState<any>(),
    [page, go] = useState(0),
    [mode, auth] = useState(""),
    [msg, tell] = useState(""),
    [quiz, Q] = useState<{
      token: string;
      questions: [string, string, string[]][];
    }>(),
    [sim, scenario] = useState<any>(),
    [days, duration] = useState(30),
    [open, toggle] = useState(false),
    [busy, wait] = useState(false);
  useEffect(() => {
    window.scrollTo(0, 0);
    toggle(false);
    show(false);
  }, [page, mode]);
  async function run(fn: () => Promise<any>) {
    wait(true);
    tell("");
    try {
      await fn();
    } catch (e: any) {
      const d = e.response?.data?.detail;
      tell(
        Array.isArray(d)
          ? d.map((i) => i.loc.at(-1) + " " + i.msg).join(", ")
          : d || "Request failed. Check the server.",
      );
      if (e.response?.status === 401) set(null);
    } finally {
      wait(false);
    }
  }
  async function refresh() {
    set((await api.get("/me")).data);
  }
  async function send(path: string, data?: any) {
    await api.post(path, data);
    await refresh();
    tell("Saved");
  }
  function form(fn: (f: FormData) => Promise<any>) {
    return (e: React.FormEvent<HTMLFormElement>) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      run(() => fn(f));
    };
  }
  useEffect(() => {
    if (s?.role !== "Student" || page !== 2) return;
    let active = true;
    run(async () => {
      const result = await api.get("/quiz");
      if (active) Q(result.data);
    });
    return () => {
      active = false;
      Q(undefined);
    };
  }, [page, s?.role]);
  const theme = (
    <button
      aria-label="Switch theme"
      onClick={() => document.body.classList.toggle("dark")}
    >
      <Moon size={18} />
    </button>
  );
  const notice = <div role="status">{busy ? "Working…" : msg}</div>;
  if (!s)
    return (
      <main className="public">
        <header>
          {brand}
          {theme}
          <button onClick={() => auth("login")}>Sign in</button>
        </header>
        {notice}
        {mode && mode !== "demo" ? (
          <section className="auth">
            <div>
              {brand}
              <svg
                viewBox="0 0 320 200"
                fill="none"
                stroke="#E9CFC5"
                aria-hidden="true"
              >
                {Array.from({ length: 14 }, (_, i) => (
                  <path
                    key={i}
                    d={"M" + (10 + i * 7) + " 190V110a90 90 0 0 1 180 0V190"}
                  />
                ))}
                <path
                  stroke="#B68B4C"
                  strokeWidth="4"
                  d="M0 190H145V155H190V120H235V85H280V50H320"
                />
              </svg>
              <h2>From coursework to career planning</h2>Review your academic
              record, practise interviews and track the skills your target role
              requires.
            </div>
            <article className="login">
              <h2>
                {mode === "register"
                  ? "Create student account"
                  : "Welcome back"}
              </h2>
              <form
                onSubmit={form(async (f) => {
                  api.defaults.headers.common.Authorization =
                    "Bearer " +
                    (await api.post("/auth/" + mode, Object.fromEntries(f)))
                      .data;
                  await refresh();
                  go(0);
                  auth("");
                })}
              >
                <label>
                  Email
                  <input name="email" type="email" required />
                </label>
                <label>
                  Password · 12+ characters
                  <input
                    type={visible ? "text" : "password"}
                    name="password"
                    required
                    minLength={12}
                  />
                </label>
                <button
                  className="quiet"
                  type="button"
                  onClick={() => show(!visible)}
                >
                  {visible ? <EyeOff /> : <Eye />}
                  {visible ? "Hide" : "Show"} password
                </button>
                <button disabled={busy}>
                  {mode === "register" ? "Register" : "Sign in"}
                </button>
              </form>
              <button className="quiet" onClick={() => auth("")}>
                Back
              </button>
              <button
                className="quiet"
                onClick={() => auth(mode === "register" ? "login" : "register")}
              >
                {mode === "register" ? "Sign in instead" : "Create account"}
              </button>
              <p>Developed by Dharshan</p>
            </article>
          </section>
        ) : (
          <>
            <section className="hero">
              <div>
                <small>STUDENT CAREER ANALYTICS</small>
                <h1>
                  Assess your skills.
                  <br />
                  Review placement data.
                  <br />
                  <em>Plan your practice.</em>
                </h1>
                <p>
                  Turn your academic record and practice results into a personal
                  learning plan.
                </p>
                <button onClick={() => auth("register")}>
                  Get started <ArrowRight />
                </button>{" "}
                <button
                  className="quiet"
                  onClick={() => auth(mode ? "" : "demo")}
                >
                  {mode ? "Close demo" : "Explore demo"}
                </button>
              </div>
              <article>
                <small>FICTIONAL DEMO · READINESS</small>
                <Chart
                  values={{
                    Academic: 82,
                    Technical: 75,
                    Aptitude: 60,
                    Communication: 90,
                    Projects: 50,
                  }}
                />
                {mode && (
                  <p>
                    Focus on projects this week. Build a portfolio tracker and
                    document how you tested it.
                  </p>
                )}
              </article>
            </section>
            <h2>How it works</h2>
            <section>
              {[
                "01   Complete your academic profile",
                "02   Practice skills and review gaps",
                "03   Track a role-specific plan",
              ].map((x) => (
                <article key={x}>{x}</article>
              ))}
            </section>
            <details>
              <summary>How are estimates calculated?</summary>Eight classifiers
              compete on validation log loss. A separate weighted rubric
              measures readiness. {disclaimer}
            </details>
            <details>
              <summary>What stays private?</summary>Resume files are processed
              in memory. Analysis and chat history stay in the application
              database. Staff see aggregate readiness.
            </details>
            <button onClick={() => auth("register")}>Analyze my profile</button>
            <p>
              AI-Based Student Placement Prediction and Employability Assessment
              Using Machine Learning · Dharshan
            </p>
          </>
        )}
      </main>
    );
  const staff = s.role !== "Student",
    nav = staff
      ? [
          "Departments",
          "Model evaluation",
          "Reports",
          ...(s.role === "Administrator" ? ["Audit log"] : []),
        ]
      : pages;
  const p = s.profile || {},
    h: any[] = s.history || [],
    latest = (k: string) => h.find((i) => i.kind === k),
    prediction = latest("Prediction"),
    resume = latest("Resume"),
    roles = Object.keys(s.matches || {}),
    role = p.Domain || roles[0],
    match = s.matches?.[role],
    done = new Set(
      h
        .filter(
          (i) => i.kind === "Practice" && i.domain === role && i.day <= days,
        )
        .map((i) => i.day),
    );
  const fields = (names: string[]) =>
    names.map((k) => {
      let numeric = ![
        "Name",
        "College",
        "Degree",
        "Skills",
        "Department",
      ].includes(k);
      return (
        <label key={k}>
          {labels[k] || k}
          {k === "Skills"
            ? " (comma separated)"
            : k === "Communication"
              ? " (self-rated %)"
              : ""}
          <input
            name={k}
            type={numeric ? "number" : "text"}
            min={k === "Year" ? 1950 : 0}
            max={k === "Year" ? 2100 : k === "CGPA" ? 10 : 100}
            step="any"
            defaultValue={p[k]}
            required
          />
        </label>
      );
    });
  const reports = (
    <article>
      <h2>Download assessment summary</h2>
      {["pdf", "xlsx", "csv"].map((fmt) => (
        <button
          key={fmt}
          onClick={() =>
            run(async () => {
              const a = document.createElement("a");
              a.href = URL.createObjectURL(
                (await api.get("/report/" + fmt, { responseType: "blob" }))
                  .data,
              );
              a.download = "CareerLens." + fmt;
              a.click();
              setTimeout(() => URL.revokeObjectURL(a.href), 3000);
            })
          }
        >
          {fmt.toUpperCase()}
        </button>
      ))}
      <p>{disclaimer}</p>
    </article>
  );
  const order = staff
    ? nav.map((_, i) => i)
    : [0, 1, 2, 8, 3, 9, 5, 4, 6, 7, 10, 11, 12];
  const groups = {
    0: "Overview",
    2: "Assessments",
    3: "Intelligence",
    5: "Career tools",
    7: "Management",
  };
  const tasks = [
    !p.Name && "Save your student profile",
    !latest("Technical") && "Complete a skills checkpoint",
    !latest("Interview") && "Practise a STAR response",
    !prediction && "Run your first placement estimate",
  ].filter(Boolean);
  const previous = h.filter((i) => i.kind === "Prediction")[1];
  return (
    <div
      className={"shell " + (compact ? "compact" : "")}
      onKeyDown={(e) => {
        if (e.key === "Escape") toggle(false);
      }}
    >
      {open && (
        <button
          aria-label="Close menu"
          className="shade"
          onClick={() => toggle(false)}
        />
      )}
      <aside className={open ? "open" : ""}>
        {brand}
        <nav>
          {order.map((i) => {
            const name = nav[i];
            const Icon = icons[i];
            return (
              <React.Fragment key={name}>
                {!staff && groups[i] && <small>{groups[i]}</small>}
                <button
                  aria-label={name}
                  title={name}
                  aria-current={page === i ? "page" : undefined}
                  className={page === i ? "active" : ""}
                  key={name}
                  onClick={() => {
                    go(i);
                    toggle(false);
                    tell("");
                  }}
                >
                  <Icon size={19} />
                  <span>{name}</span>
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <footer>
          {p.Name || s.role}
          <br />
          {s.role} workspace
        </footer>
        <button
          aria-label="Sign out"
          title="Sign out"
          onClick={() =>
            run(async () => {
              await api.post("/logout");
              set(null);
              scenario(null);
              toggle(false);
            })
          }
        >
          <LogOut />
          <span>Sign out</span>
        </button>
      </aside>
      <main>
        <header>
          <button
            aria-label="Navigation"
            className="mobile"
            onClick={() => toggle(!open)}
          >
            <Menu />
          </button>
          <button
            aria-label="Collapse sidebar"
            className="desktop"
            onClick={() => collapse(!compact)}
          >
            <PanelLeft />
          </button>
          <time>
            {new Date().toLocaleDateString("en-GB", { dateStyle: "long" })}
          </time>
          {!staff && (
            <button aria-label="View notifications" onClick={() => go(10)}>
              <Bell />
              {tasks.length}
            </button>
          )}
          {theme}
          <span>{p.Name || s.role}</span>
        </header>
        {notice}
        <h1>{page === 0 && !staff ? "Student dashboard" : nav[page]}</h1>
        {staff ? (
          page === 2 ? (
            reports
          ) : (
            <article>
              {page === 0 &&
                (!s.stats.length
                  ? "No students yet"
                  : s.stats.map((i) => (
                      <p key={i.department}>
                        {i.department} · {i.students} students · {i.completed}{" "}
                        complete · Mean readiness {i.average ?? "—"}
                      </p>
                    )))}
              {page === 1 &&
                (s.model.test ? (
                  <>
                    <h2>
                      {s.model.selected} / {s.model.version}
                    </h2>
                    <p>Held-out evaluation on 43 records</p>
                    {Object.entries(s.model.test).map(([key, val]) => (
                      <div className="row" key={key}>
                        {key.replaceAll("_", " ")}
                        <b>{Number(val).toFixed(4)}</b>
                      </div>
                    ))}
                    <h2>Validation log loss</h2>
                    {Object.entries(s.model.validation_loss).map(
                      ([key, val]) => (
                        <div className="row" key={key}>
                          {key}
                          <b>{Number(val).toFixed(4)}</b>
                        </div>
                      ),
                    )}
                  </>
                ) : (
                  "Train the model first"
                ))}
              {page === 3 &&
                s.audit.map((i, j) => (
                  <p key={j}>
                    {i.date} · Account {i.account} · {i.event}
                  </p>
                ))}
            </article>
          )
        ) : (
          <>
            {page === 0 && (
              <>
                <div className="intro">
                  <span>
                    {p.Name
                      ? "Welcome, " + p.Name
                      : "Complete your profile to begin"}
                  </span>
                  <button onClick={() => go(p.Name ? 2 : 1)}>
                    {p.Name ? "Practice now" : "Set up profile"}
                    <ArrowRight />
                  </button>
                </div>
                <article className="metrics">
                  <Meter
                    name="Placement probability"
                    value={prediction?.probability}
                    hint={
                      previous
                        ? difference(
                            prediction.probability,
                            previous.probability,
                          ) + " pts vs previous"
                        : "Latest model estimate"
                    }
                  />
                  <Meter
                    name="Employability score"
                    value={s.total}
                    hint={s.category || "Complete all rubric areas"}
                  />
                  <Meter
                    name="Technical readiness"
                    value={s.scores.Technical}
                    hint="Quiz average"
                  />
                  <Meter
                    name="Interview readiness"
                    value={s.scores.Interview}
                    hint="STAR structure average"
                  />
                </article>
                <div className="grid">
                  <article>
                    <h2>Assessment history</h2>
                    <History items={h} />
                  </article>
                  <article>
                    <h2>Readiness breakdown</h2>
                    <Chart values={s.scores} />
                    <button className="quiet" onClick={() => go(8)}>
                      Review weights <ArrowRight />
                    </button>
                  </article>
                  <article>
                    <h2>Recommended domains</h2>
                    {p.Name ? (
                      <Chart
                        values={Object.fromEntries(
                          roles.slice(0, 5).map((k) => [k, s.matches[k].fit]),
                        )}
                      />
                    ) : (
                      "Add skills to compare roles."
                    )}
                    <button className="quiet" onClick={() => go(9)}>
                      Compare skills <ArrowRight />
                    </button>
                  </article>
                  <article>
                    <h2>Learning roadmap</h2>
                    {p.Name ? (
                      <>
                        <b>{role}</b>
                        <p>Reported skills · {p.Skills}</p>
                        <p>
                          Practise{" "}
                          {match.missing.join(", ") || "a capstone project"}
                        </p>
                        {done.size} of {days} days complete
                      </>
                    ) : (
                      "Choose a preferred domain."
                    )}
                    <p>
                      <button onClick={() => go(4)}>See roadmap</button>
                    </p>
                  </article>
                </div>
                <p>{disclaimer}</p>
              </>
            )}
            {page === 8 && (
              <article>
                <h2>Weighted readiness · {s.total ?? "Pending"}</h2>
                <Chart values={s.scores} />
                {Object.keys(s.weights).map((k) => (
                  <div key={k} className="row">
                    {k} · {s.weights[k]}% weight{" "}
                    <span>{s.scores[k] ?? "Pending"}</span>
                  </div>
                ))}
                <History items={h} />
              </article>
            )}
            {page === 9 && (
              <article>
                <h2>Career recommendations by skill coverage</h2>
                {p.Name
                  ? roles.map((k) => (
                      <div className="row" key={k}>
                        <b>
                          {k} · {s.matches[k].fit}%
                        </b>
                        Practise{" "}
                        {s.matches[k].missing.join(", ") ||
                          "a portfolio project"}
                      </div>
                    ))
                  : "Add skills to your profile."}
              </article>
            )}
            {page === 10 && (
              <article>
                {tasks.length ? (
                  tasks.map((t) => (
                    <p key={t}>
                      <Clock /> Pending · {t}
                    </p>
                  ))
                ) : (
                  <p>
                    <CheckCircle /> Initial assessments complete
                  </p>
                )}
              </article>
            )}
            {page === 11 && (
              <article>
                Switch display theme {theme}
                <p>
                  <button onClick={() => go(1)}>Manage account</button>
                </p>
              </article>
            )}
            {page === 12 && (
              <article>
                <h2>CareerLens AI</h2>AI-Based Student Placement Prediction and
                Employability Assessment Using Machine Learning
                <p>{disclaimer}</p>Developed by Dharshan
              </article>
            )}
            {page === 1 && (
              <article>
                <form
                  onSubmit={form(async (f) => {
                    await send("/profile", Object.fromEntries(f));
                    scenario(null);
                    go(0);
                  })}
                >
                  <h2>Student information</h2>
                  <section>
                    {fields([
                      "Name",
                      "College",
                      "Department",
                      "Degree",
                      "Year",
                    ])}
                    <label>
                      Preferred domain
                      <select name="Domain" defaultValue={role}>
                        {roles.map((k) => (
                          <option key={k}>{k}</option>
                        ))}
                      </select>
                    </label>
                  </section>
                  <h2>Academic record</h2>
                  <section>{fields([...Object.keys(labels), "CGPA"])}</section>
                  <h2>Self-reported experience</h2>
                  <section>
                    {fields([
                      "Skills",
                      "Communication",
                      "Projects",
                      "Internships",
                    ])}
                  </section>
                  <button>Save profile</button>
                </form>
                <button
                  className="quiet"
                  onClick={() =>
                    confirm("Permanently delete account and history?") &&
                    run(async () => {
                      await api.delete("/me");
                      set(null);
                      scenario(null);
                    })
                  }
                >
                  Delete account
                </button>
              </article>
            )}
            {page === 2 && (
              <section>
                <article>
                  <h2>Skills checkpoint</h2>
                  {quiz && (
                    <form
                      key={quiz.token}
                      onSubmit={form(async (f) => {
                        await send("/quiz", {
                          token: quiz.token,
                          answers: quiz.questions.map((_, i) =>
                            Number(f.get(String(i))),
                          ),
                        });
                        Q(undefined);
                      })}
                    >
                      {quiz.questions.map(([topic, q, opts], i) => (
                        <fieldset key={q}>
                          <legend>
                            {topic} · {q}
                          </legend>
                          {opts.map((v, j) => (
                            <label key={v}>
                              <input
                                type="radio"
                                name={String(i)}
                                required
                                value={j}
                              />
                              {v}
                            </label>
                          ))}
                        </fieldset>
                      ))}
                      <button disabled={busy}>Grade answers</button>
                    </form>
                  )}
                  <button
                    disabled={busy}
                    onClick={() =>
                      run(async () => Q((await api.get("/quiz")).data))
                    }
                  >
                    New questions
                  </button>
                </article>
                <article>
                  <h2>Interview practice</h2>
                  <p>
                    Describe a project setback. Start four lines with Situation,
                    Task, Action and Result. Each line with five or more
                    additional words earns 25 structure points.
                  </p>
                  <form onSubmit={form((f) => send("/interview", f))}>
                    <textarea
                      aria-label="STAR response"
                      required
                      name="answer"
                    />
                    <button>Check structure</button>
                  </form>
                  {h
                    .filter((i) => i.review && i.score != null)
                    .slice(0, 8)
                    .map((i, j) => (
                      <p key={j}>
                        {i.kind} · {i.score}% ·{" "}
                        {i.kind === "Interview" ? "Revise " : ""}
                        {i.review.join(" • ")}
                      </p>
                    ))}
                </article>
              </section>
            )}
            {page === 3 && (
              <article>
                <p>{disclaimer}</p>
                {!p.Name ? (
                  "Save your profile first"
                ) : !s.model.selected ? (
                  "Train the model first"
                ) : (
                  <>
                    <button onClick={() => run(() => send("/predict"))}>
                      Estimate placement
                    </button>
                    {prediction && (
                      <>
                        <h2>Last estimate · {prediction.probability}%</h2>
                        <progress
                          aria-label="Placement probability"
                          max={100}
                          value={prediction.probability}
                        />{" "}
                        {prediction.date} UTC / {prediction.version}
                        <p>
                          {prediction.version === s.model.version
                            ? s.model.selected
                            : "Archived estimate"}
                        </p>{" "}
                        Shapley contributions in percentage points from median
                        baseline {prediction.baseline}%
                        {Object.entries(prediction.effects).map(([k, v]) => (
                          <p key={k}>
                            {labels[k]}{" "}
                            <progress max={100} value={Math.abs(Number(v))} />{" "}
                            {Number(v) > 0 ? "+" : ""}
                            {String(v)}
                          </p>
                        ))}
                        <h2>Hypothetical scenario</h2>
                        <form
                          onSubmit={form(async (f) =>
                            scenario(
                              (
                                await api.post(
                                  "/simulate",
                                  Object.fromEntries(f),
                                )
                              ).data,
                            ),
                          )}
                        >
                          <section>{fields(Object.keys(labels))}</section>
                          <button>Simulate without saving</button>
                        </form>
                        {sim && (
                          <h2>
                            {sim.probability}% (
                            {difference(
                              sim.probability,
                              prediction.probability,
                            )}{" "}
                            points)
                          </h2>
                        )}
                      </>
                    )}
                  </>
                )}
              </article>
            )}
            {page === 4 && (
              <article>
                {!p.Name ? (
                  "Choose a domain in My profile"
                ) : (
                  <>
                    <h2>
                      {role} · {match.fit}% skill coverage
                    </h2>
                    <p>
                      Exact keyword matching · Missing{" "}
                      {match.missing.join(", ") || "none"}
                    </p>
                    <select
                      aria-label="Plan length"
                      value={days}
                      onChange={(e) => duration(+e.target.value)}
                    >
                      {[30, 60, 90].map((n) => (
                        <option key={n} value={n}>
                          {n} days
                        </option>
                      ))}
                    </select>
                    <progress value={done.size} max={days} /> {done.size}/{days}
                    {Array.from({ length: days }, (_, i) => (
                      <div className="row" key={i}>
                        Day {i + 1} ·{" "}
                        {
                          [
                            "Study basics",
                            "Write an example",
                            "Test edge cases",
                            "Explain a tradeoff",
                            "Build a mini project",
                            "Review and refactor",
                            "Mock interview",
                          ][i % 7]
                        }{" "}
                        ·{" "}
                        {match.missing[
                          Math.floor(i / 7) % match.missing.length
                        ] || role}
                        <button
                          disabled={done.has(i + 1)}
                          onClick={() => run(() => send("/task/" + (i + 1)))}
                        >
                          {done.has(i + 1) ? "Done" : "Complete"}
                        </button>
                      </div>
                    ))}
                  </>
                )}
              </article>
            )}
            {page === 5 && (
              <div>
                <article>
                  <form onSubmit={form((f) => send("/resume", f))}>
                    <section>
                      <label>
                        Drop or select a PDF or DOCX · 3 MB
                        <input
                          name="file"
                          aria-label="Resume document"
                          required
                          type="file"
                          accept=".pdf,.docx"
                        />
                      </label>
                      <label>
                        Optional job description
                        <textarea name="jd" />
                      </label>
                    </section>
                    <button>Analyze resume</button>
                  </form>
                </article>
                <article>
                  {resume ? (
                    <>
                      <h2>{resume.quality}% · 10 points per check</h2>
                      <p>Review {resume.review.join(", ") || "complete"}</p>
                      <p>Skills · {resume.skills.join(", ")}</p>
                      {resume.similarity != null && (
                        <p>
                          Text similarity {resume.similarity}% · Shared{" "}
                          {resume.overlap.join(", ")} · Missing{" "}
                          {resume.missing.join(", ")}
                        </p>
                      )}
                      <button
                        onClick={() =>
                          run(async () => {
                            await api.delete("/resume");
                            await refresh();
                          })
                        }
                      >
                        Delete analyses
                      </button>
                    </>
                  ) : (
                    "No analysis yet. Text similarity measures vocabulary overlap only."
                  )}
                </article>
              </div>
            )}
            {page === 6 && (
              <article>
                <form onSubmit={form((f) => send("/chat", f))}>
                  <input
                    aria-label="Question"
                    name="question"
                    placeholder="Ask about my score, resume, prediction or skills"
                    required
                  />
                  <button>Ask CareerLens</button>
                </form>
                {h
                  .filter((i) => i.kind === "Chat")
                  .map((i, j) => (
                    <div key={j}>
                      <h3>{i.question}</h3>
                      <p>{i.reply}</p>
                    </div>
                  ))}
                <button
                  className="quiet"
                  onClick={() =>
                    run(async () => {
                      await api.delete("/chat");
                      await refresh();
                    })
                  }
                >
                  Clear chat
                </button>
              </article>
            )}
            {page === 7 && reports}
          </>
        )}
      </main>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
