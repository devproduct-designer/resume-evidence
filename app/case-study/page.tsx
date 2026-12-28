import type { Metadata } from "next";
import Link from "next/link";
import { PRODUCT_NAME } from "@/lib/product";
import { Arrow, cssVars, Dot, Frame, Outcome, Picture, Section, Stat, State, Step, Versions } from "./parts";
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
  Every section uses the same layout: the claim on the left, the proof on the right (Section in parts.tsx).
*/
export default function CaseStudyPage() {
  return (
    <div className="cs">
      {/* Laptop: a rail on the left that stays in view. Smaller screens: a top row, then a sticky menu. */}
      <header className="side">
        <div className="rail">
          <div className="top">
            <Link className="logo" href="/">
              <Picture file="logo.svg" width={32} height={32} alt="" first />
              Proofline
            </Link>
            <Link className="live" href="/">
              Try the live tool
            </Link>
          </div>
          <SectionMenu />
        </div>
      </header>

      <main id="main">
        {/* ---------- Cover ---------- */}
        <section id="cover" data-ch="overview" className="sec cover">
          <div className="claim">
            <p className="lab">Case study: product design and build</p>
            <h1>
              An AI resume tool that shows its <mark>proof.</mark>
            </h1>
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
          <figure className="proof link">
            <div className="from">
              <p className="plabel">Riya’s resume</p>
              <div className="sheet">
                <p className="sname">Riya Sharma</p>
                <p className="ssub">Delhi, India, sample resume</p>
                <p className="shead">Experience</p>
                <p className="srole">Operations Executive, Northstar Retail</p>
                <p className="sdate">2022–Present</p>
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
            {/* The green line from the resume line down to the card it proves */}
            <span className="wire" aria-hidden="true" />
            <div className="to">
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
            </div>
            <figcaption>Each match quotes the line that proves it. Real app, demo mode, sample data.</figcaption>
          </figure>
        </section>

        {/* ---------- 133 to 0 ---------- */}
        <Section
          id="hook"
          chapter="overview"
          label="Why I built it"
          title="The score was high. Nothing on the screen showed me which line of my resume proved what."
        >
          {/* 133 empty tiles, 19 × 7: one for each application */}
          <div className="tiles133" aria-hidden="true" />
          <div className="funnel">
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
        </Section>

        {/* ---------- The problem ---------- */}
        <Section
          id="why"
          chapter="problem"
          opens
          label="The problem"
          title={
            <>
              A high score made me apply. A low one made me <mark>skip.</mark>
            </>
          }
        >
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
              <Dot number={3} x="25.8%" y="87.4%" />
            </Frame>
            <ol className="notes across">
              <li>
                <b>“Low resume match”</b>
              </li>
              <li>
                <b>“Fair match”</b>
              </li>
              <li>
                <b>“Matches well”</b>
              </li>
            </ol>
            <figcaption>One job, one screen, three verdicts. Not one line of my resume to show why.</figcaption>
          </figure>
          <div className="cols">
            <p>
              Every job post asks for slightly different things. So I used a resume tool that scored my resume against each one.
            </p>
            <p>
              To tailor my resume, I tried AI tools. They added skills and projects I had never done, often in generic words
              that a recruiter can spot. And tailoring inside the score tool needed a paid subscription.
            </p>
          </div>
          <div className="block">
            <h3>What I wanted</h3>
            <div className="cols">
              <p>
                Paste the job post and your resume, type nothing else, and the tool tells you what’s missing and how much of the
                job you already show. To fill a gap, it asks a few basic questions about your field and your projects. You
                answer in Hinglish or English, it prepares the line, you approve it, and your resume is built.
              </p>
              <p>
                Think of a teacher who writes <b>“show your working”</b> next to a right answer. Proofline points to the line
                that proves each requirement instead of giving you a score.
              </p>
            </div>
          </div>
        </Section>

        {/* ---------- How it works ---------- */}
        <Section
          id="how"
          chapter="solution"
          opens
          wide
          label="The solution"
          title={
            <>
              How it works, in <mark>four steps</mark>
            </>
          }
          lead="Riya is a sample persona. Every screen is the real app."
        >
          <Step
            number={1}
            title="It reads first, then asks about privacy"
            question="Is this tool going to keep my phone number?"
            screen={{
              file: "step1.webp",
              width: 560,
              height: 370,
              alt: "The app has read the resume and asks before matching: keep the phone number and email, or hide them while checking.",
              dots: [
                { x: "67.2%", y: "22.2%" },
                { x: "47.5%", y: "38.9%" },
                { x: "92.4%", y: "79%" },
              ],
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
              { title: "Real steps", text: "Each shows when the work is done. No fake wait." },
              {
                title: "Matching waits here",
                text: "If she hides her details, they are taken out before her resume is sent.",
              },
              {
                title: "Asked only if found",
                text: "The tool found a phone number and an email, so it asks. Both come back in the final resume.",
              },
            ]}
          />

          <Step
            number={2}
            title="An honest picture, one gap at a time"
            question="What’s missing, and is it worth fixing?"
            main
            screen={{
              file: "step2.webp",
              width: 1264,
              height: 575,
              alt: "Results: the resume already shows 5 of 12 requirements, with one gap open as a question in the chat.",
              dots: [
                { x: "97.8%", y: "16.5%" },
                { x: "34.6%", y: "83%" },
                { x: "97.8%", y: "60.2%" },
              ],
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
              { title: "Counts, not a score", text: "Three groups she can act on." },
              { title: "“I haven’t done this”", text: "A normal answer, not a failure." },
              { title: "In sync", text: "The open card says where the work is.", laptopOnly: true },
            ]}
            caption="Every question quotes the job post line it came from. Real app, demo mode, sample data."
          />

          <Step
            number={3}
            title="One line, from her own words"
            question="Will it make me sound like someone I’m not?"
            screen={{
              file: "step3.webp",
              width: 600,
              height: 370,
              alt: "Her two typed answers, and the resume line drafted from them with her own words underlined.",
              dots: [
                { x: "97%", y: "19%" },
                { x: "88.6%", y: "62%" },
                { x: "88.6%", y: "86%" },
              ],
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
              { title: "Her answer", text: "Typed in her own words." },
              { title: "Her words, underlined", text: "No new facts are added." },
              { title: "She decides", text: "Approve it, change it or skip the gap." },
            ]}
          />

          <Step
            number={4}
            title="A resume she can defend"
            question="Can I send this today, and in my own design?"
            screen={{
              file: "step4.webp",
              width: 820,
              height: 408,
              alt: "The final resume preview with the new line marked NEW, and buttons to download the PDF or copy the new lines.",
              dots: [
                { x: "52.8%", y: "6%" },
                { x: "97.6%", y: "19.6%" },
                { x: "94.4%", y: "80.9%" },
              ],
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
              { title: "“ATS-readable format”", text: "Not a promise to pass an ATS." },
              { title: "Copy new lines", text: "For her own resume design." },
              { title: "New lines are marked", text: "In the preview only, never in the PDF." },
            ]}
          />
        </Section>

        {/* ---------- Decision 1: no match score ---------- */}
        <Section
          id="no-score"
          chapter="decisions"
          opens
          label="Key decision 1 of 4"
          title={
            <>
              Why I removed the <mark>match score</mark>
            </>
          }
          lead="My first plan kept a score and put blockers above it. On my own job posts, high scores still hid hard gaps."
        >
          <div>
            <h3>What a score told me</h3>
            <ul className="stats boxed">
              <Stat value="9/10">
                <p>for a vague job post of just 6 lines</p>
              </Stat>
              <Stat value="8/10">
                <p>for a job whose headline requirement I didn’t have</p>
              </Stat>
            </ul>
            <Arrow down />
            <h3>What I show now</h3>
            <Frame>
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
          <div className="cols">
            <blockquote>
              “A high score made me over-confident; a low one made me give up. I wanted neither, just an honest picture and a
              way to close the gaps.”
            </blockquote>
            <p>
              A score can push a user’s confidence too high or too low. And a percentage doesn’t say what it was calculated on.
              Honest gaps do: they show why the resume doesn’t fit yet, and what to do about it.
            </p>
          </div>
          <Outcome
            items={[
              { title: "I decided", text: "No score at all. Hard blockers sit above the results as flags." },
              { title: "Result", text: "Shipped. Whether it helps people decide better is not tested yet." },
            ]}
          />
        </Section>

        {/* ---------- Decision 2: the code decides ---------- */}
        <Section
          id="code-decides"
          chapter="decisions"
          label="Key decision 2 of 4"
          title={
            <>
              Why the <mark>code decides</mark>, not the AI
            </>
          }
          lead="Same resume, same job, three different answers. If the same resume gets a different answer every time, no answer can be trusted."
        >
          <div>
            <div className="runs">
              <Run number={1} toAsk={5} notShown={4} />
              <Run number={2} toAsk={2} notShown={7} />
              <Run number={3} toAsk={4} notShown={5} />
            </div>
            <p className="cap">
              Nine gaps each time. Gold: the tool asks you. Empty: “Not shown”. Redrawn from the counts in my build log.
            </p>
          </div>
          <div className="cols">
            <ul className="stats">
              <Stat value="19">
                <h3>questions</h3>
                <p>On another job post the AI called almost every gap “normal”. 0 were marked Not shown.</p>
              </Stat>
            </ul>
            <div>
              <h3>What I chose</h3>
              <p>
                At this point the AI judged every gap by itself. I wouldn’t leave it as it was. Running the AI three times and
                taking the majority would have cost three times as much and made people wait three times as long, so I chose a
                fixed rule in code instead.
              </p>
            </div>
          </div>
          <div className="block">
            <h3>The AI gives the fact. The code decides the status.</h3>
            <div className="flow">
              <p className="plabel">A gap in the resume</p>
              <div className="node">Requirement with no matching line</div>
              <Arrow down />
              <p className="plabel">The AI names what kind it is, then a fixed rule in code sets the status</p>
              <div className="rule">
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
              <div className="rule">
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
            <p className="after">
              I wrote the rule the way a hiring panel reads a profile: look at the person’s current role. Any hint must quote a
              real resume line, and the code checks that the line exists.
            </p>
          </div>
          <Outcome
            items={[
              { title: "I decided", text: "The approach, the profile rule and the edge cases." },
              { title: "AI did", text: "Proposed options, ran the tests, suggested the final general rule." },
            ]}
          />
        </Section>

        {/* ---------- Decision 3: ask first ---------- */}
        <Section
          id="ask-first"
          chapter="decisions"
          wide
          label="Key decision 3 of 4"
          title={
            <>
              Why the AI <mark>asks</mark> before it writes
            </>
          }
          lead="A job seeker I interviewed had an AI rewrite that described her project, still in testing, as if it had real results. She didn’t apply with that resume. A line you can’t defend in an interview is worse than a gap."
        >
          <div>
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
          </div>
          <div className="split">
            <div>
              <blockquote>“We can’t add this… have you done similar work?”</blockquote>
              <p>That is how it says no. The AI acts like an assistant that suggests, not a generator that invents.</p>
            </div>
            <div>
              <ul className="stats">
                <Stat value="17">
                  <p>test answers, run twice. Every drafted line passed the code check.</p>
                </Stat>
                <Stat value="10/10">
                  <p>runs with Hinglish answers came back in clean English.</p>
                </Stat>
              </ul>
              <p className="cap">A small test set for this project, not real users.</p>
              <Outcome
                items={[
                  { title: "I decided", text: "Ask first, the question flow, and the rules the check enforces." },
                  { title: "AI does", text: "Drafts the line from the user’s answer." },
                ]}
              />
            </div>
          </div>
        </Section>

        {/* ---------- Decision 4: not an agent ---------- */}
        <Section
          id="not-an-agent"
          chapter="decisions"
          label="Key decision 4 of 4"
          title={
            <>
              Why my AI tool <mark>isn’t an agent</mark>
            </>
          }
          lead="When I mapped agent UX patterns, the obvious next move was a proactive “job watcher”: store your resume, watch job boards, tailor and suggest on its own. I didn’t build it."
        >
          <ul className="rows arrows">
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
                <Picture file="ctl_stop.webp" width={390} height={112} alt="A stop button under the step that is running." />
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
          <div className="cols">
            <blockquote>
              “My tool is human-in-the-loop, not an agent: the user stays in control and the tool only uses what they tell it.”
            </blockquote>
            <div>
              <p>
                An agent would need to store your resume, and that’s a privacy question I’d only ask with your permission, in a
                later version. First, the basic tool had to go live and work.
              </p>
              <p className="cap">
                Whether users want a watcher later is a hypothesis, not tested. The AI mapped the patterns; I made the call.
              </p>
            </div>
          </div>
        </Section>

        {/* ---------- Twelve states ---------- */}
        <Section
          id="states"
          chapter="details"
          opens
          wide
          label="Edge cases"
          title={
            <>
              What it does when things <mark>aren’t perfect</mark>
            </>
          }
          lead="Twelve states, all from the real app."
        >
          <ul className="states">
            <State
              level="h3"
              file="state_empty.webp"
              width={390}
              height={316}
              alt="Empty job post box with the message: paste a job post before continuing."
              title="Nothing pasted"
              text="Says so in place. A sample is one tap away."
            />
            <State
              level="h3"
              file="state_short.webp"
              width={390}
              height={316}
              alt="A two-word job post with the message that it is too short."
              title="Too short to read"
              text="Says what it needs: the full post."
            />
            <State
              level="h3"
              file="state_notjob.webp"
              width={390}
              height={316}
              alt="A recipe pasted as a job post, with a message that it doesn’t look like one."
              title="Not a job post"
              text="Points to what a job post should have."
            />
            <State
              level="h3"
              file="state_checking.webp"
              width={390}
              height={316}
              alt="The checking step with a stop button."
              title="Checking"
              text="Real steps, and a Stop button."
            />
            <State
              level="h3"
              file="state_drafting.webp"
              width={390}
              height={316}
              alt="The drafting step says: using only what you told me."
              title="Drafting"
              text="It says what it is working from."
            />
            <State
              level="h3"
              file="state_lowconf.webp"
              width={368}
              height={298}
              alt="The board with tabs for needs input, not shown and shown."
              title="Low confidence"
              text="It asks or says “Not shown”. It never guesses."
            />
          </ul>
          <div className="recover">
            <h3 className="big">And how it recovers without inventing</h3>
            <ul className="states">
              <State
                level="h4"
                file="state_pdf.webp"
                width={390}
                height={316}
                alt="The app explains that the PDF may be scanned and offers a text box."
                title="Can’t read the PDF"
                text="Explains why and offers paste instead."
              />
              <State
                level="h4"
                file="state_slow.webp"
                width={390}
                height={316}
                alt="That took too long. Your job post and resume are still here. Try again."
                title="Took too long"
                text="Inputs kept. The check isn’t used up."
              />
              <State
                level="h4"
                file="state_edit.webp"
                width={390}
                height={316}
                alt="The drafted line open in an edit box with Cancel and Save line."
                title="Change the draft"
                text="Edit the line where it is."
              />
              <State
                level="h4"
                file="state_ready.webp"
                width={390}
                height={316}
                alt="1 line added, 6 of 12 shown, 2 gaps not answered."
                title="Stopped early"
                text="“I didn’t add anything for them.”"
              />
              <State
                level="h4"
                file="state_nolines.webp"
                width={390}
                height={316}
                alt="Your resume stays as it was. No new lines added."
                title="No new lines"
                text="No padding to look useful."
              />
              <State
                level="h4"
                file="state_declined.webp"
                width={390}
                height={316}
                alt="Okay, I won’t add it. It stays as Not shown."
                title="“I haven’t done this”"
                text="It stays as Not shown."
              />
            </ul>
          </div>
        </Section>

        {/* ---------- Small choices ---------- */}
        <Section
          id="small-choices"
          chapter="details"
          label="Small details"
          title={
            <>
              Four small choices that <mark>protect trust</mark>
            </>
          }
        >
          <ul className="rows">
            <li>
              <Frame>
                <Picture file="micro_shown.webp" width={358} height={162} alt="Your resume already shows 5 of 12." />
              </Frame>
              <div>
                <h3>“Shown”, not “proven”</h3>
                <p>
                  “Proven” claims too much, and a gap would feel like failing a test. “Shown” is what the tool can honestly say,
                  and it keeps the summary confident.
                </p>
              </div>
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
              <div>
                <h3>A pencil on the answer</h3>
                <p>
                  In place of a “Change answer” button, a small pencil sits right on the answer, and the edit happens in the
                  text itself. No extra step.
                </p>
              </div>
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
              <div>
                <h3>Privacy, asked after reading</h3>
                <p>
                  A privacy popup at the start feels wrong. What if the resume has no number or email at all? So the tool reads
                  first, and asks only if it actually found them.
                </p>
              </div>
            </li>
            <li>
              <Frame>
                <Picture file="micro_sync.webp" width={570} height={81} alt="A board card marked Answering in chat." />
              </Frame>
              <div>
                <h3>“Answering in chat”</h3>
                <p>
                  The open card says where the work is happening, so the board and the chat feel like one tool, and the user
                  always knows where to look next.
                </p>
              </div>
            </li>
          </ul>
        </Section>

        {/* ---------- UI system ---------- */}
        <Section
          id="ui-system"
          chapter="details"
          label="UI system"
          title={
            <>
              A small system, kept <mark>readable</mark>
            </>
          }
        >
          <div className="type">
            <span className="aa" aria-hidden="true">
              Aa
            </span>
            <div>
              <h3>Geist</h3>
              <p>
                I chose Geist because it’s clean and simple, and it fits an AI SaaS tool: dense result screens stay easy to read
                for everyone.
              </p>
            </div>
            <div>
              {/* Each size is drawn at its own size */}
              <h3 className="sizes">
                <span style={{ fontSize: 46 }}>46,</span> <span style={{ fontSize: 24 }}>24,</span>{" "}
                <span style={{ fontSize: 20 }}>20,</span> <span style={{ fontSize: 16 }}>16,</span>{" "}
                <span style={{ fontSize: 14 }}>14</span>
              </h3>
              <p>
                The main type sizes in the app. Spacing runs on 4, 8, 12, 16, 24, 32 and 48. Buttons have 8px corners, cards
                12px.
              </p>
            </div>
          </div>
          <div>
            <ul className="contrast">
              <Colour colour="#211F1E" contrast={16.1} use="Text, chat buttons" />
              <Colour colour="#6B6E7D" contrast={4.95} use="Help text" />
              <Colour colour="#15803D" contrast={4.91} use="Green text" />
              <Colour colour="#16A34A" contrast={3.2} use="Finishing actions" />
              <Colour colour="#C0A400" contrast={2.4} use="Needs your input" />
              <Colour colour="#B91C1C" contrast={6.3} use="Warnings" />
              <Colour colour="#2A5AC1" contrast={6.2} use="Related work" />
            </ul>
            <p className="cap">
              Numbers are contrast on the app’s cream page. Text needs 4.5. Gold and bright green are only for bars, dots and
              buttons, never for text.
            </p>
          </div>
          <Outcome
            items={[
              {
                title: "Fixing next: contrast",
                text: "White text on the green button is 3.3, below 4.5. There is no dark mode yet.",
              },
              {
                title: "Fixing next: names",
                text: "Some Figma colour names don’t match the colour. One “teal” is green.",
              },
            ]}
          />
        </Section>

        {/* ---------- Iterations ---------- */}
        <Section
          id="iterations"
          chapter="process"
          opens
          label="Iterations"
          title={
            <>
              What I tried <mark>before</mark> the final version
            </>
          }
        >
          <div className="pair">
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
          <div className="cols">
            <Versions
              title="The result summary"
              items={[
                {
                  name: "Version 1",
                  title: "A match score, with blockers above it",
                  text: "High scores still hid hard gaps, 7 times",
                },
                { name: "Version 2", title: "No score, blockers as flags", text: "Kept" },
                { name: "Version 3", title: "“7 proven, 3 shown, 2 gap”", text: "“Proven” claims too much" },
                { name: "Final", title: "“Shows 5 of 12”, three groups, one next step", text: "Shipped" },
              ]}
            />
            <Versions
              title="How a gap gets its status"
              items={[
                { name: "Version 1", title: "AI decides each gap’s status", text: "5/4, then 2/7, then 4/5" },
                { name: "Version 2", title: "Same, plus my profile rule", text: "One gap still flipped" },
                { name: "Version 3", title: "AI names a kind, code sets the status", text: "19 questions, 0 Not shown" },
                { name: "Version 4", title: "A rule for each line", text: "Each rule moved the problem" },
                { name: "Final", title: "One general rule", text: "Shipped, after 6 rounds" },
              ]}
            />
          </div>
        </Section>

        {/* ---------- AI mistakes ---------- */}
        <Section
          id="ai-mistakes"
          chapter="process"
          label="Working with AI"
          title={
            <>
              When AI got it wrong, <mark>I logged it</mark>
            </>
          }
        >
          <ul className="log">
            <Mistake
              what="A research summary said a Reddit post changed “supported” to “led”. The post said no such thing."
              caught="I opened every source link myself."
              changed="Every quote is checked against its source."
            />
            <Mistake
              what="Matching started before the user answered the privacy question, so contact details could reach the AI."
              caught="A review of the build, done with Claude."
              changed="Matching now waits for the answer."
            />
            <Mistake
              what="The AI suggested skipping the browser check before a merge, and I accepted. A layout bug went live."
              caught="I saw it on the live site."
              changed="No UI change is merged without being seen on screen."
            />
          </ul>
          <blockquote>
            AI is fast and confident. So the checks are built into the process, and the last check is mine.
          </blockquote>
        </Section>

        {/* ---------- Three days ---------- */}
        <Section
          id="three-days"
          chapter="process"
          label="Fixing a live bug"
          title="Three days it didn’t work"
          lead="Right after going live with real AI, long resumes kept failing. I tried again and again. The logs showed the cause: each AI try had 25 seconds and one retry."
        >
          {/* The bars are to scale: 13 seconds is about a quarter of 51 */}
          <ol className="race">
            <li>
              <strong>51 s</strong>
              <div>
                <i className="failed" style={cssVars({ part: "100%" })} />
                <p>Matching gave up at about 51 seconds</p>
              </div>
              <Frame className="logline">
                <Picture file="log_before.webp" width={780} height={34} alt="Server log line: api match, event ai timeout." />
              </Frame>
              <code>/api/match ai_timeout</code>
            </li>
            <li>
              <strong>
                <mark>13 s</mark>
              </strong>
              <div>
                <i style={cssVars({ part: "25.5%" })} />
                <p>Matching finished in about 13 seconds</p>
              </div>
              <Frame className="logline">
                <Picture
                  file="log_after.webp"
                  width={780}
                  height={34}
                  alt="Server log line: api match, stage match, 13911 milliseconds."
                />
              </Frame>
              <code>/api/match 13911 ms</code>
            </li>
          </ol>
          <ul className="thirds">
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
        </Section>

        {/* ---------- Results ---------- */}
        <Section
          id="results"
          chapter="results"
          opens
          label="Results"
          title={
            <>
              Live and public, in <mark>numbers</mark>
            </>
          }
          lead="Launched on Contra, Peerlist and LinkedIn, with a launch video and a card on my portfolio. These are build numbers, not usage numbers."
        >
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
          <p>
            <b>Real usage numbers will be added here in January.</b> Early counts are mostly my own tests, so I don’t show them
            as usage.
          </p>
        </Section>

        {/* ---------- Reflection ---------- */}
        <Section
          id="reflection"
          chapter="results"
          label="What I learned"
          title={
            <>
              What this project <mark>changed in me</mark>
            </>
          }
        >
          <div className="turn">
            <h3>Where my thinking changed</h3>
            <p>
              I used to trust the match score and kept tailoring my resume to raise it. Building Proofline, I saw that a number
              only moved my confidence up or down. What I needed was to know which line proved what.
            </p>
          </div>
          <ul className="cols ruled">
            <li>
              <h3>What I’d never do again</h3>
              <p>
                I ran the same flow 15–20 times while improving it, but mostly with the same sample. Real users bring different
                resumes, different job posts and a different number of gaps. Now I test with varied, real inputs, not one sample
                I know by heart.
              </p>
            </li>
            <li>
              <h3>The three days it didn’t work</h3>
              <p>
                I tried again and again, on phone and desktop. I shortened the job post. I even made a dummy resume that matched
                the job post. Nothing worked, because the problem wasn’t my input. The logs showed the cause. Now, when
                something breaks, I look for evidence before I change things.
              </p>
            </li>
            <li>
              <h3>How this was different</h3>
              <p>
                This project taught me how people talk to an AI: what they expect back, and how little they want to explain. So
                the user only answers what the AI asks, without having to think too hard. The AI writes the line, but the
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
        </Section>

        {/* ---------- What I don't know ---------- */}
        <Section
          id="unknowns"
          chapter="results"
          label="Limits and next steps"
          title={
            <>
              What I <mark>don’t know</mark> yet
            </>
          }
        >
          <ul className="cols ruled">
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
          <div className="block">
            <h3>So next, I’d watch before I build</h3>
            <ol className="thirds next">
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
        </Section>

        {/* ---------- Close ---------- */}
        <Section
          id="close"
          chapter="results"
          opens
          title={
            <>
              Try it with your <mark>own resume.</mark>
            </>
          }
          lead={
            <>
              <p className="links">
                <a href="https://proofline-airesume.vercel.app">
                  <b>proofline-airesume.vercel.app</b>
                </a>
                <a href="https://devdesign.framer.ai">devdesign.framer.ai</a>
                <a href="mailto:hey.dev.design@gmail.com">hey.dev.design@gmail.com</a>
              </p>
              <p className="cap">Designed and built by Dev. Screens are from the real app in demo mode with sample data.</p>
            </>
          }
        >
          <div className="phones">
            <div className="phone">
              <Picture
                file="phone1.webp"
                width={390}
                height={800}
                alt="The results on a phone: your resume already shows 5 of 12."
              />
            </div>
            <div className="phone">
              <Picture file="phone2.webp" width={390} height={800} alt="The drafted line on a phone." />
            </div>
          </div>
        </Section>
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

// One colour from the app. The bar shows its contrast (16.1 is the full width). The thin line marks 4.5.
function Colour({ colour, contrast, use }: { colour: string; contrast: number; use: string }) {
  return (
    <li>
      <span className="track" aria-hidden="true">
        <i style={{ background: colour, width: `${(contrast / 16.1) * 100}%` }} />
      </span>
      <b>{contrast}</b>
      <span>{use}</span>
      <small>{colour}</small>
    </li>
  );
}

// One mistake the AI made, how it was found and what changed after it.
function Mistake({ what, caught, changed }: { what: string; caught: string; changed: string }) {
  return (
    <li>
      <p className="what">{what}</p>
      <p>
        <span>How it was caught</span>
        {caught}
      </p>
      <p>
        <span>What changed</span>
        <b>{changed}</b>
      </p>
    </li>
  );
}
