import Link from 'next/link';
import Nav from '@/components/Nav';

export default function Home() {
  return (
    <>
      <Nav>
        <a href="#how" className="hide-sm">How it works</a>
        <a href="#pricing" className="hide-sm">Pricing</a>
        <Link href="/play/warmup" className="hide-sm">Try a live CTF</Link>
        <Link href="/login" className="btn sm">Organizer login</Link>
      </Nav>

      <main>
        <section className="wrap hero split">
          <div>
            <div className="eyebrow">// capture-the-flag, on demand</div>
            <h1>Your Claude designs the CTF.<br /><em>We run the battle.</em></h1>
            <p className="lead">
              Tell Claude “make a 2-hour beginner CTF for 60 students”. Challenges land in FlagForge, you tweak them, share one link —
              and we host the event: flag checking, hints, timer and a live scoreboard.
            </p>
            <div className="row wrapflex">
              <Link href="/signup" className="btn primary lg">Host a CTF free</Link>
              <Link href="/play/warmup" className="btn lg">Play the demo CTF →</Link>
            </div>
            <p className="small dim mono" style={{ marginTop: 18 }}>No AI inside FlagForge. Claude does the thinking on your own plan.</p>
          </div>
          <div className="term">
            <div className="bar"><i /><i /><i /><span>claude.ai — FlagForge connector</span></div>
            <div className="body">
              <div><span className="u">you ›</span> Make a 6-challenge beginner CTF for our</div>
              <div>&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;security club. 2 hours. Mix crypto + logs.</div>
              <br />
              <div><span className="c">claude ›</span> Designing challenges… verifying flags…</div>
              <div><span className="c">⚙ flagforge.create_event</span> <span className="dim">(6 challenges)</span></div>
              <div><span className="g">✓ Created “Club Night CTF”</span></div>
              <div>&nbsp;&nbsp;organizer → <span className="a">/dashboard/events/ev_3f…</span></div>
              <div>&nbsp;&nbsp;players&nbsp;&nbsp;&nbsp;→ <span className="a">/play/k7m2xq</span></div>
              <br />
              <div><span className="u">you ›</span> Start it now.</div>
              <div><span className="c">⚙ flagforge.update_event</span> <span className="dim">status=live</span></div>
              <div><span className="g">● LIVE — 01:59:58 remaining</span></div>
            </div>
          </div>
        </section>

        <section className="section" id="how">
          <div className="wrap">
            <div className="eyebrow">How it works</div>
            <h2>Claude writes it. FlagForge keeps it alive.</h2>
            <div className="cards3">
              <div className="panel pad step">
                <div className="n">01 / ASK CLAUDE</div>
                <h3>Describe your event</h3>
                <p className="muted">Audience, length, difficulty, theme. Claude designs solvable challenges — ciphers, log forensics, reverse-engineering — and sends them over MCP.</p>
              </div>
              <div className="panel pad step">
                <div className="n">02 / REVIEW & EDIT</div>
                <h3>You stay in control</h3>
                <p className="muted">Every challenge appears in your dashboard. Change points, rewrite hints, swap a flag, reorder. Flags are hashed — even we can’t read them.</p>
              </div>
              <div className="panel pad step">
                <div className="n">03 / GO LIVE</div>
                <h3>Share one link</h3>
                <p className="muted">Players join with a team name. FlagForge checks flags, charges for hints, awards first blood and runs a projector-ready scoreboard.</p>
              </div>
            </div>
          </div>
        </section>

        <section className="section">
          <div className="wrap split">
            <div>
              <div className="eyebrow">Why not just Claude?</div>
              <h2>A chat can’t host 60 hackers at once.</h2>
              <p className="muted">
                Claude can invent a great puzzle — but it can’t give 60 people a shared link, check their answers without leaking the flag,
                keep score in real time, stop the clock at 6pm or show you afterwards which challenge nobody solved.
                That part is FlagForge. And it costs us almost nothing to run because there’s no AI bill.
              </p>
            </div>
            <div className="panel pad stack">
              <div className="row between"><span className="mono small">College clubs & fests</span><span className="badge live">core</span></div>
              <div className="row between"><span className="mono small">Bootcamps & training institutes</span><span className="badge">grow</span></div>
              <div className="row between"><span className="mono small">Company security-awareness days</span><span className="badge">grow</span></div>
              <div className="row between"><span className="mono small">Hiring teams screening security engineers</span><span className="badge claude">upsell</span></div>
            </div>
          </div>
        </section>

        <section className="section" id="pricing">
          <div className="wrap">
            <div className="eyebrow">Pricing</div>
            <h2>Cheaper than one pizza for the club.</h2>
            <div className="cards3">
              <div className="panel pad price">
                <h3>Free</h3>
                <div className="amt">₹0</div>
                <ul><li>1 live event at a time</li><li>Up to 25 players</li><li>All challenge types</li></ul>
              </div>
              <div className="panel pad price hot">
                <h3>Club</h3>
                <div className="amt">₹499<span className="small muted">/event</span></div>
                <ul><li>Up to 300 players</li><li>Projector scoreboard</li><li>Post-event analytics via Claude</li></ul>
              </div>
              <div className="panel pad price">
                <h3>Team / Hiring</h3>
                <div className="amt">$49<span className="small muted">/month</span></div>
                <ul><li>Unlimited events</li><li>Private candidate assessments</li><li>Exportable results</li></ul>
              </div>
            </div>
          </div>
        </section>
      </main>
      <footer className="footer"><div className="wrap row between wrapflex"><span>⚑ FlagForge — built on MCP, zero AI keys inside.</span><span>Built by <a href="https://github.com/ANILKUMAR-16" target="_blank" rel="noreferrer">Anil Kumar Kommana</a> · <Link href="/login">organizer login</Link></span></div></footer>
    </>
  );
}
