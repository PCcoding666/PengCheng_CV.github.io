import type { Metadata } from "next";
import SubHeader from "../SubHeader";
import T from "../T";
import { ENTRIES } from "./entries";

export const metadata: Metadata = {
  title: "Learning notes · Peng Cheng",
  description: "Learning notes. 学习专栏。",
};

export default function LearningIndex() {
  return (
    <>
      <SubHeader />
      <main>
        <section className="hero wrap">
          <h1 className="hero-headline">
            <T en="Learning notes." zh="学习专栏。" />
          </h1>
          {ENTRIES.length === 0 ? (
            <p className="hero-sub">
              <T en="Coming soon." zh="即将更新。" />
            </p>
          ) : null}
        </section>

        {ENTRIES.length > 0 ? (
          <section>
            <div className="wrap">
              <p className="section-label">
                <T en="Entries" zh="文章" />
              </p>
              <div className="track-list">
                {ENTRIES.map((e) => (
                  <a key={e.slug} href={`/learning/${e.slug}`} className="track-row entry-row">
                    <div className="track-period">{e.date}</div>
                    <div>
                      <div className="track-role">
                        <T en={e.title.en} zh={e.title.zh} />
                      </div>
                      <div className="track-detail">
                        <T en={e.summary.en} zh={e.summary.zh} />
                      </div>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          </section>
        ) : null}
      </main>
      <footer className="site-footer">
        <div className="wrap">
          <span className="footer-note">pccoding666.com</span>
          <span className="footer-note">
            <T en="building in public" zh="边做边公开" />
          </span>
        </div>
      </footer>
    </>
  );
}
