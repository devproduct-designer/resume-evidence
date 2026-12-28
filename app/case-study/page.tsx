import type { Metadata } from "next";
import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/product";
import { ConnectorLines } from "./ConnectorLines";
import { LoopVideo } from "./LoopVideo";
import { DownArrow, Lines, Picture, WindowBar } from "./parts";
import { SectionMenu } from "./SectionMenu";
import "./case-study.css";

const TITLE = "Case study";
const DESCRIPTION = "How I designed and built Proofline, an AI resume tool that shows its proof.";

// The share image is opengraph-image.png in this folder: Next.js adds it by itself.
export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  openGraph: { title: TITLE, siteName: PRODUCT_NAME, description: DESCRIPTION, type: "website" },
};

/*
  The Proofline case study. The text is final: change it only when Dev asks.
  Everything sits inside .cs, so case-study.css never reaches the tool's own screens.

  .viz = a free layout on laptops (1200px wide, children placed with left/top/width).
  data-l and data-c say where each green line starts and ends; ConnectorLines.tsx draws them.
  At 900px and below, .viz becomes one column and numbered points replace the lines.
*/
export default function CaseStudyPage() {
  return (
    <div className="cs">
      <a className="skip" href="#main">
        Skip to content
      </a>
      <SectionMenu />
      <main id="main">
        {/* ---------- Cover ---------- */}
        <section id="hero" data-ch="ov" className="hero">
          <div className="w">
            <p className="by">
              <Link href="/">
                <Picture file="logo.svg" width={28} height={28} alt="" first />
                Proofline
              </Link>
              <span>Product design case study</span>
            </p>
            <h1>
              An AI resume tool that shows its <mark>proof</mark>
            </h1>
            <p className="lead">
              I tracked 133 job applications and got not one call from them. So I built the tool I wished I had.
            </p>
            <p className="role">
              Product Designer
              <i />5 weeks
              <i />
              <Link className="live" href="/">
                Try it live
              </Link>
            </p>
            <div className="vt">
              <div className="viz" style={{ height: "408px" }} data-c="el:ln:r>hb:7.2:23.2:l">
                <div id="sh" style={{ left: "0px", top: "0px", width: "336px" }}>
                  <div className="sheet">
                    <p className="sn">Riya Sharma</p>
                    <p className="ss">Delhi, India, sample resume</p>
                    <p className="se">Experience</p>
                    <p>
                      <b>Operations Executive, Northstar Retail</b>
                    </p>
                    <p className="ss">2022–Present</p>
                    <ul>
                      <li>
                        <span className="ln" id="ln">
                          Built weekly inventory trackers in Excel using pivot tables and VLOOKUP for 3 regional
                          warehouses.
                        </span>
                      </li>
                      <li>Wrote SQL queries to pull daily order delays and stockout reports from warehouse tables.</li>
                      <li>Scheduled shifts and daily handovers for 5 warehouse associates.</li>
                    </ul>
                  </div>
                </div>
                <DownArrow />
                <div id="hb" style={{ left: "392px", top: "0px", width: "458px" }}>
                  <div className="win">
                    <WindowBar />
                    <Picture
                      file="board2.webp"
                      width={1578}
                      height={1280}
                      alt="Proofline shows 5 of 12 requirements, with the next step."
                      first
                    />
                  </div>
                </div>
                <LoopVideo label="A 12 second silent loop of Proofline finding the exact resume line, saying Not shown, and drafting a line from the person’s own words." />
                <Lines />
              </div>
            </div>
            <dl className="meta">
              <div>
                <dt>Role</dt>
                <dd>Solo: product design, AI behaviour rules, build with AI coding tools, launch</dd>
              </div>
              <div>
                <dt>Timeline</dt>
                <dd>16 Nov to 23 Dec 2026, about 5 weeks</dd>
              </div>
              <div>
                <dt>Constraints</dt>
                <dd>$5 a month for AI, no resume ever stored, no login</dd>
              </div>
            </dl>
          </div>
        </section>
        {/* ---------- 133 applications, 0 calls ---------- */}
        <section id="hook" data-ch="ov">
          <div className="w">
            <div className="viz" style={{ height: "330px" }} data-c="arc">
              <div className="nb" id="n1" style={{ left: 0, top: "108px", width: "384px" }}>
                <p className="n">133</p>
                <p className="nl">applications I tracked</p>
              </div>
              <div className="pill pl" id="pm" style={{ left: "408px", top: 0, width: "384px", textAlign: "center" }}>
                <b>80–90% match</b>
                <span>my resume tool kept saying</span>
              </div>
              <DownArrow />
              <div className="nb bad" id="n0" style={{ left: "816px", top: "108px", width: "384px" }}>
                <p className="n">0</p>
                <p className="nl">calls from them</p>
              </div>
              <Lines />
            </div>
            <p className="big">
              Nothing on the screen showed me <b>which line of my resume proved what.</b>
            </p>
          </div>
        </section>
        {/* ---------- The problem ---------- */}
        <section id="problem" data-ch="pb">
          <div className="w">
            <header className="hd">
              <p className="lab">The problem</p>
              <h2>
                A high score made me apply. A low one made me <mark>skip</mark>
              </h2>
            </header>
            <div className="viz" style={{ height: "544px" }}>
              <div id="vd" style={{ left: "236px", top: "0px", width: "728px" }}>
                <div className="win">
                  <div className="shot">
                    <Picture
                      file="verdicts.webp"
                      width={1220}
                      height={912}
                      alt="One job page with three different verdicts on the same resume."
                    />
                    <span className="mv">
                      <span className="pt" style={{ left: "93%", top: "28.6%" }} aria-hidden="true">
                        1
                      </span>
                      <span className="pt" style={{ left: "58.2%", top: "63.4%" }} aria-hidden="true">
                        2
                      </span>
                      <span className="pt" style={{ left: "46.8%", top: "81.4%" }} aria-hidden="true">
                        3
                      </span>
                    </span>
                  </div>
                </div>
              </div>
              <div
                className="pill"
                data-n="1"
                data-l="vd:87:32.2:r:#D6453D"
                style={{ left: "1004px", top: "120px", width: "196px" }}
              >
                <b>“Low resume match”</b>
              </div>
              <div
                className="pill"
                data-n="2"
                data-l="vd:48.4:66.2:b:#B98900"
                style={{ left: "0px", top: "344px", width: "196px" }}
              >
                <b>“Fair match”</b>
              </div>
              <div
                className="pill"
                data-n="3"
                data-l="vd:2.6:82.6:l:#0DB46B"
                style={{ left: "0px", top: "424px", width: "196px" }}
              >
                <b>“Matches well”</b>
              </div>
              <Lines />
            </div>
            <p className="cap" style={{ textAlign: "center", margin: "24px auto 0" }}>
              One job, one screen, three verdicts. Not one line of my resume to show why.
            </p>
            <ol className="rule3" style={{ marginTop: "72px" }}>
              <li>
                Every job post asks for slightly different things. So I used a resume tool that scored my resume against
                each one.
              </li>
              <li>
                To tailor my resume, I tried AI tools. They added skills and projects I had never done, often in generic
                words that a recruiter can spot.
              </li>
              <li>And tailoring inside the score tool needed a paid subscription.</li>
            </ol>
          </div>
        </section>
        {/* ---------- What I wanted ---------- */}
        <section id="idea" data-ch="pb">
          <div className="w">
            <header className="hd">
              <p className="lab">What I wanted</p>
              <h2>
                Think of a teacher who writes <mark>“show your working”</mark> next to a right answer
              </h2>
              <p className="lead">
                Proofline points to the line that proves each requirement instead of giving you a score.
              </p>
            </header>
            <div className="viz" style={{ height: "400px" }}>
              <div id="cs" style={{ left: "280px", top: "20px", width: "640px" }}>
                <div className="crop" style={{ position: "relative" }}>
                  <Picture
                    file="card_shown.webp"
                    width={890}
                    height={506}
                    alt="A Shown card quoting the exact resume line and the job post line."
                  />
                  <i className="selb" style={{ left: "3%", top: "24.5%", width: "92%", height: "29%" }} />
                </div>
              </div>
              <div className="pill" data-n="1" data-l="cs:3:39:l" style={{ left: "0px", top: "40px", width: "220px" }}>
                <b>Her resume line</b>
                <span>quoted word for word</span>
              </div>
              <div
                className="pill"
                data-n="2"
                data-l="cs:93:83:r"
                style={{ left: "980px", top: "250px", width: "220px" }}
              >
                <b>The job post line</b>
                <span>it answers</span>
              </div>
              <Lines />
            </div>
            <p className="body" style={{ margin: "72px auto 0", maxWidth: "37em" }}>
              Paste the job post and your resume, type nothing else, and the tool tells you what’s missing and how much
              of the job you already show. To fill a gap, it asks a few basic questions about your field and your
              projects. You answer in Hinglish or English, it prepares the line, you approve it, and your resume is
              built.
            </p>
          </div>
        </section>
        {/* ---------- The solution: four steps ---------- */}
        <section id="how" data-ch="so">
          <div className="w">
            <header className="hd">
              <p className="lab">The solution</p>
              <h2>
                How it works, in <mark>four steps</mark>
              </h2>
              <p className="lead">
                Riya is a sample persona. Every screen is the real app, in demo mode with sample data.
              </p>
            </header>
            <article className="stp">
              <header>
                <p className="mono">Step 1</p>
                <h3>It reads first, then asks about privacy</h3>
                <p className="ask">
                  <b>Riya asks:</b> Is this tool going to keep my phone number?
                </p>
              </header>
              <div className="viz" style={{ height: "500px" }}>
                <div className="dk" id="w1" style={{ left: "236px", top: "0px", width: "728px" }}>
                  <div className="win">
                    <WindowBar />
                    <Picture
                      file="s1.webp"
                      width={1550}
                      height={900}
                      alt="The app has read the resume and asks before matching."
                    />
                  </div>
                </div>
                <div className="mv">
                  <div className="crop">
                    <div className="shot">
                      <Picture file="step1_m.webp" width={975} height={915} alt="" />
                      <span className="pt" style={{ left: "93%", top: "15.5%" }} aria-hidden="true">
                        1
                      </span>
                      <span className="pt" style={{ left: "66%", top: "33%" }} aria-hidden="true">
                        2
                      </span>
                      <span className="pt" style={{ left: "90%", top: "95%" }} aria-hidden="true">
                        3
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className="pill"
                  data-n="1"
                  data-l="w1:10.4:18.8:l"
                  style={{ left: "0px", top: "56px", width: "196px" }}
                >
                  <b>Real steps</b>
                  <span>Each shows when the work is done. No fake wait.</span>
                </div>
                <div
                  className="pill"
                  data-n="2"
                  data-l="w1:46.5:36.2:r"
                  style={{ left: "1004px", top: "96px", width: "196px" }}
                >
                  <b>Matching waits</b>
                  <span>If she hides her details, they are taken out before her resume is sent.</span>
                </div>
                <div
                  className="pill"
                  data-n="3"
                  data-l="w1:86.4:81:r"
                  style={{ left: "1004px", top: "316px", width: "196px" }}
                >
                  <b>Asked only if found</b>
                  <span>Both come back in the final resume.</span>
                </div>
                <Lines />
              </div>
            </article>
            <article className="stp">
              <header>
                <p className="mono">Step 2</p>
                <h3>An honest picture, one gap at a time</h3>
                <p className="ask">
                  <b>Riya asks:</b> What’s missing, and is it worth fixing?
                </p>
              </header>
              <div className="viz" style={{ height: "590px" }}>
                <div className="dk" id="w2" style={{ left: "0px", top: "0px", width: "964px" }}>
                  <div className="win">
                    <WindowBar />
                    <Picture
                      file="s2.webp"
                      width={2000}
                      height={909}
                      alt="Results: 5 of 12 requirements shown, one gap open as a question."
                    />
                  </div>
                </div>
                <div className="mv">
                  <div className="crop">
                    <div className="shot">
                      <Picture file="step2a_m.webp" width={975} height={780} alt="" />
                      <span className="pt" style={{ left: "93%", top: "6%" }} aria-hidden="true">
                        1
                      </span>
                    </div>
                  </div>
                  <div className="crop">
                    <div className="shot">
                      <Picture file="step2b_m.webp" width={975} height={725} alt="" />
                      <span className="pt" style={{ left: "7.5%", top: "94%" }} aria-hidden="true">
                        2
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className="pill"
                  data-n="1"
                  data-l="w2:96.9:16.5:r"
                  style={{ left: "1004px", top: "40px", width: "196px" }}
                >
                  <b>Counts, not a score</b>
                  <span>Three groups she can act on.</span>
                </div>
                <div
                  className="pill dk"
                  data-n="3"
                  data-l="w2:96.9:60.2:r"
                  style={{ left: "1004px", top: "262px", width: "196px" }}
                >
                  <b>In sync</b>
                  <span>The open card says where the work is.</span>
                </div>
                <div
                  className="pill"
                  data-n="2"
                  data-l="w2:27:89.6:b"
                  style={{ left: "0px", top: "480px", width: "220px" }}
                >
                  <b>“I haven’t done this”</b>
                  <span>A normal answer, not a failure.</span>
                </div>
                <Lines />
              </div>
            </article>
            <article className="stp">
              <header>
                <p className="mono">Step 3</p>
                <h3>One line, from her own words</h3>
                <p className="ask">
                  <b>Riya asks:</b> Will it make me sound like someone I’m not?
                </p>
              </header>
              <div className="viz" style={{ height: "500px" }}>
                <div className="dk" id="w3" style={{ left: "236px", top: "0px", width: "728px" }}>
                  <div className="win">
                    <WindowBar />
                    <Picture
                      file="s3.webp"
                      width={1538}
                      height={930}
                      alt="Her typed answers and the resume line drafted from them."
                    />
                  </div>
                </div>
                <div className="mv">
                  <div className="crop">
                    <div className="shot">
                      <Picture file="step3_m.webp" width={975} height={1025} alt="" />
                      <span className="pt" style={{ left: "94%", top: "3.5%" }} aria-hidden="true">
                        1
                      </span>
                      <span className="pt" style={{ left: "94%", top: "55%" }} aria-hidden="true">
                        2
                      </span>
                      <span className="pt" style={{ left: "92%", top: "94%" }} aria-hidden="true">
                        3
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className="pill"
                  data-n="1"
                  data-l="w3:95.6:19:r"
                  style={{ left: "1004px", top: "40px", width: "196px" }}
                >
                  <b>Her answer</b>
                  <span>Typed in her own words.</span>
                </div>
                <div
                  className="pill"
                  data-n="2"
                  data-l="w3:5.8:64:l"
                  style={{ left: "0px", top: "240px", width: "196px" }}
                >
                  <b>Her words, underlined</b>
                  <span>No new facts are added.</span>
                </div>
                <div
                  className="pill"
                  data-n="3"
                  data-l="w3:83.2:86.5:r"
                  style={{ left: "1004px", top: "330px", width: "196px" }}
                >
                  <b>She decides</b>
                  <span>Approve it, change it or skip the gap.</span>
                </div>
                <Lines />
              </div>
            </article>
            <article className="stp">
              <header>
                <p className="mono">Step 4</p>
                <h3>A resume she can defend</h3>
                <p className="ask">
                  <b>Riya asks:</b> Can I send this today, and in my own design?
                </p>
              </header>
              <div className="viz" style={{ height: "530px" }}>
                <div className="dk" id="w4" style={{ left: "236px", top: "80px", width: "728px" }}>
                  <div className="win">
                    <WindowBar />
                    <Picture
                      file="step4.webp"
                      width={2050}
                      height={1020}
                      alt="The final resume preview with the new line marked NEW."
                    />
                  </div>
                </div>
                <div className="mv">
                  <div className="crop">
                    <div className="shot">
                      <Picture file="step4_m.webp" width={975} height={1330} alt="" />
                      <span className="pt" style={{ left: "89%", top: "9.4%" }} aria-hidden="true">
                        1
                      </span>
                      <span className="pt" style={{ left: "95%", top: "23.5%" }} aria-hidden="true">
                        2
                      </span>
                      <span className="pt" style={{ left: "92%", top: "93%" }} aria-hidden="true">
                        3
                      </span>
                    </div>
                  </div>
                </div>
                <div
                  className="pill"
                  data-n="1"
                  data-l="w4:36.4:3.4:t"
                  style={{ left: "0px", top: "0px", width: "196px" }}
                >
                  <b>“ATS-readable format”</b>
                  <span>Not a promise to pass an ATS.</span>
                </div>
                <div
                  className="pill"
                  data-n="2"
                  data-l="w4:96:19.6:r"
                  style={{ left: "1004px", top: "170px", width: "196px" }}
                >
                  <b>Copy new lines</b>
                  <span>For her own resume design.</span>
                </div>
                <div
                  className="pill"
                  data-n="3"
                  data-l="w4:5.6:80.9:l"
                  style={{ left: "0px", top: "370px", width: "196px" }}
                >
                  <b>New lines are marked</b>
                  <span>In the preview only, never in the PDF.</span>
                </div>
                <Lines />
              </div>
            </article>
          </div>
        </section>
        {/* ---------- Decision 1: no match score ---------- */}
        <section id="d1" data-ch="de">
          <div className="w">
            <header className="hd">
              <p className="lab">Key decision 1 of 4</p>
              <h2>
                Why I removed the <mark>match score</mark>
              </h2>
              <p className="lead lm">
                My first plan kept a score and put blockers above it. On my own job posts, high scores still hid hard
                gaps.
              </p>
            </header>
            <div className="viz" style={{ height: "534px" }} data-c="el:o1:r>bd:0:23.6:l">
              <div className="nb bad" id="o1" style={{ left: 0, top: 0, width: "384px", height: "255px" }}>
                <p className="n s">9/10</p>
                <p className="nl">for a vague job post of just 6 lines</p>
              </div>
              <div className="nb bad" id="o2" style={{ left: 0, top: "279px", width: "384px", height: "255px" }}>
                <p className="n s">8/10</p>
                <p className="nl">for a job whose headline requirement I didn’t have</p>
              </div>
              <DownArrow />
              <div id="bd" style={{ left: "504px", top: "0px", width: "696px" }}>
                <div className="win">
                  <WindowBar />
                  <Picture
                    file="board.webp"
                    width={1578}
                    height={1130}
                    alt="The live results: a plain count in three groups, a location check and the next step."
                  />
                </div>
              </div>
              <Lines />
            </div>
            <p className="big">
              “A high score made me over-confident; a low one made me give up.{" "}
              <b>I wanted neither, just an honest picture and a way to close the gaps.”</b>
            </p>
            <dl className="strip">
              <div>
                <dt>Why</dt>
                <dd>
                  A score can push a user’s confidence too high or too low. And a percentage doesn’t say what it was
                  calculated on.
                </dd>
              </div>
              <div>
                <dt>I decided</dt>
                <dd>No score at all. Hard blockers sit above the results as flags.</dd>
              </div>
              <div>
                <dt>Result</dt>
                <dd>Shipped. Whether it helps people decide better is not tested yet.</dd>
              </div>
            </dl>
          </div>
        </section>
        {/* ---------- Decision 2: the code sets the status ---------- */}
        <section id="d2" data-ch="de">
          <div className="w">
            <header className="hd">
              <p className="lab">Key decision 2 of 4</p>
              <h2>
                The AI gives the fact. The code <mark>decides</mark>
              </h2>
              <p className="lead ll">
                Same resume, same job, three different answers. If the same resume gets a different answer every time,
                no answer can be trusted.
              </p>
            </header>
            <div className="runs2">
              <div className="run">
                <b>Run 1</b>
                <span className="tl" aria-hidden="true">
                  <i className="on" />
                  <i className="on" />
                  <i className="on" />
                  <i className="on" />
                  <i className="on" />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  <b>5</b> to ask, <b>4</b> not shown
                </span>
              </div>
              <div className="run">
                <b>Run 2</b>
                <span className="tl" aria-hidden="true">
                  <i className="on" />
                  <i className="on" />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  <b>2</b> to ask, <b>7</b> not shown
                </span>
              </div>
              <div className="run">
                <b>Run 3</b>
                <span className="tl" aria-hidden="true">
                  <i className="on" />
                  <i className="on" />
                  <i className="on" />
                  <i className="on" />
                  <i />
                  <i />
                  <i />
                  <i />
                  <i />
                </span>
                <span>
                  <b>4</b> to ask, <b>5</b> not shown
                </span>
              </div>
            </div>
            <p className="cap" style={{ textAlign: "center", margin: "20px auto 0", maxWidth: "34em" }}>
              Nine gaps each time. Gold: the tool asks you. Empty: “Not shown”. On another job post the AI called almost
              every gap “normal”: 19 questions, 0 Not shown.
            </p>
            <div style={{ marginTop: "88px" }}>
              <div
                className="viz"
                style={{ height: "430px" }}
                data-c="el:k1:r>q1:0:34:l:#B98900|el:k2:r>q1:0:50:l:#B98900|el:k3:r>q1:0:66:l:#B98900|el:k4:r>q2:0:42:l:#8A908C|el:k5:r>q2:0:60:l:#8A908C"
              >
                <p className="mono" style={{ left: 0, top: 0 }}>
                  The AI names the kind of gap
                </p>
                <div className="node" id="k1" style={{ left: 0, top: "48px", width: "340px" }}>
                  Soft skill
                </div>
                <div className="node" id="k2" style={{ left: 0, top: "124px", width: "340px" }}>
                  Normal for your current role
                </div>
                <div className="node" id="k3" style={{ left: 0, top: "200px", width: "340px" }}>
                  Anything else
                </div>
                <div className="node" id="k4" style={{ left: 0, top: "276px", width: "340px" }}>
                  Named tool, no hint in the resume
                </div>
                <div className="node" id="k5" style={{ left: 0, top: "352px", width: "340px" }}>
                  Core work of a different field
                </div>
                <DownArrow />
                <p className="mono" style={{ left: "800px", top: 0 }}>
                  A fixed rule in code sets the status
                </p>
                <div className="stat gold" id="q1" style={{ left: "800px", top: "64px", width: "400px" }}>
                  <h3>Needs your input</h3>
                  <p>Worth asking about.</p>
                </div>
                <div className="stat" id="q2" style={{ left: "800px", top: "280px", width: "400px" }}>
                  <h3>Not shown</h3>
                  <p>But you can still say “I’ve done this”.</p>
                </div>
                <Lines />
              </div>
            </div>
            <dl className="strip">
              <div>
                <dt>Why</dt>
                <dd>
                  Running the AI three times and taking the majority would have cost three times as much and made people
                  wait three times as long.
                </dd>
              </div>
              <div>
                <dt>I decided</dt>
                <dd>
                  A fixed rule in code, written the way a hiring panel reads a profile: look at the person’s current
                  role.
                </dd>
              </div>
              <div>
                <dt>AI did</dt>
                <dd>Proposed options, ran the tests, suggested the final general rule.</dd>
              </div>
            </dl>
          </div>
        </section>
        {/* ---------- Decision 3: ask before writing ---------- */}
        <section id="d3" data-ch="de">
          <div className="w">
            <header className="hd">
              <p className="lab">Key decision 3 of 4</p>
              <h2>
                Why the AI <mark>asks</mark> before it writes
              </h2>
              <p className="lead ll">
                A job seeker I interviewed had an AI rewrite that described her project, still in testing, as if it had
                real results. She didn’t apply with that resume.
              </p>
            </header>
            <div className="viz" style={{ height: "470px" }} data-c="el:c1:r>c2:0:20:l|el:c2:r>c3:0:40:l">
              <p className="nl" style={{ left: 0, top: 0 }}>
                The AI asks
              </p>
              <div className="r3" id="c1" style={{ left: "0px", top: "48px", width: "352px" }}>
                <div className="crop">
                  <Picture file="card_ask.webp" width={895} height={544} alt="The AI asks if you have done this." />
                </div>
              </div>
              <DownArrow />
              <p className="nl" style={{ left: "424px", top: 0 }}>
                You answer, Hinglish or English
              </p>
              <div className="r4" id="c2" style={{ left: "424px", top: "48px", width: "352px" }}>
                <div className="crop">
                  <Picture
                    file="card_answer.webp"
                    width={895}
                    height={914}
                    alt="Two follow-up questions with typed answers."
                  />
                </div>
              </div>
              <DownArrow />
              <p className="nl" style={{ left: "848px", top: 0 }}>
                One clean line, and you approve it
              </p>
              <div className="r3" id="c3" style={{ left: "848px", top: "48px", width: "352px" }}>
                <div className="crop">
                  <Picture
                    file="card_draft.webp"
                    width={895}
                    height={435}
                    alt="The drafted line with the person’s own words underlined."
                  />
                </div>
              </div>
              <Lines />
            </div>
            <p className="big">
              “We can’t add this… have you done similar work?” <b>That is how it says no.</b>
            </p>
            <dl className="strip">
              <div>
                <dt>Why</dt>
                <dd>
                  A line you can’t defend in an interview is worse than a gap. The AI acts like an assistant that
                  suggests, not a generator that invents.
                </dd>
              </div>
              <div>
                <dt>I decided</dt>
                <dd>
                  Ask first, the question flow, and the rules the check enforces. The AI drafts the line from the user’s
                  answer.
                </dd>
              </div>
              <div>
                <dt>Checked</dt>
                <dd>
                  17 test answers, run twice: every drafted line passed the code check. 10/10 runs with Hinglish answers
                  came back in clean English. A small test set for this project, not real users.
                </dd>
              </div>
            </dl>
          </div>
        </section>
        {/* ---------- Decision 4: not an agent ---------- */}
        <section id="d4" data-ch="de">
          <div className="w">
            <header className="hd">
              <p className="lab">Key decision 4 of 4</p>
              <h2>
                Why my AI tool <mark>isn’t an agent</mark>
              </h2>
              <p className="lead ll">
                When I mapped agent UX patterns, the obvious next move was a proactive “job watcher”: store your resume,
                watch job boards, tailor and suggest on its own. I didn’t build it.
              </p>
            </header>
            <div
              className="viz"
              style={{ height: "560px" }}
              data-c="el:you:t>u1:100:40:r|el:you:t2>u2:0:50:l|el:you:b>u3:100:50:r|el:you:b2>u4:0:50:l"
            >
              <div
                className="stat dk"
                id="you"
                style={{ left: "450px", top: "218px", width: "300px", textAlign: "center" }}
              >
                <h3>The user stays in control</h3>
              </div>
              <div id="u1" style={{ left: "0px", top: "0px", width: "400px" }}>
                <div className="crop">
                  <Picture
                    file="card_shown.webp"
                    width={890}
                    height={506}
                    alt="A Shown card with the link Not a match?"
                  />
                </div>
              </div>
              <p style={{ left: 0, top: "244px", width: "380px" }}>
                <b>Check and push back.</b> See the job post line behind each match, or say “Not a match?”
              </p>
              <div id="u2" style={{ left: "800px", top: "60px", width: "400px" }}>
                <div className="crop">
                  <Picture file="ctl_stop.webp" width={975} height={280} alt="A stop button under the running step." />
                </div>
              </div>
              <p style={{ left: "800px", top: "192px", width: "380px" }}>
                <b>Stop.</b> While it works. Your text is kept.
              </p>
              <div id="u3" style={{ left: "0px", top: "390px", width: "400px" }}>
                <div className="crop">
                  <Picture file="ctl_change.webp" width={975} height={190} alt="An answer with a pencil." />
                </div>
              </div>
              <p style={{ left: 0, top: "486px", width: "380px" }}>
                <b>Change.</b> A pencil on every answer.
              </p>
              <div id="u4" style={{ left: "800px", top: "390px", width: "400px" }}>
                <div className="crop">
                  <Picture file="ctl_undo.webp" width={975} height={190} alt="Line added, with an Undo link." />
                </div>
              </div>
              <p style={{ left: "800px", top: "486px", width: "380px" }}>
                <b>Undo.</b> Right after a line is added.
              </p>
              <Lines />
            </div>
            <p className="big">
              “My tool is human-in-the-loop, not an agent:{" "}
              <b>the user stays in control and the tool only uses what they tell it.”</b>
            </p>
            <dl className="strip">
              <div>
                <dt>Why</dt>
                <dd>
                  An agent would need to store your resume, and that’s a privacy question I’d only ask with your
                  permission, in a later version.
                </dd>
              </div>
              <div>
                <dt>I decided</dt>
                <dd>First, the basic tool had to go live and work. The AI mapped the patterns; I made the call.</dd>
              </div>
              <div>
                <dt>Not tested</dt>
                <dd>Whether users want a watcher later is a hypothesis.</dd>
              </div>
            </dl>
          </div>
        </section>
        {/* ---------- Design system ---------- */}
        <section id="craft" data-ch="ds">
          <div className="w">
            <header className="hd">
              <p className="lab">Design system</p>
              <h2>
                A small system, kept <mark>readable</mark>
              </h2>
            </header>
            <div className="ui">
              <div className="card">
                <p className="mono">Font</p>
                <p className="aa">Aa</p>
                <p>
                  I chose Geist because it’s clean and simple, and it fits an AI SaaS tool: dense result screens stay
                  easy to read for everyone.
                </p>
                <p className="cap">Sizes: 46, 24, 20, 16, 14</p>
              </div>
              <div className="card">
                <p className="mono">Colours</p>
                <ul className="sws">
                  <li>
                    <i style={{ background: "#211F1E" }} />
                    <span>Text, chat buttons</span>
                  </li>
                  <li>
                    <i style={{ background: "#6B6E7D" }} />
                    <span>Help text</span>
                  </li>
                  <li>
                    <i style={{ background: "#15803D" }} />
                    <span>Green text</span>
                  </li>
                  <li>
                    <i style={{ background: "#16A34A" }} />
                    <span>Finishing actions</span>
                  </li>
                  <li>
                    <i style={{ background: "#C0A400" }} />
                    <span>Needs your input</span>
                  </li>
                  <li>
                    <i style={{ background: "#B91C1C" }} />
                    <span>Warnings</span>
                  </li>
                  <li>
                    <i style={{ background: "#2A5AC1" }} />
                    <span>Related work</span>
                  </li>
                </ul>
              </div>
              <div className="card">
                <p className="mono">Contrast on the app’s page</p>
                <ul className="cb">
                  <li>
                    <i style={{ background: "#211F1E", width: "100.0%" }} />
                    <b>16.1</b>
                  </li>
                  <li>
                    <i style={{ background: "#6B6E7D", width: "30.7%" }} />
                    <b>4.95</b>
                  </li>
                  <li>
                    <i style={{ background: "#15803D", width: "30.5%" }} />
                    <b>4.91</b>
                  </li>
                  <li>
                    <i style={{ background: "#16A34A", width: "19.9%" }} />
                    <b>3.2</b>
                  </li>
                  <li>
                    <i style={{ background: "#C0A400", width: "14.9%" }} />
                    <b>2.4</b>
                  </li>
                  <li>
                    <i style={{ background: "#B91C1C", width: "39.1%" }} />
                    <b>6.3</b>
                  </li>
                  <li>
                    <i style={{ background: "#2A5AC1", width: "38.5%" }} />
                    <b>6.2</b>
                  </li>
                </ul>
                <p className="cap">
                  Text needs 4.5. Gold and bright green are only for bars, dots and buttons. Fixing next: white text on
                  the green button is 3.3.
                </p>
              </div>
            </div>
          </div>
        </section>
        {/* ---------- Four small choices ---------- */}
        <section id="small" data-ch="ds">
          <div className="w">
            <header className="hd">
              <p className="lab">Small details</p>
              <h2>
                Four small choices that <mark>protect trust</mark>
              </h2>
            </header>
            <ul className="mc">
              <li>
                <div className="cv">
                  <Picture file="micro_shown.webp" width={895} height={405} alt="Your resume already shows 5 of 12." />
                </div>
                <h3>“Shown”, not “proven”</h3>
                <p>
                  “Proven” claims too much, and a gap would feel like failing a test. “Shown” is what the tool can
                  honestly say, and it keeps the summary confident.
                </p>
              </li>
              <li>
                <div className="cv">
                  <Picture file="micro_pencil.webp" width={600} height={190} alt="An answer with a pencil." />
                </div>
                <h3>A pencil on the answer</h3>
                <p>
                  In place of a “Change answer” button, a small pencil sits right on the answer, and the edit happens in
                  the text itself. No extra step.
                </p>
              </li>
              <li>
                <div className="cv">
                  <Picture file="micro_privacy.webp" width={895} height={485} alt="The privacy question." />
                </div>
                <h3>Privacy, asked after reading</h3>
                <p>
                  A privacy popup at the start feels wrong. What if the resume has no number or email at all? So the
                  tool reads first, and asks only if it actually found them.
                </p>
              </li>
              <li>
                <div className="cv">
                  <Picture file="micro_sync.webp" width={1426} height={203} alt="A card marked Answering in chat." />
                </div>
                <h3>“Answering in chat”</h3>
                <p>
                  The open card says where the work is happening, so the board and the chat feel like one tool, and the
                  user always knows where to look next.
                </p>
              </li>
            </ul>
          </div>
        </section>
        {/* ---------- Twelve states ---------- */}
        <section id="edge" data-ch="st">
          <div className="w">
            <header className="hd">
              <p className="lab">Edge cases</p>
              <h2>
                What it does when things <mark>aren’t perfect</mark>
              </h2>
              <p className="lead">I designed 25+ states. These 12 are from the live app.</p>
            </header>
            <ul className="sg">
              <li>
                <div className="crop">
                  <Picture
                    file="state_notjob.webp"
                    width={975}
                    height={790}
                    alt="A recipe pasted as a job post, with a message that it doesn’t look like one."
                  />
                </div>
                <h3>Not a job post</h3>
                <p>Points to what a job post should have.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture
                    file="state_pdf.webp"
                    width={975}
                    height={790}
                    alt="The PDF may be scanned. A text box is offered."
                  />
                </div>
                <h3>Can’t read the PDF</h3>
                <p>Explains why and offers paste instead.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture
                    file="state_slow.webp"
                    width={975}
                    height={790}
                    alt="That took too long. Your job post and resume are still here."
                  />
                </div>
                <h3>Took too long</h3>
                <p>Inputs kept. The check isn’t used up.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture
                    file="state_declined.webp"
                    width={975}
                    height={790}
                    alt="Okay, I won’t add it. It stays as Not shown."
                  />
                </div>
                <h3>“I haven’t done this”</h3>
                <p>It stays as Not shown.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture file="state_empty.webp" width={975} height={790} alt="Empty job post box." />
                </div>
                <h3>Nothing pasted</h3>
                <p>Says so in place. A sample is one tap away.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture file="state_short.webp" width={975} height={790} alt="A two-word job post." />
                </div>
                <h3>Too short to read</h3>
                <p>Says what it needs: the full post.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture file="state_checking.webp" width={975} height={790} alt="The checking step." />
                </div>
                <h3>Checking</h3>
                <p>Real steps, and a Stop button.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture file="state_drafting.webp" width={975} height={790} alt="Using only what you told me." />
                </div>
                <h3>Drafting</h3>
                <p>It says what it is working from.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture file="state_lowconf.webp" width={920} height={745} alt="The board tabs." />
                </div>
                <h3>Low confidence</h3>
                <p>It asks or says “Not shown”. It never guesses.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture file="state_edit.webp" width={975} height={790} alt="The line in an edit box." />
                </div>
                <h3>Change the draft</h3>
                <p>Edit the line where it is.</p>
              </li>
              <li>
                <div className="crop">
                  <Picture file="state_ready.webp" width={975} height={790} alt="1 line added, 2 gaps not answered." />
                </div>
                <h3>Stopped early</h3>
                <p>“I didn’t add anything for them.”</p>
              </li>
              <li>
                <div className="crop">
                  <Picture file="state_nolines.webp" width={975} height={790} alt="Your resume stays as it was." />
                </div>
                <h3>No new lines</h3>
                <p>No padding to look useful.</p>
              </li>
            </ul>
            <h3 className="sub">The full set I designed in Figma</h3>
            <div
              className="wall"
              role="img"
              aria-label="Thirty laptop screens from the Figma file: job post, resume, errors, checking, results, gap questions, drafts, ready and feedback screens."
            >
              <Picture file="fig_01.webp" width={420} height={298} alt="" />
              <Picture file="fig_02.webp" width={420} height={298} alt="" />
              <Picture file="fig_03.webp" width={420} height={298} alt="" />
              <Picture file="fig_04.webp" width={420} height={298} alt="" />
              <Picture file="fig_05.webp" width={420} height={298} alt="" />
              <Picture file="fig_06.webp" width={420} height={298} alt="" />
              <Picture file="fig_07.webp" width={420} height={298} alt="" />
              <Picture file="fig_08.webp" width={420} height={298} alt="" />
              <Picture file="fig_09.webp" width={420} height={298} alt="" />
              <Picture file="fig_10.webp" width={420} height={298} alt="" />
              <Picture file="fig_11.webp" width={420} height={298} alt="" />
              <Picture file="fig_12.webp" width={420} height={298} alt="" />
              <Picture file="fig_13.webp" width={420} height={298} alt="" />
              <Picture file="fig_14.webp" width={420} height={298} alt="" />
              <Picture file="fig_15.webp" width={420} height={298} alt="" />
              <Picture file="fig_16.webp" width={420} height={298} alt="" />
              <Picture file="fig_17.webp" width={420} height={298} alt="" />
              <Picture file="fig_18.webp" width={420} height={298} alt="" />
              <Picture file="fig_19.webp" width={420} height={298} alt="" />
              <Picture file="fig_20.webp" width={420} height={298} alt="" />
              <Picture file="fig_21.webp" width={420} height={298} alt="" />
              <Picture file="fig_22.webp" width={420} height={298} alt="" />
              <Picture file="fig_23.webp" width={420} height={298} alt="" />
              <Picture file="fig_24.webp" width={420} height={298} alt="" />
              <Picture file="fig_25.webp" width={420} height={298} alt="" />
              <Picture file="fig_26.webp" width={420} height={298} alt="" />
              <Picture file="fig_27.webp" width={420} height={298} alt="" />
              <Picture file="fig_28.webp" width={420} height={298} alt="" />
              <Picture file="fig_29.webp" width={420} height={298} alt="" />
              <Picture file="fig_30.webp" width={420} height={298} alt="" />
            </div>
            <p className="cap" style={{ textAlign: "center", margin: "24px auto 0", maxWidth: "none" }}>
              30 laptop screens, plus 5 for phones. An earlier version, when the working name was REvidence.
            </p>
          </div>
        </section>
        {/* ---------- Iterations ---------- */}
        <section id="process" data-ch="it">
          <div className="w">
            <header className="hd">
              <p className="lab">Iterations</p>
              <h2>What I tried before the final version</h2>
            </header>
            <div className="viz" style={{ height: "490px" }} data-c="el:sk:r>lv:0:42:l">
              <div className="r1" id="sk" style={{ left: "0px", top: "0px", width: "552px" }}>
                <div className="crop">
                  <Picture
                    file="sketch.webp"
                    width={1000}
                    height={819}
                    alt="My paper sketch of the result screen, with no score."
                  />
                </div>
              </div>
              <p className="mono" style={{ left: 0, top: "464px" }}>
                Paper sketch, already no score
              </p>
              <DownArrow />
              <div className="r4" id="lv" style={{ left: "648px", top: "0px", width: "552px" }}>
                <div className="win">
                  <WindowBar />
                  <Picture file="board.webp" width={1578} height={1130} alt="The live results." />
                </div>
              </div>
              <p className="mono" style={{ left: "648px", top: "464px" }}>
                The live app
              </p>
              <Lines />
            </div>
            <h3 className="sub">The result summary</h3>
            <ol className="ver">
              <li>
                <span>Version 1</span>
                <b>A match score, with blockers above it</b>
                <p>High scores still hid hard gaps, 7 times</p>
              </li>
              <li>
                <span>Version 2</span>
                <b>No score, blockers as flags</b>
                <p>Kept</p>
              </li>
              <li>
                <span>Version 3</span>
                <b>“7 proven, 3 shown, 2 gap”</b>
                <p>“Proven” claims too much</p>
              </li>
              <li className="fin">
                <span>Final</span>
                <b>“Shows 5 of 12”, three groups, one next step</b>
                <p>Shipped</p>
              </li>
            </ol>
            <h3 className="sub">How a gap gets its status</h3>
            <ol className="ver v5">
              <li>
                <span>Version 1</span>
                <b>AI decides each gap’s status</b>
                <p>5/4, then 2/7, then 4/5</p>
              </li>
              <li>
                <span>Version 2</span>
                <b>Same, plus my profile rule</b>
                <p>One gap still flipped</p>
              </li>
              <li>
                <span>Version 3</span>
                <b>AI names a kind, code sets the status</b>
                <p>19 questions, 0 Not shown</p>
              </li>
              <li>
                <span>Version 4</span>
                <b>A rule for each line</b>
                <p>Each rule moved the problem</p>
              </li>
              <li className="fin">
                <span>Final</span>
                <b>One general rule</b>
                <p>Shipped, after 6 rounds</p>
              </li>
            </ol>
          </div>
        </section>
        {/* ---------- When AI got it wrong ---------- */}
        <section id="ai" data-ch="ai">
          <div className="w">
            <header className="hd">
              <p className="lab">Working with AI</p>
              <h2>
                When AI got it wrong, <mark>I logged it</mark>
              </h2>
            </header>
            <div className="wr">
              <div className="wh" aria-hidden="true">
                <span>What went wrong</span>
                <span>How it was caught</span>
                <span>What changed</span>
              </div>
              <div className="wl">
                <p>
                  <b>
                    A research summary said a Reddit post changed “supported” to “led”. The post said no such thing.
                  </b>
                </p>
                <p>
                  <span className="mo">How it was caught</span>I opened every source link myself.
                </p>
                <p>
                  <span className="mo">What changed</span>Every quote is checked against its source.
                </p>
              </div>
              <div className="wl">
                <p>
                  <b>
                    Matching started before the user answered the privacy question, so contact details could reach the
                    AI.
                  </b>
                </p>
                <p>
                  <span className="mo">How it was caught</span>A review of the build, done with Claude.
                </p>
                <p>
                  <span className="mo">What changed</span>Matching now waits for the answer.
                </p>
              </div>
              <div className="wl">
                <p>
                  <b>
                    The AI suggested skipping the browser check before a merge, and I accepted. A layout bug went live.
                  </b>
                </p>
                <p>
                  <span className="mo">How it was caught</span>I saw it on the live site.
                </p>
                <p>
                  <span className="mo">What changed</span>No UI change is merged without being seen on screen.
                </p>
              </div>
            </div>
            <p className="big">
              AI is fast and confident. <b>So the checks are built into the process, and the last check is mine.</b>
            </p>
          </div>
        </section>
        {/* ---------- The live bug ---------- */}
        <section id="bug" data-ch="ai">
          <div className="w">
            <header className="hd">
              <p className="lab">Fixing a live bug</p>
              <h2>Three days it didn’t work</h2>
              <p className="lead ll">
                Right after going live with real AI, long resumes kept failing. I tried again and again. The logs showed
                the cause: each AI try had 25 seconds and one retry.
              </p>
            </header>
            <div className="viz" style={{ height: "330px" }} data-c="arcb">
              <div className="nb bad" id="n1b" style={{ left: 0, top: "108px", width: "384px" }}>
                <p className="n">51 s</p>
                <p className="nl">Matching gave up at about 51 seconds</p>
              </div>
              <div className="pill pl" id="pb" style={{ left: "408px", top: 0, width: "384px", textAlign: "center" }}>
                <b>Groups of 5</b>
                <span>at the same time, with higher limits</span>
              </div>
              <DownArrow />
              <div className="nb ok" id="n0b" style={{ left: "816px", top: "108px", width: "384px" }}>
                <p className="n">13 s</p>
                <p className="nl">Matching finished in about 13 seconds</p>
              </div>
              <Lines />
            </div>
            <dl className="strip">
              <div>
                <dt>Fair limits</dt>
                <dd>A timeout gives the check back. It isn’t taken from the user’s daily limit.</dd>
              </div>
              <div>
                <dt>A way back</dt>
                <dd>A crash shows a way back, not a blank page.</dd>
              </div>
              <div>
                <dt>Who did it</dt>
                <dd>Claude Code wrote the fix.</dd>
              </div>
            </dl>
          </div>
        </section>
        {/* ---------- Results ---------- */}
        <section id="results" data-ch="re">
          <div className="w">
            <header className="hd">
              <p className="lab">Results</p>
              <h2>
                Live and public, in <mark>numbers</mark>
              </h2>
              <p className="lead ll">
                Launched on Contra, Peerlist and LinkedIn, with a launch video and a card on my portfolio. These are
                build numbers, not usage numbers.
              </p>
            </header>
            <ul className="met">
              <li>
                <strong>37</strong>
                <p>days from first note to public launch</p>
              </li>
              <li>
                <strong>25+</strong>
                <p>states designed in Figma, 12 shown here from the live app</p>
              </li>
              <li>
                <strong>13 s</strong>
                <p>to match a long resume, down from failing at 51 s</p>
              </li>
              <li>
                <strong>$5</strong>
                <p>monthly cap on AI cost</p>
              </li>
              <li>
                <strong>5</strong>
                <p>checks per device a day, plus a daily total for everyone</p>
              </li>
              <li>
                <strong>0</strong>
                <p>resumes stored</p>
              </li>
            </ul>
            <p className="big">
              <b>Real usage numbers will be added here in January.</b> Early counts are mostly my own tests, so I don’t
              show them as usage.
            </p>
          </div>
        </section>
        {/* ---------- What I learned ---------- */}
        <section id="learned" data-ch="re">
          <div className="w">
            <header className="hd">
              <p className="lab">What I learned</p>
              <h2>What this project changed in me</h2>
              <p className="lead ll">
                I used to trust the match score and kept tailoring my resume to raise it. Building Proofline, I saw that
                a number only moved my confidence up or down. What I needed was to know which line proved what.
              </p>
            </header>
            <ul className="le">
              <li>
                <h3>What I’d never do again</h3>
                <p>
                  I ran the same flow 15–20 times while improving it, but mostly with the same sample. Real users bring
                  different resumes, different job posts and a different number of gaps. Now I test with varied, real
                  inputs, not one sample I know by heart.
                </p>
              </li>
              <li>
                <h3>The three days it didn’t work</h3>
                <p>
                  I tried again and again, on phone and desktop. I shortened the job post. I even made a dummy resume
                  that matched the job post. Nothing worked, because the problem wasn’t my input. The logs showed the
                  cause. Now, when something breaks, I look for evidence before I change things.
                </p>
              </li>
              <li>
                <h3>How this was different</h3>
                <p>
                  This project taught me how people talk to an AI: what they expect back, and how little they want to
                  explain. So the user only answers what the AI asks, without having to think too hard. The AI writes
                  the line, but the thoughts are theirs.
                </p>
              </li>
              <li>
                <h3>What I’d do differently from zero</h3>
                <p>
                  I’d talk to far more real users, much earlier. I only spoke with a job seeker and an HR recruiter. And
                  I’d sit with people while they use it live, not just send them a link.
                </p>
              </li>
            </ul>
          </div>
        </section>
        {/* ---------- Limits and next steps ---------- */}
        <section id="next" data-ch="re">
          <div className="w">
            <header className="hd">
              <p className="lab">Limits and next steps</p>
              <h2>
                What I <mark>don’t know</mark> yet
              </h2>
            </header>
            <ul className="le three">
              <li>
                <h3>No test with real users yet</h3>
                <p>
                  Everything was checked on my own job posts, a sample persona and a small test set. Five real job
                  seekers come next.
                </p>
              </li>
              <li>
                <h3>Does “no score” help people decide?</h3>
                <p>It’s my strongest belief and it’s untested. People may still want a number.</p>
              </li>
              <li>
                <h3>Drafts vary between runs</h3>
                <p>The same answer can give slightly different wording. The code check looks at the facts.</p>
              </li>
              <li>
                <h3>No full accessibility audit</h3>
                <p>Colour contrast and 16px inputs are checked. A screen-reader pass isn’t done.</p>
              </li>
              <li>
                <h3>No A/B test</h3>
                <p>Too little traffic to run one honestly, so I don’t claim one.</p>
              </li>
              <li>
                <h3>Unusual resumes</h3>
                <p>Other languages and very long resumes are only partly tested.</p>
              </li>
            </ul>
            <h3 className="sub">So next, I’d watch before I build</h3>
            <ol className="rule3">
              <li>
                <h3>Watch real use</h3>
                <p>Think-aloud tests with job seekers on their own resumes.</p>
              </li>
              <li>
                <h3>Tune the drafts</h3>
                <p>Once real users have used them.</p>
              </li>
              <li>
                <h3>Then grow it</h3>
                <p>Clearer errors, matched colour names, and an agent only with consent.</p>
              </li>
            </ol>
          </div>
        </section>
        {/* ---------- Ending ---------- */}
        <section id="try" data-ch="re" className="last">
          <div className="w">
            <div className="end2">
              <h2>
                Try it with your <mark>own resume</mark>
              </h2>
              <p className="ctas">
                <a className="btn2" href="https://devdesign.framer.ai/case-study/mylab">
                  MyLab case study
                </a>
                <Link className="btn lg" href="/">
                  Try the live tool
                </Link>
              </p>
              <p className="lk">
                <a href="https://devdesign.framer.ai">devdesign.framer.ai</a>
                <a href="mailto:hey.dev.design@gmail.com">hey.dev.design@gmail.com</a>
              </p>
              <div style={{ marginTop: "80px" }}>
                <div className="viz" style={{ height: "560px" }}>
                  <div className="dk" style={{ left: "170px", top: 0, width: "860px" }}>
                    <div className="win">
                      <WindowBar />
                      <Picture
                        file="laptop_final.webp"
                        width={2400}
                        height={1500}
                        alt="The finished resume on a laptop."
                      />
                    </div>
                  </div>
                  <div className="dk r1" style={{ left: 0, top: "70px", width: "224px", zIndex: "4" }}>
                    <div className="phone">
                      <Picture file="phone_results.webp" width={975} height={2000} alt="The results on a phone." />
                    </div>
                  </div>
                  <div className="r2" style={{ left: "976px", top: "70px", width: "224px", zIndex: "4" }}>
                    <div className="phone">
                      <Picture
                        file="phone_final.webp"
                        width={975}
                        height={2000}
                        alt="The finished resume on a phone."
                      />
                    </div>
                  </div>
                  <Lines />
                </div>
              </div>
              <p className="cap">
                Designed and built by Dev. Screens are from the real app in demo mode with sample data.
              </p>
            </div>
          </div>
        </section>
      </main>
      <ConnectorLines />
    </div>
  );
}
