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
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
} from "recharts";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-600.css";
import "./style.css";
const api = axios.create({ baseURL: "/api" });
const brand = (
  <strong>
    <svg
      width="38"
      height="38"
      viewBox="0 0 40 40"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
    >
      <circle cx="17" cy="18" r="12" />
      <path
        d="M26 27L36 37M10 23L16 17L20 20L25 13M2 9L17 2L32 9L17 15Z"
        fill="#437aff"
      />
    </svg>
    CareerLens <em>AI</em>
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
];
const labels = { ssc_p: "10th %", hsc_p: "12th %", degree_p: "Degree %" };
const disclaimer =
  "Historical campus sample · 215 MBA students. Uncertain outside this cohort. Associations only. No employment guarantee or hiring decisions.";
function Meter({ name, value }: { name: string; value?: number }) {
  return (
    <article>
      <small>{name}</small>
      <div
        className="ring"
        style={{
          background:
            "conic-gradient(#4677ff " + (value ?? 0) + "%,var(--line) 0)",
        }}
      >
        <b>{value == null ? "—" : value + "%"}</b>
      </div>
      {value == null ? "Incomplete" : "Out of 100"}
    </article>
  );
}
function Chart({ values }: { values: any }) {
  return (
    <ResponsiveContainer width="100%" height={244}>
      <BarChart
        layout="vertical"
        data={Object.entries(values).map(([name, value]) => ({ name, value }))}
      >
        <XAxis type="number" domain={[0, 100]} hide />
        <YAxis
          type="category"
          dataKey="name"
          width={126}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip />
        <Bar dataKey="value" fill="#4977f6" radius={6} barSize={14} />
      </BarChart>
    </ResponsiveContainer>
  );
}
function App() {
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
          <article className="login">
            <h2>
              {mode === "register" ? "Create student account" : "Welcome back"}
            </h2>
            <form
              onSubmit={form(async (f) => {
                api.defaults.headers.common.Authorization =
                  "Bearer " +
                  (await api.post("/auth/" + mode, Object.fromEntries(f))).data;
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
                  type="password"
                  name="password"
                  required
                  minLength={12}
                />
              </label>
              <button disabled={busy}>
                {mode === "register" ? "Register" : "Sign in"}
              </button>
            </form>
            <button className="quiet" onClick={() => auth("")}>
              Back
            </button>
          </article>
        ) : (
          <>
            <section className="hero">
              <div>
                <small>STUDENT CAREER ANALYTICS</small>
                <h1>
                  Understand your skills.
                  <br />
                  Predict your readiness.
                  <br />
                  <em>Build your career.</em>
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
              Using Machine Learning · Rakesh Darsi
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
  return (
    <div className="shell">
      <aside className={open ? "open" : ""}>
        {brand}
        <small>{s.role} workspace</small>
        {nav.map((name, i) => {
          const Icon = icons[i];
          return (
            <button
              className={page === i ? "active" : ""}
              key={name}
              onClick={() => {
                go(i);
                toggle(false);
                tell("");
              }}
            >
              <Icon size={19} />
              {name}
            </button>
          );
        })}
        <button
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
          Sign out
        </button>
      </aside>
      <main>
        <header>
          <button className="mobile" onClick={() => toggle(!open)}>
            <Menu />
          </button>
          <span>{s.email}</span>
          {theme}
        </header>
        {notice}
        <small>CAREERLENS / {s.role.toUpperCase()}</small>
        <h1>{nav[page]}</h1>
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
              {page === 1 && <pre>{JSON.stringify(s.model, null, 2)}</pre>}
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
                <div className="banner">
                  <h2>
                    {p.Name ? "Welcome, " + p.Name : "Start with your profile"}
                  </h2>
                  {s.category ||
                    "Complete your profile, quiz and STAR practice to unlock your rubric score."}
                  <p>
                    <button onClick={() => go(p.Name ? 2 : 1)}>
                      {p.Name ? "Practice now" : "Set up profile"}{" "}
                      <ArrowRight />
                    </button>
                  </p>
                </div>
                <section>
                  <Meter name="Rubric readiness" value={s.total} />
                  <Meter
                    name="Last placement estimate"
                    value={prediction?.probability}
                  />
                  <Meter name="Resume checks" value={resume?.quality} />
                </section>
                <section>
                  <article>
                    <h2>Readiness breakdown</h2>
                    <Chart values={s.scores} />
                    {Object.keys(s.weights).map((k) => (
                      <div className="row" key={k}>
                        {k} · {s.weights[k]}% weight
                        <b>{s.scores[k] ?? "Pending"}</b>
                      </div>
                    ))}
                  </article>
                  <article>
                    <h2>Role alignment</h2>
                    {p.Name ? (
                      <>
                        <Chart
                          values={Object.fromEntries(
                            roles.slice(0, 5).map((k) => [k, s.matches[k].fit]),
                          )}
                        />
                        <p>
                          {role} · Practice{" "}
                          {match.missing.join(", ") || "a capstone project"}
                        </p>
                        <button onClick={() => go(4)}>See roadmap</button>
                      </>
                    ) : (
                      "Add skills to compare roles."
                    )}
                    <h2>Recent activity</h2>
                    {h.slice(0, 5).map((i, j) => (
                      <p key={j}>
                        {i.date} · {i.kind} {i.score}
                      </p>
                    ))}
                  </article>
                </section>
                <p>{disclaimer}</p>
              </>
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
                    <textarea required name="answer" />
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
                        {s.model.selected} · Shapley contributions in percentage
                        points from median baseline {prediction.baseline}%
                        {Object.entries(prediction.effects).map(([k, v]) => (
                          <p key={k}>
                            {labels[k]} {Number(v) > 0 ? "+" : ""}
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
              <section>
                <article>
                  <form onSubmit={form((f) => send("/resume", f))}>
                    <label>
                      PDF or DOCX · 3 MB
                      <input
                        name="file"
                        required
                        type="file"
                        accept=".pdf,.docx"
                      />
                    </label>
                    <label>
                      Optional job description
                      <textarea name="jd" />
                    </label>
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
              </section>
            )}
            {page === 6 && (
              <article>
                <form onSubmit={form((f) => send("/chat", f))}>
                  <input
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
