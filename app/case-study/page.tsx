import type { Metadata } from "next";
import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/product";
import { Arrow, Dot, Frame, Picture, Step } from "./parts";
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
*/
export default function CaseStudyPage() {
  return (
    <div className="cs">
      <header className="top wrap">
        <Link className="logo" href="/">
          <Picture file="logo.svg" width={32} height={32} alt="" first />
          Proofline
        </Link>
        <Link className="live" href="/">
          Try the live tool
        </Link>
      </header>

      <SectionMenu />

      <main id="main">
        {/* data-ch = the chapter in the section menu (SectionMenu.tsx) */}

        {/* ---------- Cover ---------- */}
        <section id="cover" data-ch="overview" className="cover">
          <div className="wrap">
            <p className="lab">Case study: product design and build</p>
            <h1>
              An AI resume tool that shows its <mark>proof.</mark>
            </h1>
            <div className="cgrid">
              <div className="cleft">
                <p className="lead">
                  I tracked 133 job applications and got not one call from them. So I built the tool I wished I had.
                </p>
                <dl>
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
              <figure className="proof">
                <div className="pcol">
                  <p className="plabel">Riya’s resume</p>
                  <div className="sheet">
                    <p className="sname">Riya Sharma</p>
                    <p className="ssub">Delhi, India, sample resume</p>
                    <p className="shead">Experience</p>
                    <p className="srole">Operations Executive, Northstar Retail</p>
                    <p className="ssub l">2022–Present</p>
                    <ul>
                      <li>
                        <span className="pline">
                          Built weekly inventory trackers in Excel using pivot tables and VLOOKUP for 3 regional warehouses.
                        </span>
                      </li>
                      <li>Wrote SQL queries to pull daily order delays and stockout reports from warehouse tables.</li>
                      <li>Scheduled shifts and daily handovers for 5 warehouse associates.</li>
                      <li>Worked with 4 warehouse leads and finance to reconcile monthly stock counts.</li>
                    </ul>
                  </div>
                </div>
                <Arrow />
                <div className="pcol pc2">
                  <p className="plabel">What Proofline shows</p>
                  <Frame>
                    <Picture
                      file="card_shown.webp"
                      width={356}
                      height={202}
                      alt="A Shown card for Excel pivot tables and VLOOKUP. It quotes the exact resume line and the job post line it answers."
                      first
                    />
                  </Frame>
                  <figcaption>Each match quotes the line that proves it. Real app, demo mode, sample data.</figcaption>
                </div>
              </figure>
            </div>
          </div>
        </section>

        {/* ---------- 133 to 0 ---------- */}
        <section id="hook" data-ch="overview" className="hook">
          <div className="wrap">
            <p className="lab">Why I built it</p>
            <div className="big">
              <div>
                <strong>133</strong>
                <p>applications I tracked</p>
              </div>
              <div className="mid">
                <p>
                  My resume tool kept rating me an <b className="nb">80–90% match</b>
                </p>
                <Arrow />
              </div>
              <div>
                <strong>
                  <mark>0</mark>
                </strong>
                <p>calls from them</p>
              </div>
            </div>
            <p className="say">The score was high. Nothing on the screen showed me which line of my resume proved what.</p>
          </div>
        </section>

        {/* ---------- Why I built it ---------- */}
        <section id="why" data-ch="problem">
          <div className="wrap">
            <header className="sh">
              <p className="lab">The problem</p>
              <h2>
                A high score made me apply. A low one made me <mark>skip.</mark>
              </h2>
            </header>
            <div className="two">
              <div>
                <p>
                  Every job post asks for slightly different things. So I used a resume tool that scored my resume against each
                  one.
                </p>
                <p>
                  To tailor my resume, I tried AI tools. They added skills and projects I had never done, often in generic words
                  that a recruiter can spot. And tailoring inside the score tool needed a paid subscription.
                </p>
              </div>
              <figure>
                <Frame>
                  <Picture
                    file="verdicts.webp"
                    width={1220}
                    height={912}
                    alt="One job page with three different verdicts on the same resume: low resume match, fair match, and matches the required qualifications well."
                  />
                  <Dot number={1} x="93%" y="28.6%" />
                  <Dot number={2} x="41.8%" y="63.4%" />
                  <Dot number={3} x="24.5%" y="84.6%" />
                </Frame>
                <ol className="key">
                  <li>“Low resume match”</li>
                  <li>“Fair match”</li>
                  <li>“Matches well”</li>
                </ol>
                <figcaption>One job, one screen, three verdicts. Not one line of my resume to show why.</figcaption>
              </figure>
            </div>
            <div className="rule two want">
              <h3>What I wanted</h3>
              <div>
                <p>
                  Paste the job post and your resume, type nothing else, and the tool tells you what’s missing and how much of
                  the job you already show. To fill a gap, it asks a few basic questions about your field and your projects. You
                  answer in Hinglish or English, it prepares the line, you approve it, and your resume is built.
                </p>
                <p>
                  Think of a teacher who writes <b>“show your working”</b> next to a right answer. Proofline points to the line
                  that proves each requirement instead of giving you a score.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- How it works ---------- */}
        <section id="how" data-ch="solution">
          <div className="wrap">
            <header className="sh">
              <p className="lab">The solution</p>
              <h2>
                How it works, in <mark>four steps</mark>
              </h2>
              <p className="lead">Riya is a sample persona. Every screen is the real app.</p>
            </header>
            <ol className="track" aria-hidden="true">
              <li>Read</li>
              <li>Show</li>
              <li>Ask</li>
              <li>Send</li>
            </ol>

            <Step
              number={1}
              title="It reads first, then asks about privacy"
              question="Is this tool going to keep my phone number?"
              room="has-b"
              screenWidth="680px"
              ratio="0.6607"
              screen={{
                file: "step1.webp",
                width: 560,
                height: 370,
                alt: "The app has read the resume and asks before matching: keep the phone number and email, or hide them while checking.",
              }}
              phoneScreens={[
                {
                  file: "step1_m.webp",
                  width: 390,
                  height: 366,
                  alt: "The app has read the resume and asks before matching: keep the phone number and email, or hide them while checking.",
                  dots: [
                    { x: "93%", y: "15.5%" },
                    { x: "66%", y: "33%" },
                    { x: "90%", y: "95%" },
                  ],
                },
              ]}
              notes={[
                {
                  side: "r",
                  x: "0.635",
                  y: "0.222",
                  title: "Real steps",
                  text: "Each shows when the work is done. No fake wait.",
                },
                {
                  side: "r",
                  x: "0.455",
                  y: "0.389",
                  title: "Matching waits here",
                  text: "If she hides her details, they are taken out before her resume is sent.",
                },
                {
                  side: "b",
                  x: "0.750",
                  y: "0.846",
                  title: "Asked only if found",
                  text: "The tool found a phone number and an email, so it asks. Both come back in the final resume.",
                },
              ]}
            />

            <Step
              number={2}
              title="An honest picture, one gap at a time"
              question="What’s missing, and is it worth fixing?"
              room="has-b"
              screenWidth="920px"
              ratio="0.4549"
              screen={{
                file: "step2.webp",
                width: 1264,
                height: 575,
                alt: "Results: the resume already shows 5 of 12 requirements, with one gap open as a question in the chat.",
              }}
              phoneScreens={[
                {
                  file: "step2a_m.webp",
                  width: 390,
                  height: 312,
                  alt: "Results: the resume already shows 5 of 12 requirements, with one gap open as a question in the chat.",
                  dots: [{ x: "93%", y: "6%" }],
                },
                {
                  file: "step2b_m.webp",
                  width: 390,
                  height: 290,
                  alt: "",
                  dots: [{ x: "7.5%", y: "94%" }],
                },
              ]}
              notes={[
                { side: "r", x: "0.966", y: "0.165", title: "Counts, not a score", text: "Three groups she can act on." },
                { side: "b", x: "0.269", y: "0.861", title: "“I haven’t done this”", text: "A normal answer, not a failure." },
                {
                  side: "r",
                  x: "0.966",
                  y: "0.602",
                  title: "In sync",
                  text: "The open card says where the work is.",
                  laptopOnly: true,
                },
              ]}
              caption="Every question quotes the job post line it came from. Real app, demo mode, sample data."
            />

            <Step
              number={3}
              title="One line, from her own words"
              question="Will it make me sound like someone I’m not?"
              screenWidth="680px"
              ratio="0.6167"
              screen={{
                file: "step3.webp",
                width: 600,
                height: 370,
                alt: "Her two typed answers, and the resume line drafted from them with her own words underlined.",
              }}
              phoneScreens={[
                {
                  file: "step3_m.webp",
                  width: 390,
                  height: 410,
                  alt: "Her two typed answers, and the resume line drafted from them with her own words underlined.",
                  dots: [
                    { x: "94%", y: "3.5%" },
                    { x: "94%", y: "55%" },
                    { x: "92%", y: "94%" },
                  ],
                },
              ]}
              notes={[
                { side: "r", x: "0.972", y: "0.190", title: "Her answer", text: "Typed in her own words." },
                { side: "r", x: "0.868", y: "0.620", title: "Her words, underlined", text: "No new facts are added." },
                { side: "r", x: "0.847", y: "0.860", title: "She decides", text: "Approve it, change it or skip the gap." },
              ]}
            />

            <Step
              number={4}
              title="A resume she can defend"
              question="Can I send this today, and in my own design?"
              room="has-t"
              screenWidth="820px"
              ratio="0.4976"
              screen={{
                file: "step4.webp",
                width: 820,
                height: 408,
                alt: "The final resume preview with the new line marked NEW, and buttons to download the PDF or copy the new lines.",
              }}
              phoneScreens={[
                {
                  file: "step4_m.webp",
                  width: 390,
                  height: 532,
                  alt: "The final resume preview with the new line marked NEW, and buttons to download the PDF or copy the new lines.",
                  dots: [
                    { x: "89%", y: "9.4%" },
                    { x: "95%", y: "23.5%" },
                    { x: "92%", y: "93%" },
                  ],
                },
              ]}
              notes={[
                { side: "t", x: "0.364", y: "0.032", title: "“ATS-readable format”", text: "Not a promise to pass an ATS." },
                { side: "r", x: "0.957", y: "0.196", title: "Copy new lines", text: "For her own resume design." },
                {
                  side: "r",
                  x: "0.926",
                  y: "0.809",
                  title: "New lines are marked",
                  text: "In the preview only, never in the PDF.",
                },
              ]}
            />
          </div>
        </section>

        {/* ---------- No match score ---------- */}
        <section id="no-score" data-ch="decisions">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Key decision 1 of 4</p>
              <h2>
                Why I removed the <mark>match score</mark>
              </h2>
              <p className="lead">
                My first plan kept a score and put blockers above it. On my own job posts, high scores still hid hard gaps.
              </p>
            </header>
            <div className="d1">
              <div>
                <h3>What a score told me</h3>
                <ul className="mini">
                  <li>
                    <strong>9/10</strong>
                    <p>for a vague job post of just 6 lines</p>
                  </li>
                  <li>
                    <strong>8/10</strong>
                    <p>for a job whose headline requirement I didn’t have</p>
                  </li>
                </ul>
              </div>
              <Arrow />
              <div>
                <h3>What I show now</h3>
                <Frame className="pad">
                  {/* Phones get the narrow version of the same screenshot */}
                  <picture>
                    <source media="(max-width:640px)" srcSet="/case-study/summary_m.webp" width={358} height={283} />
                    <Picture
                      file="summary.webp"
                      width={570}
                      height={166}
                      alt="Your resume already shows 5 of 12: 5 shown, 3 need your input, 4 not shown, and the next step."
                    />
                  </picture>
                </Frame>
                <p className="cap">A plain count in three groups, and always the next step.</p>
              </div>
            </div>
            <div className="two rule">
              <blockquote>
                “A high score made me over-confident; a low one made me give up. I wanted neither, just an honest picture and a
                way to close the gaps.”
              </blockquote>
              <div>
                <p>
                  A score can push a user’s confidence too high or too low. And a percentage doesn’t say what it was calculated
                  on. Honest gaps do: they show why the resume doesn’t fit yet, and what to do about it.
                </p>
                <div className="who">
                  <div>
                    <h4>I decided</h4>
                    <p>No score at all. Hard blockers sit above the results as flags.</p>
                  </div>
                  <div>
                    <h4>Result</h4>
                    <p>Shipped. Whether it helps people decide better is not tested yet.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- The code decides ---------- */}
        <section id="code-decides" data-ch="decisions">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Key decision 2 of 4</p>
              <h2>
                Why the <mark>code decides</mark>, not the AI
              </h2>
              <p className="lead">
                Same resume, same job, three different answers. If the same resume gets a different answer every time, no answer
                can be trusted.
              </p>
            </header>
            <div className="runs">
              <div>
                <Run number={1} toAsk={5} notShown={4} />
                <Run number={2} toAsk={2} notShown={7} />
                <Run number={3} toAsk={4} notShown={5} />
                <p className="cap">
                  Nine gaps each time. Gold: the tool asks you. Empty: “Not shown”. Redrawn from the counts in my build log.
                </p>
              </div>
              <div className="box">
                <strong>19</strong>
                <h4 aria-level={3}>questions</h4>
                <p>On another job post the AI called almost every gap “normal”. 0 were marked Not shown.</p>
              </div>
            </div>
            <div className="two rule">
              <h3>What I chose</h3>
              <p>
                At this point the AI judged every gap by itself. I wouldn’t leave it as it was. Running the AI three times and
                taking the majority would have cost three times as much and made people wait three times as long, so I chose a
                fixed rule in code instead.
              </p>
            </div>
            <h3 className="gap">The AI gives the fact. The code decides the status.</h3>
            <div className="flow">
              <div className="fcol">
                <p className="plabel">A gap in the resume</p>
                <div className="node">Requirement with no matching line</div>
              </div>
              <Arrow />
              <div className="fcol f2">
                <p className="plabel">The AI names what kind it is, then a fixed rule in code sets the status</p>
                <div className="fgroup">
                  <ul>
                    <li className="node">Soft skill</li>
                    <li className="node">Normal for your current role</li>
                    <li className="node">Anything else</li>
                  </ul>
                  <Arrow />
                  <div className="node out ask">
                    <h4>Needs your input</h4>
                    <p>Worth asking about.</p>
                  </div>
                </div>
                <div className="fgroup">
                  <ul>
                    <li className="node">Named tool, no hint in the resume</li>
                    <li className="node">Core work of a different field</li>
                  </ul>
                  <Arrow />
                  <div className="node out">
                    <h4>Not shown</h4>
                    <p>But you can still say “I’ve done this”.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="two rule">
              <p>
                I wrote the rule the way a hiring panel reads a profile: look at the person’s current role. Any hint must quote
                a real resume line, and the code checks that the line exists.
              </p>
              <div className="who">
                <div>
                  <h4>I decided</h4>
                  <p>The approach, the profile rule and the edge cases.</p>
                </div>
                <div>
                  <h4>AI did</h4>
                  <p>Proposed options, ran the tests, suggested the final general rule.</p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Ask first ---------- */}
        <section id="ask-first" data-ch="decisions">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Key decision 3 of 4</p>
              <h2>
                Why the AI <mark>asks</mark> before it writes
              </h2>
              <p className="lead">
                A job seeker I interviewed had an AI rewrite that described her project, still in testing, as if it had real
                results. She didn’t apply with that resume. A line you can’t defend in an interview is worse than a gap.
              </p>
            </header>
            <ol className="chain">
              <li>
                <h3>The AI asks</h3>
                <Frame>
                  <Picture
                    file="card_ask.webp"
                    width={358}
                    height={218}
                    alt="The AI asks: have you helped estimate weekly stock or order demand? With four quick answers."
                  />
                </Frame>
              </li>
              <li>
                <h3>You answer, Hinglish or English</h3>
                <Frame>
                  <Picture
                    file="card_answer.webp"
                    width={358}
                    height={366}
                    alt="Two short follow-up questions with the typed answers."
                  />
                </Frame>
              </li>
              <li>
                <h3>One clean line, and you approve it</h3>
                <Frame>
                  <Picture
                    file="card_draft.webp"
                    width={358}
                    height={174}
                    alt="The drafted resume line with the person’s own words underlined, and the buttons Change and Looks right."
                  />
                </Frame>
              </li>
            </ol>
            <p className="cap">Real app, demo mode, sample data.</p>
            <div className="two rule">
              <div>
                <blockquote>“We can’t add this… have you done similar work?”</blockquote>
                <p>That is how it says no. The AI acts like an assistant that suggests, not a generator that invents.</p>
              </div>
              <div>
                <ul className="mini">
                  <li>
                    <strong>17</strong>
                    <p>test answers, run twice. Every drafted line passed the code check.</p>
                  </li>
                  <li>
                    <strong>10/10</strong>
                    <p>runs with Hinglish answers came back in clean English.</p>
                  </li>
                </ul>
                <p className="cap">A small test set for this project, not real users.</p>
                <div className="who">
                  <div>
                    <h4>I decided</h4>
                    <p>Ask first, the question flow, and the rules the check enforces.</p>
                  </div>
                  <div>
                    <h4>AI does</h4>
                    <p>Drafts the line from the user’s answer.</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Not an agent ---------- */}
        <section id="not-an-agent" data-ch="decisions">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Key decision 4 of 4</p>
              <h2>
                Why my AI tool <mark>isn’t an agent</mark>
              </h2>
              <p className="lead">
                When I mapped agent UX patterns, the obvious next move was a proactive “job watcher”: store your resume, watch
                job boards, tailor and suggest on its own. I didn’t build it.
              </p>
            </header>
            <div className="two">
              <div>
                <blockquote>
                  “My tool is human-in-the-loop, not an agent: the user stays in control and the tool only uses what they tell
                  it.”
                </blockquote>
                <p>
                  An agent would need to store your resume, and that’s a privacy question I’d only ask with your permission, in
                  a later version. First, the basic tool had to go live and work.
                </p>
                <p className="cap">
                  Whether users want a watcher later is a hypothesis, not tested. The AI mapped the patterns; I made the call.
                </p>
              </div>
              <ul className="ctls">
                <li>
                  <div>
                    <h3>Check and push back</h3>
                    <p>See the job post line behind each match, or say “Not a match?”</p>
                  </div>
                  <Arrow />
                  <Frame>
                    <Picture
                      file="card_shown.webp"
                      width={356}
                      height={202}
                      alt="A Shown card with the links Hide job post line and Not a match?"
                    />
                  </Frame>
                </li>
                <li>
                  <div>
                    <h3>Stop</h3>
                    <p>While it works. Your text is kept.</p>
                  </div>
                  <Arrow />
                  <Frame>
                    <Picture
                      file="ctl_stop.webp"
                      width={390}
                      height={112}
                      alt="A stop button under the step that is running."
                    />
                  </Frame>
                </li>
                <li>
                  <div>
                    <h3>Change</h3>
                    <p>A pencil on every answer.</p>
                  </div>
                  <Arrow />
                  <Frame>
                    <Picture
                      file="ctl_change.webp"
                      width={390}
                      height={76}
                      alt="The answer I’ve used it, with a pencil next to it."
                    />
                  </Frame>
                </li>
                <li>
                  <div>
                    <h3>Undo</h3>
                    <p>Right after a line is added.</p>
                  </div>
                  <Arrow />
                  <Frame>
                    <Picture
                      file="ctl_undo.webp"
                      width={390}
                      height={76}
                      alt="A message that says Line added, with an Undo link."
                    />
                  </Frame>
                </li>
              </ul>
            </div>
          </div>
        </section>

        {/* ---------- Twelve states ----------
            aria-level={3}: these h4s come right after an h2. Screen readers hear level 3,
            so no level is skipped. The look stays the same. */}
        <section id="states" data-ch="details">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Edge cases</p>
              <h2>
                What it does when things <mark>aren’t perfect</mark>
              </h2>
              <p className="lead">Twelve states, all from the real app.</p>
            </header>
            <ul className="states">
              <li>
                <Frame>
                  <Picture
                    file="state_empty.webp"
                    width={390}
                    height={316}
                    alt="Empty job post box with the message: paste a job post before continuing."
                  />
                </Frame>
                <h4 aria-level={3}>Nothing pasted</h4>
                <p>Says so in place. A sample is one tap away.</p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="state_short.webp"
                    width={390}
                    height={316}
                    alt="A two-word job post with the message that it is too short."
                  />
                </Frame>
                <h4 aria-level={3}>Too short to read</h4>
                <p>Says what it needs: the full post.</p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="state_notjob.webp"
                    width={390}
                    height={316}
                    alt="A recipe pasted as a job post, with a message that it doesn’t look like one."
                  />
                </Frame>
                <h4 aria-level={3}>Not a job post</h4>
                <p>Points to what a job post should have.</p>
              </li>
              <li>
                <Frame>
                  <Picture file="state_checking.webp" width={390} height={316} alt="The checking step with a stop button." />
                </Frame>
                <h4 aria-level={3}>Checking</h4>
                <p>Real steps, and a Stop button.</p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="state_drafting.webp"
                    width={390}
                    height={316}
                    alt="The drafting step says: using only what you told me."
                  />
                </Frame>
                <h4 aria-level={3}>Drafting</h4>
                <p>It says what it is working from.</p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="state_lowconf.webp"
                    width={368}
                    height={298}
                    alt="The board with tabs for needs input, not shown and shown."
                  />
                </Frame>
                <h4 aria-level={3}>Low confidence</h4>
                <p>It asks or says “Not shown”. It never guesses.</p>
              </li>
            </ul>
            <h3 className="gap">And how it recovers without inventing</h3>
            <ul className="states">
              <li>
                <Frame>
                  <Picture
                    file="state_pdf.webp"
                    width={390}
                    height={316}
                    alt="The app explains that the PDF may be scanned and offers a text box."
                  />
                </Frame>
                <h4>Can’t read the PDF</h4>
                <p>Explains why and offers paste instead.</p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="state_slow.webp"
                    width={390}
                    height={316}
                    alt="That took too long. Your job post and resume are still here. Try again."
                  />
                </Frame>
                <h4>Took too long</h4>
                <p>Inputs kept. The check isn’t used up.</p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="state_edit.webp"
                    width={390}
                    height={316}
                    alt="The drafted line open in an edit box with Cancel and Save line."
                  />
                </Frame>
                <h4>Change the draft</h4>
                <p>Edit the line where it is.</p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="state_ready.webp"
                    width={390}
                    height={316}
                    alt="1 line added, 6 of 12 shown, 2 gaps not answered."
                  />
                </Frame>
                <h4>Stopped early</h4>
                <p>“I didn’t add anything for them.”</p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="state_nolines.webp"
                    width={390}
                    height={316}
                    alt="Your resume stays as it was. No new lines added."
                  />
                </Frame>
                <h4>No new lines</h4>
                <p>No padding to look useful.</p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="state_declined.webp"
                    width={390}
                    height={316}
                    alt="Okay, I won’t add it. It stays as Not shown."
                  />
                </Frame>
                <h4>“I haven’t done this”</h4>
                <p>It stays as Not shown.</p>
              </li>
            </ul>
          </div>
        </section>

        {/* ---------- Small choices ---------- */}
        <section id="small-choices" data-ch="details">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Small details</p>
              <h2>
                Four small choices that <mark>protect trust</mark>
              </h2>
            </header>
            <ul className="micro">
              <li>
                <Frame>
                  <Picture file="micro_shown.webp" width={358} height={162} alt="Your resume already shows 5 of 12." />
                </Frame>
                <h3>“Shown”, not “proven”</h3>
                <p>
                  “Proven” claims too much, and a gap would feel like failing a test. “Shown” is what the tool can honestly say,
                  and it keeps the summary confident.
                </p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="micro_pencil.webp"
                    width={240}
                    height={76}
                    alt="The answer I’ve used it, with a pencil next to it."
                  />
                </Frame>
                <h3>A pencil on the answer</h3>
                <p>
                  In place of a “Change answer” button, a small pencil sits right on the answer, and the edit happens in the
                  text itself. No extra step.
                </p>
              </li>
              <li>
                <Frame>
                  <Picture
                    file="micro_privacy.webp"
                    width={358}
                    height={194}
                    alt="The privacy question: keep as is, or hide while checking."
                  />
                </Frame>
                <h3>Privacy, asked after reading</h3>
                <p>
                  A privacy popup at the start feels wrong. What if the resume has no number or email at all? So the tool reads
                  first, and asks only if it actually found them.
                </p>
              </li>
              <li>
                <Frame>
                  <Picture file="micro_sync.webp" width={570} height={81} alt="A board card marked Answering in chat." />
                </Frame>
                <h3>“Answering in chat”</h3>
                <p>
                  The open card says where the work is happening, so the board and the chat feel like one tool, and the user
                  always knows where to look next.
                </p>
              </li>
            </ul>
          </div>
        </section>

        {/* ---------- UI system ---------- */}
        <section id="ui-system" data-ch="details">
          <div className="wrap">
            <header className="sh">
              <p className="lab">UI system</p>
              <h2>
                A small system, kept <mark>readable</mark>
              </h2>
            </header>
            <div className="type">
              <span className="aa" aria-hidden="true">
                Aa
              </span>
              <div>
                <h3>Geist</h3>
                <p>
                  I chose Geist because it’s clean and simple, and it fits an AI SaaS tool: dense result screens stay easy to
                  read for everyone.
                </p>
              </div>
              <div>
                <h3>46, 24, 20, 16, 14</h3>
                <p>
                  The main type sizes in the app. Spacing runs on 4, 8, 12, 16, 24, 32 and 48. Buttons have 8px corners, cards
                  12px.
                </p>
              </div>
            </div>
            <ul className="sw">
              <Swatch colour="#211F1E" contrast="16.1" use="Text, chat buttons" />
              <Swatch colour="#6B6E7D" contrast="4.95" use="Help text" />
              <Swatch colour="#15803D" contrast="4.91" use="Green text" />
              <Swatch colour="#16A34A" contrast="3.2" use="Finishing actions" />
              <Swatch colour="#C0A400" contrast="2.4" use="Needs your input" />
              <Swatch colour="#B91C1C" contrast="6.3" use="Warnings" />
              <Swatch colour="#2A5AC1" contrast="6.2" use="Related work" />
            </ul>
            <p className="cap">
              Numbers are contrast on the app’s cream page. Text needs 4.5. Gold and bright green are only for bars, dots and
              buttons, never for text.
            </p>
            <div className="two rule">
              <div>
                <h4>Fixing next: contrast</h4>
                <p>White text on the green button is 3.3, below 4.5. There is no dark mode yet.</p>
              </div>
              <div>
                <h4>Fixing next: names</h4>
                <p>Some Figma colour names don’t match the colour. One “teal” is green.</p>
              </div>
            </div>
          </div>
        </section>

        {/* ---------- Iterations ---------- */}
        <section id="iterations" data-ch="process">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Iterations</p>
              <h2>
                What I tried <mark>before</mark> the final version
              </h2>
            </header>
            <div className="sk">
              <figure>
                <Frame>
                  <Picture
                    file="sketch.webp"
                    width={1000}
                    height={819}
                    alt="My paper sketch of the result screen: resume shows 7 of 12, with no score."
                  />
                </Frame>
                <figcaption>Paper sketch, already no score</figcaption>
              </figure>
              <Arrow />
              <figure>
                <Frame>
                  <Picture
                    file="summary_m.webp"
                    width={358}
                    height={283}
                    alt="The live result summary: your resume already shows 5 of 12."
                  />
                </Frame>
                <figcaption>The live app</figcaption>
              </figure>
            </div>
            <h3 className="gap">The result summary</h3>
            <ol className="vers v4">
              <li>
                <span>Version 1</span>
                <h4>A match score, with blockers above it</h4>
                <p>High scores still hid hard gaps, 7 times</p>
              </li>
              <li>
                <span>Version 2</span>
                <h4>No score, blockers as flags</h4>
                <p>Kept</p>
              </li>
              <li>
                <span>Version 3</span>
                <h4>“7 proven, 3 shown, 2 gap”</h4>
                <p>“Proven” claims too much</p>
              </li>
              <li className="final">
                <span>Final</span>
                <h4>“Shows 5 of 12”, three groups, one next step</h4>
                <p>Shipped</p>
              </li>
            </ol>
            <h3 className="gap">How a gap gets its status</h3>
            <ol className="vers v5">
              <li>
                <span>Version 1</span>
                <h4>AI decides each gap’s status</h4>
                <p>5/4, then 2/7, then 4/5</p>
              </li>
              <li>
                <span>Version 2</span>
                <h4>Same, plus my profile rule</h4>
                <p>One gap still flipped</p>
              </li>
              <li>
                <span>Version 3</span>
                <h4>AI names a kind, code sets the status</h4>
                <p>19 questions, 0 Not shown</p>
              </li>
              <li>
                <span>Version 4</span>
                <h4>A rule for each line</h4>
                <p>Each rule moved the problem</p>
              </li>
              <li className="final">
                <span>Final</span>
                <h4>One general rule</h4>
                <p>Shipped, after 6 rounds</p>
              </li>
            </ol>
          </div>
        </section>

        {/* ---------- AI mistakes ---------- */}
        <section id="ai-mistakes" data-ch="process">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Working with AI</p>
              <h2>
                When AI got it wrong, <mark>I logged it</mark>
              </h2>
            </header>
            <ul className="wrong">
              <li>
                <p className="w1">
                  A research summary said a Reddit post changed “supported” to “led”. The post said no such thing.
                </p>
                <p>
                  <span>How it was caught</span>I opened every source link myself.
                </p>
                <p>
                  <span>What changed</span>
                  <b>Every quote is checked against its source.</b>
                </p>
              </li>
              <li>
                <p className="w1">
                  Matching started before the user answered the privacy question, so contact details could reach the AI.
                </p>
                <p>
                  <span>How it was caught</span>A review of the build, done with Claude.
                </p>
                <p>
                  <span>What changed</span>
                  <b>Matching now waits for the answer.</b>
                </p>
              </li>
              <li>
                <p className="w1">
                  The AI suggested skipping the browser check before a merge, and I accepted. A layout bug went live.
                </p>
                <p>
                  <span>How it was caught</span>I saw it on the live site.
                </p>
                <p>
                  <span>What changed</span>
                  <b>No UI change is merged without being seen on screen.</b>
                </p>
              </li>
            </ul>
            <blockquote className="gap">
              AI is fast and confident. So the checks are built into the process, and the last check is mine.
            </blockquote>
          </div>
        </section>

        {/* ---------- Three days ---------- */}
        <section id="three-days" data-ch="process">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Fixing a live bug</p>
              <h2>Three days it didn’t work</h2>
              <p className="lead">
                Right after going live with real AI, long resumes kept failing. I tried again and again. The logs showed the
                cause: each AI try had 25 seconds and one retry.
              </p>
            </header>
            <div className="ba">
              <div>
                <strong>51 s</strong>
                <p>Matching gave up at about 51 seconds</p>
                <Frame className="log">
                  <Picture file="log_before.webp" width={780} height={34} alt="Server log line: api match, event ai timeout." />
                </Frame>
                <code>/api/match ai_timeout</code>
              </div>
              <Arrow />
              <div>
                <strong>
                  <mark>13 s</mark>
                </strong>
                <p>Matching finished in about 13 seconds</p>
                <Frame className="log">
                  <Picture
                    file="log_after.webp"
                    width={780}
                    height={34}
                    alt="Server log line: api match, stage match, 13911 milliseconds."
                  />
                </Frame>
                <code>/api/match 13911 ms</code>
              </div>
            </div>
            <ul className="three rule">
              <li>
                <b>Matching runs in groups of 5</b> at the same time, with higher limits.
              </li>
              <li>
                <b>A timeout gives the check back.</b> It isn’t taken from the user’s daily limit.
              </li>
              <li>
                <b>A crash shows a way back,</b> not a blank page. Claude Code wrote the fix.
              </li>
            </ul>
          </div>
        </section>

        {/* ---------- Results ---------- */}
        <section id="results" data-ch="results">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Results</p>
              <h2>
                Live and public, in <mark>numbers</mark>
              </h2>
              <p className="lead">
                Launched on Contra, Peerlist and LinkedIn, with a launch video and a card on my portfolio. These are build
                numbers, not usage numbers.
              </p>
            </header>
            <ul className="metrics">
              <li>
                <strong>37</strong>
                <p>days from first note to public launch</p>
              </li>
              <li>
                <strong>12</strong>
                <p>states designed and working in the real app</p>
              </li>
              <li>
                <strong>13 s</strong>
                <p>to match a long resume, down from failing at 51 s</p>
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
            <p className="jan">
              <b>Real usage numbers will be added here in January.</b> Early counts are mostly my own tests, so I don’t show
              them as usage.
            </p>
          </div>
        </section>

        {/* ---------- Reflection ---------- */}
        <section id="reflection" data-ch="results">
          <div className="wrap">
            <header className="sh">
              <p className="lab">What I learned</p>
              <h2>
                What this project <mark>changed in me</mark>
              </h2>
            </header>
            <div className="changed">
              <h3>Where my thinking changed</h3>
              <p className="say">
                I used to trust the match score and kept tailoring my resume to raise it. Building Proofline, I saw that a
                number only moved my confidence up or down. What I needed was to know which line proved what.
              </p>
            </div>
            <ul className="refl">
              <li>
                <h3>What I’d never do again</h3>
                <p>
                  I ran the same flow 15–20 times while improving it, but mostly with the same sample. Real users bring
                  different resumes, different job posts and a different number of gaps. Now I test with varied, real inputs,
                  not one sample I know by heart.
                </p>
              </li>
              <li>
                <h3>The three days it didn’t work</h3>
                <p>
                  I tried again and again, on phone and desktop. I shortened the job post. I even made a dummy resume that
                  matched the job post. Nothing worked, because the problem wasn’t my input. The logs showed the cause. Now,
                  when something breaks, I look for evidence before I change things.
                </p>
              </li>
              <li>
                <h3>How this was different</h3>
                <p>
                  This project taught me how people talk to an AI: what they expect back, and how little they want to explain.
                  So the user only answers what the AI asks, without having to think too hard. The AI writes the line, but the
                  thoughts are theirs.
                </p>
              </li>
              <li>
                <h3>What I’d do differently from zero</h3>
                <p>
                  I’d talk to far more real users, much earlier. I only spoke with a job seeker and an HR recruiter. And I’d sit
                  with people while they use it live, not just send them a link.
                </p>
              </li>
            </ul>
          </div>
        </section>

        {/* ---------- What I don't know ---------- */}
        <section id="unknowns" data-ch="results">
          <div className="wrap">
            <header className="sh">
              <p className="lab">Limits and next steps</p>
              <h2>
                What I <mark>don’t know</mark> yet
              </h2>
            </header>
            <ul className="limits">
              <li>
                <h3>No test with real users yet</h3>
                <p>
                  Everything was checked on my own job posts, a sample persona and a small test set. Five real job seekers come
                  next.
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
            <h3 className="gap">So next, I’d watch before I build</h3>
            <ol className="next">
              <li>
                <h4>Watch real use</h4>
                <p>Think-aloud tests with job seekers on their own resumes.</p>
              </li>
              <li>
                <h4>Tune the drafts</h4>
                <p>Once real users have used them.</p>
              </li>
              <li>
                <h4>Then grow it</h4>
                <p>Clearer errors, matched colour names, and an agent only with consent.</p>
              </li>
            </ol>
          </div>
        </section>

        {/* ---------- Close ---------- */}
        <section id="close" data-ch="results" className="close">
          <div className="wrap two">
            <div>
              <h2>
                Try it with your <mark>own resume.</mark>
              </h2>
              <p className="links">
                <a href="https://proofline-airesume.vercel.app">
                  <b>proofline-airesume.vercel.app</b>
                </a>
                <a href="https://devdesign.framer.ai">devdesign.framer.ai</a>
                <a href="mailto:hey.dev.design@gmail.com">hey.dev.design@gmail.com</a>
              </p>
              <p className="cap">Designed and built by Dev. Screens are from the real app in demo mode with sample data.</p>
            </div>
            <div className="phones">
              <div className="phone">
                <Picture
                  file="phone1.webp"
                  width={390}
                  height={800}
                  alt="The results on a phone: your resume already shows 5 of 12."
                />
              </div>
              <div className="phone p2">
                <Picture file="phone2.webp" width={390} height={800} alt="The drafted line on a phone." />
              </div>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}

// One AI run over the same nine gaps: gold tiles = the tool asks, empty tiles = Not shown.
function Run({ number, toAsk, notShown }: { number: number; toAsk: number; notShown: number }) {
  return (
    <div className="run">
      <b>Run {number}</b>
      <span className="tiles" aria-hidden="true">
        {Array.from({ length: toAsk + notShown }, (_, i) => (
          <i key={i} className={i < toAsk ? "on" : undefined} />
        ))}
      </span>
      <span>
        <b>{toAsk}</b> to ask, <b>{notShown}</b> not shown
      </span>
    </div>
  );
}

// One colour from the app, with its contrast on the cream page.
function Swatch({ colour, contrast, use }: { colour: string; contrast: string; use: string }) {
  return (
    <li>
      <i style={{ background: colour }} />
      <b>{contrast}</b>
      <span>{use}</span>
      <small>{colour}</small>
    </li>
  );
}
